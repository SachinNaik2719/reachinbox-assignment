import "dotenv/config";
import { Worker, Job } from "bullmq";
import redis from "../config/redis";
import prisma from "../config/prisma";
import transporter from "../config/mailer";
import { EMAIL_QUEUE_NAME, emailQueue } from "./email.queue";
import {
  acquireHourlySlot,
  acquireSendSlot,
} from "../services/rate-limit.service";

interface EmailJobData {
  emailId: number;
}

const concurrency =
  Number(process.env.WORKER_CONCURRENCY) || 5;

const defaultDelay =
  Number(process.env.DEFAULT_SEND_DELAY_MS) || 2000;

const worker = new Worker<EmailJobData>(
  EMAIL_QUEUE_NAME,

  async (job: Job<EmailJobData>) => {
    const email = await prisma.email.findUnique({
      where: {
        id: job.data.emailId,
      },
      include: {
        sender: true,
        campaign: true,
      },
    });

    if (!email) {
      throw new Error(`Email ${job.data.emailId} not found`);
    }

    // Idempotency
    if (email.status === "SENT") {
      console.log(
        `Email ${email.id} already sent. Skipping.`
      );

      return {
        success: true,
        skipped: true,
        emailId: email.id,
      };
    }

    // Campaign hourly limit
    const hourlyLimit =
      email.campaign.hourlyLimit ||
      Number(process.env.MAX_EMAILS_PER_HOUR) ||
      200;

    // Campaign send delay
    const sendDelay =
      email.campaign.delayMs >= 0
        ? email.campaign.delayMs
        : defaultDelay;

    // Redis-backed hourly rate limit
    const slotAvailable = await acquireHourlySlot(
      email.senderId,
      hourlyLimit
    );

    if (!slotAvailable) {
      const retryDelay = 60 * 60 * 1000;

      console.log(
        `Hourly limit reached for sender ${email.senderId}. ` +
          `Rescheduling email ${email.id}.`
      );

      await emailQueueReschedule(
        email.id,
        retryDelay
      );

      return {
        success: false,
        rescheduled: true,
        emailId: email.id,
      };
    }

    // Atomically reserve the next send slot.
    const nextSendTime = await acquireSendSlot(
      email.senderId,
      sendDelay
    );

    const waitTime = Math.max(
      0,
      nextSendTime - Date.now()
    );

    if (waitTime > 0) {
      console.log(
        `Waiting ${waitTime}ms before sending email ${email.id}`
      );

      await new Promise((resolve) =>
        setTimeout(resolve, waitTime)
      );
    }

    try {
      const info = await transporter.sendMail({
        from: `"${email.sender.name}" <${email.sender.smtpUser}>`,
        to: email.recipient,
        subject: email.subject,
        text: email.body,
      });

      await prisma.email.update({
        where: {
          id: email.id,
        },
        data: {
          status: "SENT",
          sentAt: new Date(),
          failureReason: null,
        },
      });

      console.log(
        `Email ${email.id} sent successfully`
      );

      console.log(
        `Message ID: ${info.messageId}`
      );

      return {
        success: true,
        emailId: email.id,
        messageId: info.messageId,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown SMTP error";

      await prisma.email.update({
        where: {
          id: email.id,
        },
        data: {
          status: "FAILED",
          failureReason: message,
        },
      });

      console.error(
        `Email ${email.id} failed:`,
        message
      );

      throw error;
    }
  },

  {
    connection: redis,
    concurrency,
  }
);

/**
 * Reschedule an email without trying to remove
 * the currently active/locked BullMQ job.
 */
async function emailQueueReschedule(
  emailId: number,
  delay: number
) {
  const scheduledAt = new Date(
    Date.now() + delay
  );

  const newJob = await emailQueue.add(
    "send-email",
    {
      emailId,
    },
    {
      delay,
      jobId: `email-${emailId}-retry-${Date.now()}`,
    }
  );

  await prisma.email.update({
    where: {
      id: emailId,
    },
    data: {
      scheduledAt,
      bullJobId: newJob.id,
    },
  });

  console.log(
    `Email ${emailId} rescheduled for ${scheduledAt.toISOString()}`
  );
}

worker.on("completed", (job) => {
  console.log(
    `Email job ${job.id} completed`
  );
});

worker.on("failed", (job, error) => {
  console.error(
    `Email job ${job?.id} failed:`,
    error.message
  );
});

worker.on("error", (error) => {
  console.error(
    "BullMQ worker error:",
    error
  );
});

console.log(
  `Email worker started with concurrency: ${concurrency}`
);
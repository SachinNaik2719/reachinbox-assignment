import prisma from "../config/prisma";
import { emailQueue } from "../queues/email.queue";

interface ScheduleEmailInput {
  userId: number;
  senderId: number;
  subject: string;
  body: string;
  recipients: string[];
  startTime: Date;
  delayMs: number;
  hourlyLimit: number;
}

export async function scheduleEmails(input: ScheduleEmailInput) {
  const {
    userId,
    senderId,
    subject,
    body,
    recipients,
    startTime,
    delayMs,
    hourlyLimit,
  } = input;

  if (!recipients.length) {
    throw new Error("At least one recipient is required");
  }

  if (startTime.getTime() < Date.now()) {
    throw new Error("Start time must be in the future");
  }

  if (delayMs < 0) {
    throw new Error("Delay cannot be negative");
  }

  if (hourlyLimit <= 0) {
    throw new Error("Hourly limit must be greater than zero");
  }

  const campaign = await prisma.campaign.create({
    data: {
      userId,
      subject,
      body,
      startTime,
      delayMs,
      hourlyLimit,
    },
  });

  const emails = [];

  for (let i = 0; i < recipients.length; i++) {
    const scheduledAt = new Date(
      startTime.getTime() + i * delayMs
    );

    const email = await prisma.email.create({
      data: {
        campaignId: campaign.id,
        senderId,
        recipient: recipients[i],
        subject,
        body,
        scheduledAt,
      },
    });

    emails.push(email);
  }

  for (const email of emails) {
    const delay = Math.max(
      0,
      email.scheduledAt.getTime() - Date.now()
    );

    const job = await emailQueue.add(
      "send-email",
      {
        emailId: email.id,
      },
      {
        delay,
        jobId: `email-${email.id}`,
      }
    );

    await prisma.email.update({
      where: {
        id: email.id,
      },
      data: {
        bullJobId: job.id,
      },
    });
  }

  return {
    campaign,
    emails,
  };
}
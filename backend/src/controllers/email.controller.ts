import { Request, Response } from "express";
import prisma from "../config/prisma";
import { scheduleEmails } from "../services/email.service";

export async function scheduleEmailController(
  req: Request,
  res: Response
) {
  try {
    const {
      userId,
      senderId,
      subject,
      body,
      recipients,
      startTime,
      delayMs,
      hourlyLimit,
    } = req.body;

    if (
      !userId ||
      !senderId ||
      !subject ||
      !body ||
      !Array.isArray(recipients) ||
      !recipients.length ||
      !startTime ||
      delayMs === undefined ||
      hourlyLimit === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    const result = await scheduleEmails({
      userId: Number(userId),
      senderId: Number(senderId),
      subject: String(subject),
      body: String(body),
      recipients: recipients.map(String),
      startTime: new Date(startTime),
      delayMs: Number(delayMs),
      hourlyLimit: Number(hourlyLimit),
    });

    return res.status(201).json({
      success: true,
      message: "Emails scheduled successfully",
      data: result,
    });
  } catch (error) {
    console.error("Schedule email error:", error);

    return res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to schedule emails",
    });
  }
}

export async function getScheduledEmailsController(
  _req: Request,
  res: Response
) {
  try {
    const emails = await prisma.email.findMany({
      where: {
        status: "SCHEDULED",
      },
      orderBy: {
        scheduledAt: "asc",
      },
      select: {
        id: true,
        recipient: true,
        subject: true,
        scheduledAt: true,
        status: true,
      },
    });

    return res.status(200).json({
      success: true,
      data: emails,
    });
  } catch (error) {
    console.error("Get scheduled emails error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch scheduled emails",
    });
  }
}

export async function getSentEmailsController(
  _req: Request,
  res: Response
) {
  try {
    const emails = await prisma.email.findMany({
      where: {
        status: {
          in: ["SENT", "FAILED"],
        },
      },
      orderBy: {
        sentAt: "desc",
      },
      select: {
        id: true,
        recipient: true,
        subject: true,
        sentAt: true,
        status: true,
        failureReason: true,
      },
    });

    return res.status(200).json({
      success: true,
      data: emails,
    });
  } catch (error) {
    console.error("Get sent emails error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch sent emails",
    });
  }
}
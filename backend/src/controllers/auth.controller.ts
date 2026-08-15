import { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma";

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
);

export async function googleLogin(req: Request, res: Response) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google account information",
      });
    }

    const user = await prisma.user.upsert({
      where: {
        googleId: payload.sub,
      },
      update: {
        name: payload.name || payload.email,
        email: payload.email,
        avatarUrl: payload.picture || null,
      },
      create: {
        googleId: payload.sub,
        name: payload.name || payload.email,
        email: payload.email,
        avatarUrl: payload.picture || null,
      },
    });

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
      },
      jwtSecret,
      {
        expiresIn: "7d",
      },
    );

    res.cookie("auth_token", token, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (error) {
    console.error("Google login error:", error);

    return res.status(401).json({
      success: false,
      message: "Google authentication failed",
    });
  }
}

export function logout(_req: Request, res: Response) {
  res.clearCookie("auth_token");

  return res.json({
    success: true,
    message: "Logged out successfully",
  });
}
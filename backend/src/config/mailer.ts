import "dotenv/config";
import dns from "node:dns";
import nodemailer from "nodemailer";

// Prefer IPv4 when DNS returns both IPv4 and IPv6 addresses.
dns.setDefaultResultOrder("ipv4first");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export default transporter;
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const sender = await prisma.sender.update({
    where: {
      id: 1,
    },
    data: {
      email: process.env.SMTP_USER!,
      name: "ReachInbox Ethereal Sender",
      smtpUser: process.env.SMTP_USER!,
      smtpPassword: process.env.SMTP_PASSWORD!,
    },
  });

  console.log("Sender updated successfully:");
  console.log({
    id: sender.id,
    email: sender.email,
    name: sender.name,
    smtpUser: sender.smtpUser,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
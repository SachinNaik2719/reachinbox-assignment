import "dotenv/config";
import transporter from "./config/mailer";

async function testSMTP() {
  try {
    await transporter.verify();
    console.log("Ethereal SMTP connection successful");
  } catch (error) {
    console.error("Ethereal SMTP connection failed:", error);
  }
}

testSMTP();
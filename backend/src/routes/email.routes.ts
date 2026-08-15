import { Router } from "express";
import {
  scheduleEmailController,
  getScheduledEmailsController,
  getSentEmailsController,
} from "../controllers/email.controller";

const router = Router();

router.post("/schedule", scheduleEmailController);

router.get("/scheduled", getScheduledEmailsController);

router.get("/sent", getSentEmailsController);

export default router;
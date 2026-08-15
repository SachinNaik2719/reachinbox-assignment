import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import emailRoutes from "./routes/email.routes";
import authRoutes from "./routes/auth.routes";

const app = express();

app.use(
  cors({
  origin: "http://localhost:5176",
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "ReachInbox backend is running",
  });
});

// Email scheduling routes
app.use("/api/emails", emailRoutes);
app.use("/api/auth", authRoutes);

export default app;
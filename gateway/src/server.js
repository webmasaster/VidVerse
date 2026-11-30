import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import userRoutes from "./routes/user.routes.js";

const app = express();

const PORT = process.env.PORT || 8000;

app.use(helmet());

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "api-gateway",
    status: "healthy",
  });
});

app.use("/api/v1/users", userRoutes);

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
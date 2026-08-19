import "dotenv/config";

import { connectDB } from "./config/db.js";
import { startGrpcServer } from "./grpc/user.server.js";

const PORT = process.env.GRPC_PORT || 50051;

const start = async () => {
  try {
    await connectDB();

    startGrpcServer(PORT);
  } catch (error) {
    console.error(
      "User Service failed to start:",
      error
    );

    process.exit(1);
  }
};

start();
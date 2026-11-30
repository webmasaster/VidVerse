import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import { fileURLToPath } from "url";

import { getUserById } from "../services/user.service.js";
import {
  login,
} from "../services/auth.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const protoPath = path.resolve(
  __dirname,
  "../../../../proto/user.proto"
);

const packageDefinition = protoLoader.loadSync(protoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const userProto =
  grpc.loadPackageDefinition(packageDefinition).user;

const getUser = async (call, callback) => {
  try {
    const { user_id } = call.request;

    if (!user_id) {
      return callback({
        code: grpc.status.INVALID_ARGUMENT,
        message: "user_id is required",
      });
    }

    const user = await getUserById(user_id);

    if (!user) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "User not found",
      });
    }

    callback(null, {
      id: user._id.toString(),
      username: user.username,
      fullname: user.fullname,
      email: user.email,
      avatar: user.avatar || "",
    });
  } catch (error) {
    console.error("GetUser gRPC error:", error);

    callback({
      code: grpc.status.INTERNAL,
      message: "Internal server error",
    });
  }
};

const loginUser = async (call, callback) => {
  try {
    const {
      email,
      username,
      password,
    } = call.request;

    const result = await login({
      email,
      username,
      password,
    });

    const user = result.user;

    callback(null, {
      user: {
        id: user._id.toString(),
        username: user.username,
        fullname: user.fullname,
        email: user.email,
        avatar: user.avatar || "",
      },
      access_token: result.accessToken,
      refresh_token: result.refreshToken,
    });
  } catch (error) {
    console.error("Login gRPC error:", error);

    let code = grpc.status.INTERNAL;

    if (error.statusCode === 400) {
      code = grpc.status.INVALID_ARGUMENT;
    } else if (error.statusCode === 401) {
      code = grpc.status.UNAUTHENTICATED;
    } else if (error.statusCode === 404) {
      code = grpc.status.NOT_FOUND;
    }

    callback({
      code,
      message: error.message,
    });
  }
};

const startGrpcServer = (port = "50051") => {
  const server = new grpc.Server();

  server.addService(userProto.UserService.service, {
    GetUser: getUser,
    Login: loginUser,
  });

  server.bindAsync(
    `0.0.0.0:${port}`,
    grpc.ServerCredentials.createInsecure(),
    (error, boundPort) => {
      if (error) {
        console.error("Failed to start User gRPC server:", error);
        process.exit(1);
      }

      console.log(
        `User Service gRPC server running on port ${boundPort}`
      );
    }
  );

  return server;
};

export {
  startGrpcServer,
};
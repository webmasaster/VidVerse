import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const protoPath = path.resolve(
  __dirname,
  "../../../proto/user.proto"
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

const USER_SERVICE_URL =
  process.env.USER_SERVICE_URL || "localhost:50051";

const userClient = new userProto.UserService(
  USER_SERVICE_URL,
  grpc.credentials.createInsecure()
);

const getUser = (userId) => {
  return new Promise((resolve, reject) => {
    userClient.GetUser(
      {
        user_id: userId,
      },
      (error, response) => {
        if (error) {
          return reject(error);
        }

        resolve(response);
      }
    );
  });
};

const login = ({ email, username, password }) => {
  return new Promise((resolve, reject) => {
    userClient.Login(
      {
        email: email || "",
        username: username || "",
        password,
      },
      (error, response) => {
        if (error) {
          return reject(error);
        }

        resolve(response);
      }
    );
  });
};

export {
  getUser,
  login,
};
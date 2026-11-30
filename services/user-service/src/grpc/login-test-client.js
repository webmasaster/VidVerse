import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const protoPath = path.resolve(
  __dirname,
  "../../../../proto/user.proto"
);

const packageDefinition =
  protoLoader.loadSync(protoPath, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });

const userProto =
  grpc.loadPackageDefinition(
    packageDefinition
  ).user;

const client = new userProto.UserService(
  "localhost:50051",
  grpc.credentials.createInsecure()
);

const email = process.argv[2];
const password = process.argv[3];

if (!email || !password) {
  console.error(
    "Usage: node src/grpc/login-test-client.js <email> <password>"
  );

  process.exit(1);
}

client.Login(
  {
    email,
    password,
  },
  (error, response) => {
    if (error) {
      console.error("gRPC login error:");
      console.error(error);
      process.exit(1);
    }

    console.log(
      JSON.stringify(response, null, 2)
    );

    process.exit(0);
  }
);
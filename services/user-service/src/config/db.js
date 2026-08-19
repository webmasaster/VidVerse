import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MONGODB_URI is not defined");
    }

    const databaseName =
      process.env.USER_DB_NAME || "videotube";

    const connection = await mongoose.connect(uri, {
      dbName: databaseName,
    });

    console.log(
      `User Service MongoDB connected: ${connection.connection.host}/${databaseName}`
    );

    return connection;
  } catch (error) {
    console.error(
      "User Service MongoDB connection failed:",
      error
    );

    throw error;
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.connection.close();

    console.log("User Service MongoDB connection closed");
  } catch (error) {
    console.error(
      "User Service MongoDB disconnect failed:",
      error
    );

    throw error;
  }
};

export {
  connectDB,
  disconnectDB,
};
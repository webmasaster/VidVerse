import "./config/env.js";

import connectDB from "./db/index.js";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

const startServer = async () => {
  try {
    await connectDB();

    app.listen(env.PORT, () => {
      logger.info(
        {
          port: env.PORT,
          environment: env.NODE_ENV,
        },
        "Server started"
      );
    });
  } catch (error) {
    logger.fatal(
      {
        err: error,
      },
      "Failed to start server"
    );

    process.exit(1);
  }
};

startServer();

/*
import express from "express"
const app=express()

(async()=>{
  try {
    await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
    app.on("error",(error)=>{
      console.log("Error: ",error);
      throw error;
    })
    app.listen(process.env.PORT,()=>{
      console.log(`App is listening on port ${process.env.PORT}`)
    })

  } catch (error) {
    console.error("ERROR: ",error)
    throw error
  }
})()
  */

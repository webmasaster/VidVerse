import "../config/env.js";

import fs from "fs/promises";

import { connectDB, disconnectDB } from "../db/index.js";
import { connectRabbitMQ, getRabbitChannel } from "../lib/rabbitmq.js";
import {
  VIDEO_PROCESSING_QUEUE,
  initVideoQueue,
} from "../queues/video.queue.js";

import { Video } from "../models/video.models.js";
import { getVideoDuration } from "../utils/ffmpeg.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { logger } from "../utils/logger.js";

const cleanupFile = async (filePath) => {
  if (!filePath) return;

  try {
    await fs.unlink(filePath);

    logger.info(
      {
        filePath,
      },
      "Temporary file deleted"
    );
  } catch (error) {
    if (error.code !== "ENOENT") {
      logger.warn(
        {
          err: error,
          filePath,
        },
        "Failed to delete temporary file"
      );
    }
  }
};

const processVideo = async (job) => {
  const {
    videoId,
    userId,
    videoLocalPath,
    thumbnailLocalPath,
  } = job;

  logger.info(
    {
      videoId,
      userId,
    },
    "Starting video processing"
  );

  await Video.findByIdAndUpdate(videoId, {
    $set: {
      status: "PROCESSING",
      processingStartedAt: new Date(),
      processingError: null,
    },
  });

  try {
    /*
     * 1. Get video duration
     */
    const duration = await getVideoDuration(videoLocalPath);

    logger.info(
      {
        videoId,
        duration,
      },
      "Video duration detected"
    );

    /*
     * 2. Upload thumbnail
     */
    const thumbnail = await uploadOnCloudinary(
      thumbnailLocalPath,
      {
        resourceType: "image",
        folder: "videotube/thumbnails",
      }
    );

    logger.info(
      {
        videoId,
        publicId: thumbnail.public_id,
      },
      "Thumbnail uploaded"
    );

    /*
     * 3. Upload video
     */
    const video = await uploadOnCloudinary(
      videoLocalPath,
      {
        resourceType: "video",
        folder: "videotube/videos",
      }
    );

    logger.info(
      {
        videoId,
        publicId: video.public_id,
      },
      "Video uploaded"
    );

    /*
     * 4. Update MongoDB
     */
    await Video.findByIdAndUpdate(
      videoId,
      {
        $set: {
          videoFile: video.secure_url || video.url,
          thumbnail: thumbnail.secure_url || thumbnail.url,
          duration,
          status: "READY",
          processingCompletedAt: new Date(),
          processingError: null,
        },
      },
      {
        new: true,
      }
    );

    logger.info(
      {
        videoId,
      },
      "Video processing completed"
    );
  } catch (error) {
    logger.error(
      {
        err: error,
        videoId,
        userId,
      },
      "Video processing failed"
    );

    await Video.findByIdAndUpdate(videoId, {
      $set: {
        status: "FAILED",
        processingError: error.message,
      },
    });

    throw error;
  } finally {
    /*
     * Always clean temporary files
     */
    await cleanupFile(videoLocalPath);
    await cleanupFile(thumbnailLocalPath);
  }
};

const startWorker = async () => {
  try {
    await connectDB();

    await connectRabbitMQ();
    await initVideoQueue();

    const channel = getRabbitChannel();

    channel.prefetch(1);

    logger.info(
      {
        queue: VIDEO_PROCESSING_QUEUE,
      },
      "Video worker started"
    );

    await channel.consume(
      VIDEO_PROCESSING_QUEUE,
      async (message) => {
        if (!message) {
          return;
        }

        let job;

        try {
          job = JSON.parse(message.content.toString());

          logger.info(
            {
              videoId: job.videoId,
              userId: job.userId,
              type: job.type,
            },
            "Video processing job received"
          );

          await processVideo(job);

          channel.ack(message);
        } catch (error) {
          logger.error(
            {
              err: error,
              videoId: job?.videoId,
            },
            "Video processing job failed"
          );

          /*
           * For now:
           * don't requeue failed jobs.
           *
           * We'll replace this with retry + DLQ
           * in the next production step.
           */
          channel.nack(message, false, false);
        }
      }
    );
  } catch (error) {
    logger.fatal(
      {
        err: error,
      },
      "Video worker failed to start"
    );

    await disconnectDB();

    process.exit(1);
  }
};

startWorker();
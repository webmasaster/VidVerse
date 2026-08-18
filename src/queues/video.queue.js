import { getRabbitChannel } from "../lib/rabbitmq.js";
import { logger } from "../utils/logger.js";

const VIDEO_PROCESSING_QUEUE = "video.processing";

const initVideoQueue = async () => {
  const channel = getRabbitChannel();

  await channel.assertQueue(VIDEO_PROCESSING_QUEUE, {
    durable: true,
  });

  logger.info(
    {
      queue: VIDEO_PROCESSING_QUEUE,
    },
    "Video processing queue initialized"
  );

  return VIDEO_PROCESSING_QUEUE;
};

const publishVideoJob = async (job) => {
  const channel = getRabbitChannel();

  const message = Buffer.from(JSON.stringify(job));

  const published = channel.sendToQueue(
    VIDEO_PROCESSING_QUEUE,
    message,
    {
      persistent: true,
      contentType: "application/json",
    }
  );

  if (!published) {
    logger.error(
      {
        videoId: job.videoId,
        queue: VIDEO_PROCESSING_QUEUE,
      },
      "Failed to publish video job"
    );

    throw new Error("Failed to publish video job");
  }

  logger.info(
    {
      videoId: job.videoId,
      queue: VIDEO_PROCESSING_QUEUE,
      type: job.type,
    },
    "Video processing job published"
  );

  return true;
};

export {
  VIDEO_PROCESSING_QUEUE,
  initVideoQueue,
  publishVideoJob,
};
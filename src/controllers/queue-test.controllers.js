import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { publishVideoJob } from "../queues/video.queue.js";

const publishQueueTest = asyncHandler(async (req, res) => {
  const job = {
    type: "VIDEO_PROCESSING",
    videoId: "test-video-123",
    userId: "test-user-123",
    timestamp: new Date().toISOString(),
  };

  await publishVideoJob(job);

  return res.status(202).json(
    new ApiResponse(
      202,
      job,
      "Video processing job published"
    )
  );
});

export {
  publishQueueTest,
};
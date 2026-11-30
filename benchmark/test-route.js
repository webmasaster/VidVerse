import express from 'express';
import { Video } from '../src/models/video.models.js';
import { getJson, setJson } from '../src/services/cache.service.js';
import { videoKey } from '../src/utils/cacheKeys.js';
import mongoose from 'mongoose';

const app = express();
const PORT = 8001;

// Connect to MongoDB
mongoose.connect('mongodb+srv://nitin:nitin123@cluster0.28ye75k.mongodb.net/videotube');

// Test route that bypasses authentication
app.get('/api/v1/videos/:videoId', async (req, res) => {
  const { videoId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    return res.status(400).json({ error: 'Invalid video ID' });
  }

  const cacheKey = videoKey(videoId);

  try {
    // 1. Check Redis
    const cachedVideo = await getJson(cacheKey);

    if (cachedVideo) {
      return res.status(200).json({
        success: true,
        data: cachedVideo,
        message: 'Video fetched successfully from cache',
        source: 'redis'
      });
    }

    // 2. Redis MISS → MongoDB
    const video = await Video.findById(videoId)
      .populate("owner", "name email")
      .lean();

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // 3. Store in Redis
    await setJson(cacheKey, video, 300);

    // 4. Return response
    return res.status(200).json({
      success: true,
      data: video,
      message: 'Video fetched successfully from database',
      source: 'mongodb'
    });

  } catch (error) {
    console.error('Error fetching video:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a test video endpoint
app.post('/api/v1/videos/create-test', async (req, res) => {
  try {
    const testVideo = {
      title: 'Benchmark Test Video',
      description: 'This is a test video for benchmarking purposes',
      duration: 120,
      views: 1000,
      likes: 50,
      comments: 10,
      isPublished: true,
      status: 'READY',
      owner: new mongoose.Types.ObjectId('67b8f1e8c1234567890abcde1'),
      videoFile: 'https://example.com/test-video.mp4',
      thumbnail: 'https://example.com/test-thumbnail.jpg',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const video = await Video.create(testVideo);
    res.status(201).json({
      success: true,
      data: video,
      message: 'Test video created successfully'
    });
  } catch (error) {
    console.error('Error creating test video:', error);
    res.status(500).json({ error: 'Failed to create test video' });
  }
});

app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
});
import express from 'express';
import { MongoClient } from 'mongodb';
import { createClient } from 'redis';

const app = express();
const PORT = 8001;

// MongoDB connection
const MONGODB_URI = 'mongodb+srv://nitin:nitin123@cluster0.28ye75k.mongodb.net/videotube';
const mongoClient = new MongoClient(MONGODB_URI);

// Redis connection
const redisClient = createClient({
  url: 'redis://localhost:6379'
});

// Connect to databases
async function connectDatabases() {
  try {
    await mongoClient.connect();
    await redisClient.connect();
    console.log('✅ Connected to MongoDB and Redis');
  } catch (error) {
    console.error('❌ Failed to connect to databases:', error);
    process.exit(1);
  }
}

// Test route that bypasses authentication
app.get('/api/v1/videos/:videoId', async (req, res) => {
  const { videoId } = req.params;

  try {
    // 1. Check Redis
    const cachedVideo = await redisClient.get(`video:${videoId}`);
    
    if (cachedVideo) {
      const video = JSON.parse(cachedVideo);
      return res.status(200).json({
        success: true,
        data: video,
        message: 'Video fetched successfully from cache',
        source: 'redis'
      });
    }

    // 2. Redis MISS → MongoDB
    const db = mongoClient.db('videotube');
    const videosCollection = db.collection('videos');
    
    const video = await videosCollection.findOne({ _id: new MongoClient.ObjectId(videoId) });
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // 3. Store in Redis
    await redisClient.set(`video:${videoId}`, JSON.stringify(video), {
      EX: 300 // 5 minutes TTL
    });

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
    const db = mongoClient.db('videotube');
    const videosCollection = db.collection('videos');
    
    const testVideo = {
      title: 'Benchmark Test Video',
      description: 'This is a test video for benchmarking purposes',
      duration: 120,
      views: 1000,
      likes: 50,
      comments: 10,
      isPublished: true,
      status: 'READY',
      owner: new MongoClient.ObjectId('67b8f1e8c1234567890abcde1'),
      videoFile: 'https://example.com/test-video.mp4',
      thumbnail: 'https://example.com/test-thumbnail.jpg',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await videosCollection.insertOne(testVideo);
    res.status(201).json({
      success: true,
      data: { _id: result.insertedId, ...testVideo },
      message: 'Test video created successfully'
    });
  } catch (error) {
    console.error('Error creating test video:', error);
    res.status(500).json({ error: 'Failed to create test video' });
  }
});

// Health check
app.get('/api/v1/healthcheck', (req, res) => {
  res.json({
    success: true,
    data: { status: 'OK' },
    message: 'Test server is running smoothly'
  });
});

// Start server
async function startServer() {
  await connectDatabases();
  
  app.listen(PORT, () => {
    console.log(`🚀 Test server running on port ${PORT}`);
    console.log(`📡 Health check: http://localhost:${PORT}/api/v1/healthcheck`);
    console.log(`📡 Test video endpoint: http://localhost:${PORT}/api/v1/videos/:videoId`);
    console.log(`📡 Create test video: http://localhost:${PORT}/api/v1/videos/create-test`);
  });
}

startServer().catch(console.error);
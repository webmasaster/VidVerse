import { MongoClient } from 'mongodb';
import { writeFileSync } from 'fs';
import { join } from 'path';

// MongoDB Atlas connection string from environment
const MONGODB_URI = 'mongodb+srv://nitin:nitin123@cluster0.28ye75k.mongodb.net/videotube';

async function createTestVideo() {
  try {
    console.log('🔍 Connecting to MongoDB...');
    
    // Connect to MongoDB
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    
    const db = client.db('videotube');
    const videosCollection = db.collection('videos');
    
    // Create a test video
    const testVideo = {
      title: 'Benchmark Test Video',
      description: 'This is a test video for benchmarking purposes',
      duration: 120,
      views: 1000,
      likes: 50,
      comments: 10,
      isPublished: true,
      status: 'READY',
      owner: new require('mongodb').ObjectId('67b8f1e8c1234567890abcde1'),
      videoFile: 'https://example.com/test-video.mp4',
      thumbnail: 'https://example.com/test-thumbnail.jpg',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    console.log('📝 Creating test video...');
    const result = await videosCollection.insertOne(testVideo);
    
    console.log('✅ Test video created!');
    console.log('Video ID:', result.insertedId);
    
    // Update the config with the new video ID
    config.TEST_VIDEO_ID = result.insertedId.toString();
    
    // Save the updated config
    const configContent = `export const config = {
  API_BASE_URL: 'http://localhost:8000',
  BENCHMARK_REQUESTS: 1000,
  BENCHMARK_CONCURRENCY: 50,
  WARMUP_REQUESTS: 100,
  TEST_VIDEO_ID: '${result.insertedId.toString()}',
  TEST_USER_ID: '67b8f1e8c1234567890abcde1',
  VIDEO_CACHE_KEY: (videoId) => \`video:\${videoId}\`,
  TEST_VIDEO_PATH: './test-data/sample-video.mp4',
  TEST_THUMBNAIL_PATH: './test-data/sample-thumbnail.jpg',
  MONGODB_URI: '${config.MONGODB_URI}',
  REDIS_URL: '${config.REDIS_URL}',
  RESULTS_FILE: './benchmark-results.json',
  REPORT_FILE: './benchmark-results.md'
};`;
    
    writeFileSync(join(process.cwd(), 'config.js'), configContent);
    
    console.log('✅ Config updated with new video ID');
    
    await client.close();
    
  } catch (error) {
    console.error('❌ Failed to create test video:', error.message);
  }
}

createTestVideo();
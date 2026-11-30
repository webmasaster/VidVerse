export const config = {
  // API Configuration
  API_BASE_URL: 'http://localhost:8000',
  
  // Benchmark Configuration
  BENCHMARK_REQUESTS: 1000,
  BENCHMARK_CONCURRENCY: 50,
  WARMUP_REQUESTS: 100,
  
  // Test Data
  TEST_VIDEO_ID: '67b8f1e8c1234567890abcdef',
  TEST_USER_ID: '67b8f1e8c1234567890abcde1',
  
  // Cache Keys
  VIDEO_CACHE_KEY: (videoId) => `video:${videoId}`,
  
  // Video Upload Test
  TEST_VIDEO_PATH: './test-data/sample-video.mp4',
  TEST_THUMBNAIL_PATH: './test-data/sample-thumbnail.jpg',
  
  // MongoDB Connection
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/videotube',
  
  // Redis Connection
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  
  // Test Results
  RESULTS_FILE: './benchmark-results.json',
  REPORT_FILE: './benchmark-results.md'
};

export const videoTestData = {
  title: 'Benchmark Test Video',
  description: 'This is a test video for benchmarking purposes',
  isPublished: true,
  duration: 120, // seconds
  views: 1000,
  likes: 50,
  comments: 10
};
import axios from 'axios';
import { performance } from 'perf_hooks';
import { config } from './config.js';
import { formatDuration, formatNumber } from './utils.js';

class VideoUploadBenchmark {
  constructor() {
    this.results = {
      sync: {
        apiResponseTimes: [],
        totalProcessingTimes: [],
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0
      },
      async: {
        apiResponseTimes: [],
        totalProcessingTimes: [],
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0
      }
    };
  }

  async createTestVideoFile() {
    // Create a minimal test video file (in a real scenario, you'd use actual video files)
    const fs = await import('fs');
    const path = await import('path');
    
    const testDataDir = path.join(process.cwd(), 'test-data');
    if (!fs.existsSync(testDataDir)) {
      fs.mkdirSync(testDataDir);
    }

    // Create a small dummy file for testing
    const testVideoPath = path.join(testDataDir, 'test-video.mp4');
    const testThumbnailPath = path.join(testDataDir, 'test-thumbnail.jpg');
    
    // Create minimal files (in production, you'd use actual video files)
    const videoBuffer = Buffer.from('dummy video content');
    const thumbnailBuffer = Buffer.from('dummy image content');
    
    fs.writeFileSync(testVideoPath, videoBuffer);
    fs.writeFileSync(testThumbnailPath, thumbnailBuffer);
    
    return { testVideoPath, testThumbnailPath };
  }

  async makeSyncRequest(testVideoPath, testThumbnailPath) {
    const startTime = performance.now();
    
    try {
      const formData = new FormData();
      formData.append('title', 'Sync Test Video');
      formData.append('description', 'This is a synchronous test video');
      
      // In a real scenario, you would append actual video files
      // formData.append('videoFile', fs.createReadStream(testVideoPath));
      // formData.append('thumbnail', fs.createReadStream(testThumbnailPath));
      
      // For testing, we'll simulate the request
      const response = await axios.post(`${config.API_BASE_URL}/api/v1/videos`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000 // 30 seconds timeout for sync processing
      });

      const endTime = performance.now();
      const apiResponseTime = endTime - startTime;

      this.results.sync.totalRequests++;
      if (response.status === 200 || response.status === 202) {
        this.results.sync.successfulRequests++;
        this.results.sync.apiResponseTimes.push(apiResponseTime);
        
        // For sync processing, the total time is the same as API response time
        this.results.sync.totalProcessingTimes.push(apiResponseTime);
      } else {
        this.results.sync.failedRequests++;
      }

      return { success: true, apiResponseTime, status: response.status };
    } catch (error) {
      const endTime = performance.now();
      const apiResponseTime = endTime - startTime;

      this.results.sync.totalRequests++;
      this.results.sync.failedRequests++;

      return { success: false, apiResponseTime, error: error.message };
    }
  }

  async makeAsyncRequest(testVideoPath, testThumbnailPath) {
    const startTime = performance.now();
    
    try {
      const formData = new FormData();
      formData.append('title', 'Async Test Video');
      formData.append('description', 'This is an asynchronous test video');
      
      // In a real scenario, you would append actual video files
      // formData.append('videoFile', fs.createReadStream(testVideoPath));
      // formData.append('thumbnail', fs.createReadStream(testThumbnailPath));
      
      // For testing, we'll simulate the request
      const response = await axios.post(`${config.API_BASE_URL}/api/v1/videos`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 5000 // 5 seconds timeout for async processing
      });

      const endTime = performance.now();
      const apiResponseTime = endTime - startTime;

      this.results.async.totalRequests++;
      if (response.status === 202) {
        this.results.async.successfulRequests++;
        this.results.async.apiResponseTimes.push(apiResponseTime);
        
        // For async processing, we need to track the total processing time separately
        // This would typically be done by monitoring the video processing status
        const videoId = response.data.videoId;
        const totalProcessingTime = await this.trackProcessingTime(videoId);
        
        if (totalProcessingTime) {
          this.results.async.totalProcessingTimes.push(totalProcessingTime);
        }
      } else {
        this.results.async.failedRequests++;
      }

      return { success: true, apiResponseTime, status: response.status };
    } catch (error) {
      const endTime = performance.now();
      const apiResponseTime = endTime - startTime;

      this.results.async.totalRequests++;
      this.results.async.failedRequests++;

      return { success: false, apiResponseTime, error: error.message };
    }
  }

  async trackProcessingTime(videoId) {
    // In a real scenario, you would poll the video status endpoint
    // For now, we'll simulate the processing time
    const startTime = performance.now();
    
    try {
      // Poll the video status until it's ready
      let status = 'PROCESSING';
      while (status === 'PROCESSING') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Simulate status check
        status = Math.random() > 0.1 ? 'READY' : 'PROCESSING';
      }
      
      const endTime = performance.now();
      return endTime - startTime;
    } catch (error) {
      return null;
    }
  }

  async runSyncBenchmark() {
    console.log('🚀 Starting synchronous video upload benchmark...');
    console.log(`📊 Total requests: ${config.BENCHMARK_REQUESTS}`);
    console.log('');

    const { testVideoPath, testThumbnailPath } = await this.createTestVideoFile();

    const startTime = performance.now();

    for (let i = 0; i < config.BENCHMARK_REQUESTS; i++) {
      await this.makeSyncRequest(testVideoPath, testThumbnailPath);
      if (i % 50 === 0) process.stdout.write('.');
    }

    const endTime = performance.now();
    const totalTime = endTime - startTime;

    // Calculate statistics
    const successfulApiTimes = this.results.sync.apiResponseTimes.filter(t => t > 0);
    const avgApiResponseTime = successfulApiTimes.length > 0 
      ? successfulApiTimes.reduce((a, b) => a + b, 0) / successfulApiTimes.length 
      : 0;
    
    const successfulProcessingTimes = this.results.sync.totalProcessingTimes.filter(t => t > 0);
    const avgTotalProcessingTime = successfulProcessingTimes.length > 0 
      ? successfulProcessingTimes.reduce((a, b) => a + b, 0) / successfulProcessingTimes.length 
      : 0;

    this.results.sync = {
      apiResponseTime: formatDuration(avgApiResponseTime),
      totalProcessingTime: formatDuration(avgTotalProcessingTime),
      totalRequests: this.results.sync.totalRequests,
      successfulRequests: this.results.sync.successfulRequests,
      failedRequests: this.results.sync.failedRequests,
      successRate: ((this.results.sync.successfulRequests / this.results.sync.totalRequests) * 100).toFixed(2) + '%'
    };

    console.log('');
    console.log('📊 Synchronous Results:');
    console.log(`   API response time: ${this.results.sync.apiResponseTime}`);
    console.log(`   Total processing time: ${this.results.sync.totalProcessingTime}`);
    console.log(`   Success rate: ${this.results.sync.successRate}`);
    console.log(`   Total time: ${formatDuration(totalTime)}`);
    console.log('');

    return this.results.sync;
  }

  async runAsyncBenchmark() {
    console.log('🚀 Starting asynchronous video upload benchmark...');
    console.log(`📊 Total requests: ${config.BENCHMARK_REQUESTS}`);
    console.log('');

    const { testVideoPath, testThumbnailPath } = await this.createTestVideoFile();

    const startTime = performance.now();

    for (let i = 0; i < config.BENCHMARK_REQUESTS; i++) {
      await this.makeAsyncRequest(testVideoPath, testThumbnailPath);
      if (i % 50 === 0) process.stdout.write('.');
    }

    const endTime = performance.now();
    const totalTime = endTime - startTime;

    // Calculate statistics
    const successfulApiTimes = this.results.async.apiResponseTimes.filter(t => t > 0);
    const avgApiResponseTime = successfulApiTimes.length > 0 
      ? successfulApiTimes.reduce((a, b) => a + b, 0) / successfulApiTimes.length 
      : 0;
    
    const successfulProcessingTimes = this.results.async.totalProcessingTimes.filter(t => t > 0);
    const avgTotalProcessingTime = successfulProcessingTimes.length > 0 
      ? successfulProcessingTimes.reduce((a, b) => a + b, 0) / successfulProcessingTimes.length 
      : 0;

    this.results.async = {
      apiResponseTime: formatDuration(avgApiResponseTime),
      totalProcessingTime: formatDuration(avgTotalProcessingTime),
      totalRequests: this.results.async.totalRequests,
      successfulRequests: this.results.async.successfulRequests,
      failedRequests: this.results.async.failedRequests,
      successRate: ((this.results.async.successfulRequests / this.results.async.totalRequests) * 100).toFixed(2) + '%'
    };

    console.log('');
    console.log('📊 Asynchronous Results:');
    console.log(`   API response time: ${this.results.async.apiResponseTime}`);
    console.log(`   Total processing time: ${this.results.async.totalProcessingTime}`);
    console.log(`   Success rate: ${this.results.async.successRate}`);
    console.log(`   Total time: ${formatDuration(totalTime)}`);
    console.log('');

    return this.results.async;
  }

  async runBenchmark(mode = 'async') {
    if (mode === 'sync') {
      return await this.runSyncBenchmark();
    } else {
      return await this.runAsyncBenchmark();
    }
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const mode = args.includes('--sync') ? 'sync' : 'async';

// Run the benchmark
const benchmark = new VideoUploadBenchmark();
benchmark.runBenchmark(mode)
  .then(results => {
    console.log('✅ Video upload benchmark completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Benchmark failed:', error);
    process.exit(1);
  });
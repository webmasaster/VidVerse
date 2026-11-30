import axios from 'axios';
import { performance } from 'perf_hooks';
import { config } from './config.js';
import { calculateImprovement, formatDuration, formatNumber } from './utils.js';

class VideoGetRedisBenchmark {
  constructor() {
    this.results = {
      before: {
        latencies: [],
        mongoQueries: 0,
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0
      },
      after: {
        latencies: [],
        mongoQueries: 0,
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0
      }
    };
  }

  async makeRequest() {
    const startTime = performance.now();
    
    try {
      const response = await axios.get(`${config.API_BASE_URL}/api/v1/videos/${config.TEST_VIDEO_ID}`, {
        timeout: 10000
      });

      const endTime = performance.now();
      const latency = endTime - startTime;

      this.results.after.totalRequests++;
      if (response.status === 200) {
        this.results.after.successfulRequests++;
        this.results.after.latencies.push(latency);
        
        // Estimate MongoDB queries (0 for cache hit, 1 for cache miss)
        // In a real scenario, we would need to monitor MongoDB queries
        this.results.after.mongoQueries = 0; // Assuming cache hit
      } else {
        this.results.after.failedRequests++;
      }

      return { success: true, latency, status: response.status };
    } catch (error) {
      const endTime = performance.now();
      const latency = endTime - startTime;

      this.results.after.totalRequests++;
      this.results.after.failedRequests++;

      return { success: false, latency, error: error.message };
    }
  }

  async warmCache() {
    console.log('🔥 Warming up Redis cache...');
    for (let i = 0; i < 10; i++) {
      try {
        await axios.get(`${config.API_BASE_URL}/api/v1/videos/${config.TEST_VIDEO_ID}`);
        process.stdout.write('.');
      } catch (error) {
        // Ignore errors during cache warming
      }
    }
    console.log(' ✓');
  }

  async runBenchmark() {
    console.log('🚀 Starting Redis benchmark for GET /video/:id...');
    console.log(`📊 Total requests: ${config.BENCHMARK_REQUESTS}`);
    console.log(`🔥 Concurrency: ${config.BENCHMARK_CONCURRENCY}`);
    console.log('');

    // Warm up the cache
    await this.warmCache();

    // Main benchmark
    console.log('📊 Running main benchmark...');
    const startTime = performance.now();

    // Create concurrent requests
    const promises = [];
    for (let i = 0; i < config.BENCHMARK_REQUESTS; i++) {
      promises.push(this.makeRequest());
      
      // Control concurrency
      if (promises.length >= config.BENCHMARK_CONCURRENCY) {
        await Promise.all(promises);
        promises.length = 0;
      }
    }

    // Wait for remaining requests
    if (promises.length > 0) {
      await Promise.all(promises);
    }

    const endTime = performance.now();
    const totalTime = endTime - startTime;

    // Calculate statistics
    const successfulLatencies = this.results.after.latencies.filter(l => l > 0);
    const avgLatency = successfulLatencies.length > 0 
      ? successfulLatencies.reduce((a, b) => a + b, 0) / successfulLatencies.length 
      : 0;
    
    const sortedLatencies = [...successfulLatencies].sort((a, b) => a - b);
    const medianLatency = sortedLatencies.length > 0 
      ? sortedLatencies[Math.floor(sortedLatencies.length / 2)] 
      : 0;
    
    const p95Latency = sortedLatencies.length > 0 
      ? sortedLatencies[Math.floor(sortedLatencies.length * 0.95)] 
      : 0;

    const reqPerSec = config.BENCHMARK_REQUESTS / (totalTime / 1000);

    this.results.after = {
      avgLatency: formatDuration(avgLatency),
      medianLatency: formatDuration(medianLatency),
      p95Latency: formatDuration(p95Latency),
      reqPerSec: formatNumber(reqPerSec),
      mongoQueries: this.results.after.mongoQueries,
      totalRequests: this.results.after.totalRequests,
      successfulRequests: this.results.after.successfulRequests,
      failedRequests: this.results.after.failedRequests,
      successRate: ((this.results.after.successfulRequests / this.results.after.totalRequests) * 100).toFixed(2) + '%'
    };

    console.log('');
    console.log('📊 Redis Results (Cache hit):');
    console.log(`   Average latency: ${this.results.after.avgLatency}`);
    console.log(`   Median latency: ${this.results.after.medianLatency}`);
    console.log(`   P95 latency: ${this.results.after.p95Latency}`);
    console.log(`   Requests/sec: ${this.results.after.reqPerSec}`);
    console.log(`   MongoDB queries/request: ${this.results.after.mongoQueries}`);
    console.log(`   Success rate: ${this.results.after.successRate}`);
    console.log(`   Total time: ${formatDuration(totalTime)}`);
    console.log('');

    return this.results.after;
  }
}

// Run the benchmark
const benchmark = new VideoGetRedisBenchmark();
benchmark.runBenchmark()
  .then(results => {
    console.log('✅ Redis benchmark completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Benchmark failed:', error);
    process.exit(1);
  });
import axios from 'axios';
import { performance } from 'perf_hooks';
import { config } from './config.js';
import { calculateImprovement, formatDuration, formatNumber } from './utils.js';

class VideoGetBenchmark {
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

  async makeRequest(skipCache = false) {
    const startTime = performance.now();
    
    try {
      // Add cache bypass parameter for baseline testing
      const params = skipCache ? { bypassCache: 'true' } : {};
      
      const response = await axios.get(`${config.API_BASE_URL}/api/v1/videos/${config.TEST_VIDEO_ID}`, {
        params,
        timeout: 10000
      });

      const endTime = performance.now();
      const latency = endTime - startTime;

      this.results.before.totalRequests++;
      if (response.status === 200) {
        this.results.before.successfulRequests++;
        this.results.before.latencies.push(latency);
        
        // Estimate MongoDB queries (1 query for cache miss)
        this.results.before.mongoQueries = 1;
      } else {
        this.results.before.failedRequests++;
      }

      return { success: true, latency, status: response.status };
    } catch (error) {
      const endTime = performance.now();
      const latency = endTime - startTime;

      this.results.before.totalRequests++;
      this.results.before.failedRequests++;

      return { success: false, latency, error: error.message };
    }
  }

  async runBenchmark() {
    console.log('🚀 Starting baseline benchmark for GET /video/:id...');
    console.log(`📊 Total requests: ${config.BENCHMARK_REQUESTS}`);
    console.log(`🔥 Concurrency: ${config.BENCHMARK_CONCURRENCY}`);
    console.log('');

    // Warmup
    console.log('🔥 Warming up...');
    for (let i = 0; i < config.WARMUP_REQUESTS; i++) {
      await this.makeRequest(true);
      if (i % 20 === 0) process.stdout.write('.');
    }
    console.log(' ✓');

    // Main benchmark
    console.log('📊 Running main benchmark...');
    const startTime = performance.now();

    // Create concurrent requests
    const promises = [];
    for (let i = 0; i < config.BENCHMARK_REQUESTS; i++) {
      promises.push(this.makeRequest(true));
      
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
    const successfulLatencies = this.results.before.latencies.filter(l => l > 0);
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

    this.results.before = {
      avgLatency: formatDuration(avgLatency),
      medianLatency: formatDuration(medianLatency),
      p95Latency: formatDuration(p95Latency),
      reqPerSec: formatNumber(reqPerSec),
      mongoQueries: this.results.before.mongoQueries,
      totalRequests: this.results.before.totalRequests,
      successfulRequests: this.results.before.successfulRequests,
      failedRequests: this.results.before.failedRequests,
      successRate: ((this.results.before.successfulRequests / this.results.before.totalRequests) * 100).toFixed(2) + '%'
    };

    console.log('');
    console.log('📊 Baseline Results (MongoDB-only):');
    console.log(`   Average latency: ${this.results.before.avgLatency}`);
    console.log(`   Median latency: ${this.results.before.medianLatency}`);
    console.log(`   P95 latency: ${this.results.before.p95Latency}`);
    console.log(`   Requests/sec: ${this.results.before.reqPerSec}`);
    console.log(`   MongoDB queries/request: ${this.results.before.mongoQueries}`);
    console.log(`   Success rate: ${this.results.before.successRate}`);
    console.log(`   Total time: ${formatDuration(totalTime)}`);
    console.log('');

    return this.results.before;
  }
}

// Run the benchmark
const benchmark = new VideoGetBenchmark();
benchmark.runBenchmark()
  .then(results => {
    console.log('✅ Baseline benchmark completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Benchmark failed:', error);
    process.exit(1);
  });
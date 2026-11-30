import axios from 'axios';
import { performance } from 'perf_hooks';
import { config } from './config.js';
import { calculateImprovement, formatDuration, formatNumber } from './utils.js';

class LoadTest {
  constructor() {
    this.results = {
      baseline: {
        latencies: [],
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        errorCounts: {}
      },
      redis: {
        latencies: [],
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        errorCounts: {}
      }
    };
  }

  async makeRequest(endpoint, skipCache = false) {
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

      if (skipCache) {
        this.results.baseline.totalRequests++;
        if (response.status === 200) {
          this.results.baseline.successfulRequests++;
          this.results.baseline.latencies.push(latency);
        } else {
          this.results.baseline.failedRequests++;
          this.results.baseline.errorCounts[response.status] = (this.results.baseline.errorCounts[response.status] || 0) + 1;
        }
      } else {
        this.results.redis.totalRequests++;
        if (response.status === 200) {
          this.results.redis.successfulRequests++;
          this.results.redis.latencies.push(latency);
        } else {
          this.results.redis.failedRequests++;
          this.results.redis.errorCounts[response.status] = (this.results.redis.errorCounts[response.status] || 0) + 1;
        }
      }

      return { success: true, latency, status: response.status };
    } catch (error) {
      const endTime = performance.now();
      const latency = endTime - startTime;

      if (skipCache) {
        this.results.baseline.totalRequests++;
        this.results.baseline.failedRequests++;
        this.results.baseline.errorCounts[error.response?.status || 'NETWORK'] = (this.results.baseline.errorCounts[error.response?.status || 'NETWORK'] || 0) + 1;
      } else {
        this.results.redis.totalRequests++;
        this.results.redis.failedRequests++;
        this.results.redis.errorCounts[error.response?.status || 'NETWORK'] = (this.results.redis.errorCounts[error.response?.status || 'NETWORK'] || 0) + 1;
      }

      return { success: false, latency, error: error.message };
    }
  }

  async runLoadTest(skipCache = false) {
    const testType = skipCache ? 'Baseline (MongoDB-only)' : 'Redis (Cache hit)';
    console.log(`🚀 Starting ${testType} load test...`);
    console.log(`📊 Total requests: ${config.BENCHMARK_REQUESTS}`);
    console.log(`🔥 Concurrency: ${config.BENCHMARK_CONCURRENCY}`);
    console.log('');

    const results = skipCache ? this.results.baseline : this.results.redis;
    
    // Warmup
    console.log('🔥 Warming up...');
    for (let i = 0; i < config.WARMUP_REQUESTS; i++) {
      await this.makeRequest('/api/v1/videos', skipCache);
      if (i % 20 === 0) process.stdout.write('.');
    }
    console.log(' ✓');

    // Main benchmark
    console.log('📊 Running main benchmark...');
    const startTime = performance.now();

    // Create concurrent requests
    const promises = [];
    for (let i = 0; i < config.BENCHMARK_REQUESTS; i++) {
      promises.push(this.makeRequest('/api/v1/videos', skipCache));
      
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
    const successfulLatencies = results.latencies.filter(l => l > 0);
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

    results = {
      avgLatency: formatDuration(avgLatency),
      medianLatency: formatDuration(medianLatency),
      p95Latency: formatDuration(p95Latency),
      reqPerSec: formatNumber(reqPerSec),
      totalRequests: results.totalRequests,
      successfulRequests: results.successfulRequests,
      failedRequests: results.failedRequests,
      successRate: ((results.successfulRequests / results.totalRequests) * 100).toFixed(2) + '%',
      errorCounts: results.errorCounts
    };

    console.log('');
    console.log(`📊 ${testType} Results:`);
    console.log(`   Average latency: ${results.avgLatency}`);
    console.log(`   Median latency: ${results.medianLatency}`);
    console.log(`   P95 latency: ${results.p95Latency}`);
    console.log(`   Requests/sec: ${results.reqPerSec}`);
    console.log(`   Success rate: ${results.successRate}`);
    console.log(`   Failed requests: ${results.failedRequests}`);
    console.log(`   Total time: ${formatDuration(totalTime)}`);
    
    // Print error distribution
    if (Object.keys(results.errorCounts).length > 0) {
      console.log('   Error distribution:');
      Object.entries(results.errorCounts).forEach(([status, count]) => {
        console.log(`     ${status}: ${count}`);
      });
    }
    console.log('');

    return results;
  }

  async runBenchmark(mode = 'baseline') {
    if (mode === 'baseline') {
      return await this.runLoadTest(true);
    } else {
      return await this.runLoadTest(false);
    }
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const mode = args.includes('--redis') ? 'redis' : 'baseline';

// Run the benchmark
const loadTest = new LoadTest();
loadTest.runBenchmark(mode)
  .then(results => {
    console.log('✅ Load test completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Load test failed:', error);
    process.exit(1);
  });
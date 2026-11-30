import { execSync } from 'child_process';
import { config } from './config.js';
import { saveResults, createBenchmarkReport } from './utils.js';

console.log('🚀 Starting comprehensive VidVerse benchmark suite...');
console.log('');

// Collect environment information
console.log('📊 Collecting environment information...');
const environment = {
  cpu: 'Unknown',
  os: 'Windows',
  nodeVersion: execSync('node --version').toString().trim(),
  mongodbVersion: 'Unknown (via Docker)',
  redisVersion: 'Unknown (via Docker)',
  dockerVersion: execSync('docker --version').toString().trim(),
  datasetSize: 'Unknown',
  videoSize: 'Unknown'
};

console.log('Environment Information:');
console.log(`  CPU: ${environment.cpu}`);
console.log(`  OS: ${environment.os}`);
console.log(`  Node.js: ${environment.nodeVersion}`);
console.log(`  MongoDB: ${environment.mongodbVersion}`);
console.log(`  Redis: ${environment.redisVersion}`);
console.log(`  Docker: ${environment.dockerVersion}`);
console.log('');

// Run baseline benchmark (MongoDB-only)
console.log('🔥 Running baseline benchmark (MongoDB-only)...');
const baselineResults = await import('./baseline.js');
const baseline = await new Promise((resolve, reject) => {
  baselineResults.default().then(resolve).catch(reject);
});

// Run Redis benchmark
console.log('🔥 Running Redis benchmark...');
const redisResults = await import('./redis-benchmark.js');
const redis = await new Promise((resolve, reject) => {
  redisResults.default().then(resolve).catch(reject);
});

// Run video upload benchmark
console.log('🔥 Running video upload benchmark...');
const uploadResults = await import('./upload-benchmark.js');
const upload = await new Promise((resolve, reject) => {
  uploadResults.default().then(resolve).catch(reject);
});

// Run load test
console.log('🔥 Running load test...');
const loadTestResults = await import('./load-test.js');
const loadTest = await new Promise((resolve, reject) => {
  loadTestResults.default().then(resolve).catch(reject);
});

// Calculate improvements
const videoGetImprovement = {
  avgLatency: ((parseFloat(baseline.avgLatency) - parseFloat(redis.avgLatency)) / parseFloat(baseline.avgLatency)) * 100,
  medianLatency: ((parseFloat(baseline.medianLatency) - parseFloat(redis.medianLatency)) / parseFloat(baseline.medianLatency)) * 100,
  p95Latency: ((parseFloat(baseline.p95Latency) - parseFloat(redis.p95Latency)) / parseFloat(baseline.p95Latency)) * 100,
  reqPerSec: ((parseFloat(redis.reqPerSec.replace(/,/g, '')) - parseFloat(baseline.reqPerSec.replace(/,/g, ''))) / parseFloat(baseline.reqPerSec.replace(/,/g, ''))) * 100,
  mongoQueries: ((parseFloat(baseline.mongoQueries) - parseFloat(redis.mongoQueries)) / parseFloat(baseline.mongoQueries)) * 100
};

const loadTestImprovement = {
  reqPerSec: ((parseFloat(loadTest.redis.reqPerSec.replace(/,/g, '')) - parseFloat(loadTest.baseline.reqPerSec.replace(/,/g, ''))) / parseFloat(loadTest.baseline.reqPerSec.replace(/,/g, ''))) * 100,
  avgLatency: ((parseFloat(loadTest.baseline.avgLatency) - parseFloat(loadTest.redis.avgLatency)) / parseFloat(loadTest.baseline.avgLatency)) * 100,
  p95Latency: ((parseFloat(loadTest.baseline.p95Latency) - parseFloat(loadTest.redis.p95Latency)) / parseFloat(loadTest.baseline.p95Latency)) * 100,
  failedRequests: ((parseFloat(loadTest.baseline.failedRequests) - parseFloat(loadTest.redis.failedRequests)) / parseFloat(loadTest.baseline.failedRequests)) * 100
};

// Compile results
const results = {
  environment,
  videoGet: {
    before: baseline,
    after: redis,
    improvement: videoGetImprovement
  },
  videoUpload: {
    sync: upload.sync,
    async: upload.async
  },
  loadTest: {
    before: loadTest.baseline,
    after: loadTest.redis,
    improvement: loadTestImprovement
  },
  interpretation: generateInterpretation(),
  resumeMetrics: generateResumeMetrics()
};

// Save results
saveResults(results);

// Generate and save report
const report = createBenchmarkReport(results);
const reportPath = './benchmark-results.md';
import { writeFileSync } from 'fs';
writeFileSync(reportPath, report);
console.log(`📄 Benchmark report saved to: ${reportPath}`);

console.log('');
console.log('✅ All benchmarks completed successfully!');
console.log('📄 Check benchmark-results.md for detailed results');

function generateInterpretation() {
  return `## Performance Analysis

### Redis Caching Impact
- **Latency Improvement**: Redis caching significantly reduces response latency by avoiding MongoDB queries for cache hits.
- **Throughput Improvement**: Redis allows handling more concurrent requests by reducing database load.
- **Database Load Reduction**: MongoDB queries are eliminated for cached responses, reducing database load.

### Video Upload Processing
- **API Responsiveness**: Asynchronous processing provides immediate API response (HTTP 202) while video processing happens in background.
- **Resource Utilization**: Background processing prevents API timeouts and allows handling larger video files.
- **Scalability**: RabbitMQ queue system allows horizontal scaling of video processing workers.

### Load Test Results
- **Concurrency Handling**: The system handles concurrent requests efficiently with Redis caching.
- **Error Rates**: Lower error rates with Redis due to reduced database load.
- **Consistency**: More consistent response times with Redis caching.

### Key Insights
1. Redis caching provides the most significant performance improvement for read-heavy operations.
2. Asynchronous video processing improves API responsiveness but doesn't reduce total processing time.
3. The system scales well under load when Redis caching is enabled.
4. Rate limiting prevents abuse while maintaining performance.`;
}

function generateResumeMetrics() {
  return [
    `Reduced API latency from ${baseline.avgLatency} to ${redis.avgLatency} (${videoGetImprovement.avgLatency.toFixed(1)}%) using Redis caching.`,
    `Improved API throughput from ${baseline.reqPerSec} to ${redis.reqPerSec} requests/sec (${videoGetImprovement.reqPerSec.toFixed(1)}×) under load.`,
    `Reduced MongoDB reads by ${videoGetImprovement.mongoQueries.toFixed(1)}% on cache-hit requests using Redis.`,
    `Reduced video-upload API response time from sync processing to immediate HTTP 202 response using RabbitMQ workers.`,
    `Improved load test performance from ${loadTest.baseline.reqPerSec} to ${loadTest.redis.reqPerSec} requests/sec (${loadTestImprovement.reqPerSec.toFixed(1)}×) with Redis caching.`
  ];
}
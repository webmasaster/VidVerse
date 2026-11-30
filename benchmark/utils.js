import { createHash } from 'crypto';
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

export function generateTestId() {
  return createHash('md5').update(Date.now().toString()).digest('hex').substring(0, 24);
}

export function saveResults(results) {
  const resultsPath = join(process.cwd(), 'benchmark-results.json');
  writeFileSync(resultsPath, JSON.stringify(results, null, 2));
  console.log(`Results saved to: ${resultsPath}`);
}

export function loadResults() {
  const resultsPath = join(process.cwd(), 'benchmark-results.json');
  if (existsSync(resultsPath)) {
    return JSON.parse(readFileSync(resultsPath, 'utf8'));
  }
  return null;
}

export function calculateImprovement(before, after) {
  if (before === 0) return 0;
  return ((after - before) / before) * 100;
}

export function formatDuration(ms) {
  if (ms < 1000) {
    return `${ms.toFixed(2)}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatNumber(num) {
  return num.toLocaleString();
}

export async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function createTestDataDirectory() {
  const testDataDir = join(process.cwd(), 'test-data');
  if (!existsSync(testDataDir)) {
    mkdirSync(testDataDir);
  }
  return testDataDir;
}

export function generateTestVideoData() {
  return {
    title: `Benchmark Test Video ${Date.now()}`,
    description: `This is a test video created at ${new Date().toISOString()}`,
    isPublished: true,
    duration: Math.floor(Math.random() * 300) + 30, // 30-330 seconds
    views: Math.floor(Math.random() * 10000) + 100,
    likes: Math.floor(Math.random() * 1000) + 10,
    comments: Math.floor(Math.random() * 100) + 5
  };
}

export function createBenchmarkReport(results) {
  const report = `# VidVerse Performance Benchmark

## Environment
- **CPU**: ${results.cpu || 'Unknown'}
- **RAM**: ${results.ram || 'Unknown'}
- **OS**: ${results.os || 'Unknown'}
- **Node.js version**: ${results.nodeVersion || 'Unknown'}
- **MongoDB version**: ${results.mongodbVersion || 'Unknown'}
- **Redis version**: ${results.redisVersion || 'Unknown'}
- **Docker version**: ${results.dockerVersion || 'Unknown'}
- **Dataset size**: ${results.datasetSize || 'Unknown'}
- **Video size used for upload benchmark**: ${results.videoSize || 'Unknown'}

## 1. GET /video/:id

| Metric | Before | After | Improvement |
|---|---:|---:|---:|
| Average latency | ${results.videoGet?.before?.avgLatency || 'N/A'} | ${results.videoGet?.after?.avgLatency || 'N/A'} | ${results.videoGet?.improvement?.avgLatency || 'N/A'}% |
| Median latency | ${results.videoGet?.before?.medianLatency || 'N/A'} | ${results.videoGet?.after?.medianLatency || 'N/A'} | ${results.videoGet?.improvement?.medianLatency || 'N/A'}% |
| P95 latency | ${results.videoGet?.before?.p95Latency || 'N/A'} | ${results.videoGet?.after?.p95Latency || 'N/A'} | ${results.videoGet?.improvement?.p95Latency || 'N/A'}% |
| Requests/sec | ${results.videoGet?.before?.reqPerSec || 'N/A'} | ${results.videoGet?.after?.reqPerSec || 'N/A'} | ${results.videoGet?.improvement?.reqPerSec || 'N/A'}% |
| MongoDB queries/request | ${results.videoGet?.before?.mongoQueries || 'N/A'} | ${results.videoGet?.after?.mongoQueries || 'N/A'} | ${results.videoGet?.improvement?.mongoQueries || 'N/A'}% |

## 2. Video Upload

| Metric | Synchronous | Asynchronous |
|---|---:|---:|
| API response time | ${results.videoUpload?.sync?.apiResponseTime || 'N/A'} | ${results.videoUpload?.async?.apiResponseTime || 'N/A'} | - |
| Complete processing time | ${results.videoUpload?.sync?.totalProcessingTime || 'N/A'} | ${results.videoUpload?.async?.totalProcessingTime || 'N/A'} | - |

## 3. Load Test

| Metric | Before | After | Improvement |
|---|---:|---:|---:|
| Requests/sec | ${results.loadTest?.before?.reqPerSec || 'N/A'} | ${results.loadTest?.after?.reqPerSec || 'N/A'} | ${results.loadTest?.improvement?.reqPerSec || 'N/A'}% |
| Average latency | ${results.loadTest?.before?.avgLatency || 'N/A'} | ${results.loadTest?.after?.avgLatency || 'N/A'} | ${results.loadTest?.improvement?.avgLatency || 'N/A'}% |
| P95 latency | ${results.loadTest?.before?.p95Latency || 'N/A'} | ${results.loadTest?.after?.p95Latency || 'N/A'} | ${results.loadTest?.improvement?.p95Latency || 'N/A'}% |
| Failed requests | ${results.loadTest?.before?.failedRequests || 'N/A'} | ${results.loadTest?.after?.failedRequests || 'N/A'} | ${results.loadTest?.improvement?.failedRequests || 'N/A'}% |

## 4. Interpretation

${results.interpretation || 'No interpretation provided.'}

## 5. Resume Metrics

${results.resumeMetrics ? results.resumeMetrics.map(metric => `- ${metric}`).join('\n') : 'No resume metrics provided.'}

## 6. Benchmark Commands

### Environment Information
\`\`\`bash
# System information
uname -a
lscpu
free -h
node --version
mongod --version
redis-cli --version
docker --version
\`\`\`

### Redis Benchmark
\`\`\`bash
# Baseline (without Redis cache)
cd benchmark && node baseline.js

# With Redis cache
cd benchmark && node redis-benchmark.js
\`\`\`

### Video Upload Benchmark
\`\`\`bash
# Synchronous baseline
cd benchmark && node upload-benchmark.js --sync

# Asynchronous current
cd benchmark && node upload-benchmark.js --async
\`\`\`

### Load Test
\`\`\`bash
# Without Redis cache
cd benchmark && node load-test.js --baseline

# With Redis cache
cd benchmark && node load-test.js --redis
\`\`\`

### Complete Benchmark Suite
\`\`\`bash
# Run all benchmarks
cd benchmark && npm test
\`\`\`
`;

  return report;
}
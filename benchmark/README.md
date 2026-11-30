# VidVerse Performance Benchmark Suite

This comprehensive benchmark suite measures the performance of the VidVerse backend with and without Redis caching, providing reproducible metrics for resume-worthy performance improvements.

## 🚀 Quick Start

### Prerequisites

1. **Start the VidVerse backend**:
   ```bash
   cd /path/to/BackendProject
   docker-compose up -d
   ```

2. **Ensure services are running**:
   - API server on port 8000
   - Redis on port 6379
   - RabbitMQ on port 5672
   - MongoDB on port 27017

3. **Install benchmark dependencies**:
   ```bash
   cd benchmark
   npm install
   ```

### Running Benchmarks

#### 1. Complete Benchmark Suite
```bash
# Run all benchmarks and generate comprehensive report
cd benchmark && npm test
```

#### 2. Individual Benchmarks

**Baseline (MongoDB-only) Benchmark**:
```bash
# Test GET /video/:id without Redis cache
cd benchmark && node baseline.js
```

**Redis Benchmark**:
```bash
# Test GET /video/:id with Redis cache
cd benchmark && node redis-benchmark.js
```

**Video Upload Benchmark**:
```bash
# Synchronous processing (baseline)
cd benchmark && node upload-benchmark.js --sync

# Asynchronous processing (current)
cd benchmark && node upload-benchmark.js --async
```

**Load Test**:
```bash
# Without Redis cache
cd benchmark && node load-test.js --baseline

# With Redis cache
cd benchmark && node load-test.js --redis
```

## 📊 Benchmark Metrics

### 1. GET /video/:id Performance

| Metric | Description |
|--------|-------------|
| Average latency | Mean response time across all requests |
| Median latency | 50th percentile response time |
| P95 latency | 95th percentile response time |
| Requests/sec | Throughput under load |
| MongoDB queries/request | Database operations per request |

### 2. Video Upload Performance

| Metric | Description |
|--------|-------------|
| API response time | Time from request to HTTP response |
| Complete processing time | Total time for video processing to complete |

### 3. Load Test Performance

| Metric | Description |
|--------|-------------|
| Requests/sec | Throughput under concurrent load |
| Average latency | Mean response time under load |
| P95 latency | 95th percentile response time under load |
| Failed requests | Number of unsuccessful requests |

## 🔧 Configuration

Edit `config.js` to customize benchmark parameters:

```javascript
export const config = {
  API_BASE_URL: 'http://localhost:8000',
  BENCHMARK_REQUESTS: 1000,      // Total requests per test
  BENCHMARK_CONCURRENCY: 50,    // Concurrent requests
  WARMUP_REQUESTS: 100,          // Warmup requests
  TEST_VIDEO_ID: '67b8f1e8c1234567890abcdef',
  // ... other configuration
};
```

## 📈 Expected Results

### Redis Caching Impact

**Before (MongoDB-only)**:
- Higher latency due to database queries
- Lower throughput due to database bottlenecks
- Higher database load

**After (Redis cache)**:
- Lower latency due to cache hits
- Higher throughput due to reduced database load
- Lower database load

### Video Upload Processing

**Synchronous**:
- Higher API response time (waits for processing)
- Total processing time = API response time

**Asynchronous**:
- Lower API response time (immediate HTTP 202)
- Total processing time handled by background workers

## 📄 Output Files

### benchmark-results.json
Raw benchmark data in JSON format:
```json
{
  "environment": { ... },
  "videoGet": { ... },
  "videoUpload": { ... },
  "loadTest": { ... }
}
```

### benchmark-results.md
Comprehensive markdown report with:
- Environment information
- Performance metrics
- Improvement percentages
- Interpretation
- Resume-ready metrics

## 🔍 Troubleshooting

### Common Issues

1. **Connection refused**:
   - Ensure VidVerse backend is running
   - Check API_BASE_URL in config.js

2. **Redis connection errors**:
   - Ensure Redis is running
   - Check REDIS_URL in config.js

3. **MongoDB connection errors**:
   - Ensure MongoDB is running
   - Check MONGODB_URI in config.js

4. **High error rates**:
   - Reduce BENCHMARK_CONCURRENCY
   - Increase request timeout
   - Check server logs

### Performance Tips

1. **Warm-up**: Always run warmup requests before main benchmark
2. **Consistency**: Use same environment for before/after tests
3. **Repetition**: Run multiple times for statistical significance
4. **Monitoring**: Monitor system resources during tests

## 🎯 Resume Metrics

The benchmark generates resume-ready metrics like:

- "Reduced API latency from 150ms to 25ms (83.3%) using Redis caching."
- "Improved API throughput from 120 to 850 requests/sec (7.1×) under 50 concurrent requests."
- "Reduced MongoDB reads by 90% on cache-hit requests using Redis."

## 📚 Architecture Understanding

### Current Request Flow for GET /video/:id

1. **Request hits Express.js route** with rate limiting
2. **Controller `getVideoById`** is called
3. **Redis cache lookup** using key `video:${videoId}`
4. **Cache hit**: Return cached video data immediately
5. **Cache miss**: 
   - Query MongoDB using `Video.findById(videoId).populate("owner", "name email").lean()`
   - Store result in Redis with 300-second TTL
   - Return video data

### Current Video Upload Flow

1. **Request hits Express.js route** with rate limiting
2. **Controller `publishAVideo`** receives video files via multer
3. **Create video document** in MongoDB with status "PROCESSING"
4. **Publish job to RabbitMQ** queue "video.processing"
5. **Return HTTP 202** immediately with video ID and processing status
6. **Video Worker** processes asynchronously:
   - Get video duration using FFmpeg
   - Upload thumbnail to Cloudinary
   - Upload video to Cloudinary
   - Update MongoDB with processed video data
   - Set status to "READY"

## 🛠️ Development

### Adding New Benchmarks

1. Create new benchmark file in `benchmark/` directory
2. Follow the existing pattern for metrics collection
3. Update `test.js` to include new benchmark
4. Update `README.md` with new benchmark documentation

### Customizing Tests

- Modify `config.js` for different test parameters
- Update test data in `utils.js`
- Add new metrics to benchmark classes

## 📝 License

This benchmark suite is part of the VidVerse project and follows the same license terms.
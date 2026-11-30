import axios from 'axios';
import { config } from './config.js';

console.log('🔍 Testing benchmark setup...');

// Test API connectivity
async function testApiConnection() {
  try {
    console.log('📡 Testing API connection...');
    const response = await axios.get(`${config.API_BASE_URL}/api/v1/health`, {
      timeout: 5000
    });
    console.log('✅ API connection successful');
    return true;
  } catch (error) {
    console.error('❌ API connection failed:', error.message);
    return false;
  }
}

// Test Redis connectivity
async function testRedisConnection() {
  try {
    console.log('🔥 Testing Redis connection...');
    const { createClient } = await import('redis');
    const redisClient = createClient({
      url: config.REDIS_URL
    });
    
    await redisClient.connect();
    await redisClient.ping();
    await redisClient.quit();
    
    console.log('✅ Redis connection successful');
    return true;
  } catch (error) {
    console.error('❌ Redis connection failed:', error.message);
    return false;
  }
}

// Test MongoDB connectivity
async function testMongoConnection() {
  try {
    console.log('🗄️ Testing MongoDB connection...');
    { MongoClient } = await import('mongodb');
    const client = new MongoClient(config.MONGODB_URI);
    
    await client.connect();
    await client.db().admin().ping();
    await client.close();
    
    console.log('✅ MongoDB connection successful');
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    return false;
  }
}

// Run all tests
async function runTests() {
  console.log('🚀 Starting benchmark setup tests...\n');
  
  const apiOk = await testApiConnection();
  const redisOk = await testRedisConnection();
  const mongoOk = await testMongoConnection();
  
  console.log('\n📊 Test Results:');
  console.log(`   API: ${apiOk ? '✅' : '❌'}`);
  console.log(`   Redis: ${redisOk ? '✅' : '❌'}`);
  console.log(`   MongoDB: ${mongoOk ? '✅' : '❌'}`);
  
  if (apiOk && redisOk && mongoOk) {
    console.log('\n🎉 All tests passed! Benchmark suite is ready.');
    process.exit(0);
  } else {
    console.log('\n❌ Some tests failed. Please check your setup.');
    process.exit(1);
  }
}

runTests();
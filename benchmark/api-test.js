import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

async function testApi() {
  try {
    console.log('🔍 Testing API endpoints...');
    
    // Test healthcheck
    console.log('📡 Testing healthcheck...');
    const healthResponse = await axios.get(`${API_BASE_URL}/api/v1/healthcheck`);
    console.log('✅ Healthcheck:', healthResponse.data);
    
    // Test videos list (will fail with auth, but we can see the error)
    console.log('📡 Testing videos list...');
    try {
      const videosResponse = await axios.get(`${API_BASE_URL}/api/v1/videos`);
      console.log('✅ Videos list:', videosResponse.data);
    } catch (error) {
      console.log('❌ Videos list failed (expected - requires auth):', error.response?.data?.message);
    }
    
    // Test specific video (will fail with auth, but we can see the error)
    console.log('📡 Testing specific video...');
    try {
      const videoResponse = await axios.get(`${API_BASE_URL}/api/v1/videos/67b8f1e8c1234567890abcdef`);
      console.log('✅ Video:', videoResponse.data);
    } catch (error) {
      console.log('❌ Video failed (expected - requires auth):', error.response?.data?.message);
    }
    
    console.log('\n🎉 API test completed!');
    
  } catch (error) {
    console.error('❌ API test failed:', error.message);
  }
}

testApi();
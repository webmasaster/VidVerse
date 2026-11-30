import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

async function simpleTest() {
  try {
    console.log('🔍 Running simple API test...');
    
    // Test healthcheck
    console.log('📡 Testing healthcheck...');
    const healthResponse = await axios.get(`${API_BASE_URL}/api/v1/healthcheck`);
    console.log('✅ Healthcheck:', healthResponse.data);
    
    // Test with a bypass parameter (this won't work but will show us the error)
    console.log('📡 Testing video endpoint with bypass...');
    try {
      const videoResponse = await axios.get(`${API_BASE_URL}/api/v1/videos/test-video-123`, {
        params: { bypassCache: 'true' }
      });
      console.log('✅ Video endpoint:', videoResponse.data);
    } catch (error) {
      console.log('❌ Video endpoint failed:', error.response?.data?.message);
    }
    
    console.log('\n🎉 Simple test completed!');
    
  } catch (error) {
    console.error('❌ Simple test failed:', error.message);
  }
}

simpleTest();
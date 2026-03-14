const axios = require('axios');

const BASE_URL = 'http://localhost/api';

async function testHealth() {
  try {
    const response = await axios.get(`${BASE_URL}/health`);
    console.log('Health Check Response:', JSON.stringify(response.data, null, 2));
  } catch (error) {
    if (error.response) {
      console.error('Health Check Failed:', error.response.status, error.response.data);
    } else {
      console.error('Health Check Error:', error.message);
    }
  }
}

testHealth();

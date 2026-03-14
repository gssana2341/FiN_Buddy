const axios = require('axios');

const BASE_URL = 'http://localhost/api';
const testUser = {
  email: `test_${Date.now()}@example.com`,
  password: 'password123'
};

let token = '';

async function runTests() {
  try {
    console.log('--- Testing Registration ---');
    const regRes = await axios.post(`${BASE_URL}/auth/register`, testUser);
    console.log('Registration Success:', regRes.data.message);
    token = regRes.data.token;

    console.log('\n--- Testing Login ---');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, testUser);
    console.log('Login Success:', loginRes.data.message);

    console.log('\n--- Testing Get Me ---');
    const meRes = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Me Response:', JSON.stringify(meRes.data.user, null, 2));

  } catch (error) {
    if (error.response) {
      console.error('Test Failed:', error.response.status, error.response.data);
    } else {
      console.error('Test Error:', error.message);
    }
  }
}

runTests();

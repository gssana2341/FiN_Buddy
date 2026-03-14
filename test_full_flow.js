const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost/api';
const testUser = {
  email: `tester_${Date.now()}@example.com`,
  password: 'password123'
};

async function testUpload() {
  try {
    // 1. Register & Login to get token
    console.log('--- Registering ---');
    const regRes = await axios.post(`${BASE_URL}/auth/register`, testUser);
    const token = regRes.data.token;

    // 2. Create a dummy file to upload
    const filePath = path.join(__dirname, 'test_receipt.txt');
    fs.writeFileSync(filePath, 'This is a test receipt file content');

    // 3. Upload
    console.log('\n--- Uploading Receipt ---');
    const form = new FormData();
    form.append('receipt', fs.createReadStream(filePath), {
      filename: 'test_receipt.png', // Lie about extension to pass validation for now if needed, or use real image
      contentType: 'image/png'
    });

    const uploadRes = await axios.post(`${BASE_URL}/receipts/upload`, form, {
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${token}`
      }
    });
    console.log('Upload Response:', JSON.stringify(uploadRes.data, null, 2));
    const receiptId = uploadRes.data.receipt.id;

    // 4. Wait and check status
    console.log('\n--- Waiting for processing (checking status) ---');
    for (let i = 0; i < 5; i++) {
      await new Promise(resolve => setTimeout(resolve, 2000));
      const statusRes = await axios.get(`${BASE_URL}/receipts/${receiptId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`Attempt ${i+1}: Status = ${statusRes.data.receipt.status}`);
      if (statusRes.data.receipt.status === 'done' || statusRes.data.receipt.status === 'failed') {
        if (statusRes.data.receipt.error_message) {
          console.log('Error Message:', statusRes.data.receipt.error_message);
        }
        break;
      }
    }

    // Cleanup
    fs.unlinkSync(filePath);

  } catch (error) {
    if (error.response) {
      console.error('Test Failed:', error.response.status, error.response.data);
    } else {
      console.error('Test Error:', error.message);
    }
  }
}

testUpload();

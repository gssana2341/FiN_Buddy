const Minio = require('minio');
const logger = require('../utils/logger');

class StorageService {
  constructor() {
    const url = new URL(process.env.STORAGE_ENDPOINT);
    this.client = new Minio.Client({
      endPoint: url.hostname,
      port: parseInt(url.port) || (url.protocol === 'https:' ? 443 : 80),
      useSSL: url.protocol === 'https:',
      accessKey: process.env.STORAGE_ACCESS_KEY,
      secretKey: process.env.STORAGE_SECRET_KEY,
    });

    this.bucketName = process.env.STORAGE_BUCKET || 'receipts';
  }

  /**
   * Generate a temporary signed URL for viewing the file
   * @param {string} objectName - Name of the file in storage
   * @param {number} expiry - Expiry time in seconds (default 5 mins)
   */
  async getPresignedUrl(objectName, expiry = 300) {
    try {
      return await this.client.presignedGetObject(this.bucketName, objectName, expiry);
    } catch (error) {
      logger.error(`Error generating presigned URL for ${objectName}:`, error.message);
      throw new Error('Failed to generate preview URL');
    }
  }

  /**
   * Get file content as a Buffer
   * @param {string} objectName - Name of the file in storage
   * @returns {Promise<Buffer>}
   */
  async getObject(objectName) {
    try {
      const stream = await this.client.getObject(this.bucketName, objectName);
      return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', (err) => reject(err));
      });
    } catch (error) {
      logger.error(`Error reading object ${objectName}:`, error.message);
      throw new Error('Failed to read file from storage');
    }
  }
}

module.exports = new StorageService();

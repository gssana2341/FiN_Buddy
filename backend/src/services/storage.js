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
    this.initBucket();
  }

  /**
   * Ensure bucket exists on startup
   */
  async initBucket() {
    try {
      const exists = await this.client.bucketExists(this.bucketName);
      if (!exists) {
        await this.client.makeBucket(this.bucketName, process.env.STORAGE_REGION || 'us-east-1');
        logger.info(`Bucket "${this.bucketName}" created successfully.`);
      }
    } catch (error) {
      logger.error('Error initializing MinIO bucket:', error);
    }
  }

  /**
   * Upload a file to storage
   * @param {string} objectName - Name of the file in storage
   * @param {Buffer|Stream} data - File data
   * @param {Object} metadata - Optional metadata
   */
  async uploadFile(objectName, data, metadata = {}) {
    try {
      const info = await this.client.putObject(this.bucketName, objectName, data, metadata);
      logger.info(`File uploaded successfully: ${objectName}`);
      return info;
    } catch (error) {
      logger.error(`Error uploading file ${objectName}:`, error);
      throw new Error('Storage upload failed');
    }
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
      logger.error(`Error generating presigned URL for ${objectName}:`, error);
      throw new Error('Failed to generate preview URL');
    }
  }

  /**
   * Delete a file from storage
   * @param {string} objectName
   */
  async deleteFile(objectName) {
    try {
      await this.client.removeObject(this.bucketName, objectName);
      logger.info(`File deleted: ${objectName}`);
    } catch (error) {
      logger.error(`Error deleting file ${objectName}:`, error);
      throw new Error('Storage deletion failed');
    }
  }
}

module.exports = new StorageService();

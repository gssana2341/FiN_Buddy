const { Queue } = require('bullmq');
const logger = require('./logger');

const REDIS_HOST = process.env.REDIS_HOST;
const REDIS_PORT = process.env.REDIS_PORT;

/**
 * Configure Redis connection for BullMQ
 */
const connection = {
  host: REDIS_HOST,
  port: REDIS_PORT,
};

/**
 * Initialize receipt processing queue
 */
const ocrQueue = new Queue('ocr-queue', { connection });

/**
 * Add a job to the queue
 * @param {string} receiptId - ID of the receipt in the database
 * @param {string} filePath - Path to the file in storage
 * @returns {Promise<Job>} - The added job
 */
const addOcrJob = async (receiptId, filePath) => {
  try {
    const job = await ocrQueue.add('process-ocr', { receiptId, filePath }, {
      attempts: 3, // Retry up to 3 times on failure
      backoff: {
        type: 'exponential',
        delay: 5000, // Wait 5s before first retry
      },
      removeOnComplete: true, // Clean up successful jobs
      removeOnFail: false, // Keep failed jobs for investigation
    });
    
    logger.info(`OCR job added for receipt ${receiptId}: ${job.id}`);
    return job;
  } catch (error) {
    logger.error(`Error adding OCR job for receipt ${receiptId}:`, error.message);
    throw new Error('Failed to queue OCR job');
  }
};

module.exports = {
  ocrQueue,
  addOcrJob,
};

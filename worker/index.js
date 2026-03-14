require('dotenv').config();
const { Worker } = require('bullmq');
const { processReceipt } = require('./src/processor');
const logger = require('./src/utils/logger');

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
 * Initialize BullMQ worker
 */
const worker = new Worker('ocr-queue', async (job) => {
  try {
    logger.info(`Processing job ${job.id} for receipt ${job.data.receiptId}`);
    return await processReceipt(job);
  } catch (error) {
    logger.error(`Job ${job.id} failed:`, error.message);
    throw error;
  }
}, { 
  connection,
  concurrency: 2, // Allow 2 concurrent OCR tasks
  limiter: {
    max: 5, // Process max 5 jobs
    duration: 60000, // per minute (to avoid hitting OpenAI rate limits)
  },
});

/**
 * Handle worker events
 */
worker.on('completed', (job) => {
  logger.info(`Job ${job.id} has completed successfully.`);
});

worker.on('failed', (job, err) => {
  logger.error(`Job ${job.id} has failed with ${err.message}`);
});

/**
 * Start worker and handle shutdown
 */
logger.info('Fin Buddy AI Worker started and waiting for jobs...');

process.on('SIGINT', async () => {
  logger.info('Gracefully shutting down worker...');
  await worker.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Gracefully shutting down worker...');
  await worker.close();
  process.exit(0);
});

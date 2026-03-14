const express = require('express');
const router = express.Router();
const db = require('../utils/db');
const Redis = require('ioredis');
const logger = require('../utils/logger');

// Redis connection
const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
});

/**
 * Health check endpoint for load balancers
 */
router.get('/', async (req, res) => {
  try {
    const dbStatus = await db.query('SELECT 1').then(() => 'ok').catch((err) => {
      logger.error('Health check DB error:', err.message);
      return 'degraded';
    });

    const redisStatus = await redis.ping().then(() => 'ok').catch((err) => {
      logger.error('Health check Redis error:', err.message);
      return 'degraded';
    });

    const status = dbStatus === 'ok' && redisStatus === 'ok' ? 'ok' : 'degraded';

    res.status(status === 'ok' ? 200 : 503).json({
      status,
      services: {
        database: dbStatus,
        redis: redisStatus,
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Health check unexpected error:', error.message);
    res.status(503).json({
      status: 'error',
      message: 'Unexpected health check failure',
    });
  }
});

module.exports = router;

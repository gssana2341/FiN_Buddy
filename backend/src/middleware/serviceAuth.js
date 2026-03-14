const logger = require('../utils/logger');

const SERVICE_API_KEY = process.env.SERVICE_API_KEY;

/**
 * Middleware to protect internal service routes using an API Key
 */
const serviceAuthMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  if (!SERVICE_API_KEY) {
    logger.error('SERVICE_API_KEY is not defined in environment variables');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  if (!apiKey || apiKey !== SERVICE_API_KEY) {
    logger.warn(`Unauthorized service access attempt from IP: ${req.ip}`);
    return res.status(401).json({ error: 'Unauthorized service access' });
  }

  next();
};

module.exports = serviceAuthMiddleware;

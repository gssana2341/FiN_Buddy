require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const logger = require('./src/utils/logger');
const { standardLimiter } = require('./src/middleware/rateLimiter');
const healthRoute = require('./src/routes/health');
const authRoute = require('./src/routes/auth');
const receiptsRoute = require('./src/routes/receipts');

// Express app initialization
const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy for rate limiter (behind Nginx)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS || '*', // Configurable allowed origins
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Request body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use(standardLimiter);

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info({
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user ? req.user.userId : 'anonymous',
    }, 'request processed');
  });
  next();
});

// Routes
app.use('/health', healthRoute);
app.use('/auth', authRoute);
app.use('/receipts', receiptsRoute);

// Global error handler
app.use((err, req, res, next) => {
  logger.error({
    err: err.message,
    stack: err.stack,
    method: req.method,
    path: req.path,
  }, 'unhandled error');

  const status = err.status || 500;
  const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
  
  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
});

// Root route
app.get('/', (req, res) => {
  res.json({
    name: 'Fin Buddy API',
    version: '1.0.0',
    status: 'running',
  });
});

// Start the server
app.listen(PORT, () => {
  logger.info(`Server started on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

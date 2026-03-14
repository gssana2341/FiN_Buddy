const multer = require('multer');
const logger = require('../utils/logger');

// Define allowed file types
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Configure multer for file uploads
 */
const upload = multer({
  storage: multer.memoryStorage(), // Use memory storage for processing before saving to MinIO
  limits: {
    fileSize: MAX_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}. Allowed types: ${ALLOWED_TYPES.join(', ')}`), false);
    }
  },
});

/**
 * Middleware for validating incoming request body
 * @param {Function} schema - A validation function or schema
 */
const validateBody = (schema) => (req, res, next) => {
  // Simple validation for now, could be extended with Joi/Zod if needed
  if (schema && typeof schema === 'function') {
    const error = schema(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
  }
  next();
};

module.exports = {
  upload,
  validateBody,
};

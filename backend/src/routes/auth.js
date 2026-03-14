const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth');
const authMiddleware = require('../middleware/auth');
const { strictLimiter } = require('../middleware/rateLimiter');

/**
 * @route POST /auth/register
 * @desc Register a new user
 * @access Public
 */
router.post('/register', strictLimiter, authController.register);

/**
 * @route POST /auth/login
 * @desc Log in an existing user
 * @access Public
 */
router.post('/login', strictLimiter, authController.login);

/**
 * @route GET /auth/me
 * @desc Get current user information
 * @access Private
 */
router.get('/me', authMiddleware, authController.me);

module.exports = router;

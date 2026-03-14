const express = require('express');
const router = express.Router();
const receiptsController = require('../controllers/receipts');
const authMiddleware = require('../middleware/auth');
const serviceAuthMiddleware = require('../middleware/serviceAuth');
const { strictLimiter } = require('../middleware/rateLimiter');
const { upload } = require('../middleware/validate');

/**
 * @route POST /receipts/line-upload
 * @desc Internal endpoint for n8n to upload images from LINE
 * @access Private (Service Key)
 */
router.post('/line-upload', serviceAuthMiddleware, upload.single('receipt'), receiptsController.lineUpload);

/**
 * @route POST /receipts/upload
 * @desc Upload a receipt image and queue OCR job
 * @access Private
 */
router.post('/upload', authMiddleware, strictLimiter, upload.single('receipt'), receiptsController.upload);

/**
 * @route GET /receipts
 * @desc Get all receipts for the current user
 * @access Private
 */
router.get('/', authMiddleware, receiptsController.getAll);

/**
 * @route GET /receipts/:id
 * @desc Get a single receipt by ID
 * @access Private
 */
router.get('/:id', authMiddleware, receiptsController.getById);

/**
 * @route DELETE /receipts/:id
 * @desc Delete a receipt
 * @access Private
 */
router.delete('/:id', authMiddleware, receiptsController.deleteReceipt);

module.exports = router;

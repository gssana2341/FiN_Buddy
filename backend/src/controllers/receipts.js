const db = require('../utils/db');
const storage = require('../services/storage');
const { addOcrJob } = require('../utils/queue');
const logger = require('../utils/logger');

/**
 * Upload a receipt image and queue OCR job
 */
const upload = async (req, res) => {
  try {
    const userId = req.user.userId;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'Receipt file is required' });
    }

    // Generate unique file path in storage
    const fileName = `${userId}/${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
    
    // Upload to storage (MinIO)
    await storage.uploadFile(fileName, file.buffer, {
      'Content-Type': file.mimetype,
      'User-Id': userId,
    });

    // Create record in database
    const result = await db.query(
      'INSERT INTO receipts (user_id, file_path, status) VALUES ($1, $2, $3) RETURNING id, file_path, status, created_at',
      [userId, fileName, 'pending']
    );

    const receipt = result.rows[0];

    // Queue OCR job
    await addOcrJob(receipt.id, fileName);

    res.status(202).json({
      message: 'Receipt uploaded and queued for processing',
      receipt,
    });
  } catch (error) {
    logger.error('Upload error:', error.message);
    res.status(500).json({ error: 'Upload failed' });
  }
};

/**
 * Get all receipts for the current user
 */
const getAll = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { status, limit = 10, offset = 0 } = req.query;

    let query = 'SELECT * FROM receipts WHERE user_id = $1';
    const params = [userId];

    if (status) {
      query += ' AND status = $2';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(parseInt(limit), parseInt(offset));

    const result = await db.query(query, params);

    res.json({
      receipts: result.rows,
      limit: parseInt(limit),
      offset: parseInt(offset),
      count: result.rowCount,
    });
  } catch (error) {
    logger.error('Get receipts error:', error.message);
    res.status(500).json({ error: 'Failed to retrieve receipts' });
  }
};

/**
 * Get a single receipt by ID
 */
const getById = async (req, res) => {
  try {
    const userId = req.user.userId;
    const receiptId = req.params.id;

    const result = await db.query('SELECT * FROM receipts WHERE id = $1 AND user_id = $2', [receiptId, userId]);
    const receipt = result.rows[0];

    if (!receipt) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    // Generate presigned URL for viewing
    const previewUrl = await storage.getPresignedUrl(receipt.file_path);

    res.json({
      receipt,
      previewUrl,
    });
  } catch (error) {
    logger.error('Get receipt error:', error.message);
    res.status(500).json({ error: 'Failed to retrieve receipt' });
  }
};

/**
 * Delete a receipt
 */
const deleteReceipt = async (req, res) => {
  try {
    const userId = req.user.userId;
    const receiptId = req.params.id;

    // Find receipt to get file path
    const result = await db.query('SELECT file_path FROM receipts WHERE id = $1 AND user_id = $2', [receiptId, userId]);
    const receipt = result.rows[0];

    if (!receipt) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    // Delete from storage
    await storage.deleteFile(receipt.file_path);

    // Delete from database
    await db.query('DELETE FROM receipts WHERE id = $1', [receiptId]);

    res.json({ message: 'Receipt deleted successfully' });
  } catch (error) {
    logger.error('Delete receipt error:', error.message);
    res.status(500).json({ error: 'Failed to delete receipt' });
  }
};

/**
 * Internal: Find or Create a user by LINE UID
 * @param {string} lineUid 
 */
const findOrCreateUserByLine = async (lineUid) => {
  try {
    const existing = await db.query('SELECT id FROM users WHERE line_uid = $1', [lineUid]);
    if (existing.rowCount > 0) return existing.rows[0].id;

    const newUser = await db.query(
      'INSERT INTO users (line_uid) VALUES ($1) RETURNING id',
      [lineUid]
    );
    return newUser.rows[0].id;
  } catch (error) {
    logger.error('Error in findOrCreateUserByLine:', error.message);
    throw error;
  }
};

/**
 * Handle upload specifically from LINE via n8n
 */
const lineUpload = async (req, res) => {
  try {
    const { lineUid } = req.body;
    const file = req.file;

    if (!lineUid || !file) {
      return res.status(400).json({ error: 'lineUid and file are required' });
    }

    const userId = await findOrCreateUserByLine(lineUid);

    // Generate unique file path
    const fileName = `${userId}/${Date.now()}-line-${file.originalname.replace(/\s+/g, '_')}`;
    
    // Upload to MinIO
    await storage.uploadFile(fileName, file.buffer, {
      'Content-Type': file.mimetype,
      'User-Id': userId,
      'Source': 'LINE'
    });

    // Create record
    const result = await db.query(
      'INSERT INTO receipts (user_id, file_path, status) VALUES ($1, $2, $3) RETURNING id',
      [userId, fileName, 'pending']
    );

    const receipt = result.rows[0];

    // Queue OCR
    await addOcrJob(receipt.id, fileName);

    res.status(202).json({
      message: 'LINE receipt queued',
      receiptId: receipt.id,
      userId
    });
  } catch (error) {
    logger.error('lineUpload error:', error.message);
    res.status(500).json({ error: 'LINE upload failed' });
  }
};

module.exports = {
  upload,
  getAll,
  getById,
  deleteReceipt,
  lineUpload,
};

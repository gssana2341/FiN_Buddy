const axios = require('axios');
const db = require('./utils/db');
const storage = require('./services/storage');
const { extractReceiptData } = require('./ocr');
const { encrypt } = require('./utils/crypto');
const logger = require('./utils/logger');

/**
 * Get MIME type from file extension
 */
const getMimeType = (filePath) => {
  const ext = filePath.split('.').pop().toLowerCase();
  const map = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'webp': 'image/webp',
    'gif': 'image/gif'
  };
  return map[ext] || 'image/jpeg';
};

/**
 * Main job processor for OCR tasks
 * @param {Job} job - BullMQ job object
 */
const processReceipt = async (job) => {
  const { receiptId, filePath } = job.data;
  
  try {
    logger.info(`Starting OCR processing for receipt ${receiptId}`);

    // Update status to processing
    await db.query('UPDATE receipts SET status = $1 WHERE id = $2', ['processing', receiptId]);

    // 1. Read file from storage and convert to base64
    const fileBuffer = await storage.getObject(filePath);
    const base64Data = fileBuffer.toString('base64');
    const mimeType = getMimeType(filePath);

    // 2. Call OCR service (now uses base64)
    const ocrResult = await extractReceiptData(base64Data, mimeType);
    logger.debug({ ocrResult }, `OCR result for ${receiptId}`);

    // 3. Encrypt sensitive fields
    const supplierEnc = encrypt(ocrResult.supplier);
    const invoiceNumberEnc = encrypt(ocrResult.invoice_number);
    const taxIdEnc = encrypt(ocrResult.tax_id);

    // 4. Save result to database
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // Update receipt record
      await client.query(
        `UPDATE receipts SET 
          status = $1, 
          store_name = $2, 
          date = $3, 
          total_amount = $4, 
          tax_amount = $5, 
          supplier_enc = $6, 
          invoice_number_enc = $7, 
          tax_id_enc = $8, 
          raw_ai_response = $9,
          category = $10,
          sub_category = $11,
          address = $12,
          document_type = $13,
          business_name = $14,
          currency = $15,
          error_message = NULL
        WHERE id = $16`,
        [
          'done',
          ocrResult.store,
          ocrResult.date,
          ocrResult.total_amount,
          ocrResult.tax_amount,
          supplierEnc,
          invoiceNumberEnc,
          taxIdEnc,
          JSON.stringify(ocrResult),
          ocrResult.category,
          ocrResult.sub_category,
          ocrResult.address,
          ocrResult.document_type,
          ocrResult.business_name,
          ocrResult.currency,
          receiptId
        ]
      );

      // Insert line items
      if (ocrResult.items && Array.isArray(ocrResult.items)) {
        for (const item of ocrResult.items) {
          await client.query(
            'INSERT INTO receipt_items (receipt_id, name, quantity, price, total) VALUES ($1, $2, $3, $4, $5)',
            [receiptId, item.name, item.qty || 1, item.price, item.total]
          );
        }
      }

      await client.query('COMMIT');
    } catch (dbError) {
      await client.query('ROLLBACK');
      throw dbError;
    } finally {
      client.release();
    }

    // 5. Trigger n8n webhook
    if (process.env.N8N_WEBHOOK_URL) {
      try {
        // Fetch line_uid to notify user via n8n
        const userRes = await db.query(
          'SELECT u.line_uid FROM users u JOIN receipts r ON u.id = r.user_id WHERE r.id = $1',
          [receiptId]
        );
        const lineUid = userRes.rows[0]?.line_uid;

        await axios.post(process.env.N8N_WEBHOOK_URL, {
          receiptId,
          lineUid,
          ...ocrResult,
          timestamp: new Date().toISOString()
        });
        logger.info(`n8n webhook triggered for receipt ${receiptId} (lineUid: ${lineUid || 'N/A'})`);
      } catch (webhookError) {
        logger.error(`Failed to trigger n8n webhook for receipt ${receiptId}:`, webhookError.message);
      }
    }

    logger.info(`OCR processing completed for receipt ${receiptId}`);
    return { success: true, receiptId };
  } catch (error) {
    logger.error(`Error processing receipt ${receiptId}:`, error.message);
    
    // Update status to failed
    await db.query('UPDATE receipts SET status = $1, error_message = $2 WHERE id = $3', ['failed', error.message, receiptId]);

    throw error; // Let BullMQ handle retry
  }
};

module.exports = {
  processReceipt,
};

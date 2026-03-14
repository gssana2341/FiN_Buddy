const { OpenAI } = require('openai');
const logger = require('./utils/logger');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
});

const PROMPT = `
Extract data from this document image with 100% accuracy.
DO NOT hallucinate or "fill in" missing data from external knowledge.
ONLY extract what is visible in the image.

Classification Rules:
1. "document_type": 
   - "Receipt": Standard receipts (ใบเสร็จรับเงิน).
   - "Tax Invoice": Full or abbreviated tax invoices (ใบกำกับภาษี).
   - "Invoice": Standard invoices or bills (ใบแจ้งหนี้).
   - "Quotation": Price estimates or quotes (ใบเสนอราคา).
   - "Purchase Order": Official buyer orders (ใบสั่งซื้อ / PO).
   - "Credit Note": Sales returns or tax adjustments (ใบลดหนี้).
   - "Debit Note": Additional charges or adjustments (ใบเพิ่มหนี้).
   - "Bank Statement": Bank account activity reports (Statement บัญชีธนาคาร).
   - "Bank Slip": Banking transfer confirmations (สลิปโอนเงิน).
2. "transaction_type":
   - "Expense": Default for receipts/slips.
   - "Income": For transfer/money in.
3. "category": use one of: [Food & Beverage, Shopping, Transport, Healthcare, Utilities, Investment, Others].
4. For "date", if found in Thai Buddhist Era (e.g. 2567), convert to Gregorian (2024). Format: YYYY-MM-DD.
5. Extract "store" (Brand) and "business_name" (Legal name).
6. Extract "address" EXACTLY as written in the image. Do not search or complete it.
7. Extract "items" with precision (name, qty, price, total).
8. "description": A short summary of the items (e.g., "Dining at Hachiban").
9. "remarks": Any extra information or notes found (e.g., "P2024100016", "Promotion code").
10. "requester": Name of the person requesting reimbursement (if found, otherwise null).

Desired JSON Structure:
{
  "store": "Merchant name",
  "business_name": "Legal name",
  "address": "Full address from image",
  "document_type": "Classification",
  "transaction_type": "Income/Expense",
  "category": "Main category",
  "sub_category": "Sub category detail",
  "description": "Short summary",
  "requester": "Person name",
  "date": "YYYY-MM-DD",
  "currency": "THB",
  "total_amount": 0.00,
  "vat_amount": 0.00,
  "vat_label": "Label for tax/vat (e.g., 'ภาษีมูลค่าเพิ่ม', 'VAT')",
  "remarks": "Extra notes",
  "supplier": "Vendor for tax",
  "invoice_number": "Ref number",
  "tax_id": "Tax ID",
  "items": [
    { "name": "Item Name", "qty": 1, "price": 0.00, "total": 0.00 }
  ]
}

If any data is missing, use null.
`;

/**
 * Process receipt image using OpenAI Vision (via OpenRouter or OpenAI)
 * @param {string} base64Data - Base64 encoded image data
 * @param {string} mimeType - MIME type of the image (e.g., 'image/jpeg')
 * @returns {Promise<Object>} - The extracted data
 */
const extractReceiptData = async (base64Data, mimeType) => {
  try {
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PROMPT },
            {
              type: "image_url",
              image_url: {
                "url": `data:${mimeType};base64,${base64Data}`,
              },
            },
          ],
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 1000,
    });

    const content = response.choices[0].message.content;
    return JSON.parse(content);
  } catch (error) {
    logger.error({ 
      err: error.message, 
      stack: error.stack,
      type: error.constructor.name 
    }, 'OpenAI Vision error');
    throw new Error(`Failed to extract data from receipt: ${error.message}`);
  }
};

module.exports = {
  extractReceiptData,
};

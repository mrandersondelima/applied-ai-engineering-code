// ocr.mjs
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import OpenAI from 'openai';
import { z } from 'zod';

const openai = new OpenAI();

const ItemSchema = z.object({
  description: z.string(), quantity: z.number(), unit_price: z.number(), total_price: z.number(),
});
const ReceiptSchema = z.object({
  merchant: z.string(),
  tax_id: z.string().nullable(),
  date: z.string().nullable(),           // YYYY-MM-DD
  items: z.array(ItemSchema),
  total: z.number(),
  payment_method: z.string().nullable(),
  legible: z.boolean(),                  // the model admits when the image is bad
});

const jsonSchema = {
  type: 'object', additionalProperties: false,
  required: ['merchant', 'tax_id', 'date', 'items', 'total', 'payment_method', 'legible'],
  properties: {
    merchant: { type: 'string' },
    tax_id: { type: ['string', 'null'] },
    date: { type: ['string', 'null'], description: 'YYYY-MM-DD' },
    items: { type: 'array', items: { type: 'object', additionalProperties: false,
      required: ['description', 'quantity', 'unit_price', 'total_price'],
      properties: { description: { type: 'string' }, quantity: { type: 'number' },
                    unit_price: { type: 'number' }, total_price: { type: 'number' } } } },
    total: { type: 'number' },
    payment_method: { type: ['string', 'null'] },
    legible: { type: 'boolean' },
  },
};

export async function readReceipt(imagePath) {
  const bytes = await fs.readFile(imagePath);
  const mime = path.extname(imagePath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';

  const r = await openai.chat.completions.create({
    model: 'gpt-6-luna', temperature: 0,
    messages: [
      { role: 'system', content:
        'You extract data from US retail receipts. Copy values exactly as printed; ' +
        'use null when the field does not exist or is not legible; never invent. Amounts in US dollars, with a decimal point.' },
      { role: 'user', content: [
        { type: 'text', text: 'Extract the receipt data.' },
        { type: 'image_url', image_url: { url: `data:${mime};base64,${bytes.toString('base64')}`, detail: 'high' } },
      ] },
    ],
    response_format: { type: 'json_schema', json_schema: { name: 'receipt', strict: true, schema: jsonSchema } },
  });

  const receipt = ReceiptSchema.parse(JSON.parse(r.choices[0].message.content));
  return { receipt, warnings: validateReceipt(receipt) };
}

// Cross-validation in code: catches reading errors the model does not notice
export function validateReceipt(r) {
  const warnings = [];
  const round = n => Math.round(n * 100) / 100;

  for (const [i, it] of r.items.entries())
    if (Math.abs(round(it.quantity * it.unit_price) - it.total_price) > 0.02)
      warnings.push(`item ${i + 1} (${it.description}): quantity × unit price ≠ total`);

  const sum = round(r.items.reduce((s, it) => s + it.total_price, 0));
  if (Math.abs(sum - r.total) > 0.05)
    warnings.push(`sum of items (${sum}) differs from the total (${r.total}); there may be a discount, a fee, or a reading error`);

  if (r.tax_id && !taxIdPlausible(r.tax_id)) warnings.push('tax ID (EIN) does not have a plausible format');
  if (!r.legible) warnings.push('the model reported a barely legible image');
  return warnings;
}

// Format sanity check for a US EIN (NN-NNNNNNN). It does not prove the number exists.
function taxIdPlausible(taxId) {
  const n = taxId.replace(/\D/g, '');
  if (n.length !== 9 || /^(\d)\1+$/.test(n)) return false;
  return n.slice(0, 2) !== '00';
}

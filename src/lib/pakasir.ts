import crypto from 'crypto';
import { db } from './db';

// Pakasir API configuration from database settings
export async function getPakasirConfig() {
  const settings = await db.setting.findMany({
    where: {
      key: { in: ['pakasir_api_key', 'pakasir_merchant_id', 'pakasir_callback_url', 'pakasir_secret_key'] }
    }
  });
  
  const config: Record<string, string> = {};
  for (const s of settings) {
    config[s.key] = s.value;
  }
  
  return {
    apiKey: config.pakasir_api_key || '',
    merchantId: config.pakasir_merchant_id || '',
    callbackUrl: config.pakasir_callback_url || '',
    secretKey: config.pakasir_secret_key || '',
  };
}

// Create a transaction on Pakasir
export async function createPakasirTransaction(params: {
  amount: number;
  customerName: string;
  customerPhone: string;
  orderId: string;
}) {
  const config = await getPakasirConfig();
  
  if (!config.apiKey) {
    throw new Error('Pakasir API key not configured');
  }

  const callbackUrl = config.callbackUrl || `${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/pakasir/callback`;

  const response = await fetch('https://pakasir.com/api/transaction', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amount,
      method: 'qris',
      customer_name: params.customerName,
      customer_phone: params.customerPhone,
      order_id: params.orderId,
      callback_url: callbackUrl,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Pakasir API error:', errorText);
    throw new Error(`Pakasir API error: ${response.status}`);
  }

  const data = await response.json();
  return data;
}

// Verify webhook signature
export function verifyPakasirWebhook(payload: string, signature: string, secretKey: string): boolean {
  if (!secretKey) return true; // Skip verification if no secret key configured
  const expectedSignature = crypto
    .createHmac('sha256', secretKey)
    .update(payload)
    .digest('hex');
  return signature === expectedSignature;
}

// Generate unique invoice number
export function generateInvoice(): string {
  const now = new Date();
  const year = now.getFullYear();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase().slice(-4);
  return `INV-${year}-${random}${timestamp}`;
}

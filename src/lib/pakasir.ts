import { db } from './db';

// Pakasir API configuration from database settings (SIMPLIFIED: only project_slug + api_key)
export async function getPakasirConfig() {
  const settings = await db.setting.findMany({
    where: {
      key: { in: ['pakasir_project_slug', 'pakasir_api_key', 'pakasir_callback_url'] }
    }
  });
  
  const config: Record<string, string> = {};
  for (const s of settings) {
    config[s.key] = s.value;
  }
  
  return {
    projectSlug: config.pakasir_project_slug || '',
    apiKey: config.pakasir_api_key || '',
    callbackUrl: config.pakasir_callback_url || '',
  };
}

// Create a transaction on Pakasir (QRIS automatic)
export async function createPakasirTransaction(params: {
  amount: number;
  customerName: string;
  customerPhone: string;
  orderId: string;
}) {
  const config = await getPakasirConfig();
  
  if (!config.apiKey) {
    throw new Error('Pakasir API key not configured. Please set it in Admin Panel → Settings.');
  }

  if (!config.projectSlug) {
    throw new Error('Pakasir Project Slug not configured. Please set it in Admin Panel → Settings.');
  }

  const callbackUrl = config.callbackUrl || `${process.env.NEXT_PUBLIC_BASE_URL || ''}/api/pakasir/callback`;

  console.log('[Pakasir] Creating transaction:', {
    project: config.projectSlug,
    amount: params.amount,
    method: 'qris',
    order_id: params.orderId,
    callback_url: callbackUrl,
  });

  const response = await fetch('https://pakasir.com/api/transaction', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      project: config.projectSlug,
      amount: params.amount,
      method: 'qris',
      order_id: params.orderId,
      customer_name: params.customerName,
      customer_phone: params.customerPhone,
      callback_url: callbackUrl,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[Pakasir] API error:', response.status, errorText);
    throw new Error(`Pakasir API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  console.log('[Pakasir] Transaction created:', JSON.stringify(data));
  return data;
}

// Generate unique invoice number
export function generateInvoice(): string {
  const now = new Date();
  const year = now.getFullYear();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase().slice(-4);
  return `INV-${year}-${random}${timestamp}`;
}

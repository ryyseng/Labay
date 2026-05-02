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

  const requestBody = {
    project: config.projectSlug,
    amount: params.amount,
    method: 'qris',
    order_id: params.orderId,
    customer_name: params.customerName,
    customer_phone: params.customerPhone,
    callback_url: callbackUrl,
  };

  console.log('[Pakasir] Creating transaction with body:', JSON.stringify(requestBody, null, 2));

  const response = await fetch('https://pakasir.com/api/transaction', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  const responseText = await response.text();
  console.log('[Pakasir] API response status:', response.status);
  console.log('[Pakasir] API response body:', responseText);

  if (!response.ok) {
    console.error('[Pakasir] API error:', response.status, responseText);
    throw new Error(`Pakasir API error: ${response.status} - ${responseText}`);
  }

  let data: any;
  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(`Pakasir API returned invalid JSON: ${responseText}`);
  }

  // ============================================================
  // MANDATORY VALIDATION: qr_url MUST exist in response
  // If Pakasir doesn't return qr_url, the transaction is unusable
  // ============================================================
  if (!data.data || !data.data.qr_url) {
    console.error('[Pakasir] VALIDATION FAILED: qr_url missing from response');
    console.error('[Pakasir] Full response:', JSON.stringify(data));
    throw new Error(
      'QRIS not generated. Pakasir API did not return qr_url. ' +
      'Please verify your Project Slug and API Key in Admin Panel → Settings.'
    );
  }

  console.log('[Pakasir] Transaction created successfully, qr_url:', data.data.qr_url);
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

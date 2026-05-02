import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { generateInvoice, createPakasirTransaction } from '@/lib/pakasir';

export async function POST(request: NextRequest) {
  try {
    let body: { productId?: string; customerName?: string; customerPhone?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { productId, customerName, customerPhone } = body;

    if (!productId || !customerName || !customerPhone) {
      return NextResponse.json(
        { error: 'Missing required fields: productId, customerName, customerPhone' },
        { status: 400 }
      );
    }

    // Check product exists
    const product = await db.product.findUnique({
      where: { id: productId },
      include: {
        _count: {
          select: {
            accounts: { where: { delivered: false } },
          },
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    if (!product.active) {
      return NextResponse.json(
        { error: 'Product is not available' },
        { status: 400 }
      );
    }

    if (product._count.accounts === 0) {
      return NextResponse.json(
        { error: 'Product is out of stock' },
        { status: 400 }
      );
    }

    // Generate invoice
    const invoice = generateInvoice();

    // Call Pakasir API — will throw if qr_url is not returned
    let qrUrl: string | null = null;
    let pakasirRef: string | null = null;

    try {
      const pakasirResult = await createPakasirTransaction({
        amount: product.price,
        customerName,
        customerPhone,
        orderId: invoice,
      });

      // Pakasir response format: { success: true, data: { invoice, qr_url, status } }
      // Validation already done in createPakasirTransaction (data.data.qr_url is guaranteed)
      console.log('[Transaction Create] Full Pakasir response:', JSON.stringify(pakasirResult));

      const pakasirData = pakasirResult.data;
      qrUrl = pakasirData.qr_url;
      pakasirRef = pakasirData.invoice || pakasirData.reference || null;

      console.log('[Transaction Create] QR URL validated:', qrUrl);
      console.log('[Transaction Create] Pakasir Ref:', pakasirRef);
    } catch (err: any) {
      // Pakasir API failed OR qr_url not returned — this is a critical error
      // Do NOT create a transaction without QR — return error to user
      console.error('[Transaction Create] Pakasir failed:', err?.message || err);

      return NextResponse.json(
        {
          error: err?.message || 'Failed to create payment transaction',
          code: 'QRIS_NOT_GENERATED',
        },
        { status: 502 }
      );
    }

    // Create transaction in DB only after successful QR generation
    const transaction = await db.transaction.create({
      data: {
        invoice,
        customerName,
        customerPhone,
        productId,
        amount: product.price,
        status: 'PENDING',
        qrUrl,
        pakasirRef,
      },
    });

    console.log('[Transaction Create] Transaction created:', {
      invoice: transaction.invoice,
      qrUrl: transaction.qrUrl,
      status: transaction.status,
      amount: transaction.amount,
    });

    // Return response with qr_url guaranteed to be present
    return NextResponse.json({
      invoice: transaction.invoice,
      qrUrl: transaction.qrUrl,
      qr_url: transaction.qrUrl, // snake_case compatibility
      status: transaction.status,
      amount: transaction.amount,
      productName: product.name,
    });
  } catch (error) {
    console.error('Transaction create error:', error);
    return NextResponse.json(
      { error: 'Failed to create transaction' },
      { status: 500 }
    );
  }
}

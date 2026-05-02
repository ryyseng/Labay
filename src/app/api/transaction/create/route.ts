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

    // Try to create Pakasir transaction
    let qrUrl: string | null = null;
    let pakasirRef: string | null = null;

    try {
      const pakasirResult = await createPakasirTransaction({
        amount: product.price,
        customerName,
        customerPhone,
        orderId: invoice,
      });
      // Pakasir response: { success: true, data: { invoice, qr_url, status } }
      const pakasirData = pakasirResult.data || pakasirResult;
      qrUrl = pakasirData.qr_url || pakasirData.qrUrl || null;
      pakasirRef = pakasirData.invoice || pakasirData.reference || pakasirData.ref || null;
      console.log('[Transaction Create] Pakasir QR URL:', qrUrl);
    } catch (err: any) {
      console.error('[Transaction Create] Pakasir failed:', err?.message || err);
      // Continue without QR - transaction will be PENDING without QR
      // User can still check transaction status later
    }

    // Create transaction in DB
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

    return NextResponse.json({
      invoice: transaction.invoice,
      qrUrl: transaction.qrUrl,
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

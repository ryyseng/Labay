import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    let body: { invoice?: string; status?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { invoice, status } = body;

    console.log('[Pakasir Callback] Received:', { invoice, status });

    if (!invoice || !status) {
      console.log('[Pakasir Callback] Missing invoice or status');
      return NextResponse.json(
        { error: 'Missing invoice or status' },
        { status: 400 }
      );
    }

    const transaction = await db.transaction.findUnique({
      where: { invoice },
    });

    if (!transaction) {
      console.log('[Pakasir Callback] Transaction not found:', invoice);
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      );
    }

    if (status === 'SUCCESS') {
      console.log('[Pakasir Callback] Payment SUCCESS for invoice:', invoice);

      // Find first undelivered account for this product (FIFO)
      const account = await db.account.findFirst({
        where: {
          productId: transaction.productId,
          delivered: false,
        },
        orderBy: { createdAt: 'asc' },
      });

      if (account) {
        // Mark account as delivered and link to transaction
        await db.account.update({
          where: { id: account.id },
          data: {
            delivered: true,
            transactionId: transaction.id,
          },
        });

        // Update transaction status and set deliveredAt
        await db.transaction.update({
          where: { id: transaction.id },
          data: {
            status: 'SUCCESS',
            deliveredAt: new Date(),
          },
        });

        console.log('[Pakasir Callback] Account delivered:', account.id, 'to transaction:', transaction.id);
      } else {
        // No account available - still mark as SUCCESS, admin will handle
        await db.transaction.update({
          where: { id: transaction.id },
          data: {
            status: 'SUCCESS',
          },
        });

        console.log('[Pakasir Callback] No account available for product:', transaction.productId, '- Admin needs to handle manually');
      }
    } else if (status === 'FAILED') {
      console.log('[Pakasir Callback] Payment FAILED for invoice:', invoice);

      await db.transaction.update({
        where: { id: transaction.id },
        data: { status: 'FAILED' },
      });
    } else {
      console.log('[Pakasir Callback] Unknown status:', status, 'for invoice:', invoice);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Pakasir Callback] Error:', error);
    return NextResponse.json(
      { error: 'Callback processing failed' },
      { status: 500 }
    );
  }
}

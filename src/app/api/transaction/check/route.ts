import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    let body: { invoice?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { invoice } = body;

    if (!invoice) {
      return NextResponse.json(
        { error: 'Missing required field: invoice' },
        { status: 400 }
      );
    }

    const transaction = await db.transaction.findUnique({
      where: { invoice },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
          },
        },
        account: {
          select: {
            id: true,
            email: true,
            password: true,
            keterangan: true,
            delivered: true,
          },
        },
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      invoice: transaction.invoice,
      customerName: transaction.customerName,
      customerPhone: transaction.customerPhone,
      amount: transaction.amount,
      status: transaction.status,
      qrUrl: transaction.qrUrl,
      createdAt: transaction.createdAt,
      deliveredAt: transaction.deliveredAt,
      product: transaction.product,
      account: transaction.status === 'SUCCESS' && transaction.account
        ? transaction.account
        : null,
    });
  } catch (error) {
    console.error('Transaction check error:', error);
    return NextResponse.json(
      { error: 'Failed to check transaction' },
      { status: 500 }
    );
  }
}

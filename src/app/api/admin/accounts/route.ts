import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const adminId = await getAdminFromRequest(request);
  if (!adminId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');
    const delivered = searchParams.get('delivered');

    const where: Record<string, unknown> = {};
    if (productId) where.productId = productId;
    if (delivered !== null && delivered !== undefined && delivered !== '') {
      where.delivered = delivered === 'true';
    }

    const accounts = await db.account.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(accounts);
  } catch (error) {
    console.error('Admin accounts fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accounts' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const adminId = await getAdminFromRequest(request);
  if (!adminId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let body: { email?: string; password?: string; keterangan?: string; productId?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { email, password, keterangan, productId } = body;

    if (!email || !password || !productId) {
      return NextResponse.json(
        { error: 'Missing required fields: email, password, productId' },
        { status: 400 }
      );
    }

    const account = await db.account.create({
      data: {
        email,
        password,
        keterangan: keterangan || null,
        productId,
      },
    });

    return NextResponse.json(account, { status: 201 });
  } catch (error) {
    console.error('Admin account create error:', error);
    return NextResponse.json(
      { error: 'Failed to create account' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAdminFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const adminId = await getAdminFromRequest(request);
  if (!adminId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const products = await db.product.findMany({
      include: {
        category: true,
        _count: {
          select: {
            accounts: {
              where: { delivered: false },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Admin products fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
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
    let body: {
      name?: string;
      slug?: string;
      description?: string;
      price?: number;
      image?: string;
      badge?: string;
      categoryId?: string;
      restockThreshold?: number;
      active?: boolean;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      );
    }

    const { name, slug, description, price, image, badge, categoryId, restockThreshold, active } = body;

    if (!name || !slug || !categoryId || price === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: name, slug, categoryId, price' },
        { status: 400 }
      );
    }

    const product = await db.product.create({
      data: {
        name,
        slug,
        description: description || null,
        price,
        image: image || null,
        badge: badge || null,
        categoryId,
        restockThreshold: restockThreshold ?? 5,
        active: active ?? true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Admin product create error:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}

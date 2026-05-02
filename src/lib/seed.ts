import { db } from './db';
import { hashPassword } from './auth';

export async function seedDatabase() {
  // Check if already seeded
  const adminCount = await db.admin.count();
  if (adminCount > 0) {
    return { message: 'Database already seeded', seeded: false };
  }

  // Create default admin
  const hashedPassword = await hashPassword('admin123');
  await db.admin.create({
    data: {
      username: 'admin',
      password: hashedPassword,
    },
  });

  // Create default settings
  const defaultSettings = [
    { key: 'site_name', value: 'AkunPremium Store' },
    { key: 'site_logo', value: '' },
    { key: 'whatsapp', value: '6281234567890' },
    { key: 'instagram', value: '' },
    { key: 'telegram', value: '' },
    { key: 'pakasir_api_key', value: '' },
    { key: 'pakasir_merchant_id', value: '' },
    { key: 'pakasir_callback_url', value: '' },
    { key: 'pakasir_secret_key', value: '' },
    { key: 'restock_threshold', value: '5' },
  ];

  for (const setting of defaultSettings) {
    await db.setting.create({ data: setting });
  }

  // Create sample categories
  const categories = await Promise.all([
    db.category.create({
      data: { name: 'Streaming', slug: 'streaming', order: 1, image: '/categories/streaming.png' },
    }),
    db.category.create({
      data: { name: 'Design', slug: 'design', order: 2, image: '/categories/design.png' },
    }),
    db.category.create({
      data: { name: 'AI Tools', slug: 'ai-tools', order: 3, image: '/categories/ai-tools.png' },
    }),
    db.category.create({
      data: { name: 'Gaming', slug: 'gaming', order: 4, image: '/categories/gaming.png' },
    }),
  ]);

  // Create sample products
  const products = [
    { name: 'Spotify Premium', slug: 'spotify-premium', price: 25000, badge: 'TERLARIS', categoryId: categories[0].id, description: 'Spotify Premium 1 Bulan - Akun Pribadi', image: '/products/spotify.svg' },
    { name: 'Netflix Premium', slug: 'netflix-premium', price: 45000, badge: 'TERPOPULER', categoryId: categories[0].id, description: 'Netflix Premium 1 Bulan - UHD 4K', image: '/products/netflix.svg' },
    { name: 'Canva Pro', slug: 'canva-pro', price: 30000, badge: 'TERLARIS', categoryId: categories[1].id, description: 'Canva Pro 1 Bulan - Full Fitur', image: '/products/canva.svg' },
    { name: 'ChatGPT Plus', slug: 'chatgpt-plus', price: 150000, badge: 'TERPOPULER', categoryId: categories[2].id, description: 'ChatGPT Plus 1 Bulan - GPT-4 Access', image: '/products/chatgpt.svg' },
    { name: 'YouTube Premium', slug: 'youtube-premium', price: 35000, badge: null, categoryId: categories[0].id, description: 'YouTube Premium 1 Bulan - No Ads', image: '/products/youtube.svg' },
    { name: 'Adobe Creative Cloud', slug: 'adobe-cc', price: 120000, badge: null, categoryId: categories[1].id, description: 'Adobe CC All Apps 1 Bulan', image: '/products/adobe.svg' },
    { name: 'Claude Pro', slug: 'claude-pro', price: 180000, badge: 'TERPOPULER', categoryId: categories[2].id, description: 'Claude Pro 1 Bulan - Full Access', image: '/products/claude.svg' },
    { name: 'Steam Wallet', slug: 'steam-wallet', price: 50000, badge: null, categoryId: categories[3].id, description: 'Steam Wallet IDR 50.000', image: '/products/steam.svg' },
  ];

  for (const product of products) {
    await db.product.create({ data: product });
  }

  // Create sample banner
  await db.banner.create({
    data: {
      image: '/banner/banner1.svg',
      title: 'Selamat Datang di AkunPremium Store',
      active: true,
      order: 1,
    },
  });

  return { message: 'Database seeded successfully', seeded: true };
}

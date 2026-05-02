import { db } from './db';
import bcrypt from 'bcryptjs';

// Verify admin credentials
export async function verifyAdmin(username: string, password: string): Promise<string | null> {
  const admin = await db.admin.findUnique({ where: { username } });
  if (!admin) return null;
  
  const valid = await bcrypt.compare(password, admin.password);
  if (!valid) return null;
  
  return admin.id;
}

// Create admin session token (simple base64 encoded for demo)
export function createSessionToken(adminId: string): string {
  const payload = JSON.stringify({
    id: adminId,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  });
  return Buffer.from(payload).toString('base64');
}

// Verify session token
export function verifySessionToken(token: string): { id: string; exp: number } | null {
  try {
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// Get admin from request
export async function getAdminFromRequest(request: Request): Promise<string | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  
  const token = authHeader.substring(7);
  const payload = verifySessionToken(token);
  if (!payload) return null;
  
  const admin = await db.admin.findUnique({ where: { id: payload.id } });
  return admin ? admin.id : null;
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// ============================================
// UpinPay - Simple Rate Limiter (in-memory)
// For Vercel serverless: per-cold-start only
// ============================================

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

interface RateLimitOptions {
  windowMs: number;  // Time window in milliseconds
  maxRequests: number;  // Max requests per window
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 requests per minute
};

export function rateLimit(ip: string, options: RateLimitOptions = DEFAULT_OPTIONS): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  const key = ip;
  const entry = rateLimitMap.get(key);

  // Clean up old entries periodically
  for (const [k, v] of rateLimitMap) {
    if (now > v.resetTime) rateLimitMap.delete(k);
  }

  if (!entry || now > entry.resetTime) {
    // New window
    rateLimitMap.set(key, { count: 1, resetTime: now + options.windowMs });
    return { allowed: true, remaining: options.maxRequests - 1, resetIn: options.windowMs };
  }

  if (entry.count >= options.maxRequests) {
    return { allowed: false, remaining: 0, resetIn: entry.resetTime - now };
  }

  entry.count++;
  return { allowed: true, remaining: options.maxRequests - entry.count, resetIn: entry.resetTime - now };
}

// Input sanitization utility
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, "") // Remove potential HTML tags
    .replace(/['";]/g, "") // Remove potential SQL injection chars
    .trim()
    .slice(0, 500); // Limit length
}

// Validate phone number format (basic)
export function isValidPhone(phone: string, country: string): boolean {
  const cleaned = phone.replace(/[\s\-]/g, "");
  if (country === "MY") {
    return /^(\+60|60|0)[0-9]{8,11}$/.test(cleaned);
  }
  return /^(\+62|62|0)[0-9]{8,13}$/.test(cleaned);
}

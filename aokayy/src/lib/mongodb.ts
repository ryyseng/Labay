// ============================================
// UpinPay - MongoDB Atlas Connection (Mongoose)
// Optimized for Next.js 16 + Vercel Serverless
// With retry logic for DNS resolution issues
// ============================================

import mongoose from "mongoose";

// Extend globalThis for connection caching
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

// Cache connection on global to prevent multiple connections in dev mode
let cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

async function connectDB(): Promise<typeof mongoose> {
  // If already connected, return cached connection
  if (cached.conn && cached.conn.connection.readyState === 1) {
    return cached.conn;
  }

  // Check MONGODB_URI only when actually connecting (NOT at import/build time)
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not defined in environment variables. " +
      "Please add it in Vercel Dashboard > Settings > Environment Variables, " +
      "or in your .env.local file for local development."
    );
  }

  // If no connection promise, create one with retry logic
  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 15000, // 15s timeout (increased for DNS issues)
      socketTimeoutMS: 45000,
      connectTimeoutMS: 15000,
      // Add retry writes for Atlas
      retryWrites: true,
    };

    cached.promise = (async () => {
      let lastError: Error | null = null;

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          const mongooseInstance = await mongoose.connect(MONGODB_URI, opts);
          console.log(`MongoDB Atlas Connected (attempt ${attempt}):`, mongooseInstance.connection.host);
          return mongooseInstance;
        } catch (error: any) {
          lastError = error;
          console.error(`MongoDB Connection Failed (attempt ${attempt}/${MAX_RETRIES}):`, error.message);

          if (attempt < MAX_RETRIES) {
            // Exponential backoff: 2s, 4s
            const delay = RETRY_DELAY_MS * Math.pow(2, attempt - 1);
            console.log(`Retrying in ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }

      // All retries failed — reset promise for next attempt
      cached.promise = null;
      throw lastError || new Error("MongoDB connection failed after all retries");
    })();
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null; // Reset on failure
    throw error;
  }

  return cached.conn;
}

export default connectDB;
export { mongoose };

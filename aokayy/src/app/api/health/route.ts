import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";

export async function GET() {
  const health = {
    status: "checking",
    database: "unknown",
    timestamp: new Date().toISOString(),
    errors: [] as string[],
  };

  // Test MongoDB connection
  try {
    const mongoose = await connectDB();
    // Use the admin ping command to verify connection
    await mongoose.connection.db!.admin().ping();
    health.database = "connected";
    health.status = "ok";
    console.log("✅ MongoDB health check: CONNECTED");
  } catch (dbError) {
    health.database = "disconnected";
    health.status = "error";
    const errorMsg =
      dbError instanceof Error ? dbError.message : "Unknown database error";
    health.errors.push(`MongoDB: ${errorMsg}`);
    console.error("❌ MongoDB health check FAILED:", errorMsg);
  }

  const statusCode = health.status === "ok" ? 200 : 503;
  return NextResponse.json(health, { status: statusCode });
}

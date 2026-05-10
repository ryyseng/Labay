import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { mongoose } from "@/lib/mongodb";
import Transaction from "@/models/Transaction";

export async function GET() {
  try {
    // Check MongoDB connection status
    const connectionState = mongoose.connection.readyState;
    const dbStatus = connectionState === 1 ? "connected" : connectionState === 2 ? "connecting" : "disconnected";

    let stats = {
      total: 0,
      pending: 0,
      paid: 0,
      expired: 0,
      cancel: 0,
    };

    if (connectionState === 1) {
      // Connected — fetch real stats
      const [total, pending, paid, expired, cancel] = await Promise.all([
        Transaction.countDocuments({}),
        Transaction.countDocuments({ status: "pending" }),
        Transaction.countDocuments({ status: { $in: ["paid", "success"] } }),
        Transaction.countDocuments({ status: "expired" }),
        Transaction.countDocuments({ status: "cancel" }),
      ]);

      stats = { total, pending, paid, expired, cancel };
    } else {
      // Try to connect and then fetch
      try {
        await connectDB();
        const [total, pending, paid, expired, cancel] = await Promise.all([
          Transaction.countDocuments({}),
          Transaction.countDocuments({ status: "pending" }),
          Transaction.countDocuments({ status: { $in: ["paid", "success"] } }),
          Transaction.countDocuments({ status: "expired" }),
          Transaction.countDocuments({ status: "cancel" }),
        ]);

        stats = { total, pending, paid, expired, cancel };
      } catch {
        // Return zeros if can't connect
      }
    }

    const finalDbStatus = mongoose.connection.readyState === 1 ? "connected" : "disconnected";

    return NextResponse.json({
      success: true,
      stats,
      dbStatus: finalDbStatus,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      {
        success: false,
        stats: { total: 0, pending: 0, paid: 0, expired: 0, cancel: 0 },
        dbStatus: "disconnected",
        message: "Failed to fetch stats",
      },
      { status: 500 }
    );
  }
}

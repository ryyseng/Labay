import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import Settings from "@/models/Settings";

// Helper: Get setting from MongoDB first, then .env
async function getSetting(key: string, envKey: string): Promise<string> {
  try {
    const setting = await Settings.findOne({ key }).lean();
    if (setting && setting.value) return setting.value;
  } catch {}
  return process.env[envKey] || "";
}

const CASHIFY_BASE_URL = process.env.CASHIFY_BASE_URL || "https://cashify.my.id";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const CASHIFY_LICENSE_KEY = await getSetting("cashify_license", "CASHIFY_LICENSE_KEY");

    const body = await request.json();
    const { transactionId } = body;

    if (!transactionId) {
      return NextResponse.json(
        { error: "Transaction ID is required" },
        { status: 400 }
      );
    }

    if (!CASHIFY_LICENSE_KEY) {
      return NextResponse.json(
        { error: "Server configuration error: Missing license key" },
        { status: 500 }
      );
    }

    // Check status from Cashify API
    const response = await fetch(
      `${CASHIFY_BASE_URL}/api/generate/check-status`,
      {
        method: "POST",
        headers: {
          "x-license-key": CASHIFY_LICENSE_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({ transactionId }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to check status", details: data },
        { status: response.status }
      );
    }

    // Update transaction status in MongoDB
    const apiStatus = data.data?.status;
    if (apiStatus) {
      try {
        const updateData: Record<string, unknown> = {
          status: apiStatus,
        };

        // If paid, record the paid time
        if (apiStatus === "paid" || apiStatus === "success") {
          updateData.paidAt = new Date();
        }

        const result = await Transaction.updateOne(
          { transactionId },
          { $set: updateData }
        );

        if (result.modifiedCount > 0) {
          console.log("✅ Transaction status updated in MongoDB:", transactionId, "->", apiStatus);
        } else {
          console.log("ℹ️ No transaction found to update:", transactionId);
        }
      } catch (dbError) {
        console.error("❌ Failed to update transaction in MongoDB:", dbError);
        // Don't fail the request — Cashify API data is still valid
      }
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Check status error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

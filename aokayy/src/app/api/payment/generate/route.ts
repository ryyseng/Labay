import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import Settings from "@/models/Settings";
import { rateLimit, sanitizeInput } from "@/lib/rate-limit";

// Helper: Get setting value from MongoDB first, then fall back to .env
async function getSetting(key: string, envKey: string): Promise<string> {
  try {
    const setting = await Settings.findOne({ key }).lean();
    if (setting && setting.value) return setting.value;
  } catch {}
  return process.env[envKey] || "";
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting: 5 payment requests per minute per IP
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "unknown";
    const { allowed, remaining } = rateLimit(ip, { windowMs: 60000, maxRequests: 5 });
    if (!allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak request. Coba lagi dalam 1 menit." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }

    await connectDB();

    const CASHIFY_BASE_URL = process.env.CASHIFY_BASE_URL || "https://cashify.my.id";
    const CASHIFY_LICENSE_KEY = await getSetting("cashify_license", "CASHIFY_LICENSE_KEY");
    const CASHIFY_QR_ID = await getSetting("cashify_qr_id", "CASHIFY_QR_ID");

    const body = await request.json();
    const {
      amount,
      useUniqueCode = true,
      packageIds = ["com.orderkuota.app"],
      expiredInMinutes = 5,
      customerName,
      customerPhone,
      country = "ID",
      currency = "IDR",
      displayAmount,
    } = body;

    // Sanitize user inputs
    const safeName = sanitizeInput(customerName || "Anonim");
    const safePhone = sanitizeInput(customerPhone || "");

    if (!CASHIFY_LICENSE_KEY) {
      return NextResponse.json(
        { error: "Server configuration error: Missing license key" },
        { status: 500 }
      );
    }

    if (!amount || amount < 1) {
      return NextResponse.json(
        { error: "Amount is required and must be greater than 0" },
        { status: 400 }
      );
    }

    // Call Cashify API to generate QRIS payment
    const endpoint = `${CASHIFY_BASE_URL}/api/generate/qris`;
    const requestBody = {
      id: CASHIFY_QR_ID,
      amount,
      useUniqueCode,
      packageIds,
      expiredInMinutes,
    };

    console.log("Sending to Cashify:", JSON.stringify(requestBody));

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "x-license-key": CASHIFY_LICENSE_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Cashify API error:", JSON.stringify(data));
      return NextResponse.json(
        { error: "Failed to generate payment", details: data },
        { status: response.status }
      );
    }

    console.log("Cashify API response:", JSON.stringify(data, null, 2));

    // ============================================
    // Extract transaction ID from Cashify response
    // ============================================
    const responseData = data.data || data;

    const transactionId =
      responseData.transactionId ||
      responseData.transaction_id ||
      responseData.trxId ||
      responseData.trx_id ||
      responseData.orderId ||
      responseData.order_id ||
      responseData.referenceId ||
      responseData.reference_id ||
      responseData.id ||
      data.transactionId ||
      data.transaction_id ||
      null;

    // If no transactionId found in Cashify response, generate a unique one
    const finalTransactionId = transactionId || `UPN${Date.now()}${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    console.log("Transaction ID resolved:", finalTransactionId, transactionId ? "(from Cashify)" : "(GENERATED)");

    // Calculate expiration time
    const expMinutes = responseData.expiredInMinutes || responseData.expired_in_minutes || expiredInMinutes || 5;
    const expiredAt = new Date(Date.now() + expMinutes * 60 * 1000);

    // Extract QR string
    const qrString =
      responseData.qr_string ||
      responseData.qrString ||
      responseData.qr ||
      responseData.qrStringUrl ||
      responseData.qr_url ||
      responseData.qrUrl ||
      "";

    // Extract amounts from Cashify response
    const originalAmount = responseData.originalAmount || responseData.original_amount || amount;
    const totalAmount = responseData.totalAmount || responseData.total_amount || amount;
    const uniqueNominal = responseData.uniqueNominal || responseData.unique_nominal || 0;
    const adminFee = responseData.adminFee || responseData.admin_fee || 0;

    console.log("Extracted data:", {
      transactionId: finalTransactionId,
      qrString: qrString ? `${qrString.substring(0, 30)}...` : "EMPTY",
      originalAmount,
      totalAmount,
      uniqueNominal,
      adminFee,
      expiredAt: expiredAt.toISOString(),
    });

    // ============================================
    // Save transaction to MongoDB Atlas
    // ============================================
    let dbSaved = false;
    try {
      await connectDB();

      const transactionData = {
        transactionId: finalTransactionId,
        customerName: safeName,
        customerPhone: safePhone,
        amount: originalAmount,
        totalAmount: totalAmount,
        uniqueNominal: uniqueNominal,
        adminFee: adminFee,
        qrString: qrString,
        status: "pending" as const,
        paymentMethod: "QRIS V1",
        country: country || "ID",
        currency: currency || "IDR",
        expiredAt: expiredAt,
      };

      const savedDoc = await Transaction.create(transactionData);
      dbSaved = true;
      console.log("Transaction saved to MongoDB:", savedDoc.transactionId || savedDoc._id?.toString());
    } catch (dbError) {
      console.error("Failed to save transaction to MongoDB:", dbError);
      // Still return payment data — payment was already generated via Cashify
    }

    // Build response for frontend — include ALL fields needed for invoice
    const frontendData = {
      ...data,
      data: {
        ...(data.data || {}),
        transactionId: finalTransactionId,
        expiredAt: expiredAt.toISOString(),
        dbSaved,
        qrString,
        originalAmount,
        totalAmount,
        uniqueNominal,
        adminFee,
        country: country || "ID",
        currency: currency || "IDR",
        displayAmount: displayAmount || undefined,
      },
    };

    return NextResponse.json(frontendData);
  } catch (error) {
    console.error("Generate payment error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

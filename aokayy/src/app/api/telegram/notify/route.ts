import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Settings from "@/models/Settings";

// Helper: Get setting from MongoDB first, then .env
async function getSetting(key: string, envKey: string): Promise<string> {
  try {
    const setting = await Settings.findOne({ key }).lean();
    if (setting && setting.value) return setting.value;
  } catch {}
  return process.env[envKey] || "";
}

interface TelegramNotifyPayload {
  transactionId: string;
  amount: number;
  totalAmount?: number;
  uniqueNominal?: number;
  adminFee?: number;
  status: "pending" | "paid" | "success" | "expired" | "cancel";
  customerName?: string;
  customerPhone?: string;
  paymentMethod?: string;
  country?: string;
  currency?: string;
  expiredAt?: string;
  displayAmount?: number;
}

function formatCurrency(amount: number, currency: string = "IDR"): string {
  if (currency === "MYR") {
    return new Intl.NumberFormat("ms-MY", {
      style: "currency",
      currency: "MYR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}

function getStatusEmoji(status: string): string {
  switch (status) {
    case "pending": return "⏳";
    case "paid":
    case "success": return "✅";
    case "expired": return "⌛";
    case "cancel": return "❌";
    default: return "📋";
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "pending": return "MENUNGGU PEMBAYARAN";
    case "paid":
    case "success": return "PEMBAYARAN BERHASIL";
    case "expired": return "TRANSAKSI EXPIRED";
    case "cancel": return "DIBATALKAN";
    default: return status.toUpperCase();
  }
}

// Server-side dedup: prevent duplicate notifications within 30 seconds
const recentlySent = new Map<string, number>();
const DEDUP_WINDOW_MS = 30000;

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const TELEGRAM_BOT_TOKEN = await getSetting("telegram_bot_token", "TELEGRAM_BOT_TOKEN");
    const TELEGRAM_ADMIN_ID = await getSetting("telegram_admin_id", "TELEGRAM_ADMIN_ID");

    const body: TelegramNotifyPayload = await request.json();
    const {
      transactionId,
      amount,
      totalAmount,
      uniqueNominal,
      adminFee,
      status,
      customerName,
      customerPhone,
      paymentMethod,
      country,
      currency,
      expiredAt,
      displayAmount,
    } = body;

    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_ADMIN_ID) {
      return NextResponse.json(
        { error: "Telegram configuration missing" },
        { status: 500 }
      );
    }

    // Server-side dedup check — use transactionId + status as key
    const dedupKey = `${transactionId}-${status}`;
    const now = Date.now();
    const lastSent = recentlySent.get(dedupKey);
    if (lastSent && now - lastSent < DEDUP_WINDOW_MS) {
      console.log(`[DEDUP] Skipping duplicate notification: ${dedupKey}`);
      return NextResponse.json({ success: true, message: "Duplicate notification skipped", deduped: true });
    }
    recentlySent.set(dedupKey, now);

    // Clean up old entries (prevent memory leak)
    for (const [key, timestamp] of recentlySent) {
      if (now - timestamp > DEDUP_WINDOW_MS * 2) {
        recentlySent.delete(key);
      }
    }

    const statusLabel = getStatusLabel(status);
    const emoji = getStatusEmoji(status);
    const finalTotal = totalAmount || amount;
    const curr = currency || "IDR";
    const displayAmt = displayAmount || finalTotal;
    const countryLabel = country === "MY" ? "Malaysia" : "Indonesia";
    const locale = curr === "MYR" ? "ms-MY" : "id-ID";
    const timeZone = country === "MY" ? "Asia/Kuala_Lumpur" : "Asia/Jakarta";

    console.log("[NOTIFY] Sending text-only notification:", {
      transactionId,
      status,
      amount,
      totalAmount: finalTotal,
      uniqueNominal,
      adminFee,
      displayAmount: displayAmt,
      currency: curr,
    });

    // Format expiry time
    let expiryText = "-";
    if (expiredAt) {
      try {
        expiryText = new Date(expiredAt).toLocaleString(locale, {
          timeZone,
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch {
        expiryText = String(expiredAt);
      }
    }

    // Build fee breakdown lines
    const feeLines: string[] = [];
    if (uniqueNominal && uniqueNominal > 0) {
      feeLines.push(`  🔹 Kode Unik: +${formatCurrency(uniqueNominal, curr)}`);
    }
    if (adminFee && adminFee > 0) {
      feeLines.push(`  🔹 Admin Fee: +${formatCurrency(adminFee, curr)}`);
    }
    const feeText = feeLines.length > 0 ? `\n${feeLines.join("\n")}` : "";

    // ============================================
    // TEXT ONLY notification — clean Markdown format
    // ============================================
    const message = `${emoji} *UpinPay — ${statusLabel}*

┌──────────────────────────────
│ 💰 *Nominal:* ${formatCurrency(amount, curr)}${feeText}
│ 💵 *Total Bayar:* *${formatCurrency(displayAmt, curr)}*
└──────────────────────────────

📋 *Invoice:* \`${transactionId}\`
💳 *Metode:* ${paymentMethod || "QRIS V1"}
🌍 *Negara:* ${countryLabel}
💱 *Currency:* ${curr}

👤 *Nama:* ${customerName || "Anonim"}
📱 *WhatsApp:* ${customerPhone || "-"}

⏰ *Berlaku Hingga:* ${expiryText}

━━━━━━━━━━━━━━━━━━━━
_Powered by UpinPay_`.trim();

    const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const response = await fetch(telegramUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_ADMIN_ID,
        text: message,
        parse_mode: "Markdown",
      }),
    });

    const data = await response.json();

    if (!data.ok) {
      console.error("[NOTIFY] Telegram API error:", data);
      return NextResponse.json(
        { error: "Failed to send Telegram notification", details: data },
        { status: 500 }
      );
    }

    console.log("[NOTIFY] Text notification sent successfully");
    return NextResponse.json({
      success: true,
      message: "Text notification sent",
      imageSent: false,
    });
  } catch (error) {
    console.error("[NOTIFY] Telegram notify error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

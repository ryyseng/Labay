// ============================================
// UpinPay - WhatsApp Notification via Fonnte API
// TEXT ONLY — No image/file attachments
// Reads settings from MongoDB first, then falls back to .env
// ============================================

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

interface WhatsAppNotifyPayload {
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
    case "pending": return "\u23F3";
    case "paid":
    case "success": return "\u2705";
    case "expired": return "\u231B";
    case "cancel": return "\u274C";
    default: return "\uD83D\uDCCB";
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

/**
 * Format customer phone number to international format
 */
function formatCustomerPhone(phone: string, country: string): string | null {
  if (!phone) return null;
  let cleaned = phone.replace(/[\s\-]/g, "");
  if (country === "MY") {
    // Malaysia: input is +60xxxxxxxxxx
    if (cleaned.startsWith("+60")) cleaned = cleaned.substring(1); // Remove +, keep 60xxxxxxxxxx
    else if (cleaned.startsWith("60")) cleaned = cleaned; // Already has country code
    else if (cleaned.startsWith("0")) cleaned = "60" + cleaned.substring(1); // 01xxx -> 60xxx
    else cleaned = "60" + cleaned;
  } else {
    // Indonesia: input is 08xxxxxxxxxx
    if (cleaned.startsWith("08")) cleaned = "62" + cleaned.substring(1); // 08xxx -> 628xxx
    else if (cleaned.startsWith("+62")) cleaned = cleaned.substring(1); // +62xxx -> 62xxx
    else if (cleaned.startsWith("62")) cleaned = cleaned; // Already has country code
    else if (cleaned.startsWith("0")) cleaned = "62" + cleaned.substring(1); // 0xxx -> 62xxx
    else cleaned = "62" + cleaned;
  }
  return cleaned;
}

// Server-side dedup
const recentlySent = new Map<string, number>();
const DEDUP_WINDOW_MS = 30000;

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const FONNTE_API_KEY = await getSetting("fonnte_api_key", "FONNTE_API_KEY");
    const FONNTE_ADMIN_NUMBER = await getSetting("fonnte_admin_number", "FONNTE_ADMIN_NUMBER") || "6283856801224";

    const body: WhatsAppNotifyPayload = await request.json();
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

    if (!FONNTE_API_KEY) {
      console.warn("[WA-NOTIFY] Fonnte API key not configured, skipping");
      return NextResponse.json(
        { error: "Fonnte API key not configured" },
        { status: 500 }
      );
    }

    // Dedup check
    const dedupKey = `wa-${transactionId}-${status}`;
    const now = Date.now();
    const lastSent = recentlySent.get(dedupKey);
    if (lastSent && now - lastSent < DEDUP_WINDOW_MS) {
      return NextResponse.json({ success: true, message: "Duplicate skipped", deduped: true });
    }
    recentlySent.set(dedupKey, now);
    for (const [key, timestamp] of recentlySent) {
      if (now - timestamp > DEDUP_WINDOW_MS * 2) recentlySent.delete(key);
    }

    const statusLabel = getStatusLabel(status);
    const emoji = getStatusEmoji(status);
    const finalTotal = totalAmount || amount;
    const curr = currency || "IDR";
    const displayAmt = displayAmount || finalTotal;
    const countryLabel = country === "MY" ? "Malaysia" : "Indonesia";
    const countryCode = country === "MY" ? "60" : "62";
    const locale = curr === "MYR" ? "ms-MY" : "id-ID";
    const timeZone = country === "MY" ? "Asia/Kuala_Lumpur" : "Asia/Jakarta";

    // Format expiry time
    let expiryText = "-";
    if (expiredAt) {
      try {
        expiryText = new Date(expiredAt).toLocaleString(locale, {
          timeZone, year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
        });
      } catch { expiryText = String(expiredAt); }
    }

    // Fee breakdown
    const feeLines: string[] = [];
    if (uniqueNominal && uniqueNominal > 0) feeLines.push(`  \uD83D\uDD39 Kode Unik: +${formatCurrency(uniqueNominal, curr)}`);
    if (adminFee && adminFee > 0) feeLines.push(`  \uD83D\uDD39 Admin Fee: +${formatCurrency(adminFee, curr)}`);
    const feeText = feeLines.length > 0 ? `\n${feeLines.join("\n")}` : "";

    // Admin notification text
    const adminMessage = `${emoji} *UpinPay — ${statusLabel}*

\uD83D\uDCB0 *Nominal:* ${formatCurrency(amount, curr)}${feeText}
\uD83D\uDCB5 *Total Bayar:* *${formatCurrency(displayAmt, curr)}*

\uD83D\uDCCB *Invoice:* ${transactionId}
\uD83D\uDCB3 *Metode:* ${paymentMethod || "QRIS V1"}
\uD83C\uDF0D *Negara:* ${countryLabel}
\uD83D\uDCB1 *Currency:* ${curr}

\uD83D\uDC64 *Nama:* ${customerName || "Anonim"}
\uD83D\uDCF1 *WhatsApp:* ${customerPhone || "-"}

\u23F0 *Berlaku Hingga:* ${expiryText}

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
_Powered by UpinPay_`.trim();

    // Send admin notification (text only)
    // IMPORTANT: Use the admin number's own country code, NOT the payment country code
    // The admin number is Indonesian (62), so detect from the number itself
    const adminCountryCode = FONNTE_ADMIN_NUMBER.startsWith("60") ? "60" : "62";
    const fonnteUrl = "https://api.fonnte.com/send";
    let adminSent = false;

    try {
      const formData = new FormData();
      formData.append("target", FONNTE_ADMIN_NUMBER);
      formData.append("message", adminMessage);
      formData.append("countryCode", adminCountryCode);

      const response = await fetch(fonnteUrl, {
        method: "POST",
        headers: { Authorization: FONNTE_API_KEY },
        body: formData,
      });

      const data = await response.json();
      console.log("[WA-NOTIFY] Admin notification response:", JSON.stringify(data));

      if (data.status === true || data.status === "true" || data.code === 200) {
        adminSent = true;
      } else {
        console.error("[WA-NOTIFY] Admin send failed:", JSON.stringify(data));
      }
    } catch (err) {
      console.error("[WA-NOTIFY] Admin send error:", err);
    }

    // Send customer notification — ONLY for successful payments
    let customerNotified = false;

    if ((status === "success" || status === "paid") && customerPhone) {
      try {
        const formattedPhone = formatCustomerPhone(customerPhone, country || "ID");
        if (formattedPhone) {
          const shortId = transactionId.length > 12 ? transactionId.substring(0, 12) + "..." : transactionId;
          // Use the customer's own country code for their number
          const customerCountryCode = formattedPhone.startsWith("60") ? "60" : "62";

          const customerMessage = `\u2728 *Terima Kasih, ${customerName || "Kak"}!* \u2728

Pembayaran kamu di *UpinPay* sudah berhasil dikonfirmasi! \uD83C\uDF89

\uD83D\uDCB0 *Total Bayar:* ${formatCurrency(displayAmt, curr)}
\uD83D\uDCCB *Invoice:* ${shortId}
\uD83D\uDCB3 *Metode:* ${paymentMethod || "QRIS V1"}
\uD83C\uDF0D *Negara:* ${countryLabel}

Semoga harimu menyenangkan! \uD83C\uDF1F
Kalau butuh bayar lagi — UpinPay selalu siap bantu! \uD83D\uDCAA

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
_Powered by UpinPay_ \u2764\uFE0F`.trim();

          const customerFormData = new FormData();
          customerFormData.append("target", formattedPhone);
          customerFormData.append("message", customerMessage);
          customerFormData.append("countryCode", customerCountryCode);

          console.log("[WA-NOTIFY] Sending customer notification to:", formattedPhone, "countryCode:", customerCountryCode);

          const customerResponse = await fetch(fonnteUrl, {
            method: "POST",
            headers: { Authorization: FONNTE_API_KEY },
            body: customerFormData,
          });

          const customerData = await customerResponse.json();
          console.log("[WA-NOTIFY] Customer response:", JSON.stringify(customerData));

          if (customerData.status === true || customerData.status === "true" || customerData.code === 200) {
            customerNotified = true;
          } else {
            console.error("[WA-NOTIFY] Customer notification failed:", JSON.stringify(customerData));
          }
        }
      } catch (customerError) {
        console.error("[WA-NOTIFY] Customer notification error (non-fatal):", customerError);
      }
    }

    if (adminSent) {
      return NextResponse.json({
        success: true,
        message: "WhatsApp text notification sent",
        customerNotified,
      });
    } else {
      return NextResponse.json(
        { error: "Failed to send WhatsApp notification", customerNotified },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("[WA-NOTIFY] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

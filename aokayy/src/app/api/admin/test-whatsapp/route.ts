import { NextResponse } from "next/server";
import Settings from "@/models/Settings";

export async function POST() {
  try {
    // Get Fonnte settings from DB first, fallback to env
    const { default: connectDB } = await import("@/lib/mongodb");
    await connectDB();

    let apiKey = process.env.FONNTE_API_KEY || "";
    let adminNumber = process.env.FONNTE_ADMIN_NUMBER || "";

    // Try to get from MongoDB
    const dbApiKey = await Settings.findOne({ key: "fonnte_api_key" }).lean();
    const dbAdminNumber = await Settings.findOne({ key: "fonnte_admin_number" }).lean();

    if (dbApiKey?.value) apiKey = dbApiKey.value;
    if (dbAdminNumber?.value) adminNumber = dbAdminNumber.value;

    if (!apiKey || !adminNumber) {
      return NextResponse.json(
        { success: false, message: "Fonnte API Key atau Admin Number belum dikonfigurasi!" },
        { status: 400 }
      );
    }

    // Send test message via Fonnte API
    const testMessage = `🟢 *UpinPay Test*\n\nKoneksi WhatsApp (Fonnte) berhasil!\n⏰ ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}`;

    const response = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: apiKey,
      },
      body: JSON.stringify({
        target: adminNumber,
        message: testMessage,
      }),
    });

    const data = await response.json();

    if (!data.status) {
      return NextResponse.json(
        { success: false, message: `Fonnte error: ${data.reason || data.message || "Unknown error"}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, message: "Test message berhasil dikirim ke WhatsApp!" });
  } catch (error: unknown) {
    console.error("WhatsApp test error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: `Gagal mengirim test: ${msg}` },
      { status: 500 }
    );
  }
}

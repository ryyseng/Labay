import { NextResponse } from "next/server";
import Settings from "@/models/Settings";

export async function POST() {
  try {
    // Get Telegram settings from DB first, fallback to env
    const { default: connectDB } = await import("@/lib/mongodb");
    await connectDB();

    let botToken = process.env.TELEGRAM_BOT_TOKEN || "";
    let chatId = process.env.TELEGRAM_ADMIN_ID || "";

    // Try to get from MongoDB
    const dbBotToken = await Settings.findOne({ key: "telegram_bot_token" }).lean();
    const dbChatId = await Settings.findOne({ key: "telegram_admin_id" }).lean();

    if (dbBotToken?.value) botToken = dbBotToken.value;
    if (dbChatId?.value) chatId = dbChatId.value;

    if (!botToken || !chatId) {
      return NextResponse.json(
        { success: false, message: "Bot Token atau Chat ID belum dikonfigurasi!" },
        { status: 400 }
      );
    }

    // Send test message via Telegram Bot API
    const testMessage = `🟢 *UpinPay Test*\n\nKoneksi Telegram berhasil!\n⏰ ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}`;

    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: testMessage,
          parse_mode: "Markdown",
        }),
      }
    );

    const data = await response.json();

    if (!data.ok) {
      return NextResponse.json(
        { success: false, message: `Telegram error: ${data.description || "Unknown error"}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, message: "Test message berhasil dikirim ke Telegram!" });
  } catch (error: unknown) {
    console.error("Telegram test error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, message: `Gagal mengirim test: ${msg}` },
      { status: 500 }
    );
  }
}

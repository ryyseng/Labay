import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Settings from "@/models/Settings";

// All configurable setting keys with their .env fallbacks and metadata
const SETTING_KEYS: Record<string, { envKey: string; label: string; group: string; type?: string }> = {
  // Payment
  cashify_license: { envKey: "CASHIFY_LICENSE_KEY", label: "Cashify License Key", group: "payment" },
  cashify_qr_id: { envKey: "CASHIFY_QR_ID", label: "Cashify QR ID", group: "payment" },
  qris_expiry_minutes: { envKey: "NEXT_PUBLIC_QRIS_EXPIRY_MINUTES", label: "QRIS Expiry (minutes)", group: "payment", type: "number" },
  exchange_rate_idr_myr: { envKey: "EXCHANGE_RATE_IDR_TO_MYR", label: "Exchange Rate IDR→MYR", group: "payment", type: "number" },
  // Telegram
  telegram_bot_token: { envKey: "TELEGRAM_BOT_TOKEN", label: "Bot Token", group: "telegram" },
  telegram_admin_id: { envKey: "TELEGRAM_ADMIN_ID", label: "Admin Chat ID", group: "telegram" },
  // WhatsApp / Fonnte
  fonnte_api_key: { envKey: "FONNTE_API_KEY", label: "Fonnte API Key", group: "whatsapp" },
  fonnte_admin_number: { envKey: "FONNTE_ADMIN_NUMBER", label: "Admin Number", group: "whatsapp" },
  // Branding
  logo_url: { envKey: "NEXT_PUBLIC_LOGO_URL", label: "Logo URL", group: "branding" },
  qris_logo_url: { envKey: "NEXT_PUBLIC_QRIS_LOGO_URL", label: "QRIS Logo URL", group: "branding" },
  whatsapp_number: { envKey: "NEXT_PUBLIC_WHATSAPP_NUMBER", label: "WhatsApp Number", group: "branding" },
  whatsapp_channel: { envKey: "NEXT_PUBLIC_WHATSAPP_CHANNEL", label: "WhatsApp Channel", group: "branding" },
  // Slogan & Appearance
  slogan: { envKey: "", label: "Website Slogan", group: "appearance" },
  slogan_enabled: { envKey: "", label: "Show Slogan", group: "appearance", type: "boolean" },
  custom_logo_upload: { envKey: "", label: "Custom Logo (URL)", group: "appearance" },
  banner_1_url: { envKey: "", label: "Banner 1 URL", group: "appearance" },
  banner_2_url: { envKey: "", label: "Banner 2 URL", group: "appearance" },
  banner_3_url: { envKey: "", label: "Banner 3 URL", group: "appearance" },
  banner_enabled: { envKey: "", label: "Enable Banner Carousel", group: "appearance", type: "boolean" },
  banner_interval: { envKey: "", label: "Banner Slide Interval (seconds)", group: "appearance", type: "number" },
  // Music
  music_url: { envKey: "", label: "Background Music URL", group: "music" },
  music_enabled: { envKey: "", label: "Enable Music", group: "music", type: "boolean" },
  music_autoplay: { envKey: "", label: "Autoplay Music", group: "music", type: "boolean" },
  // Security
  admin_password: { envKey: "ADMIN_PASSWORD", label: "Admin Password", group: "security", type: "password" },
};

export async function GET() {
  try {
    await connectDB();

    // Fetch all settings from MongoDB
    const dbSettings = await Settings.find({}).lean();
    const settingsMap = new Map(dbSettings.map((s) => [s.key, s.value]));

    // Build response with MongoDB values falling back to .env
    const settings: Record<string, { value: string; label: string; group: string; source: string; type?: string }> = {};
    for (const [key, config] of Object.entries(SETTING_KEYS)) {
      const dbValue = settingsMap.get(key);
      const envValue = process.env[config.envKey] || "";
      settings[key] = {
        value: dbValue !== undefined ? dbValue : envValue,
        label: config.label,
        group: config.group,
        source: dbValue !== undefined ? "mongodb" : "env",
        type: config.type,
      };
    }

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    await connectDB();

    const { settings } = await request.json() as { settings: Record<string, string> };

    if (!settings || typeof settings !== "object") {
      return NextResponse.json(
        { success: false, message: "Invalid settings data" },
        { status: 400 }
      );
    }

    // Validate that all keys are known
    const validKeys = Object.keys(SETTING_KEYS);
    const updates: Promise<unknown>[] = [];

    for (const [key, value] of Object.entries(settings)) {
      if (!validKeys.includes(key)) continue;

      const config = SETTING_KEYS[key];
      updates.push(
        Settings.findOneAndUpdate(
          { key },
          { value, group: config.group, label: config.label, updatedAt: new Date() },
          { upsert: true, new: true }
        )
      );
    }

    await Promise.all(updates);

    return NextResponse.json({ success: true, message: "Settings saved successfully!" });
  } catch (error) {
    console.error("Error saving settings:", error);
    return NextResponse.json(
      { success: false, message: "Failed to save settings" },
      { status: 500 }
    );
  }
}

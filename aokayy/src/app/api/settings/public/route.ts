// ============================================
// UpinPay - Public Settings API
// Returns only non-sensitive settings for frontend display
// (slogan, logo, music, etc.)
// ============================================

import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Settings from "@/models/Settings";

export async function GET() {
  try {
    await connectDB();

    // Only fetch public (non-sensitive) settings
    const publicKeys = [
      "slogan",
      "slogan_enabled",
      "custom_logo_upload",
      "logo_url",
      "music_url",
      "music_enabled",
      "music_autoplay",
      "qris_expiry_minutes",
      "banner_1_url",
      "banner_2_url",
      "banner_3_url",
      "banner_enabled",
      "banner_interval",
    ];

    const dbSettings = await Settings.find({ key: { $in: publicKeys } }).lean();
    const settingsMap = new Map(dbSettings.map((s) => [s.key, s.value]));

    const publicSettings: Record<string, string> = {};

    for (const key of publicKeys) {
      const dbValue = settingsMap.get(key);
      if (dbValue !== undefined) {
        publicSettings[key] = dbValue;
      }
    }

    // Fallback to env for logo_url if not in DB
    if (!publicSettings.logo_url && process.env.NEXT_PUBLIC_LOGO_URL) {
      publicSettings.logo_url = process.env.NEXT_PUBLIC_LOGO_URL;
    }
    if (!publicSettings.qris_expiry_minutes && process.env.NEXT_PUBLIC_QRIS_EXPIRY_MINUTES) {
      publicSettings.qris_expiry_minutes = process.env.NEXT_PUBLIC_QRIS_EXPIRY_MINUTES;
    }

    return NextResponse.json({ success: true, settings: publicSettings });
  } catch (error) {
    console.error("Error fetching public settings:", error);
    return NextResponse.json(
      { success: false, settings: {} },
      { status: 500 }
    );
  }
}

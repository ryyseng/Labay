import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();
    const adminPassword = process.env.ADMIN_PASSWORD || "upinpay2024";

    if (!password || password !== adminPassword) {
      return NextResponse.json(
        { success: false, message: "Password salah!" },
        { status: 401 }
      );
    }

    return NextResponse.json({ success: true, message: "Login berhasil!" });
  } catch {
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}

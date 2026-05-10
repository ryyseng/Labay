import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    name: "UpinPay",
    version: "2.0.0",
    description: "QRIS Payment Gateway dengan tema Upin & Ipin",
    database: "MongoDB Atlas + Mongoose",
    status: "running",
  });
}

import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      message: "Attend QR is healthy.",
    },
    {
      status: 200,
    },
  );
}

import { NextResponse } from "next/server";
import { MIKE_KAYIHURA_STREAM_URL } from "@/config/mikeKayihuraStream";

export function GET() {
  return NextResponse.redirect(MIKE_KAYIHURA_STREAM_URL);
}

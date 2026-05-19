import { NextResponse } from "next/server";

const MIKE_KAYIHURA_STREAM_URL =
  "https://murika.live/en/browse/streams/d12fd76b-b1fd-42f0-a1bd-89d3434fd38a/player?autoplay=1&eventId=6654287b-c6dc-4d68-8c30-3158e0840c21";

export function GET() {
  return NextResponse.redirect(MIKE_KAYIHURA_STREAM_URL);
}

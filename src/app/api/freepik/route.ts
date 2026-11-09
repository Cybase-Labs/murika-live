import { NextResponse } from "next/server";

export const runtime = "nodejs"; // keep it server-side

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get("title") || "").trim().slice(0, 120);

  if (!title) {
    return NextResponse.json({ ok: false, error: "Missing title" }, { status: 400 });
  }

  const apiKey = process.env.FREEPIK_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ ok: false, error: "Missing FREEPIK_API_KEY" }, { status: 500 });
  }

  // Build Freepik request
  const url = new URL("https://api.freepik.com/v1/resources"); // :contentReference[oaicite:2]{index=2}
  url.searchParams.set("term", title);          // search term (job title)
  url.searchParams.set("page", "1");
  url.searchParams.set("limit", "1");           // just one image

  // Optional ideas (only if your Freepik docs/account supports these filters):
  // url.searchParams.set("filters[content_type]", "photo");
  // url.searchParams.set("filters[orientation]", "horizontal");

  const r = await fetch(url.toString(), {
    headers: { "x-freepik-api-key": apiKey },   // :contentReference[oaicite:3]{index=3}
    cache: "no-store",
  });

  if (!r.ok) {
    const text = await r.text().catch(() => "");
    return NextResponse.json({ ok: false, error: "Freepik error", details: text }, { status: 502 });
  }

  const json = await r.json();

  const first = json?.data?.[0];
  const imageUrl =
    first?.image?.source?.url || null;          // response contains image.source.url :contentReference[oaicite:4]{index=4}

  const licenseUrl = first?.licenses?.[0]?.url || null; // license info is returned :contentReference[oaicite:5]{index=5}

  return NextResponse.json({
    ok: true,
    imageUrl,
    licenseUrl,
    resource: {
      id: first?.id,
      title: first?.title,
      pageUrl: first?.url,
    },
  });
}

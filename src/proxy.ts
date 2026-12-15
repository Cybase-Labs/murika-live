import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { defaultLocale, locales } from "@/i18n/config";

const PRIVATE_PATH =
  /^\/(?:(?:en|fr|rw)\/)?(?:signin|signup|login|forgot-password|reset-password|verify|complete-profile|profile|dashboard|my-shows|watch-history|moderation|creator|streaming-schedule|events\/create|events\/[^/]+\/(?:edit|registrations)|browse\/videos\/[^/]+\/pay)(?:\/|$)/;

const LOCALE_COOKIE = "NEXT_LOCALE";

function isLocale(value: string | undefined | null): value is (typeof locales)[number] {
  return Boolean(value && (locales as readonly string[]).includes(value));
}

function resolvePreferredLocale(request: NextRequest) {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookieLocale)) return cookieLocale;

  const acceptLanguage = request.headers.get("accept-language") || "";
  const preferred = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params.find((param) => param.trim().startsWith("q="));
      const quality = qParam ? Number(qParam.split("=")[1]) : 1;
      return { tag: tag.trim().toLowerCase(), quality: Number.isFinite(quality) ? quality : 0 };
    })
    .filter((entry) => entry.tag && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const entry of preferred) {
    const base = entry.tag.split("-")[0];
    if (base === "fr") return "fr";
    if (base === "rw" || base === "kin") return "rw";
    if (base === "en") return "en";
  }

  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/offline" || pathname === "/mikekayihura") {
    return NextResponse.next();
  }

  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

  if (!hasLocale) {
    const locale = pathname === "/" ? resolvePreferredLocale(request) : defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  const response = NextResponse.next();
  if (PRIVATE_PATH.test(pathname)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|_vercel|favicon.ico|.*\\..*).*)"],
};

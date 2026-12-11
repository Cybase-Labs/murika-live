"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type SupportedLocale = "en" | "fr" | "rw";
const LOTTIE_URL = "https://lottie.host/efdd326c-8d1d-43f9-822d-96190e8c6fdd/OKw0Mg1plV.json";

const COPY: Record<SupportedLocale, { title: string; description: string; back: string; goHome: string }> = {
  en: {
    title: "Page Not Found!",
    description: "The page you are looking for might have been moved, deleted, or the link may be incorrect.",
    back: "Go back",
    goHome: "Back to home",
  },
  fr: {
    title: "Page Introuvable!",
    description: "La page que vous recherchez a peut-etre ete deplacee, supprimee ou le lien est incorrect.",
    back: "Retour",
    goHome: "Retour a l'accueil",
  },
  rw: {
    title: "Urupapuro ntirubashije kuboneka!",
    description: "Urupapuro washakaga rushobora kuba rwarimuwe, rwasibwe, cyangwa umurongo wakoreshejwe si wo.",
    back: "Subira inyuma",
    goHome: "Subira ahabanza",
  },
};

function getLocaleFromPath(pathname: string): SupportedLocale {
  const segment = pathname.split("/").filter(Boolean)[0] as SupportedLocale | undefined;
  if (segment === "en" || segment === "fr" || segment === "rw") return segment;
  return "en";
}

export default function LocalizedNotFoundPage() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = getLocaleFromPath(pathname ?? "/");
  const copy = COPY[locale];
  const animationContainerRef = useRef<HTMLDivElement | null>(null);
  const animationInstanceRef = useRef<{ destroy: () => void } | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    const previousHtmlHeight = html.style.height;
    const previousBodyHeight = body.style.height;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.height = "100%";
    body.style.height = "100%";

    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
      html.style.height = previousHtmlHeight;
      body.style.height = previousBodyHeight;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadAnimation = (lottie: any) => {
      if (!animationContainerRef.current || cancelled) return;
      animationInstanceRef.current = lottie.loadAnimation({
        container: animationContainerRef.current,
        renderer: "svg",
        loop: true,
        autoplay: true,
        path: LOTTIE_URL,
      });
    };

    const lottieGlobal = (window as any).lottie;
    if (lottieGlobal) {
      loadAnimation(lottieGlobal);
    } else {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js";
      script.async = true;
      script.onload = () => loadAnimation((window as any).lottie);
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
      animationInstanceRef.current?.destroy();
      animationInstanceRef.current = null;
    };
  }, []);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push(`/${locale}`);
  };

  return (
    <main className="fixed inset-0 z-[100] overflow-hidden bg-white px-6">
      <section className="mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-center py-10 text-center">
        <div className="h-56 w-full max-w-md overflow-hidden rounded-2xl bg-primary/5 md:h-72">
          <div ref={animationContainerRef} className="h-full w-full" aria-label="404 animation" />
        </div>

        <h1 className="mt-6 text-3xl font-semibold text-gray-900 md:text-4xl" style={{ fontFamily: 'var(--font-body)' }}>
          {copy.title}
        </h1>
        <p className="mt-3 max-w-xl text-base text-gray-600 md:text-lg">{copy.description}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="rounded-full border border-primary px-6 py-2.5 text-sm font-medium text-primary transition hover:bg-primary/10"
          >
            {copy.back}
          </button>

          <Link
            href={`/${locale}`}
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {copy.goHome}
          </Link>
        </div>
      </section>
    </main>
  );
}

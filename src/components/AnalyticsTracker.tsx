"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
const googleAnalyticsId = process.env.NEXT_PUBLIC_GA_ID;

export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window !== "undefined" && window.gtag) {
      window.gtag("config", googleAnalyticsId!, {
        page_path: pathname,
      });
    }
  }, [pathname]);

  return null;
}

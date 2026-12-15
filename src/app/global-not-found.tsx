import type { Metadata } from "next";
import "./globals.css";
import LocalizedNotFoundPage from "@/components/LocalizedNotFoundPage";

export const metadata: Metadata = {
  title: "Page Not Found | Murika Live",
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <LocalizedNotFoundPage />
      </body>
    </html>
  );
}

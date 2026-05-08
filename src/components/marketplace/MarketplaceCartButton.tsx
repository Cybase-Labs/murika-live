// src/components/marketplace/MarketplaceCartButton.tsx

"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getMarketplaceCart } from "@/services/marketplace";

type Props = {
  locale: string;
  className?: string;
};

export default function MarketplaceCartButton({ locale, className = "" }: Props) {
  const cartQuery = useQuery({
    queryKey: ["marketplace-cart"],
    queryFn: getMarketplaceCart,
    staleTime: 1000 * 30,
    retry: false,
  });

  const count = cartQuery.data?.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 0;

  return (
    <Link
      href={`/${locale}/marketplace/cart`}
      className={`relative inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gray-950 px-5 text-sm font-black text-white shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#f71849] ${className}`}
    >
      <ShoppingBag className="h-4 w-4" />
      Cart
      {count > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#f71849] px-1 text-[11px] font-black text-white ring-2 ring-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

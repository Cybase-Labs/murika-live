"use client";

import Link from "next/link";
import { ArrowRight, Package2, Sparkles } from "lucide-react";

type MarketplaceCategory = {
  id: string;
  name: string;
};

type MarketplaceVariant = {
  id?: string;
  imageUrl?: string;
  price?: number;
  variant_quantity?: number;
  quantity?: number;
  colorId?: string;
  sizeId?: string;
  color?: { id?: string; name?: string; hexCode?: string } | string;
  size?: { id?: string; name?: string } | string;
};

type MarketplaceProduct = {
  id: string;
  title: string;
  description?: string;
  price?: number;
  material?: string;
  deliveryInfo?: string;
  gallery?: { imageUrl: string; imageId?: string }[];
  images?: string[];
  categories?: MarketplaceCategory[];
  variants?: MarketplaceVariant[];
};

type Props = {
  product: MarketplaceProduct;
  locale: string;
  index: number;
};

const CARD_BACKGROUNDS = [
  { bg: "#FFF1F4", border: "#FFD8E2", accent: "#f71849", soft: "#FFE8EF" },
  { bg: "#FFF7EA", border: "#FBD7A3", accent: "#f98d21", soft: "#FFF1D6" },
  { bg: "#FFFDEB", border: "#F8E68E", accent: "#fed41e", soft: "#FFF8C5" },
  { bg: "#F7FDEB", border: "#D9F0A6", accent: "#aee50b", soft: "#F1FBD6" },
  { bg: "#F6F0FF", border: "#DCCBFF", accent: "#9867f6", soft: "#EFE5FF" },
  { bg: "#F1ECFF", border: "#CFC0FF", accent: "#582898", soft: "#E8DEFF" },
];

function formatMoney(amount?: number) {
  const value = Number(amount || 0);
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(value);
}

function getCover(product: MarketplaceProduct) {
  const gallery = Array.isArray(product.gallery)
    ? product.gallery.map((item) => item.imageUrl).filter(Boolean)
    : [];

  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];

  const variantImage = (product.variants || [])
    .map((item) => item.imageUrl)
    .find(Boolean);

  return gallery[0] || images[0] || variantImage || "/images/placeholder.png";
}

function getStock(product: MarketplaceProduct) {
  const variants = product.variants || [];
  if (variants.length) {
    return variants.reduce(
      (sum, item) => sum + Number(item.variant_quantity ?? item.quantity ?? 0),
      0
    );
  }
  return 0;
}

function resolveColorHex(color?: MarketplaceVariant["color"]) {
  if (!color) return "#f71849";
  if (typeof color === "string") {
    const value = color.toLowerCase();
    if (value.includes("black")) return "#111827";
    if (value.includes("white")) return "#ffffff";
    if (value.includes("blue")) return "#2563eb";
    if (value.includes("green")) return "#16a34a";
    if (value.includes("yellow")) return "#fed41e";
    if (value.includes("orange")) return "#f98d21";
    if (value.includes("purple")) return "#9867f6";
    if (value.includes("pink")) return "#ec4899";
    if (value.includes("red")) return "#f71849";
    return "#f71849";
  }
  return color.hexCode || "#f71849";
}

function resolveColorName(color?: MarketplaceVariant["color"]) {
  if (!color) return "";
  if (typeof color === "string") return color;
  return color.name || "";
}

export default function MarketplaceProductCard({
  product,
  locale,
  index,
}: Props) {
  const palette = CARD_BACKGROUNDS[index % CARD_BACKGROUNDS.length];
  const cover = getCover(product);
  const stock = getStock(product);

  const uniqueColors = Array.from(
    new Map(
      (product.variants || [])
        .map((variant) => {
          const name = resolveColorName(variant.color);
          if (!name) return null;
          return [
            name,
            {
              name,
              hex: resolveColorHex(variant.color),
            },
          ] as const;
        })
        .filter(Boolean) as Array<readonly [string, { name: string; hex: string }]>
    ).values()
  );

  return (
    <Link
      href={`/${locale}/marketplace/${product.id}`}
      className="group block overflow-hidden rounded-[2rem] border bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
      style={{ borderColor: palette.border }}
    >
      <div
        className="relative p-4"
        style={{
          backgroundColor: palette.bg,
        }}
      >
        <div
          className="absolute inset-x-0 top-0 h-24"
          style={{
            background: `linear-gradient(180deg, ${palette.soft} 0%, ${palette.bg} 100%)`,
          }}
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(product.categories || []).slice(0, 2).map((category) => (
              <span
                key={category.id}
                className="rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wide"
                style={{
                  backgroundColor: "#ffffff",
                  color: palette.accent,
                }}
              >
                {category.name}
              </span>
            ))}
          </div>

          <span
            className="rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wide"
            style={{
              backgroundColor: stock > 0 ? "#ffffff" : "#ffe4e6",
              color: stock > 0 ? "#3B424E" : "#b42318",
            }}
          >
            {stock > 0 ? `${stock} in stock` : "Out of stock"}
          </span>
        </div>

        <div className="relative mt-4 overflow-hidden rounded-[1.5rem] border border-white/80 bg-white shadow-sm">
          <img
            src={cover}
            alt={product.title}
            className="h-[260px] w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />

          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/50 via-black/15 to-transparent p-4">
            <div className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-text-black">
              First image = cover
            </div>

            {uniqueColors.length > 0 && (
              <div className="flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5">
                {/* <Sparkles className="h-3.5 w-3.5 text-primary" /> */}
                <span className="text-[11px] font-black uppercase tracking-wide text-text-black">
                  {uniqueColors.length} color
                  {uniqueColors.length === 1 ? "" : "s"}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="p-5">
        <h3 className="line-clamp-2 text-2xl font-black uppercase leading-tight text-text-black transition group-hover:text-primary">
          {product.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm font-medium leading-7 text-secondary">
          {product.description || "Beautifully crafted creator product."}
        </p>

        {uniqueColors.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {uniqueColors.slice(0, 5).map((color) => {
              const isWhite = color.hex.toLowerCase() === "#ffffff";
              return (
                <div
                  key={color.name}
                  className="flex items-center gap-2 rounded-full border border-border-gray bg-light-gray px-2.5 py-1.5"
                >
                  <span
                    className={`h-4 w-4 rounded-full border ${isWhite ? "border-slate-300" : "border-transparent"
                      }`}
                    style={{ backgroundColor: color.hex }}
                  />
                  <span className="text-xs font-black text-text-black">
                    {color.name}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-secondary">
              Starting at
            </p>
            <p className="mt-1 text-2xl font-black text-primary">
              {formatMoney(product.price)}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-light-gray px-4 py-2 text-sm font-black text-text-black transition group-hover:bg-primary group-hover:text-white">
            <Package2 className="h-4 w-4" />
            View product
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>
      </div>
    </Link>
  );
}
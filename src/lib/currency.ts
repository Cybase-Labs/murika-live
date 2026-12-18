const CURRENCY_ALIASES: Record<string, string> = {
  RF: "RWF",
  FRW: "RWF",
};

export function normalizeCurrencyCode(currency?: string | null) {
  const code = String(currency || "RWF").trim().toUpperCase();
  if (!code) return "RWF";
  return CURRENCY_ALIASES[code] || code;
}

export function formatCurrencyAmount(
  amount?: number | string | null,
  currency?: string | null,
  options: { maximumFractionDigits?: number } = {},
) {
  const code = normalizeCurrencyCode(currency);
  const numeric = Number(amount ?? 0);
  const value = Number.isFinite(numeric) ? numeric : 0;
  const maximumFractionDigits =
    options.maximumFractionDigits ?? (code === "RWF" ? 0 : 2);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(value);

  return `${formatted} ${code}`;
}

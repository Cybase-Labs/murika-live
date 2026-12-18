export function formatVodPrice(amount?: number | string, currency?: string | null) {
  const code = String(currency || "RWF").toUpperCase();

  try {
    return new Intl.NumberFormat(code === "RWF" ? "en-RW" : "en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "RWF" ? 0 : 2,
    }).format(Number(amount || 0));
  } catch {
    return `${Number(amount || 0).toLocaleString()} ${code}`;
  }
}

export function formatVodDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatVodDateTime(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getVodPaymentStatusLabel(status?: string | null) {
  switch (String(status || "").toUpperCase()) {
    case "SUCCESS":
      return "Completed";
    case "PENDING":
      return "Pending";
    case "FAILED":
      return "Failed";
    case "REFUNDED":
      return "Refunded";
    default:
      return status ? status.replaceAll("_", " ").toLowerCase() : "Unknown";
  }
}

export function getVodPaymentStatusTone(
  status?: string | null,
): "green" | "yellow" | "red" | "purple" | "gray" {
  switch (String(status || "").toUpperCase()) {
    case "SUCCESS":
      return "green";
    case "PENDING":
      return "yellow";
    case "FAILED":
      return "red";
    case "REFUNDED":
      return "purple";
    default:
      return "gray";
  }
}

export function extractErrorMessage(error: any, fallback: string) {
  const message = error?.response?.data?.message ?? error?.message;

  if (Array.isArray(message)) return message.join(" ");

  return typeof message === "string" && message.trim().length > 0
    ? message
    : fallback;
}

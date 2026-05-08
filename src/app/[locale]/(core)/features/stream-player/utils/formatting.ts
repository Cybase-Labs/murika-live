
export function formatCompactNumber(value?: number) {
    const num = Number(value || 0);

    if (!Number.isFinite(num) || num <= 0) return "";

    return new Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(num);
}

export function formatMoney(amount?: number | string, currency = "RWF") {
    const value = Number(amount || 0);

    if (value <= 0) return "Free";

    if (currency.toUpperCase() === "RWF") {
        return `${new Intl.NumberFormat("en-RW", {
            maximumFractionDigits: 0,
        }).format(value)} RWF`;
    }

    return new Intl.NumberFormat("en-RW", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
    }).format(value);
}

export function formatDate(value?: string) {
    if (!value) return "To be announced";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "To be announced";

    return new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

export function formatViewerCount(count?: number) {
    if (typeof count !== "number" || !Number.isFinite(count)) return "";

    if (count >= 1000) {
        return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k watching`;
    }

    return `${count} watching`;
}

export function maskPhone(value?: string) {
    if (!value) return "Supporter";

    const clean = value.replace(/\s+/g, "");

    if (clean.length <= 5) return clean;

    return `${clean.slice(0, 3)}***${clean.slice(-3)}`;
}
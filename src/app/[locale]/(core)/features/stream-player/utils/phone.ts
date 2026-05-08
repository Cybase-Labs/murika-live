export function normalizePhone(value: string) {
    const clean = value.replace(/\s+/g, "").replace(/[^\d+]/g, "");

    if (!clean) return "";

    if (clean.startsWith("+250")) {
        return `0${clean.slice(4)}`;
    }

    if (clean.startsWith("250")) {
        return `0${clean.slice(3)}`;
    }

    return clean;
}
export function getViewerUserIdFromToken(token?: string | null) {
    if (!token) return null;

    try {
        const payload = JSON.parse(
            atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
        );

        return payload?.id || payload?.sub || payload?.userId || null;
    } catch {
        return null;
    }
}
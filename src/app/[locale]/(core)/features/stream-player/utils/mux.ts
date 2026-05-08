export function getMuxPlaybackIdFromUrl(playbackUrl?: string) {
    if (!playbackUrl) return "";

    const match = playbackUrl.match(
        /stream\.mux\.com\/([A-Za-z0-9_-]+)(?:\.m3u8)?/,
    );

    return match?.[1] || "";
}

export function getMuxPlaybackTokenFromUrl(playbackUrl?: string) {
    if (!playbackUrl) return "";

    try {
        return new URL(playbackUrl).searchParams.get("token") || "";
    } catch {
        const match = playbackUrl.match(/[?&]token=([^&]+)/);
        return match?.[1] ? decodeURIComponent(match[1]) : "";
    }
}

export function isMuxSignedPlaybackUrl(playbackUrl?: string) {
    return Boolean(getMuxPlaybackTokenFromUrl(playbackUrl));
}
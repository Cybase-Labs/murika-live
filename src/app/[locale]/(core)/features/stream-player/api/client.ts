import { getAuthToken } from "@/services/auth";
import { API_BASE_URL } from "@/config/api";

const RAW_API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    API_BASE_URL;

function buildApiUrl(path: string) {
    const cleanBase = RAW_API_BASE_URL.replace(/\/+$/, "");
    let cleanPath = path.startsWith("/") ? path : `/${path}`;

    if (cleanBase.endsWith("/api/v1") && cleanPath.startsWith("/api/v1")) {
        cleanPath = cleanPath.replace(/^\/api\/v1/, "");
    }

    if (cleanBase.endsWith("/api") && cleanPath.startsWith("/api")) {
        cleanPath = cleanPath.replace(/^\/api/, "");
    }

    return `${cleanBase}${cleanPath}`;
}

export async function apiFetch<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    const token = getAuthToken();

    const response = await fetch(buildApiUrl(path), {
        ...options,
        headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        },
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
        ? await response.json().catch(() => null)
        : await response.text().catch(() => null);

    if (!response.ok) {
        const message =
            payload?.message ||
            payload?.error ||
            `Request failed with status ${response.status}`;

        const error: any = new Error(message);
        error.status = response.status;
        error.response = {
            status: response.status,
            data: payload,
        };
        throw error;
    }

    return payload as T;
}

"use client";

import React, { useEffect, useState, memo, ComponentType, JSX } from "react";
import { useLocaleRouter } from "@/hooks/useLocaleRouter";
import { getCurrentUserProfile } from "@/services/profile";
import {
    clearAllAuthData,
    getAuthToken,
    getRefreshToken,
    refreshAccessToken,
    clearRefreshToken,
    isRefreshTokenExpired,
} from "@/services/auth";
import { isTokenExpired, decodeJWT } from "@/utils/tokenUtils";
import Loading from "@/components/Loading";

const isUnauthorizedError = (error: unknown): boolean => {
    const status = (error as any)?.response?.status;
    return status === 401 || status === 403;
};

type UserRole =
    | "CLIENT"
    | "CREATIVE_ARTIST"
    | "CREATIVE_HUB"
    | "ADMIN"
    | "CREATIVE_SUPPORTER_COMPANY"
    | "CREATIVE_SUPPORTER";

interface WithAuthOptions {
    allowedRoles?: UserRole[];
    redirectTo?: string;
    requireAuth?: boolean;
}

export function withAuth<T extends object>(
    WrappedComponent: ComponentType<T>,
    options?: WithAuthOptions
): ComponentType<T> {
    // Cast memo result explicitly to avoid generic spread issues
    const MemoizedWrapped = memo(WrappedComponent) as ComponentType<T>;

    function WithAuthComponent(props: T): JSX.Element | null {
        const router = useLocaleRouter();

        const [authState, setAuthState] = useState<{
            isAuthorized: boolean;
            isLoading: boolean;
        }>({
            isAuthorized: false,
            isLoading: true,
        });

        const requireAuth = options?.allowedRoles?.length
            ? true
            : options?.requireAuth ?? false;

        useEffect(() => {
            let cancelled = false;

            const checkAuth = async () => {
                const storedRole = localStorage.getItem("userRole") as UserRole | null;

                try {
                    const token = getAuthToken();

                    if (!requireAuth && !token) {
                        if (!cancelled) setAuthState({ isAuthorized: true, isLoading: false });
                        return;
                    }

                    if (requireAuth && !token) {
                        clearAllAuthData();
                        router.push("/signin");
                        return;
                    }

                    if (token && isTokenExpired(token)) {
                        const refreshToken = getRefreshToken();
                        if (refreshToken && !isRefreshTokenExpired()) {
                            try {
                                const newToken = await refreshAccessToken();
                                if (!newToken && requireAuth) {
                                    clearAllAuthData();
                                    clearRefreshToken();
                                    router.push("/signin");
                                    return;
                                }
                            } catch {
                                if (requireAuth) {
                                    clearAllAuthData();
                                    clearRefreshToken();
                                    router.push("/signin");
                                    return;
                                }
                            }
                        } else if (requireAuth) {
                            clearAllAuthData();
                            clearRefreshToken();
                            router.push("/signin");
                            return;
                        }
                    }

                    if (!options?.allowedRoles || options.allowedRoles.length === 0) {
                        if (!cancelled) setAuthState({ isAuthorized: true, isLoading: false });
                        return;
                    }

                    let currentUserRole = storedRole;
                    if (storedRole !== "ADMIN") {
                        try {
                            const profileResponse = await getCurrentUserProfile();
                            currentUserRole = profileResponse.data?.user_type as UserRole;
                        } catch {
                            // Fall back to storedRole
                        }
                    }

                    if (!cancelled) {
                        if (currentUserRole && options.allowedRoles.includes(currentUserRole)) {
                            setAuthState({ isAuthorized: true, isLoading: false });
                        } else {
                            router.push(options.redirectTo || "/profile");
                        }
                    }
                } catch (error) {
                    if (cancelled) return;
                    if (requireAuth && isUnauthorizedError(error)) {
                        clearAllAuthData();
                        router.push("/signin");
                    } else {
                        setAuthState({ isAuthorized: true, isLoading: false });
                    }
                }
            };

            checkAuth();

            return () => {
                cancelled = true;
            };
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, []);

        if (authState.isLoading) {
            return <Loading message="Loading..." fullScreen />;
        }

        if (!authState.isAuthorized) {
            return null;
        }

        // Explicit cast resolves generic spread runtime issue
        return <MemoizedWrapped {...(props as T)} />;
    }

    WithAuthComponent.displayName = `WithAuth(${WrappedComponent.displayName || WrappedComponent.name || "Component"
        })`;

    return WithAuthComponent;
}
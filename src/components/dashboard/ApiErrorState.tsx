"use client";

import { isAxiosError } from "axios";
import { AlertTriangle, LockKeyhole, RefreshCw, ServerOff, WifiOff } from "lucide-react";

type Props = {
  error?: unknown;
  resource: string;
  onRetry: () => void;
  retrying?: boolean;
  compact?: boolean;
};

export function getApiFailure(error: unknown, resource: string) {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  const code = isAxiosError(error) ? error.code : undefined;
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { title: "You’re offline", message: `Reconnect to load ${resource}. Your saved account data has not been changed.`, Icon: WifiOff };
  }
  if (status === 401) return { title: "Your session needs refreshing", message: `Sign in again to load ${resource}.`, Icon: LockKeyhole };
  if (status === 403) return { title: "Access isn’t available", message: `Your account doesn’t have permission to view ${resource}.`, Icon: LockKeyhole };
  if (status === 404) return { title: "This service route isn’t available", message: `The API server did not recognize the ${resource} request. Restart or update the Murika API, then retry.`, Icon: ServerOff };
  if (status && status >= 500) return { title: "Murika is having trouble", message: `The server could not return ${resource} right now. Try again in a moment.`, Icon: ServerOff };
  if (!status || code === "ERR_NETWORK" || code === "ECONNREFUSED") return { title: "Can’t reach the Murika server", message: `Check your internet connection or make sure the Murika API is running, then retry ${resource}.`, Icon: WifiOff };
  return { title: `${resource} couldn’t load`, message: "Something interrupted this request. Try again.", Icon: AlertTriangle };
}

export function ApiErrorState({ error, resource, onRetry, retrying = false, compact = false }: Props) {
  const failure = getApiFailure(error, resource);
  const { Icon } = failure;
  return (
    <div role="alert" className={`flex ${compact ? "gap-3 p-4" : "flex-col items-center gap-4 px-6 py-10 text-center sm:py-14"} rounded-[24px] border border-border bg-background-card shadow-[0_1px_2px_rgba(16,24,40,0.03)]`}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
      <div className={compact ? "min-w-0 flex-1" : "max-w-lg"}>
        <h2 className="font-semibold text-text">{failure.title}</h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">{failure.message}</p>
      </div>
      <button type="button" onClick={onRetry} disabled={retrying} className={`${compact ? "mt-3" : ""} inline-flex items-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle disabled:cursor-wait disabled:opacity-60`}>
        <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} />{retrying ? "Retrying…" : "Try again"}
      </button>
    </div>
  );
}

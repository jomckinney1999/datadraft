"use client";

/**
 * Listens for errors nothing else caught (a throw in an event handler, a
 * rejected promise nobody awaited) and reports them through
 * `lib/report-error.ts`. Mounted once in the root layout; renders nothing.
 *
 * Some "errors" are noise and are skipped: "Script error." (a cross-origin
 * script the browser won't describe), ResizeObserver's loop warning, and
 * anything thrown from a browser extension's own code.
 */

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

const NOISE = [/^Script error\.?$/i, /ResizeObserver loop/i];
const EXTENSION = /(chrome|moz|safari)-extension:\/\//i;

function noisy(message: string, where?: string): boolean {
  return NOISE.some((re) => re.test(message)) || EXTENSION.test(where ?? "");
}

export default function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      const message = e.message || String(e.error ?? "");
      const stack = e.error instanceof Error ? e.error.stack : undefined;
      if (!message || noisy(message, `${e.filename} ${stack ?? ""}`)) return;
      reportError({
        kind: "error",
        message,
        stack,
        source: e.filename ? `${e.filename}:${e.lineno}:${e.colno}` : undefined,
      });
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason;
      const message = r instanceof Error ? r.message : typeof r === "string" ? r : "";
      const stack = r instanceof Error ? r.stack : undefined;
      if (!message || noisy(message, stack)) return;
      reportError({ kind: "rejection", message, stack });
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}

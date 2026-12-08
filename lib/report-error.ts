/**
 * Send a browser error to `/api/report-error`, which prints it to the Vercel
 * logs. Best effort and quiet: it never throws, never retries, sends the same
 * message once per page load and at most a handful per page load, so a loop
 * that throws every frame can't flood the logs or the visitor's network.
 */

export type ErrorReport = {
  kind: "error" | "rejection" | "route";
  message: string;
  stack?: string;
  source?: string;
  digest?: string;
};

const MAX_PER_PAGE = 8;
const sent = new Set<string>();

export function reportError(report: ErrorReport): void {
  try {
    if (typeof window === "undefined" || !report.message) return;
    const key = `${report.kind}:${report.message}`;
    if (sent.has(key) || sent.size >= MAX_PER_PAGE) return;
    sent.add(key);

    const body = JSON.stringify({ ...report, path: window.location.pathname });
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.("/api/report-error", blob)) return;
    void fetch("/api/report-error", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Reporting an error must never cause one.
  }
}

/**
 * A per-instance limit on how often one caller may hit a route: `n` a minute
 * per key (usually the IP). Serverless instances don't share it, so it's a
 * brake on one noisy tab, not a guarantee. Used by the two logging routes.
 */
export function perMinute(limit: number) {
  const hits = new Map<string, { at: number; n: number }>();
  return (key: string): boolean => {
    const now = Date.now();
    const seen = hits.get(key);
    if (!seen || now - seen.at > 60_000) {
      hits.set(key, { at: now, n: 1 });
      if (hits.size > 5_000) hits.clear();
      return true;
    }
    seen.n += 1;
    return seen.n <= limit;
  };
}

export function callerIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

import { createBrowserClient } from "@supabase/ssr";

/**
 * Whether sign-in can work here: a real http(s) URL and a key, the same test
 * middleware.ts uses. Without them createBrowserClient throws, which took
 * /account down to a blank page with an uncaught error (2026-12-07).
 */
export function supabaseConfigured(): boolean {
  return /^https?:\/\//.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "") && Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// Client component usage: `const supabase = createClient()` inside a
// "use client" component. Safe to call on every render — createBrowserClient
// reuses the same underlying instance.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

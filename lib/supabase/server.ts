import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server component / route handler usage: `const supabase = await createClient()`.
// Reads the session from the request's cookies, refreshed by middleware.ts.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component that can't set cookies directly —
            // safe to ignore as long as middleware.ts is refreshing sessions.
          }
        },
      },
    },
  );
}

/**
 * The signed-in user for an account API route, or null: no session, an
 * expired one, or Supabase not configured (a placeholder URL would make the
 * client throw, and a route should answer 401 rather than 500). Every route
 * that acts for an account calls this first, before reading the body.
 */
export async function signedInUser() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http") || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? { supabase, user } : null;
  } catch {
    return null;
  }
}

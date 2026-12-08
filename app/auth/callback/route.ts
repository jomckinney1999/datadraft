import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { EmailOtpType } from "@supabase/supabase-js";

/** The email-link kinds our templates send (`type` in the link). */
const EMAIL_TYPES: EmailOtpType[] = ["email", "signup", "magiclink", "recovery", "invite", "email_change"];

/**
 * Sign-in landing, for the email link and for Continue with Google or GitHub alike.
 * Supabase redirects here with a one-time `code`, which we exchange for a
 * session cookie and then bounce the learner to `next`. A Google or GitHub sign-in that
 * was cancelled or refused comes back with `error` and no code instead.
 *
 * Our own email templates (`supabase/templates/`) link here directly with a
 * `token_hash` and `type` instead, so the link in the email is on our domain,
 * not Supabase's (a link to a different domain than the sender is a spam
 * signal), and it works on any device: a `code` only works in the browser that
 * asked for the email, because PKCE keeps its other half there.
 *
 * `next` is validated as a same-site path before use — taking it raw would be
 * an open redirect, letting anyone send a DataDraft magic link that lands on
 * a page they control.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type") as EmailOtpType | null;
  const emailLink = tokenHash && otpType && EMAIL_TYPES.includes(otpType);
  const rawNext = url.searchParams.get("next") ?? "/account";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//")
    ? rawNext
    : "/account";

  if (!code && !emailLink && url.searchParams.get("error")) {
    return NextResponse.redirect(new URL("/account?error=oauth_failed", url.origin));
  }
  if (!code && !emailLink) {
    return NextResponse.redirect(new URL("/account?error=missing_code", url.origin));
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl?.startsWith("http") || !supabaseKey) {
    return NextResponse.redirect(new URL("/account?error=not_configured", url.origin));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  const { data: session, error } = emailLink
    ? await supabase.auth.verifyOtp({ type: otpType!, token_hash: tokenHash! })
    : await supabase.auth.exchangeCodeForSession(code!);
  if (error) {
    return NextResponse.redirect(new URL("/account?error=link_expired", url.origin));
  }

  // A missing team means this member has never completed the account draft.
  // Route through /account for the cutscene, then return to the page they
  // originally asked for. Existing members with a team skip it entirely.
  // A password reset goes straight to the new-password form.
  if (session.user && !next.startsWith("/account/password")) {
    const { data: progress, error: progressError } = await supabase
      .from("learner_progress")
      .select("favorite_team")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (!progressError && !progress?.favorite_team) {
      const onboarding = new URL("/account", url.origin);
      onboarding.searchParams.set("onboard", "1");
      onboarding.searchParams.set("next", next);
      return NextResponse.redirect(onboarding);
    }
  }

  return NextResponse.redirect(new URL(next, url.origin));
}

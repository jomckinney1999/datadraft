"use client";

// Accounts the usual way: email and password (log in, create an account,
// forgot password), Continue with Google or GitHub once switched on in Supabase,
// and an emailed sign-in link as the fallback.
// The free start on the homepage lands here so a learner becomes a user.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import {
  displayStreak,
  EMPTY_PROGRESS,
  loadProgress,
  saveProgress,
  setFavoriteTeam,
  type Progress,
} from "@/lib/progress";
import {
  pushProgress,
  readPass,
  syncProgress,
  type PassStatus,
} from "@/lib/progress-sync";
import { PASS_PLANS, PAYWALL_LIVE } from "@/lib/season-pass";
import Coach from "@/components/coach";
import GoogleMark from "@/components/google-mark";
import GitHubMark from "@/components/github-mark";
import GoogleSignInButton from "@/components/google-signin-button";
import { DDMark } from "@/components/brand-mark";
import AppNav from "@/components/app-nav";
import LockerCard from "@/components/locker-card";
import WaitlistForm from "@/components/waitlist-form";
import ExportProgress from "@/components/export-progress";
import FeedbackLink from "@/components/feedback-link";
import { SUPPORT_EMAIL } from "@/lib/site";
import TeamDraftScene from "@/components/team-draft-scene";
import type { NflTeamAbbr } from "@/lib/nfl-team-avatars";
import { markFunnel } from "@/lib/funnel";
import { AVATAR_KEY } from "@/lib/avatar";
import { ROLL_CALL_HISTORY_KEY, ROLL_CALL_KEY } from "@/lib/roll-call-store";

type State = "loading" | "signed-out" | "sending" | "sent" | "signed-in";
type Mode = "login" | "signup" | "forgot" | "link";
type OAuthProvider = "google" | "github";
const OAUTH: { id: OAuthProvider; label: string }[] = [
  { id: "google", label: "Google" },
  { id: "github", label: "GitHub" },
];

const MIN_PASSWORD = 8;
const FIELD =
  "w-full rounded-md border border-panel-border bg-night px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-turf";

/**
 * Supabase's auth errors, said the way a person would. A failure on
 * Supabase's side (its email sender rejected, say) can come back as a 500
 * whose message is just "{}", which once showed on the page as-is, so a
 * server error or an empty message gets a sentence instead. `emailing` marks
 * the calls that send an email, where that is nearly always the cause.
 */
function friendly(message: string, status?: number, emailing = false): string {
  const m = (message ?? "").trim().toLowerCase();
  if ((status ?? 0) >= 500 || m === "" || m === "{}") {
    return emailing
      ? "We couldn't send that email just now. Try again in a few minutes, or continue with Google or GitHub."
      : "Something went wrong on our side. Try again in a few minutes.";
  }
  if (m.includes("invalid login credentials")) return "That email and password don't match. Try again, or reset your password.";
  if (m.includes("email not confirmed")) return "Confirm your email first: open the link we sent when you created the account.";
  if (m.includes("already registered") || m.includes("already been registered")) return "There's already an account with that email. Log in instead.";
  if (m.includes("password should be") || m.includes("weak password")) return `Pick a longer password: at least ${MIN_PASSWORD} characters.`;
  if (m.includes("rate limit") || m.includes("security purposes")) return "Too many tries in a short time. Wait a minute and try again.";
  return message;
}

const ERRORS: Record<string, string> = {
  missing_code: "That link was missing its sign-in code. Try requesting a new one.",
  link_expired: "That link has expired or was already used. Request a fresh one.",
  not_configured: "Accounts aren't switched on yet.",
  oauth_failed: "That sign-in didn't finish. Try again, or use your email instead.",
};

/**
 * Where signing in returns you: the dashboard, or a page that sent you here
 * mid-task (?next=/pricing, from a checkout that needed an account). Only a
 * path on this site, so the link can't be used to bounce someone elsewhere.
 */
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "";
  return /^\/(?!\/)[\w\-/]*$/.test(next) ? next : "/dashboard";
}

export default function AccountPage() {
  const [state, setState] = useState<State>("loading");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [sentKind, setSentKind] = useState<"link" | "confirm" | "reset">("link");
  const [who, setWho] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [synced, setSynced] = useState(false);
  const [pass, setPass] = useState<PassStatus | null>(null);
  const [justBought, setJustBought] = useState(false);
  const [portalBusy, setPortalBusy] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [teamDraftOpen, setTeamDraftOpen] = useState(false);
  const [teamDraftRequired, setTeamDraftRequired] = useState(false);
  // Each sign-in provider's button shows only once it's switched on in
  // Supabase (Authentication → Providers), read from the project's public
  // auth settings. Until then a button would land on Supabase's raw
  // "provider is not enabled" error.
  const [providers, setProviders] = useState<{ google: boolean; github: boolean }>({ google: false, github: false });
  const [oauthBusy, setOauthBusy] = useState<OAuthProvider | null>(null);

  const boot = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    if (err) setError(ERRORS[err] ?? "Something went wrong signing you in.");
    const out = params.get("signed_out");
    if (out) {
      setNotice(
        out === "kept"
          ? "You're signed out. Your progress couldn't reach your account just now, so it's kept in this browser and will merge the next time you sign in."
          : "You're signed out on this browser. Your progress is saved to your account and comes back when you sign in.",
      );
    }

    if (!supabaseConfigured()) {
      setProgress(loadProgress());
      setState("signed-out");
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setProgress(loadProgress());
      setState("signed-out");
      return;
    }

    setWho(user.email ?? null);
    setState("signed-in");
    const merged = await syncProgress();
    const current = merged ?? loadProgress();
    setProgress(current);
    setSynced(true);
    if (params.get("onboard") === "1") markFunnel("signup");
    if (params.get("onboard") === "1" || !current.favoriteTeam) {
      setTeamDraftRequired(true);
      setTeamDraftOpen(true);
    }

    if (!PAYWALL_LIVE) return;
    // Back from Stripe: the webhook that grants the Pass can land a few
    // seconds after the redirect, so wait for it briefly before saying so.
    const bought = params.get("checkout") === "success";
    setJustBought(bought);
    let status = await readPass(supabase, user.id);
    for (let i = 0; bought && !status.active && i < 6; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      status = await readPass(supabase, user.id);
    }
    setPass(status);
    if (bought && status.active) {
      const again = await syncProgress();
      if (again) setProgress(again);
    }
  }, []);

  async function openBilling() {
    setPortalBusy(true);
    try {
      const res = await fetch("/api/billing-portal", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (body.url) {
        window.location.href = body.url;
        return;
      }
      setError(body.error ?? "Billing didn't open. Try again in a moment.");
    } catch {
      setError("Billing didn't open. Check your connection and try again.");
    }
    setPortalBusy(false);
  }

  useEffect(() => {
    boot();
  }, [boot]);

  useEffect(() => {
    if (!supabaseConfigured()) return;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { external?: { google?: boolean; github?: boolean } } | null) =>
        setProviders({ google: Boolean(s?.external?.google), github: Boolean(s?.external?.github) }),
      )
      .catch(() => setProviders({ google: false, github: false }));
  }, []);

  async function signInWith(provider: OAuthProvider) {
    setError(null);
    setOauthBusy(provider);
    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        // The same landing as the email link: /auth/callback swaps the code
        // for a session, then the team draft for a new member, then `next`.
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath())}`,
      },
    });
    // On success the browser is already leaving for the provider.
    if (oauthError) {
      setError(oauthError.message);
      setOauthBusy(null);
    }
  }

  // Google's own button on this page hands us an ID token; Supabase turns it
  // into a session here, so nobody is sent to Supabase's address to sign in.
  async function signInWithGoogleToken(token: string, nonce: string) {
    setError(null);
    setOauthBusy("google");
    const supabase = createClient();
    const { data, error: idError } = await supabase.auth.signInWithIdToken({ provider: "google", token, nonce });
    if (idError || !data.user) {
      setError(idError ? friendly(idError.message, idError.status) : "Google sign-in didn't finish. Try again.");
      setOauthBusy(null);
      return;
    }
    // The same landing as /auth/callback: the team draft for a new member,
    // otherwise straight on to where they were going.
    const next = nextPath();
    const { data: row, error: rowError } = await supabase
      .from("learner_progress")
      .select("favorite_team")
      .eq("user_id", data.user.id)
      .maybeSingle();
    window.location.href =
      !rowError && !row?.favorite_team ? `/account?onboard=1&next=${encodeURIComponent(next)}` : next;
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!supabaseConfigured()) {
      setError("Sign-in isn't switched on here yet. Your progress is saved in this browser in the meantime.");
      return;
    }
    if (mode === "link") return sendLink();
    const supabase = createClient();
    const callback = (next: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    setState("sending");

    if (mode === "forgot") {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: callback("/account/password"),
      });
      if (resetError) {
        setError(friendly(resetError.message, resetError.status, true));
        setState("signed-out");
        return;
      }
      setSentKind("reset");
      setState("sent");
      return;
    }

    if (mode === "signup") {
      if (password.length < MIN_PASSWORD) {
        setError(`Pick a longer password: at least ${MIN_PASSWORD} characters.`);
        setState("signed-out");
        return;
      }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callback(nextPath()) },
      });
      if (signUpError) {
        setError(friendly(signUpError.message, signUpError.status, true));
        setState("signed-out");
        return;
      }
      if (data.session) {
        // Email confirmation is off: signed in already. A full load lets the
        // nav and the progress sync see the new session; the team draft opens.
        window.location.href = `/account?onboard=1&next=${encodeURIComponent(nextPath())}`;
        return;
      }
      setSentKind("confirm");
      setState("sent");
      return;
    }

    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) {
      setError(friendly(loginError.message, loginError.status));
      setState("signed-out");
      return;
    }
    window.location.href = nextPath();
  }

  async function sendLink() {
    setError(null);
    if (!supabaseConfigured()) {
      setError("Sign-in isn't switched on here yet. Your progress is saved in this browser in the meantime.");
      return;
    }
    setState("sending");
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        // Signing in lands on the dashboard, not the account page: the reason to
        // log in is to get back to learning, not to look at settings.
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath())}`,
      },
    });
    if (signInError) {
      setError(friendly(signInError.message, signInError.status, true));
      setState("signed-out");
      return;
    }
    setSentKind("link");
    setState("sent");
  }

  async function signOut() {
    // Saves to the account first, then clears this browser's copy only if
    // that save landed (lib/sign-out.ts).
    const { signOutHere } = await import("@/lib/sign-out");
    await signOutHere();
  }

  async function deleteAccount() {
    setDeleteBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: "delete my account" }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) {
        setError(body.error ?? "Couldn't delete the account.");
        setDeleteBusy(false);
        return;
      }
      saveProgress(EMPTY_PROGRESS);
      try {
        localStorage.removeItem(AVATAR_KEY);
        localStorage.removeItem(ROLL_CALL_KEY);
        localStorage.removeItem(ROLL_CALL_HISTORY_KEY);
      } catch {
        /* storage blocked */
      }
      const supabase = createClient();
      await supabase.auth.signOut();
      window.location.href = "/";
    } catch {
      setError("Couldn't delete the account. Check your connection and try again.");
      setDeleteBusy(false);
    }
  }

  async function confirmTeam(team: NflTeamAbbr) {
    const next = setFavoriteTeam(team);
    setProgress(next);
    await pushProgress(next);
    setTeamDraftOpen(false);
    setTeamDraftRequired(false);

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("next");
    if (params.get("onboard") === "1" && requested && /^\/(?!\/)/.test(requested)) {
      window.location.href = requested;
    }
  }

  // Signed out, the sign-in form comes first: the header's "Sign in" lands here,
  // and it sat below the player card and a waitlist box that also asks for an email.
  const accountSection = (
        <section className="surface mb-6 rounded-2xl border border-panel-border bg-panel/80 p-6">
          {state === "loading" && (
            <p className="font-mono text-xs text-ink-muted">Checking your account…</p>
          )}

          {(state === "signed-out" || state === "sending") && (
            <div className="mx-auto max-w-sm py-2">
              <div className="flex flex-col items-center text-center">
                <DDMark className="h-12 w-auto" />
                <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                  {mode === "signup"
                    ? "Create your account"
                    : mode === "forgot"
                      ? "Reset your password"
                      : "Sign in to DataDraft"}
                </h1>
                {mode === "forgot" && (
                  <p className="mt-2 text-sm text-ink-soft">
                    Enter your email and we&apos;ll send a link to set a new password.
                  </p>
                )}
                {mode === "link" && (
                  <p className="mt-2 text-sm text-ink-soft">
                    We&apos;ll email you a link. Click it and you&apos;re signed in.
                  </p>
                )}
              </div>

              <form onSubmit={submitForm} className="mt-6 flex flex-col gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink" htmlFor="account-email">
                    Email address
                  </label>
                  <input
                    id="account-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={FIELD}
                  />
                </div>
                {(mode === "login" || mode === "signup") && (
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <label className="block text-sm font-semibold text-ink" htmlFor="account-password">
                        Password
                      </label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="text-xs text-ice hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="account-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={mode === "signup" ? MIN_PASSWORD : undefined}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${FIELD} pr-16`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute inset-y-0 right-0 px-3 text-xs text-ink-muted hover:text-ink"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    {mode === "signup" && (
                      <p className="mt-1.5 text-xs text-ink-muted">At least {MIN_PASSWORD} characters.</p>
                    )}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={state === "sending"}
                  className="mt-1 w-full rounded-md bg-turf px-5 py-2.5 text-sm font-semibold text-night transition-colors hover:bg-turf-dim disabled:opacity-50"
                >
                  {state === "sending"
                    ? "One moment…"
                    : mode === "signup"
                      ? "Create account"
                      : mode === "forgot"
                        ? "Send reset link"
                        : mode === "link"
                          ? "Email me a link"
                          : "Sign in"}
                </button>
                {mode === "signup" && (
                  <p className="text-xs leading-relaxed text-ink-muted">
                    By creating an account you agree to the{" "}
                    <Link href="/terms" className="underline hover:text-turf">Terms</Link> and how we handle your data in the{" "}
                    <Link href="/privacy" className="underline hover:text-turf">Privacy notice</Link>.
                  </p>
                )}
              </form>

              {(providers.google || providers.github) && (mode === "login" || mode === "signup") && (
                <>
                  <div className="my-5 flex items-center gap-3 text-sm text-ink-muted">
                    <span className="h-px flex-1 bg-panel-border" />
                    or
                    <span className="h-px flex-1 bg-panel-border" />
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {OAUTH.filter((o) => providers[o.id]).map((o) => {
                      const redirectButton = (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => signInWith(o.id)}
                        disabled={oauthBusy !== null}
                        className="flex w-full items-center justify-center gap-2.5 rounded-md border border-panel-border bg-panel px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink-muted disabled:opacity-60"
                      >
                        {o.id === "google" ? <GoogleMark size={16} /> : <GitHubMark size={16} />}
                        {oauthBusy === o.id ? `Opening ${o.label}…` : `Continue with ${o.label}`}
                      </button>
                      );
                      if (o.id !== "google") return redirectButton;
                      return oauthBusy === "google" ? (
                        <p key={o.id} className="py-2.5 text-center text-sm text-ink-muted">Signing you in…</p>
                      ) : (
                        <GoogleSignInButton
                          key={o.id}
                          onToken={signInWithGoogleToken}
                          fallback={redirectButton}
                          face={
                            <span className="flex w-full items-center justify-center gap-2.5 rounded-md border border-panel-border bg-panel px-5 py-2.5 text-sm font-semibold text-ink transition-colors group-hover:border-ink-muted group-focus-within:border-turf">
                              <GoogleMark size={16} />
                              Continue with Google
                            </span>
                          }
                        />
                      );
                    })}
                  </div>
                </>
              )}

              <div className="mt-6 space-y-3 text-center text-sm">
                {mode === "signup" ? (
                  <p className="text-ink-soft">
                    Already have an account?{" "}
                    <button type="button" onClick={() => switchMode("login")} className="text-ice hover:underline">
                      Sign in
                    </button>
                  </p>
                ) : mode === "login" ? (
                  <p className="text-ink-soft">
                    New to DataDraft?{" "}
                    <button type="button" onClick={() => switchMode("signup")} className="text-ice hover:underline">
                      Create an account
                    </button>
                  </p>
                ) : (
                  <p>
                    <button type="button" onClick={() => switchMode("login")} className="text-ice hover:underline">
                      Back to sign in
                    </button>
                  </p>
                )}
                {mode === "login" && (
                  <p>
                    <button type="button" onClick={() => switchMode("link")} className="font-semibold text-ice hover:underline">
                      Email me a sign-in link instead
                    </button>
                  </p>
                )}
              </div>
            </div>
          )}

          {state === "sent" && (
            <div className="mx-auto max-w-sm py-2 text-center">
              <div className="flex justify-center">
                <Coach mood="happy" size={80} />
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold text-ink">
                {sentKind === "confirm" ? "Confirm your email" : sentKind === "reset" ? "Check your email" : "Link sent"}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {sentKind === "confirm"
                  ? `We sent a confirmation link to ${email}. Click it to finish creating your account. Already have an account with that email? Sign in instead.`
                  : sentKind === "reset"
                    ? `If there's an account for ${email}, we've sent a link to set a new password. It expires shortly and only works once.`
                    : "Open the email we just sent and click the link to finish signing in. It expires shortly, and it only works once."}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Nothing after a minute? Check spam, then try again.
              </p>
              <button
                type="button"
                onClick={() => { setState("signed-out"); switchMode("login"); }}
                className="mt-5 text-sm text-ice hover:underline"
              >
                Back to sign in
              </button>
            </div>
          )}

          {state === "signed-in" && (
            <>
              <p className="label-broadcast text-turf">signed in</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-ink">
                {who}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {synced
                  ? "Progress synced. It'll follow you to any device you sign in on."
                  : "Syncing your progress…"}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-px border border-panel-border bg-panel-border">
                <div className="bg-panel px-4 py-3">
                  <p className="label-broadcast text-[10px]">XP</p>
                  <p className="stat-number-turf mt-1 text-xl">{progress.xp}</p>
                </div>
                <div className="bg-panel px-4 py-3">
                  <p className="label-broadcast text-[10px]">Lessons</p>
                  <p className="stat-number-turf mt-1 text-xl">
                    {progress.completedLessons.length}
                  </p>
                </div>
                <div className="bg-panel px-4 py-3">
                  <p className="label-broadcast text-[10px]">Streak</p>
                  <p className="stat-number mt-1 text-xl">{displayStreak(progress)}</p>
                </div>
              </div>

              {PAYWALL_LIVE && pass && (
                <div className="mt-5 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gold">★ Season Pass</p>
                  {pass.active ? (
                    <p className="mt-1 text-sm text-ink">
                      {justBought ? "You're in. Welcome to the Season Pass. " : ""}
                      {pass.pastDue
                        ? "Your last payment didn't go through. "
                        : pass.plan === "founding"
                          ? `Founding member, ${PASS_PLANS.founding.price} a year for as long as you stay. `
                          : pass.plan
                            ? `${PASS_PLANS[pass.plan].price} a ${PASS_PLANS[pass.plan].per}. `
                            : "Active. "}
                      {pass.pastDue
                        ? `The Pass stays on until ${pass.periodEnd ? new Date(pass.periodEnd).toLocaleDateString() : "the end of the period you already paid for"}. Update the card below, or cancel.`
                        : pass.periodEnd
                          ? `Renews or ends ${new Date(pass.periodEnd).toLocaleDateString()}.`
                          : ""}
                    </p>
                  ) : justBought ? (
                    <p className="mt-1 text-sm text-ink">
                      Payment received. Your Pass is still switching on; refresh this page in a minute.
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-ink-soft">
                      Not a member.{" "}
                      <Link href="/pricing" className="text-gold hover:underline">
                        See the Season Pass
                      </Link>
                    </p>
                  )}
                  {pass.hasBilling && (
                    <button
                      type="button"
                      onClick={openBilling}
                      disabled={portalBusy}
                      className="mt-2 font-mono text-[11px] font-bold uppercase tracking-wider text-gold hover:underline disabled:opacity-60"
                    >
                      {portalBusy ? "Opening…" : "Manage or cancel →"}
                    </button>
                  )}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/learn"
                  className="btn-turf rounded-lg border border-turf bg-turf px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-night transition-colors hover:bg-turf-dim"
                >
                  Back to courses
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-lg border border-panel-border px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-ink-muted transition-colors hover:border-gold/50 hover:text-gold"
                >
                  Sign out
                </button>
                <Link
                  href="/account/password"
                  className="rounded-lg border border-panel-border px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-ink-muted transition-colors hover:border-ice/50 hover:text-ice"
                >
                  Set or change password
                </Link>
              </div>

              <div className="mt-8 border-t border-panel-border pt-4">
                {deleteArmed ? (
                  <>
                    <p className="text-sm leading-relaxed text-ink-soft">
                      This deletes the sign-in and the progress stored on the account.
                      {pass?.hasBilling ? " A Season Pass is canceled first, so the card isn't charged again." : ""}{" "}
                      Progress saved only in this browser is cleared too.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={deleteAccount}
                        disabled={deleteBusy}
                        className="rounded-lg border border-panel-border px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-gold/50 hover:text-gold disabled:opacity-60"
                      >
                        {deleteBusy ? "Deleting…" : "Delete my account"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteArmed(false)}
                        disabled={deleteBusy}
                        className="font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-ink"
                      >
                        Keep it
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDeleteArmed(true)}
                    className="font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-ink"
                  >
                    Delete account
                  </button>
                )}
              </div>
            </>
          )}
        </section>
  );

  return (
    <>
      <AppNav />
      <TeamDraftScene
        open={teamDraftOpen}
        initialTeam={progress.favoriteTeam}
        required={teamDraftRequired}
        onConfirm={confirmTeam}
        onClose={teamDraftRequired ? undefined : () => setTeamDraftOpen(false)}
      />
      <main className="mx-auto min-h-screen w-full max-w-2xl px-4 pb-24 pt-6 sm:px-6">
        {error && (
          <p
            role="alert"
            className="mb-4 border border-gold/50 bg-gold/10 px-4 py-3 font-mono text-[12px] leading-relaxed text-gold"
          >
            {error}
          </p>
        )}

        {notice && state !== "signed-in" && (
          <p
            role="status"
            className="mb-4 rounded-lg border border-turf/50 bg-turf/10 px-4 py-3 text-sm leading-relaxed text-ink"
          >
            {notice}
          </p>
        )}

        {state !== "signed-in" && accountSection}

        <div className="mb-6">
          <LockerCard
            progress={progress}
            onChange={setProgress}
            onChooseTeam={() => {
              setTeamDraftRequired(false);
              setTeamDraftOpen(true);
            }}
          />
        </div>

        {!PAYWALL_LIVE && (
          <section className="surface mb-6 rounded-2xl border border-gold/40 bg-gold/5 p-5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gold">
              ★ Season Pass · early access
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">
              Every Pass feature is open right now
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
              Founding members pay {PASS_PLANS.founding.price}/yr locked in. Get on the list for the
              head start when it opens — early-access users hear first.
            </p>
            <div className="mt-3 max-w-md">
              <WaitlistForm
                interest="season-pass"
                source={state === "signed-in" ? "account-signed-in" : "account"}
                label="Notify me"
                compact
              />
            </div>
            <Link
              href="/pricing"
              className="mt-3 inline-block py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-gold hover:underline"
            >
              See the full offer →
            </Link>
          </section>
        )}


        {state === "signed-in" && accountSection}

        <section id="help" className="mb-2 scroll-mt-20 rounded-2xl border border-panel-border bg-panel/60 p-5">
          <h2 className="font-display text-lg font-bold text-ink">Help and feedback</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            Something broken, confusing or missing? It&apos;s a beta, so we want to hear it. Write to{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-turf underline">
              {SUPPORT_EMAIL}
            </a>
            , or use the button and the page you were on comes with it. To delete your data, use Delete account above, or email us.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <FeedbackLink className="press btn-turf inline-block !px-4 !py-2 text-sm" />
            <ExportProgress />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            Download my progress saves what this browser keeps (progress, solves, drafts and answers) as a file.
          </p>
        </section>

        <p className="mt-6 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
          Accounts are free and optional during beta · we only store your email
          and your progress
        </p>
      </main>
    </>
  );
}

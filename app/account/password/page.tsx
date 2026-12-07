"use client";

// Set a new password: where "Forgot password?" lands (the reset email's link
// goes through /auth/callback, which signs you in and sends you here), and
// where a signed-in member sets one for the first time or changes it.

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import AppNav from "@/components/app-nav";
import { DDMark } from "@/components/brand-mark";

const MIN_PASSWORD = 8;
const FIELD =
  "w-full rounded-md border border-panel-border bg-night px-3 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-turf";

export default function SetPasswordPage() {
  const [state, setState] = useState<"loading" | "signed-out" | "ready" | "saving" | "done">("loading");
  const [who, setWho] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseConfigured()) {
      setState("signed-out");
      return;
    }
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        setWho(user?.email ?? null);
        setState(user ? "ready" : "signed-out");
      })
      .catch(() => setState("signed-out"));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) {
      setError(`Pick a longer password: at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== again) {
      setError("The two passwords don't match.");
      return;
    }
    setState("saving");
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      const m = updateError.message.toLowerCase();
      setError(
        m.includes("different from the old")
          ? "That's your current password. Pick a new one."
          : m.includes("reauthentication") || m.includes("session")
            ? "For safety, sign in again (or use Forgot password) and then set it."
            : updateError.message,
      );
      setState("ready");
      return;
    }
    setState("done");
  }

  return (
    <>
      <AppNav />
      <main className="mx-auto min-h-screen w-full max-w-2xl px-4 pb-24 pt-10 sm:px-6">
        <section className="surface border border-panel-border bg-panel/80 p-6">
          <div className="mx-auto max-w-sm py-2">
            <div className="flex flex-col items-center text-center">
              <DDMark className="h-12 w-auto" />
              <h1 className="mt-4 font-display text-2xl font-bold text-ink">
                {state === "done" ? "Password saved" : "Set a new password"}
              </h1>
              {who && state !== "done" && <p className="mt-2 text-sm text-ink-soft">For {who}</p>}
            </div>

            {state === "loading" && (
              <p className="mt-6 text-center text-sm text-ink-muted">Checking your account…</p>
            )}

            {state === "signed-out" && (
              <div className="mt-6 text-center text-sm text-ink-soft">
                <p>This link has expired or you&apos;re signed out. Ask for a fresh reset link, or sign in.</p>
                <Link href="/account" className="mt-4 inline-block text-ice hover:underline">
                  Go to sign in
                </Link>
              </div>
            )}

            {(state === "ready" || state === "saving") && (
              <form onSubmit={save} className="mt-6 flex flex-col gap-4">
                {error && (
                  <p role="alert" className="rounded-md border border-gold/50 bg-gold/10 px-3 py-2 text-sm text-gold">
                    {error}
                  </p>
                )}
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink" htmlFor="new-password">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      type={show ? "text" : "password"}
                      required
                      minLength={MIN_PASSWORD}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${FIELD} pr-16`}
                    />
                    <button
                      type="button"
                      onClick={() => setShow((v) => !v)}
                      className="absolute inset-y-0 right-0 px-3 text-xs text-ink-muted hover:text-ink"
                      aria-label={show ? "Hide password" : "Show password"}
                    >
                      {show ? "Hide" : "Show"}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">At least {MIN_PASSWORD} characters.</p>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink" htmlFor="new-password-again">
                    Type it again
                  </label>
                  <input
                    id="new-password-again"
                    type={show ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={again}
                    onChange={(e) => setAgain(e.target.value)}
                    className={FIELD}
                  />
                </div>
                <button
                  type="submit"
                  disabled={state === "saving"}
                  className="mt-1 w-full rounded-md bg-turf px-5 py-2.5 text-sm font-semibold text-night transition-colors hover:bg-turf-dim disabled:opacity-50"
                >
                  {state === "saving" ? "Saving…" : "Save password"}
                </button>
              </form>
            )}

            {state === "done" && (
              <div className="mt-6 text-center text-sm text-ink-soft">
                <p>From now on you can sign in with your email and this password.</p>
                <Link
                  href="/dashboard"
                  className="mt-5 inline-block w-full rounded-md bg-turf px-5 py-2.5 text-sm font-semibold text-night hover:bg-turf-dim"
                >
                  Go to your dashboard
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

"use client";

// Sign in with Google on our own page (2026-12-08). The redirect flow sent
// people to Google with Supabase's address as the destination, so Google's
// screen read "Sign in to dimllzzsccspnlcijvmd.supabase.co", which looks like
// a phishing page. Google Identity Services signs in from the site
// itself and hands us an ID token, which Supabase turns into a session
// (signInWithIdToken). Supabase's Google provider has to list this client ID.
//
// If Google's script can't load (blocked, offline), the old redirect button
// stands in, so sign-in never disappears.
//
// The look is ours, the click is Google's (2026-12-08). Google draws its
// button in its own iframe, which no stylesheet here can reach, so it showed
// as a solid black block beside our glass GitHub button. We draw our button
// (the same classes as GitHub's) and lay Google's real one over it, almost
// fully transparent: the eye sees ours, the pointer and the keyboard land on
// Google's. Hover and focus reach ours through the wrapper (:hover and
// :focus-within apply to an iframe's ancestors).

import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID } from "@/lib/site";

type Credential = { credential: string };
type GoogleId = {
  accounts: {
    id: {
      initialize(opts: Record<string, unknown>): void;
      renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
    };
  };
};

const SCRIPT = "https://accounts.google.com/gsi/client";
let loading: Promise<GoogleId | null> | null = null;

function loadGoogle(): Promise<GoogleId | null> {
  const w = window as unknown as { google?: GoogleId };
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    const timer = window.setTimeout(() => resolve(null), 6000);
    s.onload = () => {
      window.clearTimeout(timer);
      resolve(w.google?.accounts?.id ? w.google : null);
    };
    s.onerror = () => {
      window.clearTimeout(timer);
      loading = null;
      resolve(null);
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** A random nonce and its SHA-256: Google gets the hash, Supabase the original. */
async function makeNonce(): Promise<[raw: string, hashed: string]> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const raw = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return [raw, hashed];
}

export default function GoogleSignInButton({
  onToken,
  fallback,
  face,
}: {
  /** Called with Google's ID token and the nonce it was issued for. */
  onToken: (token: string, nonce: string) => void;
  /** Rendered instead if Google's script can't load. */
  fallback: React.ReactNode;
  /** What the button looks like: drawn under Google's transparent one. */
  face: React.ReactNode;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const latest = useRef(onToken);
  latest.current = onToken;

  useEffect(() => {
    let live = true;
    (async () => {
      const [google, [raw, hashed]] = await Promise.all([loadGoogle(), makeNonce()]);
      if (!live) return;
      const el = slot.current;
      if (!google || !el) {
        setState("failed");
        return;
      }
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: hashed,
        callback: (res: Credential) => latest.current(res.credential, raw),
        ux_mode: "popup",
        itp_support: true,
        use_fedcm_for_button: true,
      });
      // Google draws the button in an iframe and caps it at 400px wide.
      const width = Math.max(200, Math.min(400, Math.round(el.parentElement?.clientWidth ?? 320)));
      google.accounts.id.renderButton(el, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width,
      });
      setState("ready");
    })();
    return () => {
      live = false;
    };
  }, []);

  if (state === "failed") return <>{fallback}</>;
  return (
    <div className={`gsi-wrap group relative w-full ${state === "loading" ? "cursor-wait" : ""}`} aria-busy={state === "loading"}>
      <div aria-hidden="true">{face}</div>
      <div ref={slot} className="gsi-slot absolute inset-0 flex items-center justify-center overflow-hidden" />
    </div>
  );
}

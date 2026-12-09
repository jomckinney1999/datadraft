"use client";

/**
 * The profile button at the top right of the app header (2026-12-07, the
 * owner's ask: "a standard account settings, sign out etc on the top right
 * when I click my profile picture"). The button is your mark (team logo or
 * placeholder) with your level on a badge; it opens a small menu: who you
 * are, Account settings, Progress & trophies, Send feedback, and Sign out
 * (or Sign in when there's no session).
 *
 * Signed in is read from the auth cookie (hasSessionCookie), so an anonymous
 * visitor never loads the auth client; the email is fetched only when the
 * menu opens for a signed-in visitor.
 *
 * Escape and a click outside close it; arrow keys move between items, and
 * focus goes back to the button on close.
 */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import PlayerMark from "@/components/player-mark";
import FeedbackLink from "@/components/feedback-link";
import { hasSessionCookie } from "@/lib/session-hint";
import { displayName, tenureFrom } from "@/lib/tenure";
import type { Progress } from "@/lib/progress";

const ITEM =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink-soft transition-colors hover:bg-panel-hover hover:text-ink focus-visible:bg-panel-hover focus-visible:text-ink";

export default function ProfileMenu({ progress }: { progress: Progress }) {
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const tenure = tenureFrom(progress);
  const name = displayName(progress);

  useEffect(() => {
    setSignedIn(hasSessionCookie());
  }, [open]);

  useEffect(() => {
    if (!open || !signedIn || email) return;
    let live = true;
    import("@/lib/supabase/client")
      .then(async ({ createClient, supabaseConfigured }) => {
        if (!supabaseConfigured()) return;
        const { data } = await createClient().auth.getUser();
        if (live) setEmail(data.user?.email ?? null);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open, signedIn, email]);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
      if (!items.length) return;
      e.preventDefault();
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = e.key === "ArrowDown" ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
      items[at < 0 ? 0 : next].focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // Focus the first item so the keyboard lands inside the menu.
    requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus());
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  async function signOut() {
    setLeaving(true);
    const { signOutHere } = await import("@/lib/sign-out");
    await signOutHere();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${name}, level ${tenure.level}. Account menu`}
        className="relative flex rounded-full p-0.5 transition hover:brightness-110"
      >
        <PlayerMark favoriteTeam={progress.favoriteTeam} you={progress} status={tenure.rank.name} size={32} />
        <span
          aria-hidden
          className="absolute -bottom-1 -right-1.5 min-w-[1.15rem] rounded-full border border-panel-border bg-night px-1 text-center font-mono text-[9px] font-bold leading-[1rem] text-ink-soft"
        >
          {tenure.level}
        </span>
      </button>

      {open && (
        <div
          ref={menuRef}
          className="surface absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl border border-panel-border bg-panel p-1.5 shadow-xl"
        >
          <div className="flex items-center gap-3 border-b border-panel-border px-3 pb-3 pt-2">
            <PlayerMark favoriteTeam={progress.favoriteTeam} you={progress} size={40} />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-ink">{name}</p>
              <p className="truncate text-xs text-ink-muted">
                {signedIn ? email ?? "Signed in" : "Not signed in"}
              </p>
              <p className="truncate font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Level {tenure.level} · {tenure.rank.name}
              </p>
            </div>
          </div>

          {/* Only the actions are the menu; the name above them is a label, not an item. */}
          <div role="menu" aria-label="Account">
          <div role="none" className="py-1">
            <Link href="/account" role="menuitem" onClick={() => close(false)} className={ITEM}>
              Account settings
            </Link>
            <Link href="/account?avatar=1#locker" role="menuitem" onClick={() => close(false)} className={ITEM}>
              Change profile picture
            </Link>
            <Link href="/achievements" role="menuitem" onClick={() => close(false)} className={ITEM}>
              Progress &amp; trophies
            </Link>
            <FeedbackLink role="menuitem" className={ITEM} label="Send feedback" onClick={() => close(false)} />
          </div>

          <div role="none" className="border-t border-panel-border pt-1">
            {signedIn ? (
              <button type="button" role="menuitem" onClick={signOut} disabled={leaving} className={ITEM}>
                {leaving ? "Signing out…" : "Sign out"}
              </button>
            ) : (
              <Link href="/account" role="menuitem" onClick={() => close(false)} className={`${ITEM} text-turf hover:text-turf`}>
                Sign in to save progress
              </Link>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}

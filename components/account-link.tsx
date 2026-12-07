"use client";

/**
 * "Sign in" for a visitor, "Account" once they're signed in, both to
 * /account (magic link). Signed in is read from the session cookie
 * (lib/session-hint.ts), so this never loads the auth client. The server
 * renders "Sign in"; a signed-in browser swaps the word after mount.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { hasSessionCookie } from "@/lib/session-hint";

export default function AccountLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(hasSessionCookie()), []);
  return (
    <Link href="/account" onClick={onClick} className={className}>
      {signedIn ? "Account" : "Sign in"}
    </Link>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadProgress, onProgressChange } from "@/lib/progress";

/**
 * A door for someone who has never written SQL (roadmap stage 15): an easy
 * question opens with SELECT and FROM filled in, and someone new has to find
 * WHERE, ORDER BY and LIMIT for themselves. The first lesson teaches exactly
 * that in a few minutes, so it's offered here until they've solved a
 * question or started SQL Fundamentals. Read after mount, never in the first
 * paint: the server can't see this browser's progress.
 */
export function NewToSql({ className = "" }: { className?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const check = () => {
      const p = loadProgress();
      const startedSql = p.completedLessons.some((id) => id.startsWith("u1-") || id.startsWith("f2-"));
      setShow(p.solvedQuestions.length === 0 && !startedSql);
    };
    check();
    return onProgressChange(check);
  }, []);

  if (!show) return null;
  return (
    <p className={`rounded-xl border border-ice/30 bg-ice/5 px-4 py-3 text-sm leading-relaxed text-ink-soft ${className}`}>
      <span className="font-semibold text-ink">New to SQL?</span> The first lesson shows you how to ask a table for
      rows in about three minutes, then come back to this one.{" "}
      <Link href="/learn/u1-l1" className="font-semibold text-ice underline underline-offset-2 hover:text-ink">
        Start with lesson 1
      </Link>
    </p>
  );
}

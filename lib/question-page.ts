/**
 * What a question page hands the workspace, shared by the question's own
 * page and its challenge page (/questions/<id>/vs/<n>-<tries>), so the two
 * can't drift apart. A page file can only export what Next allows, which is
 * why this lives here and not beside them.
 */

import { createElement } from "react";
import { QUESTIONS, isDailyQuestion, leagueDay, liveQuestionsIn, questionOfTheDay, schemaFor, type Question } from "@/lib/questions";
import { LIVE_SPORTS, sportOfTables, type Sport } from "@/lib/sport";
import { TOPICS, topicsOf } from "@/lib/topics";
import { questionIsFree } from "@/lib/pass-gates";
import { hintLadder } from "@/lib/hint-ladder";
import QuestionArt from "@/components/question-art";

/** The day before `day`, for the streak check. */
/**
 * What the Accepted panel counts against, LeetCode-style: the ids of this
 * question's sport's bank by difficulty, and its most specific topic (the
 * smallest one it's in, so "Streaks & gaps" beats "Aggregation").
 */
function solveContext(question: Question) {
  const sport = sportOfTables(question.tables);
  const bank = QUESTIONS.filter((q) => sportOfTables(q.tables) === sport);
  const byDiff = { easy: [] as string[], medium: [] as string[], hard: [] as string[] };
  for (const q of bank) byDiff[q.difficulty].push(q.id);
  const sizes = new Map<string, string[]>();
  for (const q of bank) for (const t of topicsOf(q)) sizes.set(t, [...(sizes.get(t) ?? []), q.id]);
  const mine = topicsOf(question).sort((a, b) => (sizes.get(a)?.length ?? 0) - (sizes.get(b)?.length ?? 0))[0];
  const topic = mine ? { name: TOPICS.find((t) => t.id === mine)!.name, id: mine, ids: sizes.get(mine) ?? [] } : null;
  return { bank: byDiff, topic };
}

function previousDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function workspaceProps(question: Question) {
  const day = leagueDay();
  // "Next" stays inside the language you are already working in. Throwing
  // someone from a SQL question straight into a 30 MB R download because it
  // happened to be the next array entry is not a next question, it is an exit.
  const pool = liveQuestionsIn(question.lang);
  const index = pool.findIndex((q) => q.id === question.id);
  const next = pool[(index + 1) % pool.length];
  const prev = pool[(index - 1 + pool.length) % pool.length];
  const isQotd = isDailyQuestion(day, question);
  return {
    question,
    tables: schemaFor(question),
    isQotd,
    // On today's SQL daily, each sport's daily, so switching sport on this
    // page moves to that sport's daily rather than changing nothing.
    sportDailies:
      isQotd && question.lang === "sql"
        ? (Object.fromEntries(LIVE_SPORTS.map((sp) => [sp, questionOfTheDay(day, "sql", sp).id])) as Partial<Record<Sport, string>>)
        : null,
    day,
    prevDay: previousDay(day),
    nextId: next.id === question.id ? null : next.id,
    prevId: prev.id === question.id ? null : prev.id,
    position: index + 1,
    total: pool.length,
    // Its number in the bank, as /questions lists it (the minimal look shows
    // "1. Week 3 Hammer", LeetCode-style).
    number: QUESTIONS.findIndex((q) => q.id === question.id) + 1,
    // Free without the Season Pass: the daily, a week after it, the starter
    // set (lib/pass-gates.ts). Only matters once the paywall is on.
    free: questionIsFree(question, day),
    // The question's drawing, rendered here on the server and handed to the
    // workspace, so the page doesn't ship every drawing in the bank (~40 kB
    // gzipped) to show one (2026-10-06).
    solveContext: solveContext(question),
    // Three hints, from the approach to the shape of the answer, worked out
    // here so the browser never gets the key to derive them from early.
    hintSteps: hintLadder(question, topicsOf(question)),
    art: createElement(QuestionArt, { art: question.art, align: "left", className: "absolute inset-0 h-full w-full" }),
  };
}

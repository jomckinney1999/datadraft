/**
 * What a question page hands the workspace, shared by the question's own
 * page and its challenge page (/questions/<id>/vs/<n>-<tries>), so the two
 * can't drift apart. A page file can only export what Next allows, which is
 * why this lives here and not beside them.
 */

import { createElement } from "react";
import { QUESTIONS, isDailyQuestion, leagueDay, questionOfTheDay, questionsIn, schemaFor, type Question } from "@/lib/questions";
import { SPORT_IDS, type Sport } from "@/lib/sport";
import { questionIsFree } from "@/lib/pass-gates";
import QuestionArt from "@/components/question-art";

/** The day before `day`, for the streak check. */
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
  const pool = questionsIn(question.lang);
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
        ? (Object.fromEntries(SPORT_IDS.map((sp) => [sp, questionOfTheDay(day, "sql", sp).id])) as Record<Sport, string>)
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
    art: createElement(QuestionArt, { art: question.art, align: "left", className: "absolute inset-0 h-full w-full" }),
  };
}

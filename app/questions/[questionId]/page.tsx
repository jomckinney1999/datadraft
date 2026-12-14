import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QuestionWorkspace from "@/components/question-workspace";
import { QUESTIONS, getQuestion } from "@/lib/questions";
import { workspaceProps } from "@/lib/question-page";
import { LANG_LABEL } from "@/lib/question-meta";
import { sportOfTables } from "@/lib/sport";

export const revalidate = 3600;

export function generateStaticParams() {
  return QUESTIONS.map((q) => ({ questionId: q.id }));
}

export async function generateMetadata({ params: paramsIn }: { params: Promise<{ questionId: string }> }): Promise<Metadata> {
  const params = await paramsIn;
  const q = getQuestion(params.questionId);
  if (!q) return { title: "Question — DataDraft" };
  // Titles repeat across languages and sports (Biggest Jump in Python and
  // R, Blowout in the NFL and NBA), so the other one says which it is.
  const sport = sportOfTables(q.tables);
  const tag = sport !== "nfl" ? sport.toUpperCase() : q.lang !== "sql" ? LANG_LABEL[q.lang] : "";
  const title = `${q.title}${tag ? ` (${tag})` : ""} — DataDraft`;
  // The ask is one plain sentence of at most 160 characters (the verifier
  // holds it), which is what a search result shows. The prompt ran to 400.
  const tail = " Free, in your browser.";
  const description = q.ask.length + tail.length <= 160 ? q.ask + tail : q.ask;
  // The preview card shows the question itself, so a shared link reads as
  // a challenge rather than as the front page.
  const image = `/api/og/card?${new URLSearchParams({
    kind: "question",
    t: q.title,
    d: q.difficulty,
    l: q.lang,
    s: q.ask.slice(0, 150),
  })}`;
  return {
    title,
    description,
    openGraph: { title, description, url: "./", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function QuestionPage({ params: paramsIn }: { params: Promise<{ questionId: string }> }) {
  const params = await paramsIn;
  const question = getQuestion(params.questionId);
  if (!question) notFound();
  return <QuestionWorkspace {...workspaceProps(question)} />;
}

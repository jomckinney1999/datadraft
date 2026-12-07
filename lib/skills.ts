/**
 * One skill record for lessons, questions, and projects.
 *
 * Questions already file themselves into topics (lib/topics.ts) by their
 * answer keys. Lessons and projects carried their own free-text badges, so
 * a second path would have copied a SQL lesson instead of pointing at it.
 * A label on a unit or a project resolves to the same id a question uses.
 * "Joins" on a lesson and a JOIN in a question are one skill.
 *
 * A label that resolves to nothing is a bug: the verifier lists it. Names of
 * datasets (nflverse, Sleeper) are sources, not skills, and are listed here
 * so they are not mistaken for a missed label.
 */

import { TOPICS, type TopicId } from "@/lib/topics";

export type SkillId =
  | TopicId
  | "querying"
  | "database"
  | "git"
  | "charts"
  | "dax"
  | "modeling"
  | "prompting"
  | "python"
  | "excel"
  | "r"
  | "apis"
  | "warehouse"
  | "models";

export type Skill = { id: SkillId; name: string; blurb: string };

const EXTRA: Skill[] = [
  { id: "querying", name: "Querying", blurb: "Read a table: SELECT, FROM, LIMIT, names" },
  { id: "database", name: "Database objects", blurb: "Views, indexes, triggers, and transactions" },
  { id: "git", name: "Git", blurb: "Commits, branches, and pull requests" },
  { id: "charts", name: "Charts", blurb: "Marks, axes, and a view someone else can read" },
  { id: "dax", name: "DAX", blurb: "Measures, filter context, and CALCULATE" },
  { id: "modeling", name: "Data modeling", blurb: "Grain, facts, dimensions, and a star schema" },
  { id: "prompting", name: "Working with models", blurb: "Prompts, checks, and what you still verify" },
  { id: "python", name: "Python", blurb: "Variables, functions, and a DataFrame" },
  { id: "excel", name: "Excel", blurb: "Cells, references, and lookups" },
  { id: "r", name: "R", blurb: "dplyr, pipes, and a data frame" },
  { id: "apis", name: "APIs", blurb: "Pull a dataset the page does not ship" },
  { id: "warehouse", name: "A warehouse project", blurb: "Models, tests, and a tool like dbt" },
  { id: "models", name: "A predictive model", blurb: "Features, a guess, and a check against what happened" },
];

export const SKILLS: Skill[] = [
  ...TOPICS.map((t) => ({ id: t.id as SkillId, name: t.name, blurb: t.blurb })),
  ...EXTRA,
];

/** Dataset names on a project card. Not skills. */
export const SOURCE_LABELS = ["nflverse / Sleeper", "Sleeper ADP", "nflverse"];

const ORDER: SkillId[] = SKILLS.map((s) => s.id);

/** Skills a project assumes you can already do. The rest are what the project adds. */
const REQUIRED = new Set<SkillId>([
  ...TOPICS.map((t) => t.id as SkillId),
  "querying",
  "python",
  "excel",
  "r",
]);

type Rule = { id: SkillId; test: RegExp };

/**
 * First matching rule wins, except a label may match several when the words
 * really are two skills ("SQL or pandas"). More specific rules come first so
 * "merge conflicts" is Git and not a join.
 */
const RULES: Rule[] = [
  { id: "git", test: /merge conflict|revert vs reset|^commit$|^branch$|pull request|^pr$|^clone$|^push$|fetch and pull|^restore$|^git log$|^readme$|^drafts$|^\.gitignore$/i },
  { id: "prompting", test: /prompt|evals?$|guardrail|hallucin|few-shot|system message|next token|api key|verify sql|question to sql|handoff|^privacy$|^limits$|^action$|^attribution$/i },
  { id: "dax", test: /^calculate$|^divide$|^measure$|^measures$|^context$|^rls$|^scalar$|dax interview|^desktop$|^service$|^report view$/i },
  { id: "modeling", test: /^grain$|grain check|star schema|^fact$|^dimension$|^dimensions$|^relationships$|^no star$|data modell/i },
  { id: "charts", test: /chart choice|honest scales|^axes$|^labels$|^bar$|^line$|^scatter|scatter plot|^colour$|annotation|^dashboard$|^lod$|table calc|highlight|^titles$|^layout$|^slicer$|drillthrough|tableau|extracts|^parameter$|ggplot|ranked bars|calculated field|^portfolio$/i },
  { id: "warehouse", test: /^dbt$|^duckdb$|^testing$|^load$|^distribution$|^sort key$|^copy$|^workload$|^pyspark$/i },
  { id: "models", test: /backtest|rules engine|^evaluation$|feature engineering|scikit-learn/i },
  { id: "apis", test: /^apis?$/i },
  { id: "sets", test: /anti-join|^union$|union all/i },
  { id: "joins", test: /\bjoin|^on$|^merge$|left_join/i },
  { id: "window", test: /^over$|partition by|^lag$|running total|^windows$|window functions/i },
  { id: "ranking", test: /^rank$|second max|slice_max|^top-n$|^top n$/i },
  { id: "subqueries", test: /subquer/i },
  { id: "aggregation", test: /^count(?!if|blank)|count \/ sum|^sum(?!if| of case)|avg|average|group by|^having|aggregat|percent of total|share of total|^groupby$|max \/ min/i },
  { id: "conditional", test: /^case$|case order|^if$|sum of case|case_when|sumif|countif|^iferror$/i },
  { id: "filtering", test: /^where$|^filter|^between$|^in$|and \/ or|^= > <|distinct/i },
  { id: "sorting", test: /order by|desc \/ asc|^sorting$/i },
  { id: "dates", test: /^date|time series|date table|date difference/i },
  { id: "cleaning", test: /null|coalesce|^cleaning$|missing|\bna\b|^na\.rm$|^value$|^unpivot$|ambiguous|^trim$|^upper$|^countblank$/i },
  { id: "strings", test: /text function|^json$|json_extract/i },
  { id: "statistics", test: /mean vs median|sample size|^variance$|percentil|correlat|^iqr$|z-score|standard deviation|^regression$|margin of error|outlier|confound|a\/b/i },
  { id: "streaks", test: /still around|first season/i },
  { id: "reshaping", test: /unpivot/i },
  { id: "hashing", test: /dictionar/i },
  { id: "database", test: /^create |^indexes$|^views$|updatable view|^temp table|before \/ after|composite index|^begin$|^commit$|^rollback$|^insert$|^update$|^delete$|explain query plan|primary key|^with$|^ctes$|recursive cte/i },
  { id: "excel", test: /a1 notation|absolute ref|^vlookup$|^xlookup$|index \/ match|power query/i },
  { id: "r", test: /^dplyr$|^pipes$|^mutate$|^functions$/i },
  { id: "python", test: /^pandas$|^variables$|^lists$|^loops$|^def$|comprehension|if\/elif|^functions$/i },
  { id: "querying", test: /^select$|^from$|^limit$|^as$|^arithmetic$|^comments$|^formatting$|^names$|^capstone$|^round$|^distinct$|^count$|^errors$/i },
  { id: "charts", test: /^colour$|^color$/i },
  { id: "modeling", test: /^grain$/i },
  { id: "database", test: /^views$/i },
];

/** A label that names two skills on purpose. */
const ALSO: { test: RegExp; ids: SkillId[] }[] = [
  { test: /sql or pandas/i, ids: ["querying", "python"] },
  { test: /^sql$/i, ids: ["querying"] },
  { test: /^rag$/i, ids: ["prompting"] },
  { test: /^windows$/i, ids: ["window"] },
];

export function skillsForLabel(label: string): SkillId[] {
  const also = ALSO.find((row) => row.test.test(label));
  if (also) return also.ids;
  for (const rule of RULES) {
    if (rule.test.test(label)) return [rule.id];
  }
  return [];
}

export function readLabels(labels: string[]): { skills: SkillId[]; missed: string[] } {
  const found: SkillId[] = [];
  const missed: string[] = [];
  for (const label of labels) {
    if (SOURCE_LABELS.includes(label)) continue;
    const hits = skillsForLabel(label);
    if (!hits.length) missed.push(label);
    for (const id of hits) if (!found.includes(id)) found.push(id);
  }
  const skills = ORDER.filter((id) => found.includes(id));
  return { skills, missed };
}

export function skillName(id: SkillId): string {
  return SKILLS.find((s) => s.id === id)?.name ?? id;
}

/** What a project assumes, and what it adds. */
export function projectSkills(labels: string[]): { requires: SkillId[]; teaches: SkillId[] } {
  const { skills } = readLabels(labels);
  return {
    requires: skills.filter((id) => REQUIRED.has(id)),
    teaches: skills.filter((id) => !REQUIRED.has(id)),
  };
}

/** Lesson ids that teach a skill. The index is the generated map, so a path never imports the curriculum. */
export function lessonsForSkill(skill: SkillId, lessonSkills: Record<string, readonly string[]>): string[] {
  const ids: string[] = [];
  for (const id of Object.keys(lessonSkills)) {
    if (lessonSkills[id].includes(skill)) ids.push(id);
  }
  return ids;
}

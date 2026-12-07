/**
 * The hint ladder: three steps from a nudge to the shape of the answer, never
 * the answer itself (2026-12-07, from the bank audit: one hint per question
 * left a stuck learner a choice between a sentence and the whole solution).
 *
 *   1. The question's own hint, written by hand: the approach.
 *   2. The method for the kind of problem it is, from its most telling topic.
 *   3. The shape of the answer key, with every column, table and value
 *      blanked: which clauses (SQL), which calls in which order (pandas,
 *      dplyr) or which functions nested how (Excel).
 *
 * Steps 2 and 3 are worked out, never typed, so they can't drift from the
 * key. Pure and data-free: the question page builds the ladder on the server
 * and passes the strings down, so the workspace never sees the key early.
 */
import type { TopicId } from "./topics";

type Lang = "sql" | "python" | "r" | "excel";

/** Most telling first: a streak question is also an aggregation question. */
const PRIORITY: TopicId[] = [
  "streaks",
  "stacks",
  "pointers",
  "running",
  "ranking",
  "window",
  "reshaping",
  "sets",
  "statistics",
  "subqueries",
  "dates",
  "strings",
  "cleaning",
  "joins",
  "hashing",
  "conditional",
  "aggregation",
  "sorting",
  "filtering",
];

/**
 * How this kind of problem usually goes. `frame` is pandas and dplyr;
 * `core` is plain Python, for the function-graded questions, and falls back
 * to `frame` where a topic has none.
 */
const METHOD: Record<TopicId, { sql: string; frame: string; excel: string; core?: string }> = {
  hashing: {
    sql: "GROUP BY is SQL's hash map: one bucket per key, an aggregate per bucket.",
    frame: "value_counts() or groupby() build the buckets for you.",
    excel: "COUNTIF and SUMIF total one bucket at a time; a UNIQUE list gives you the keys.",
    core: "A dict is a hash map: one entry per key, looked up instantly. d.get(key, 0) + 1 counts, d.setdefault(key, []).append(x) groups, and checking `in d` before you add is how you find a partner or a repeat in one pass.",
  },
  pointers: {
    sql: "A frame clause (ROWS BETWEEN … PRECEDING AND CURRENT ROW) is a sliding window.",
    frame: "rolling(k) slides a window along the rows.",
    excel: "A range that moves when you fill it down (B2:B4, then B3:B5) is a sliding window.",
    core: "Two indexes walking the list replace a loop inside a loop. A window keeps a running total (or a dict) and updates it as one item comes in and one goes out. Two pointers from both ends of a sorted list move inward, each step ruling out a whole row of pairs.",
  },
  stacks: {
    sql: "SQL has no stack; a running count of opens minus closes with SUM() OVER plays the same part.",
    frame: "Walk the rows with a plain Python list as the stack.",
    excel: "Work it down a helper column, one row at a time.",
    core: "A list is a stack: append() pushes, pop() takes the newest, and stack[-1] peeks. Use one when the most recent unfinished thing is the one you deal with next. Popping from the front, or a collections.deque, makes it a queue: first in, first out. Check it isn't empty before you pop.",
  },
  streaks: {
    sql: "Runs are gaps and islands. Either number every row with ROW_NUMBER, number just the rows that qualify, and subtract (the difference stays the same inside a run), or flag each row that starts a new run with LAG and take a running SUM of the flags. Then GROUP BY the run.",
    frame: "Mark where a run breaks (the condition changes from the row before), take a cumulative sum of the breaks to label each run, then count the rows per label. In R, rle() does the run lengths for you.",
    excel: "Work down a helper column: the run so far is the cell above plus one when the row qualifies, and zero when it doesn't. The longest run is the MAX of that column.",
    core: "Walk the list with two numbers: the current run and the best so far. The current run grows when the item qualifies and goes back to 0 when it doesn't; update the best on every step, so a run that lasts to the end still counts.",
  },
  running: {
    sql: "Each row needs something from the rows before it: a running SUM() OVER (ORDER BY …) for a total, LAG() for the row before. Sort inside the OVER, not just at the end.",
    frame: "Sort first, then cumsum(), diff() or shift() within a groupby. A running calculation on unsorted rows runs in the wrong order without an error.",
    excel: "A running total is a SUM whose range starts anchored ($B$2) and ends relative (B2), so it grows as you fill it down.",
    core: 'Keep what you need from the items before (the last value, who led last, a running total) in a variable as you loop, and compare each item with it before you update it.',
  },
  ranking: {
    sql: "Rank inside each group with RANK() or ROW_NUMBER() OVER (PARTITION BY … ORDER BY …) in a CTE, then keep the ranks you want in the outer query. WHERE can't see a window function directly.",
    frame: "Sort, then take the top rows per group: groupby(...).head(n), nlargest, or rank(method=...) with a filter. Decide what a tie should do before you pick the method.",
    excel: "RANK.EQ gives a position; LARGE and SMALL give the value at a position. Pair one with a lookup to get the name that goes with it.",
    core: 'Sort with a key (sorted(items, key=lambda x: (-x[1], x[0])) puts the biggest first and breaks ties by name), then decide what a tie at the cutoff means before you slice.',
  },
  window: {
    sql: "You need a group's number on every row, not one row per group: that's a window function, an aggregate with OVER (PARTITION BY …). Compute it in a CTE, then compare or filter outside.",
    frame: "groupby(...).transform(...) puts the group's number back on every row, the same length as the frame, so you can compare a row with its group.",
    excel: "Compare each row with its group's figure: an AVERAGEIFS or SUMIFS that uses the row's own group as its criterion, filled down.",
  },
  reshaping: {
    sql: "Long to wide is one column per value: SUM(CASE WHEN … THEN … END) for each, grouped by what stays as rows.",
    frame: "pivot_table (or pivot_wider in R) turns values into columns; melt (pivot_longer) goes the other way. Name the index, the columns and the values before you write it.",
    excel: "Build the grid's edges first (the row labels and the column headers), then fill the middle with one SUMIFS that reads both.",
  },
  sets: {
    sql: "Think in sets: what should be there, minus what is. NOT EXISTS, EXCEPT, or a LEFT JOIN that keeps the rows that matched nothing (IS NULL).",
    frame: "Compare two sets of keys: isin() with ~ for 'not in', or a merge with indicator=True and keep 'left_only'.",
    excel: "COUNTIF of the value in the other list is 0 when it isn't there. Use that as the test.",
    core: "A set answers 'have I seen this before?' instantly. Add each item as you go and check `in seen` first.",
  },
  statistics: {
    sql: "Work out the parts the statistic needs (counts, sums, sums of squares, or a row's position in order) one step at a time, then combine them.",
    frame: "pandas and R have the statistic built in (std, quantile, median, corr). Check which version it computes: sample or population, and how it interpolates.",
    excel: "The function exists (STDEV.S, PERCENTILE.INC, MEDIAN, CORREL). Check whether you want the sample or the population version.",
  },
  subqueries: {
    sql: "Break it into steps. Write the first answer as a CTE (WITH name AS (…)), check it on its own, then query that result for the next step.",
    frame: "Build an intermediate frame, check it, then work from it. Name each step instead of chaining everything into one line.",
    excel: "Nest the inner answer inside the outer formula, or work it out in a helper cell first and point at that.",
  },
  dates: {
    sql: "Dates here are text like 2025-10-05. strftime pulls out a part, date() shifts one, and julianday() turns them into numbers you can subtract.",
    frame: "Convert with pd.to_datetime (or as.Date in R) first; then .dt gives you the parts, and subtracting two dates gives a duration.",
    excel: "Dates are numbers under the formatting, so subtracting two gives days. YEAR, MONTH and WEEKDAY pull out the parts.",
  },
  strings: {
    sql: "Build or pick apart text with SUBSTR, INSTR, REPLACE and ||. Work on one example value until it comes out right, then run it on the whole column.",
    frame: "The .str accessor (stringr in R) works on the whole column at once: split, slice, replace and contains.",
    excel: "LEFT, MID, FIND, SUBSTITUTE and & build or take apart text. Try the formula on one cell before filling it down.",
    core: "split() with no argument splits on any run of spaces; ' '.join(parts) puts them back. Slicing and indexing (s[0], parts[1:]) do the rest. Try it on the awkward examples first.",
  },
  cleaning: {
    sql: "Look for what's missing or messy before you count: IS NULL finds the gaps, COALESCE fills them, and the denominator has to match the rows you mean.",
    frame: "Count what's missing first (isna().sum(), or is.na() in R), then decide: drop it, fill it, or count it separately. Aggregates skip NaN without telling you.",
    excel: "A blank isn't a zero: COUNT skips blanks, COUNTA counts them as filled only when they hold something, and COUNTBLANK finds them.",
  },
  joins: {
    sql: "The answer needs columns from two tables. Find the column they share, JOIN on it, and check whether a row with no match should disappear (INNER) or stay (LEFT).",
    frame: "merge on the shared key (left_join in R). Check the row count afterwards: if it grew, the key wasn't unique on one side.",
    excel: "Look the value up in the other table with XLOOKUP, or INDEX with MATCH, using the key the two tables share.",
  },
  conditional: {
    sql: "Label or count rows by a rule with CASE WHEN … THEN … ELSE … END. Inside SUM or AVG it counts or averages only the rows the rule picks.",
    frame: "np.where, pd.cut, or a boolean mask turns a rule into a column (if_else or case_when in R).",
    excel: "IF picks between two answers; nest IFs (or use IFS) for more. COUNTIFS and SUMIFS apply the rule while they add up.",
    core: 'Handle the special case first with an if (a zero, an empty input), then do the normal calculation.',
  },
  aggregation: {
    sql: "Decide what one row of the answer is, GROUP BY that, and aggregate everything else. A condition on a total goes in HAVING, because WHERE runs before the groups exist.",
    frame: "groupby what one row of the answer is, then agg. Name the outputs so the columns come out the way the question asks.",
    excel: "SUMIFS, COUNTIFS and AVERAGEIFS add up only the rows that match: the range to add first, then range and criterion pairs.",
    core: 'max(), min() and sum() work on any iterable. Filter first with a comprehension, and decide what an empty input should give: max() of nothing raises an error, unless you pass default=.',
  },
  sorting: {
    sql: "ORDER BY what 'best' means, in the right direction, with a tie-break, then LIMIT. Without the tie-break the rows at the cut can come back in any order.",
    frame: "sort_values on what 'best' means (ascending=False for biggest first), then head(n). Pass a list to sort by a tie-break too.",
    excel: "LARGE or MAX finds the value; a lookup on it finds the row it belongs to.",
    core: 'sorted() takes a key. A tuple key sorts by several things at once, and negating a number flips its direction: key=lambda x: (-x[1], x[0]).',
  },
  filtering: {
    sql: "Keep the rows you want with WHERE, combining conditions with AND and OR (and brackets when you mix them). Every condition is about one row.",
    frame: "A boolean mask, like df[df['col'] > 10], keeps the rows where it's True. Combine masks with & and |, each one in brackets.",
    excel: "FILTER returns the rows that pass, or let COUNTIFS and SUMIFS do the filtering while they add up.",
  },
};

/** The topic whose method says the most about this question. */
export function leadTopic(topics: TopicId[]): TopicId | null {
  return PRIORITY.find((t) => topics.includes(t)) ?? null;
}

const SQL_KEYWORDS = new Set(
  (
    "WITH AS SELECT DISTINCT FROM JOIN LEFT RIGHT INNER OUTER CROSS ON USING WHERE AND OR NOT IN IS NULL " +
    "GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET UNION ALL EXCEPT INTERSECT CASE WHEN THEN ELSE END " +
    "OVER PARTITION ROWS RANGE BETWEEN PRECEDING FOLLOWING CURRENT ROW UNBOUNDED EXISTS LIKE FILTER"
  ).split(" "),
);

const JOIN_LEAD = new Set(["LEFT", "RIGHT", "INNER", "CROSS", "FULL"]);
const CLAUSE_WORDS = new Set(["SELECT", "FROM", "WHERE", "GROUP", "HAVING", "ORDER", "LIMIT", "UNION", "EXCEPT", "INTERSECT"]);

/**
 * A SQL key with everything but its keywords and function names blanked, one
 * clause per line, CTE bodies indented:
 *   SELECT …, ROUND(AVG(…), …) AS …
 *   FROM …
 *   GROUP BY …
 */
export function sqlSkeleton(sql: string): string {
  const raw = sql
    .replace(/--[^\n]*/g, " ")
    .match(/'(?:[^']|'')*'|"[^"]*"|[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|<>|!=|<=|>=|\|\||[(),;*=<>+\-/%.]/g);
  if (!raw) return "";
  // Keep keywords, function names and punctuation; everything else is "…".
  const toks: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    if (t === ";") break;
    const up = t.toUpperCase();
    let v: string;
    if (/^[A-Za-z_]/.test(t) && (SQL_KEYWORDS.has(up) || raw[i + 1] === "(")) v = up;
    else if (t === "(" || t === ")" || t === ",") v = t;
    else v = "…";
    if (v === "…" && toks[toks.length - 1] === "…") continue;
    toks.push(v);
    // "…, …" is one blank: a list of columns says no more than one column.
    while (toks.length >= 3 && toks[toks.length - 1] === "…" && toks[toks.length - 2] === "," && toks[toks.length - 3] === "…") {
      toks.splice(toks.length - 2, 2);
    }
  }
  // Render, breaking before a clause unless it sits inside a call or OVER (…).
  const lines: string[] = [];
  let line = "";
  const stack: ("call" | "block")[] = [];
  const indent = () => "  ".repeat(stack.filter((k) => k === "block").length);
  const inCall = () => stack.includes("call");
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const prev = toks[i - 1];
    const startsClause =
      (CLAUSE_WORDS.has(t) && !(t === "ALL" && prev === "UNION")) ||
      (JOIN_LEAD.has(t) && toks.slice(i + 1, i + 3).includes("JOIN")) ||
      (t === "JOIN" && !JOIN_LEAD.has(prev ?? "") && prev !== "OUTER");
    if (startsClause && line.trim() && !inCall() && !(t === "SELECT" && prev === "(")) {
      lines.push(line);
      line = indent();
    }
    if (t === "(") {
      // A function's or OVER's brackets keep their clause on one line.
      // Only a bracket that opens a query is a block; any other keeps its line.
      const kind = toks[i + 1] === "SELECT" ? "block" : "call";
      line += prev && SQL_KEYWORDS.has(prev) ? " (" : "(";
      stack.push(kind);
      if (kind === "block") {
        lines.push(line);
        line = indent();
      }
      continue;
    }
    if (t === ")") {
      const kind = stack.pop();
      if (kind === "block" && line.trim() === "") line = indent();
      if (kind === "block" && line.trim() && lines.length && !/\($/.test(line)) {
        lines.push(line);
        line = indent();
      }
      line += ")";
      continue;
    }
    if (t === ",") {
      line += ",";
      continue;
    }
    const glue = line === "" || /[( ]$/.test(line) || (line.endsWith("(") ) ? "" : " ";
    line += glue + t;
  }
  if (line.trim()) lines.push(line);
  return lines.map((l) => l.replace(/\s+$/, "")).join("\n");
}

/** The calls a pandas or dplyr key makes, in order: "groupby → agg → round → print". */
export function callChain(code: string, lang: "python" | "r"): string {
  const calls = Array.from(code.replace(/#[^\n]*/g, "").replace(/(["'])(?:\\.|(?!\1).)*\1/g, "''").matchAll(/([A-Za-z_][A-Za-z0-9_.]*)\s*\(/g))
    .map((m) => (lang === "python" ? m[1].split(".").pop()! : m[1]))
    .filter((name) => !/^(print|str|int|float|len|range|list|dict|c|library|lambda|data.frame|as.data.frame)$/.test(name));
  const seen: string[] = [];
  for (const c of calls) if (seen[seen.length - 1] !== c) seen.push(c);
  if (!seen.length) return "";
  return `${lang === "python" ? "Calls, in order" : "Functions, in order"}: ${seen.join(" → ")}`;
}

/**
 * A plain-Python key's control flow: each line's statement kept (def, for,
 * if, return, an assignment) with names, values and expressions blanked,
 * and the functions and methods it calls named in a comment. Empty
 * containers stay, since starting from {} or [] is part of the shape.
 */
export function pythonSkeleton(code: string): string {
  const blank = (expr: string) => (/^(\{\}|\[\]|set\(\))$/.test(expr.trim()) ? expr.trim() : "…");
  const out: string[] = [];
  for (const raw of code.replace(/#[^\n]*/g, "").split("\n")) {
    if (!raw.trim()) continue;
    const indent = raw.match(/^\s*/)![0];
    const line = raw.trim();
    const bare = line.replace(/(["'])(?:\\.|(?!\1).)*\1/g, "''");
    const calls = Array.from(bare.matchAll(/(\.)?([A-Za-z_]\w*)\s*\(/g))
      .filter((m) => !/^(def|lambda|if|for|while|return)$/.test(m[2]))
      .map((m) => (m[1] ? `.${m[2]}` : m[2]));
    let shape: string;
    let m: RegExpMatchArray | null;
    if (/^def\s/.test(line)) {
      out.push(`${indent}def …(…):`);
      continue;
    } else if ((m = line.match(/^for\s.+?\sin\s(.+):$/))) {
      const iter = m[1].match(/^([A-Za-z_]\w*)\(/);
      shape = `for … in ${iter ? `${iter[1]}(…)` : "…"}:`;
    } else if (/^(if|elif|while)\s/.test(line)) {
      shape = `${line.split(/\s/)[0]} …:`;
    } else if (/^else\s*:/.test(line)) {
      shape = "else:";
    } else if (/^return\b/.test(line)) {
      shape = line === "return" ? "return" : "return …";
    } else if ((m = line.match(/^[^=]+?\s*(\+=|-=|\*=|=)\s*(.+)$/)) && !/^[^=]*==/.test(line)) {
      shape = `… ${m[1]} ${blank(m[2])}`;
    } else {
      shape = "…";
    }
    const named = calls.filter((n, i) => calls.indexOf(n) === i && !shape.includes(`${n}(`));
    out.push(`${indent}${shape}${named.length ? `  # ${named.join(", ")}` : ""}`);
  }
  return out.join("\n");
}

/** An Excel key's functions, nested as the key nests them: "ROUND(AVERAGEIFS(…))". */
export function formulaShape(formula: string): string {
  const tokens = formula.replace(/"[^"]*"/g, '""').match(/[A-Z][A-Z0-9.]*(?=\()|\(|\)/g);
  if (!tokens) return "";
  let s = "";
  for (const t of tokens) {
    if (t === "(") s += "(";
    else if (t === ")") s = s.endsWith("(") ? `${s}…)` : `${s})`;
    else s += (s && !s.endsWith("(") && !s.endsWith(", ") ? ", " : "") + t;
  }
  return `=${s}`;
}

export type HintStep = { label: string; text: string; code?: string };

/**
 * The three steps for one question. `topics` is topicsOf(question), passed
 * in so this module stays free of the rules' imports.
 */
export function hintLadder(
  q: { lang: Lang; hint: string; expected: string; tests?: unknown[] },
  topics: TopicId[],
): HintStep[] {
  const steps: HintStep[] = [];
  if (q.hint) steps.push({ label: "The approach", text: q.hint });
  const lead = leadTopic(topics);
  if (lead) {
    const m = METHOD[lead];
    const fn = Boolean(q.tests?.length);
    steps.push({ label: "The method", text: q.lang === "sql" ? m.sql : q.lang === "excel" ? m.excel : fn ? (m.core ?? m.frame) : m.frame });
  }
  if (q.expected) {
    if (q.lang === "sql") {
      const code = sqlSkeleton(q.expected);
      if (code) steps.push({ label: "The shape", text: "The answer's clauses, with every column, table and value left out:", code });
    } else if (q.lang === "excel") {
      const code = formulaShape(q.expected);
      if (code) steps.push({ label: "The shape", text: "The answer's functions, nested as it nests them, with every argument left out:", code });
    } else if (q.tests?.length) {
      const code = pythonSkeleton(q.expected);
      if (code) steps.push({ label: "The shape", text: "The answer's control flow, with every name, value and expression left out (the comments name the built-ins it calls):", code });
    } else {
      const chain = callChain(q.expected, q.lang);
      if (chain) steps.push({ label: "The shape", text: "The answer's calls, with every argument left out:", code: chain });
    }
  }
  return steps;
}

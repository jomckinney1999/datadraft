/**
 * Question bank audit: one line per question, with what its key actually
 * returns, for a human to read the whole bank against.
 *
 *   node scripts/audit-questions.mjs            → docs/audit/questions.jsonl
 *   node scripts/audit-questions.mjs --lint     → also print the lint findings
 *
 * The verifier answers "does every key run?". This answers "does every
 * question say what its key does?": the columns a SQL key returns against the
 * columns its Return line names, its row count, the clauses it really uses
 * against its difficulty, repeated openings, and keys that return the same
 * grid as another question's. Python keys run in Pyodide and Excel keys in
 * the shipped engine, like the verifier. R keys are listed, not run (no Node
 * WebR); `scripts/check-r-keys.mjs` runs them in local R.
 */
import path from "node:path";
import fs from "node:fs";
import initSqlJs from "sql.js";
import { loadPyodide } from "pyodide";
import { loadTs } from "./load-ts.mjs";

const root = process.cwd();
const load = (p) => loadTs(path.join(root, p), root);

const data = await load("lib/fantasy-data.ts");
const bank = await load("lib/questions.ts");
const topics = await load("lib/topics.ts");
const excel = await load("lib/excel-engine.ts");
const excelData = await load("lib/excel-data.ts");

const SQL = await initSqlJs();
const db = new SQL.Database();
db.run(data.buildSeedSql());
db.run((await load("lib/practice-datasets.ts")).buildShopSeedSql());
(await load("lib/plays-dataset.ts")).seedPlays(db, JSON.parse(fs.readFileSync("public/practice/plays-2025.json", "utf8")));
const seeder = await load("lib/app-dataset.ts");
for (const f of ["public/practice/benchwarmer-2025.json", "public/practice/mlb-2025.json", "public/practice/nba-2026.json"]) {
  seeder.seedTables(db, JSON.parse(fs.readFileSync(f, "utf8")));
}

let py = null;
// Pyodide fetches pandas from a CDN; where that's blocked, AUDIT_PY=local
// runs the keys in the machine's own CPython + pandas instead.
async function runPython(code) {
  if (process.env.AUDIT_PY === "local") {
    const { spawnSync } = await import("node:child_process");
    const r = spawnSync("python3", ["-c", code], { encoding: "utf8" });
    return { out: (r.stdout ?? "") + (r.stderr ?? ""), error: r.status ? (r.stderr ?? "").trim().split("\n").pop() : null };
  }
  if (!py) {
    py = await loadPyodide();
    await py.loadPackage("pandas");
  }
  let out = "";
  py.setStdout({ batched: (t) => (out += t + "\n") });
  py.setStderr({ batched: (t) => (out += t + "\n") });
  try {
    await py.runPythonAsync(code);
    return { out, error: null };
  } catch (e) {
    return { out, error: String(e).split("\n").filter(Boolean).pop() };
  }
}

/** The clauses and functions a SQL key leans on, for the difficulty check. */
function sqlFeatures(sql) {
  const s = sql.replace(/'[^']*'/g, "''");
  const f = [];
  const has = (re, name) => re.test(s) && f.push(name);
  has(/\bWITH\b/i, "CTE");
  has(/\bOVER\s*\(/i, "window");
  has(/\(\s*SELECT\b/i, "subquery");
  has(/\bJOIN\b/i, "join");
  if ((s.match(/\bJOIN\b/gi) ?? []).length > 1) f.push("multi-join");
  has(/\bGROUP\s+BY\b/i, "group");
  has(/\bHAVING\b/i, "having");
  has(/\bCASE\b/i, "case");
  has(/\b(NOT\s+)?EXISTS\b/i, "exists");
  has(/\bUNION\b|\bINTERSECT\b|\bEXCEPT\b/i, "setop");
  has(/\b(LAG|LEAD|ROW_NUMBER|RANK|DENSE_RANK|NTILE)\s*\(/i, "rank/offset");
  has(/\b(julianday|strftime|date)\s*\(/i, "dates");
  has(/\b(SUBSTR|INSTR|REPLACE|TRIM|LTRIM|RTRIM|UPPER|LOWER|printf|GROUP_CONCAT)\s*\(|\|\|/i, "strings");
  has(/\bLEFT\s+JOIN\b/i, "left-join");
  return f;
}

const ROWS_SHOWN = 4;
const lines = [];
const lint = [];
const gridKey = new Map();

for (const q of bank.QUESTIONS) {
  const rec = {
    id: q.id,
    lang: q.lang,
    difficulty: q.difficulty,
    sport: bank.sportOf(q),
    title: q.title,
    tags: q.tags,
    topics: topics.topicsOf(q),
    ask: q.ask,
    prompt: q.prompt,
    returns: q.returns,
    hint: q.hint,
    explain: q.explain,
    tables: q.tables,
    sheet: q.sheet,
    starter: q.starter,
    expected: q.expected,
  };
  if (q.lang === "sql") {
    try {
      const res = db.exec(q.expected);
      const r = res[res.length - 1] ?? { columns: [], values: [] };
      rec.columns = r.columns;
      rec.rowCount = r.values.length;
      rec.sample = r.values.slice(0, ROWS_SHOWN);
      rec.features = sqlFeatures(q.expected);
      const sig = JSON.stringify(r.values);
      if (r.values.length > 1) {
        if (gridKey.has(sig)) lint.push(`${q.id}: returns the same grid as ${gridKey.get(sig)}`);
        else gridKey.set(sig, q.id);
      }
      // Every returned column should be named in the Return line.
      const ret = q.returns.toLowerCase();
      const missing = r.columns.filter((c) => !ret.includes(c.toLowerCase()) && !ret.includes(c.toLowerCase().replace(/_/g, " ")));
      if (missing.length) lint.push(`${q.id}: Return line doesn't name ${missing.join(", ")} (key returns ${r.columns.join(", ")})`);
    } catch (e) {
      rec.error = String(e.message ?? e);
      lint.push(`${q.id}: key fails: ${rec.error}`);
    }
  } else if (q.lang === "python") {
    const res = await runPython(`${q.setup ?? ""}\n${q.expected}`);
    rec.output = res.out.trimEnd().split("\n").slice(0, 12);
    rec.outputLines = res.out.trimEnd().split("\n").length;
    if (res.error) lint.push(`${q.id}: python key fails: ${res.error}`);
  } else if (q.lang === "excel") {
    const res = await excel.evaluateFormula(q.expected, q.sheet ?? excelData.MAIN_SHEET);
    rec.value = res.error ?? res.value;
  }
  // Voice: the openings and filler the brief asks to avoid.
  const text = `${q.prompt} ${q.ask}`;
  for (const [re, what] of [
    [/^(Imagine|You are a|You're a|As an? )/i, "templated opening"],
    [/\b(utiliz|leverag|ascertain|in this exercise|athlete)\w*/i, "machine phrasing"],
    [/Settle it\.?$/i, "prompt ends on 'Settle it'"],
  ]) {
    if (re.test(q.prompt)) lint.push(`${q.id}: ${what}: "${q.prompt.slice(0, 80)}"`);
  }
  if (q.ask.length > 160) lint.push(`${q.id}: ask over 160 chars`);
  if (!/[.?]$/.test(q.ask.trim())) lint.push(`${q.id}: ask doesn't end a sentence`);
  void text;
  lines.push(rec);
}

// Openings: the first three words of every prompt, counted.
const openers = new Map();
for (const r of lines) {
  const k = r.prompt.split(/\s+/).slice(0, 3).join(" ").toLowerCase();
  openers.set(k, [...(openers.get(k) ?? []), r.id]);
}
for (const [k, ids] of openers) if (ids.length >= 4) lint.push(`${ids.length} prompts open "${k}…": ${ids.join(", ")}`);

fs.mkdirSync("docs/audit", { recursive: true });
fs.writeFileSync("docs/audit/questions.jsonl", lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
const by = (k) => lines.reduce((m, r) => ((m[r[k]] = (m[r[k]] ?? 0) + 1), m), {});
console.log(`${lines.length} questions`, by("lang"), by("difficulty"), by("sport"));
if (process.argv.includes("--lint")) {
  console.log(`\n${lint.length} lint findings`);
  for (const l of lint) console.log(" -", l);
}

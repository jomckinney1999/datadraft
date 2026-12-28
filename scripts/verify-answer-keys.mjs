/**
 * Verifies every `query` exercise answer key against the seeded sql.js
 * database the lessons actually run on.
 *
 * This exists because a wrong answer key is invisible until a learner hits it:
 * the query runs, grades them incorrect, and they have no way to know the key
 * was at fault. It checks three things per exercise:
 *
 *   1. the expected SQL runs at all
 *   2. it returns rows (an answer key that returns nothing is almost always
 *      a bug, and grades every learner correct-by-accident or wrong-by-accident)
 *   3. for ORDER BY + LIMIT keys, the value at the cutoff isn't tied with the
 *      next one out — a tie there means a learner's equally-correct query can
 *      return a different row and grade wrong. This has bitten this repo before.
 *
 * It also executes every Python `code` answer key in Pyodide — the same
 * runtime the browser uses — and fails if a key errors or prints nothing.
 * A key that prints nothing grades every learner wrong no matter what they
 * type, because grading compares printed output.
 *
 * Usage: node scripts/verify-answer-keys.mjs
 */

import initSqlJs from "sql.js";
import { loadPyodide } from "pyodide";
import path from "node:path";
import { loadTs as loadProjectTs } from "./load-ts.mjs";

const root = process.cwd();

// VERIFY_TRACE=1 writes each section's name to stderr as it starts, written
// synchronously so it survives a crash. On Windows Node's WebAssembly has
// segfaulted mid-run (exit 139, no message); the trace says where.
const TRACE = Boolean(process.env.VERIFY_TRACE);
const traceFd = 2;
const { writeSync } = await import("node:fs");
function stage(name) {
  if (TRACE) writeSync(traceFd, `[verify] ${name} ${Math.round(process.memoryUsage().rss / 1e6)} MB
`);
}

const data = await loadProjectTs(path.join(root, "lib/fantasy-data.ts"), root);
const curriculum = await loadProjectTs(path.join(root, "lib/curriculum.ts"), root);
const excel = await loadProjectTs(path.join(root, "lib/excel-engine.ts"), root);
const excelData = await loadProjectTs(path.join(root, "lib/excel-data.ts"), root);

// One Pyodide for the whole run. Booting it twice doubles a slow step, and
// the second copy would be identical anyway.
// pandas is loaded on the first run that needs it: the function-graded
// questions are plain Python, and run where pandas can't be downloaded.
let pyHandle = null;
let pandasReady = false;
async function getPy(core = false) {
  if (!pyHandle) pyHandle = await loadPyodide();
  if (!core && !pandasReady) {
    await pyHandle.loadPackage("pandas");
    pandasReady = true;
  }
  return pyHandle;
}

/** Run code and report what it printed, the way the browser grades it. */
async function runPython(code, core = false) {
  const py = await getPy(core);
  let out = "";
  py.setStdout({ batched: (t) => (out += t + "\n") });
  py.setStderr({ batched: (t) => (out += t + "\n") });
  try {
    await py.runPythonAsync(code);
  } catch (e) {
    return { stdout: out, error: String(e).split("\n").filter(Boolean).pop() };
  }
  return { stdout: out, error: null };
}

// ── Function-graded Python (lib/fn-tests.ts) ──────────────────────
// The browser grades a learner's function against each test's stored
// `expect`, never running the key, so the key has to agree with every one.
const fnTests = await loadProjectTs(path.join(root, "lib/fn-tests.ts"), root);
let questionFn = 0;
async function runFn(code, tests) {
  const res = await runPython(fnTests.fnHarness(code, tests.map((t) => t.call)), true);
  if (res.error) return { error: res.error, results: null, printed: "" };
  const { printed, raw } = fnTests.readHarness(res.stdout);
  return { error: raw ? null : "the harness printed no results", results: raw ? fnTests.gradeTests(tests, raw) : null, printed };
}
async function checkFnQuestion(q, label) {
  const out = [];
  const visible = q.tests.filter((t) => !t.hidden);
  const hidden = q.tests.filter((t) => t.hidden);
  if (q.tests.length < 4) out.push(`${label} has ${q.tests.length} tests; a function question needs at least 4`);
  if (!visible.length) out.push(`${label} shows no example: every test is hidden`);
  if (!hidden.length) out.push(`${label} has no hidden test`);
  if (!hidden.some((t) => /empty|\bno\b|nothing|scoreless/.test(t.hidden))) {
    out.push(`${label} has no hidden test on empty input (label it "an empty …" or "no …")`);
  }
  if (q.setup) out.push(`${label} is function-graded but has a setup; the tests carry their own data`);
  if (!q.starter || !/^def\s/.test(q.starter)) out.push(`${label} starter should open the function with def`);
  const ids = new Set();
  for (const t of q.tests) {
    if (ids.has(t.call)) out.push(`${label} repeats the test ${t.call}`);
    ids.add(t.call);
  }
  const key = await runFn(q.expected, q.tests);
  if (key.error) return [...out, `${label} key didn't run: ${key.error}`];
  if (key.printed) out.push(`${label} key prints "${key.printed.slice(0, 40)}"; a function key returns its answer`);
  for (const r of key.results) {
    if (r.raised) out.push(`${label} key raised on ${r.test.call}: ${r.got}`);
    else if (r.got !== r.test.expect) out.push(`${label} test ${r.test.call} expects ${r.test.expect}, but the key returns ${r.got}`);
  }
  return out;
}

const SQL = await initSqlJs();
const db = new SQL.Database();
db.run(data.buildSeedSql());
// The practice store (lib/practice-datasets.ts): question keys on it run
// here; lesson keys never name its tables, so it changes nothing for them.
db.run((await loadProjectTs(path.join(root, "lib/practice-datasets.ts"), root)).buildShopSeedSql());
// The 2025 play-by-play, from the same file the browser fetches.
(await loadProjectTs(path.join(root, "lib/plays-dataset.ts"), root)).seedPlays(
  db,
  JSON.parse((await import("node:fs")).readFileSync(path.join(root, "public/practice/plays-2025.json"), "utf8")),
);
// Benchwarmer, the invented app, likewise.
(await loadProjectTs(path.join(root, "lib/app-dataset.ts"), root)).seedTables(
  db,
  JSON.parse((await import("node:fs")).readFileSync(path.join(root, "public/practice/benchwarmer-2025.json"), "utf8")),
);
// Baseball and basketball, from the same files the browser fetches.
{
  const seeder = await loadProjectTs(path.join(root, "lib/app-dataset.ts"), root);
  const fsx = await import("node:fs");
  for (const file of ["public/practice/mlb-2025.json", "public/practice/nba-2026.json"]) {
    seeder.seedTables(db, JSON.parse(fsx.readFileSync(path.join(root, file), "utf8")));
  }
}
const practiceSchemas = await loadProjectTs(path.join(root, "lib/practice-schemas.ts"), root);

stage("Lesson keys");
const problems = [];
let checked = 0;
let previews = 0;

function run(sql) {
  return db.exec(sql)[0];
}

for (const unit of curriculum.COURSE.units) {
  for (const lesson of unit.lessons ?? []) {
    // brief previews are shown to the learner — they must work too
    if (lesson.brief?.previewSql) {
      previews++;
      try {
        const res = run(lesson.brief.previewSql);
        if (!res || res.values.length === 0) {
          problems.push(`${lesson.id} brief preview returned no rows`);
        }
      } catch (e) {
        problems.push(`${lesson.id} brief preview FAILED: ${e.message}`);
      }
    }

    for (const [i, ex] of (lesson.exercises ?? []).entries()) {
      if (ex.type !== "query") continue;
      checked++;
      const label = `${lesson.id} ex${i + 1}`;
      let res;
      try {
        res = run(ex.expected);
      } catch (e) {
        problems.push(`${label} answer key FAILED: ${e.message}`);
        continue;
      }
      if (!res || res.values.length === 0) {
        problems.push(`${label} answer key returned NO ROWS`);
        continue;
      }

      // Tie-at-the-cutoff check for ORDER BY + LIMIT keys.
      //
      // A repeated value at the boundary is only dangerous when the FULL
      // ORDER BY key is tied — if the query adds tie-breaks (ORDER BY pts
      // DESC, player, week) the order is deterministic and a learner writing
      // the same query gets the same rows. Comparing only the sort column
      // flags those correct keys as broken, so compare every ORDER BY column.
      const m = /order\s+by\s+(.+?)\s+limit\s+(\d+)/is.exec(ex.expected);
      if (m) {
        const limit = Number(m[2]);
        const orderCols = m[1]
          .split(",")
          .map((c) => c.trim().replace(/\s+(asc|desc)$/i, "").replace(/^.*\./, ""))
          .filter(Boolean);
        const unlimited = ex.expected.replace(/\s+limit\s+\d+\s*;?\s*$/i, ";");
        try {
          const full = run(unlimited);
          if (full && full.values.length > limit) {
            const idx = orderCols
              .map((c) => full.columns.findIndex((col) => col.toLowerCase() === c.toLowerCase()))
              .filter((i) => i >= 0);
            // If no ORDER BY column is in the projection we can't judge it.
            if (idx.length) {
              const key = (row) => idx.map((i) => String(row[i])).join("");
              const lastIn = key(full.values[limit - 1]);
              const firstOut = key(full.values[limit]);
              if (lastIn === firstOut) {
                problems.push(
                  `${label} TIE AT CUTOFF: rows ${limit} and ${limit + 1} are identical on every ORDER BY column (${orderCols.join(", ")}) — a correct learner query can return a different row and grade wrong`,
                );
              }
            }
          }
        } catch {
          /* if the unlimited form won't run, the limited one already passed */
        }
      }
    }
  }
}

stage("Question bank (same seeded lesson DB)");
// ── Question bank (same seeded lesson DB) ───────────────────
//
// A question is graded by comparing the learner's result grid to the key's,
// so a key that errors or returns nothing marks every learner wrong with no
// way for them to tell. The `returns` line is checked for the same reason a
// tie at a LIMIT cutoff is: it is the contract the learner is graded against,
// and if the key's column count does not match what the prompt promised, the
// prompt is the thing that is wrong.
// Chart it puts team logos on a player chart by looking each player up in
// player-teams.generated.ts. A cast player missing from it, or a team code
// with no colours or logo, would quietly draw a plain dot instead.
{
  const pt = await loadProjectTs(path.join(root, "lib/player-teams.generated.ts"), root);
  const tc = await loadProjectTs(path.join(root, "lib/team-colors.generated.ts"), root);
  const known = new Set(tc.TEAM_COLORS.map((t) => t.abbr));
  for (const p of data.PLAYERS) {
    if (!pt.PLAYER_TEAMS[p]) problems.push(`player-teams: no team on file for ${p}`);
  }
  const codes = [
    ...Object.values(pt.PLAYER_TEAMS).flatMap((s) => Object.values(s).flatMap((spans) => spans.map(([, t]) => t))),
    ...Object.values(pt.WIRE_TEAMS),
  ];
  for (const t of new Set(codes)) {
    if (!known.has(t)) problems.push(`player-teams: team code ${t} has no colours or logo`);
  }
}

// The team you pick is your mark everywhere (components/player-mark.tsx):
// its crest, from teamCrest(). Every one of the 32 teams on the draft board
// needs one, or a profile falls back to the placeholder without saying why.
{
  const avatars = await loadProjectTs(path.join(root, "lib/nfl-team-avatars.ts"), root);
  const colors = await loadProjectTs(path.join(root, "lib/team-colors.ts"), root);
  const order = avatars.NFL_TEAM_ORDER;
  if (order.length !== 32 || new Set(order).size !== 32) {
    problems.push(`team marks: expected 32 unique abbreviations, found ${order.length} entries / ${new Set(order).size} unique`);
  }
  for (const abbr of order) {
    if (!colors.teamCrest(abbr, 128)) problems.push(`team marks: ${abbr} has no crest`);
  }
}

// The Season Pass (docs/OFFER.md). The free starter set has to be real easy
// SQL questions, and the prices in the code have to be the prices the Stripe
// setup script creates, or the page would advertise one number and charge
// another.
{
  const gates = await loadProjectTs(path.join(root, "lib/pass-gates.ts"), root);
  const bank = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  for (const id of gates.STARTER_QUESTIONS) {
    const q = bank.QUESTIONS.find((x) => x.id === id);
    if (!q) problems.push(`season pass: starter question "${id}" doesn't exist`);
    else if (q.lang !== "sql" || q.difficulty !== "easy") problems.push(`season pass: starter question "${id}" isn't easy SQL`);
  }
  // "Easy" means the basics: SELECT, WHERE, ORDER BY, LIMIT, DISTINCT,
  // GROUP BY with COUNT/SUM/AVG/MIN/MAX, and at most one JOIN. On 2026-12-01
  // the home page's "easy" warm-up was building "J.Goff" with SUBSTR, INSTR
  // and ||, which a beginner has never met. strftime is allowed only when the
  // question spells the call out.
  {
    const NOT_EASY = [
      [/\|\|/, "|| (string concatenation)"], [/\bOVER\b/i, "a window function"], [/^\s*WITH\b/i, "a CTE"],
      [/\bUNION\b/i, "UNION"], [/\bEXISTS\b/i, "EXISTS"], [/\(\s*SELECT\b/i, "a subquery"],
      [/\bprintf\b/i, "printf"], [/\bSUBSTR\b/i, "SUBSTR"], [/\bINSTR\b/i, "INSTR"], [/\bGROUP_CONCAT\b/i, "GROUP_CONCAT"],
      [/\bREPLACE\b/i, "REPLACE"], [/\b[LR]?TRIM\b/i, "TRIM"], [/\bjulianday\b/i, "julianday"], [/\bCAST\b/i, "CAST"],
      [/\bCASE\b/i, "CASE"], [/\bHAVING\b/i, "HAVING"],
    ];
    for (const q of bank.QUESTIONS.filter((x) => x.lang === "sql" && x.difficulty === "easy")) {
      const uses = NOT_EASY.filter(([re]) => re.test(q.expected)).map(([, what]) => what);
      if ((q.expected.match(/\bJOIN\b/gi) ?? []).length > 1) uses.push("more than one JOIN");
      if (/\bstrftime\b/i.test(q.expected) && !/strftime/.test(`${q.ask} ${q.prompt} ${q.returns}`)) {
        uses.push("strftime the question doesn't spell out");
      }
      if (uses.length) problems.push(`question ${q.id} is marked easy but its key uses ${uses.join(", ")}: make it medium`);
    }
  }
  // The home page only ever shows an easy SQL question (frontDoorQuestion),
  // and it has to be free on its day, or the front door would open on a
  // paywall once the gate is on.
  const startMs = Date.parse(`${bank.leagueDay()}T00:00:00Z`);
  for (let i = 0; i < 180 * 3; i++) {
    const sport = ["nfl", "mlb", "nba"][Math.floor(i / 180)];
    const day = new Date(startMs + (i % 180) * 86400000).toISOString().slice(0, 10);
    const { question: q } = bank.frontDoorQuestion(day, sport);
    if (q.lang !== "sql" || q.difficulty !== "easy") {
      problems.push(`home page: ${day} would show "${q.id}", which isn't easy SQL`);
      break;
    }
    if (!gates.questionIsFree(q, day)) {
      problems.push(`home page: ${day}'s question "${q.id}" isn't free under the Season Pass gate`);
      break;
    }
  }
  const pass = await loadProjectTs(path.join(root, "lib/season-pass.ts"), root);
  const fs = await import("node:fs");
  const script = fs.readFileSync(path.join(root, "scripts/setup-stripe-products.mjs"), "utf8");
  for (const [plan, env] of [["monthly", "STRIPE_PRICE_MONTHLY"], ["annual", "STRIPE_PRICE_ANNUAL"], ["founding", "STRIPE_PRICE_FOUNDING"]]) {
    const m = new RegExp(`env: "${env}"[^}]*cents: (\\d+)`).exec(script);
    if (!m) problems.push(`season pass: setup-stripe-products.mjs has no ${env} price`);
    else if (Number(m[1]) !== pass.PASS_PLANS[plan].cents) {
      problems.push(`season pass: ${plan} is ${pass.PASS_PLANS[plan].cents}¢ in lib/season-pass.ts but ${m[1]}¢ in the Stripe setup script`);
    }
  }
}

// Interview prep's pictures (components/prep-art.tsx): every pattern and
// every mock format needs its own scene, or its card shows an empty frame.
{
  const fs = await import("node:fs");
  const art = fs.readFileSync(path.join(root, "components/prep-art.tsx"), "utf8");
  const patterns = await loadProjectTs(path.join(root, "lib/interview-patterns.ts"), root);
  const mocks = await loadProjectTs(path.join(root, "lib/mock-interview.ts"), root);
  const screens = await loadProjectTs(path.join(root, "lib/analyst-screen.ts"), root);
  const ids = [
    ...patterns.PATTERNS.map((p) => p.id),
    ...mocks.MOCK_FORMATS.map((f) => f.id),
    ...screens.ANALYST_FORMATS.map((f) => f.id),
    "challenge",
  ];
  for (const id of ids) {
    if (!new RegExp(`(^|\\s)"?${id}"?: \\{ tone:`, "m").test(art)) problems.push(`prep art: no scene for "${id}" in components/prep-art.tsx`);
  }
}

// The Data Challenge (lib/data-challenge.ts) ships its own seed, like the
// cases. Every graded key has to run on it and return rows, and the dirty
// data the tasks are about has to actually be in the seed.
{
  const ch = await loadProjectTs(path.join(root, "lib/data-challenge.ts"), root);
  const cdb = new SQL.Database();
  cdb.run(ch.DATA_CHALLENGE.seedSql);
  for (const t of ch.challengeTasks()) {
    if (t.kind !== "sql") continue;
    try {
      const res = cdb.exec(t.expected)[0];
      if (!res || !res.values.length) problems.push(`data challenge: "${t.id}" key returns no rows`);
    } catch (e) {
      problems.push(`data challenge: "${t.id}" key errors: ${e.message}`);
    }
  }
  const dup = cdb.exec("SELECT COUNT(*) FROM (SELECT market_id FROM market_profiles GROUP BY market_id HAVING COUNT(*) > 1)")[0].values[0][0];
  if (dup < 1) problems.push("data challenge: the seed has no duplicate market to find");
}

// Every case opens on a briefing cutscene (lib/case-scenes.ts); a case
// without one would open straight onto the workspace, the odd one out.
{
  const scenes = await loadProjectTs(path.join(root, "lib/case-scenes.ts"), root);
  const cases = await loadProjectTs(path.join(root, "lib/interview-cases.ts"), root);
  for (const c of cases.INTERVIEW_CASES) {
    if (!scenes.CASE_SCENES[c.id]) problems.push(`case ${c.id} has no briefing in lib/case-scenes.ts`);
  }
}

// The nav menus (lib/nav.ts): every link must be a real page, and every
// #anchor a real id on it, or a menu item quietly lands on a 404 or the top
// of the page.
{
  const nav = await loadProjectTs(path.join(root, "lib/nav.ts"), root);
  const projects = await loadProjectTs(path.join(root, "lib/projects.ts"), root);
  const fs = await import("node:fs");
  const sources = ["components", "app"].flatMap((d) =>
    fs.readdirSync(path.join(root, d), { recursive: true }).filter((f) => /\.tsx$/.test(f)).map((f) => fs.readFileSync(path.join(root, d, f), "utf8")),
  );
  const index = await loadProjectTs(path.join(root, "lib/lesson-index.generated.ts"), root);
  for (const item of nav.NAV.flatMap((s) => [{ href: s.href }, ...s.groups.flatMap((g) => [...g.items, ...(g.chips?.items ?? [])])])) {
    const [p, hash] = item.href.split("#");
    const build = /^\/projects\/([^/]+)$/.exec(p);
    const track = /^\/learn\/track\/([^/]+)$/.exec(p);
    const real = build
      ? projects.PROJECTS.some((x) => x.id === build[1]) || fs.existsSync(path.join(root, "app", p, "page.tsx"))
      : track
        ? (index.LIVE_LESSONS[track[1]]?.length ?? 0) > 0
        : fs.existsSync(path.join(root, "app", p, "page.tsx"));
    if (!real) problems.push(`nav: ${item.href} isn't a page`);
    if (hash && !sources.some((src) => src.includes(`id="${hash}"`))) problems.push(`nav: ${item.href} points at #${hash}, which no page has`);
  }
  // Say each thing once: a page sits in one menu only (a section's own
  // front door aside), and every item draws its own icon rather than the
  // fallback football. Found on 2026-12-09: "The data" in two menus and
  // "Manage billing" pointing at /account while nothing could be billed.
  const seen = new Map();
  for (const s of nav.NAV) {
    for (const item of s.groups.flatMap((g) => g.items)) {
      if (item.href === s.href) continue;
      if (seen.has(item.href)) problems.push(`nav: ${item.href} is in both the ${seen.get(item.href)} and ${s.label} menus`);
      seen.set(item.href, s.label);
    }
  }
  // Every language chip in the Courses menu draws its own icon.
  const icons = fs.readFileSync(path.join(root, "components/nav-icons.tsx"), "utf8");
  for (const item of nav.NAV.flatMap((s) => s.groups.flatMap((g) => g.items))) {
    if (!icons.includes(`"${item.href}": {`)) problems.push(`nav: ${item.label} (${item.href}) has no icon in components/nav-icons.tsx`);
  }
  for (const chip of nav.NAV.flatMap((s) => s.groups.flatMap((g) => g.chips?.items ?? []))) {
    if (!icons.includes(`"${chip.href}": {`)) problems.push(`nav: the ${chip.label} chip has no icon in components/nav-icons.tsx`);
  }
}

const questions = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
const questionPlayers = await loadProjectTs(path.join(root, "lib/question-players.ts"), root);
const sportStars = await loadProjectTs(path.join(root, "lib/sport-headshots.generated.ts"), root);
{
  // The baseball and basketball casts are picked from the pinned question
  // data, so each one must still be in it under the same id and name, and
  // every headshot must be a URL components/headshot.tsx knows how to resize
  // (an unknown shape would pass through at full size).
  const fs = await import("node:fs");
  const ids = (file, table) => {
    const j = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
    const t = j.tables.find((x) => x.table === table);
    const iId = t.columns.indexOf("player_id");
    const iName = t.columns.indexOf("player");
    return new Set(t.rows.map((r) => `${r[iId]}|${r[iName]}`));
  };
  const mlbIds = new Set([...ids("public/practice/mlb-2025.json", "mlb_batting"), ...ids("public/practice/mlb-2025.json", "mlb_pitching")]);
  const nbaIds = ids("public/practice/nba-2026.json", "nba_box_scores");
  const shot = fs.readFileSync(path.join(root, "components/headshot.tsx"), "utf8");
  for (const [sport, cast, known, re] of [
    ["MLB", sportStars.MLB_STARS, mlbIds, /^https:\/\/a\.espncdn\.com\/i\/headshots\/mlb\/players\/full\/\d+\.png$/],
    ["NBA", sportStars.NBA_STARS, nbaIds, /^https:\/\/a\.espncdn\.com\/i\/headshots\/nba\/players\/full\/\d+\.png$/],
  ]) {
    if (cast.length < 12) problems.push(`${sport} cast has ${cast.length} players`);
    for (const p of cast) {
      if (!known.has(`${p.id}|${p.name}`)) problems.push(`${sport} cast: ${p.name} (${p.id}) isn't in the question data under that id`);
      if (!re.test(p.url)) problems.push(`${sport} cast: ${p.name}'s headshot isn't a URL headshot.tsx resizes`);
    }
  }
  if (!shot.includes("(?:nba|mlb)") || shot.includes("mlbstatic") || !shot.includes("espncdn")) problems.push("headshot.tsx no longer resizes MLB/NBA headshots");

  // The landing page's numbers for baseball and basketball, re-derived.
  const { SPORT_FACTS } = await loadProjectTs(path.join(root, "lib/sport-facts.generated.ts"), root);
  for (const [sport, file, lines] of [
    ["mlb", "public/practice/mlb-2025.json", ["mlb_batting", "mlb_pitching"]],
    ["nba", "public/practice/nba-2026.json", ["nba_box_scores"]],
  ]) {
    const j = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
    const n = (t) => j.tables.find((x) => x.table === t).rows.length;
    const g = j.tables[0];
    const seasons = [...new Set(g.rows.map((r) => String(r[g.columns.indexOf("season")])))].sort();
    const f = SPORT_FACTS[sport];
    const want = { seasons: seasons.join(), games: n(`${sport}_games`), statLines: lines.reduce((a, t) => a + n(t), 0), players: n(`${sport}_players`) };
    const have = { seasons: f.seasons.join(), games: f.games, statLines: f.statLines, players: f.players };
    for (const k of Object.keys(want)) {
      if (want[k] !== have[k]) problems.push(`sport facts: ${sport}.${k} is ${have[k]}, the data says ${want[k]} (rerun scripts/build-sport-facts.mjs)`);
    }
  }
}
let questionChecked = 0;
let questionPy = 0;
let questionXl = 0;
let questionR = 0;
const seenQuestionIds = new Set();
for (const q of questions.QUESTIONS) {
  questionChecked++;
  const label = `question ${q.id}`;

  if (seenQuestionIds.has(q.id)) problems.push(`${label} DUPLICATE id`);
  seenQuestionIds.add(q.id);

  // The faces on the card come from `players`. A name that is not one of the
  // twenty lesson players would render as an initial in a circle, silently.
  // Baseball and basketball name players from their own casts
  // (lib/sport-headshots.generated.ts), and every one of their questions
  // must come out with faces.
  const qSport = q.tables.some((t) => t.startsWith("mlb_")) ? "mlb" : q.tables.some((t) => t.startsWith("nba_")) ? "nba" : "nfl";
  const sportCast = qSport === "mlb" ? sportStars.MLB_STARS : qSport === "nba" ? sportStars.NBA_STARS : null;
  for (const name of q.players ?? []) {
    if (sportCast ? !sportCast.some((p) => p.name === name) : !data.PLAYERS.includes(name)) {
      problems.push(`${label} names player "${name}", who is not in the ${sportCast ? `${qSport.toUpperCase()} cast` : "lesson data"}`);
    }
  }
  if (sportCast) {
    const faces = questionPlayers.featuredPlayers(q, 3);
    const again = questionPlayers.featuredPlayers(q, 3);
    if (faces.length < 3) problems.push(`${label} shows ${faces.length} faces; a ${qSport.toUpperCase()} question should show 3`);
    if (faces.map((f) => f.name).join() !== again.map((f) => f.name).join()) problems.push(`${label} faces differ between two calls`);
    if (faces.some((f) => f.sport !== qSport)) problems.push(`${label} shows a face from another sport`);
  }

  if (!q.returns || !q.returns.trim()) {
    problems.push(`${label} has no \`returns\` line — grading compares output, so the learner must be told exactly what to produce`);
  }

  // The ask is the headline of the question card: one sentence that says
  // what to find. A long one stops being a headline and turns back into the
  // prompt it was written to clarify.
  if (!q.ask || !q.ask.trim()) {
    problems.push(`${label} has no \`ask\` — the card's task line, one plain sentence of what to find`);
  } else if (q.ask.length > 160) {
    problems.push(`${label} \`ask\` is ${q.ask.length} characters; keep it under 160 so it reads as one line of task`);
  }

  // Python and R are graded on printed output against a shared prelude, so
  // the prelude is part of the answer key and a missing one silently grades
  // every learner wrong.
  if ((q.lang === "python" || q.lang === "r") && !q.setup && !q.tests?.length) {
    problems.push(`${label} is ${q.lang} but has no \`setup\` — there is no data for the code to run against`);
  }

  if (q.lang === "python" && q.tests?.length) {
    questionPy++;
    questionFn++;
    problems.push(...(await checkFnQuestion(q, label)));
    continue;
  }

  if (q.lang === "python") {
    questionPy++;
    const out = await runPython(`${q.setup}
${q.expected}`);
    if (out.error) {
      problems.push(`${label} python answer key FAILED: ${out.error}`);
    } else if (!out.stdout.trim()) {
      problems.push(
        `${label} python answer key PRINTED NOTHING — grading compares printed output, so this marks every learner wrong`,
      );
    }
    continue;
  }

  if (q.lang === "excel") {
    questionXl++;
    const sheet = q.sheet ?? excelData.MAIN_SHEET;
    if (!excelData.WORKBOOK[sheet]) {
      problems.push(`${label} names sheet "${sheet}", which is not in the workbook`);
      continue;
    }
    const res = await excel.evaluateFormula(q.expected, sheet);
    if (res.error) {
      problems.push(`${label} formula answer key FAILED: ${q.expected} → ${res.error}`);
    } else if (res.value === null || res.value === "") {
      problems.push(`${label} formula answer key returned BLANK`);
    } else if (!excel.referencesCells(q.expected)) {
      problems.push(
        `${label} answer key references no cell (${q.expected}) — the anti-hardcode guard would reject this exact answer`,
      );
    }
    continue;
  }

  if (q.lang === "r") {
    // No supported Node build of WebR. Say so rather than passing silently.
    questionR++;
    continue;
  }

  for (const t of q.tables) {
    if (![...data.SCHEMA, ...practiceSchemas.EXTRA_SCHEMA].some((s) => s.table === t)) {
      problems.push(`${label} names table "${t}", which is not in the seeded schema`);
    }
  }

  let res;
  try {
    res = run(q.expected);
  } catch (e) {
    problems.push(`${label} answer key FAILED: ${e.message}`);
    continue;
  }
  if (!res || res.values.length === 0) {
    problems.push(`${label} answer key returned NO ROWS`);
    continue;
  }

  // An answer key that never mentions a table is a hardcoded result.
  if (!/\bfrom\b/i.test(q.expected)) {
    problems.push(`${label} answer key has no FROM — it is not reading the data`);
  }

  // Same cutoff-tie trap as the lesson keys: if the key stops at N and rows
  // N and N+1 are identical on every ORDER BY column, an equally correct
  // learner query can return the other row and grade wrong.
  const m = /order\s+by\s+(.+?)\s+limit\s+(\d+)/is.exec(q.expected);
  if (m) {
    const limit = Number(m[2]);
    const orderCols = m[1]
      .split(",")
      .map((c) => c.trim().replace(/\s+(asc|desc)$/i, "").replace(/^.*\./, ""))
      .filter(Boolean);
    const unlimited = q.expected.replace(/\s+limit\s+\d+\s*;?\s*$/i, ";");
    try {
      const full = run(unlimited);
      if (full && full.values.length > limit) {
        const idx = orderCols
          .map((c) => full.columns.findIndex((col) => col.toLowerCase() === c.toLowerCase()))
          .filter((i) => i >= 0);
        if (idx.length) {
          const key = (row) => idx.map((i) => String(row[i])).join("");
          if (key(full.values[limit - 1]) === key(full.values[limit])) {
            problems.push(
              `${label} TIE AT CUTOFF: rows ${limit} and ${limit + 1} are identical on every ORDER BY column (${orderCols.join(", ")})`,
            );
          }
        }
      }
    } catch {
      /* the limited form already ran */
    }
  }
}

// Rookie and Hall of Fame: the SQL daily's two extra tiers (TIER_WEEK in
// lib/question-meta.ts). A Rookie question is easy football SQL with one
// idea: one table, no grouping, no aggregate, no join, no subquery. A Hall of
// Fame one is hard football SQL. Each tier needs enough questions that a
// weekly slot keeps the two-week gap with room to spare.
{
  const tiers = { rookie: [], hof: [] };
  for (const q of questions.QUESTIONS) {
    if (!q.tier) continue;
    const label = `question ${q.id} (${q.tier})`;
    if (!(q.tier in tiers)) {
      problems.push(`${label}: unknown tier`);
      continue;
    }
    tiers[q.tier].push(q);
    if (q.lang !== "sql" || questions.sportOf(q) !== "nfl") problems.push(`${label}: tiers are for football SQL only`);
    if (q.tier === "hof" && q.difficulty !== "hard") problems.push(`${label}: a Hall of Fame question is hard`);
    if (q.tier === "rookie") {
      if (q.difficulty !== "easy") problems.push(`${label}: a Rookie question is easy`);
      const sql = q.expected.toUpperCase();
      const banned = [/\bGROUP\s+BY\b/, /\bJOIN\b/, /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/, /\bHAVING\b/, /\bWITH\b/, /\bCASE\b/];
      for (const re of banned) if (re.test(sql)) problems.push(`${label}: a Rookie key uses ${re.source}`);
      if ((sql.match(/\bSELECT\b/g) ?? []).length !== 1) problems.push(`${label}: a Rookie key is one SELECT`);
      if (q.tables.length !== 1) problems.push(`${label}: a Rookie question uses one table`);
    }
  }
  if (tiers.rookie.length < 8) problems.push(`only ${tiers.rookie.length} Rookie questions; the daily needs at least 8`);
  if (tiers.hof.length < 8) problems.push(`only ${tiers.hof.length} Hall of Fame questions; the daily needs at least 8`);
  const week = questions.TIER_WEEK;
  if (week.length !== 7) problems.push(`TIER_WEEK has ${week.length} days`);
  for (const t of ["rookie", "easy", "medium", "hard", "hof"]) {
    if (!week.includes(t)) problems.push(`TIER_WEEK never deals a ${t} daily`);
  }
  console.log(`daily tiers     : ${tiers.rookie.length} Rookie, ${tiers.hof.length} Hall of Fame, a week of ${week.join(" ")}`);
}

// No question repeats until every question in its language has had a day,
// and nothing comes back inside two weeks: the language dailies and the home
// page's warm-up alike. The old stride walk only held while a pool stayed the
// same size, and by 2026-12-01 the SQL daily had already repeated three times.
// This checks the property, not the algorithm: it replays every day from
// launch (the old picks before DAILY_CUTOVER count as history) and enforces
// it from the cutover through two years from today.
{
  const LAUNCH = questions.DAILY_LAUNCH;
  const CUTOVER = questions.DAILY_CUTOVER;
  const GAP = questions.DAILY_MIN_GAP;
  const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  const end = addDays(questions.leagueDay(), 730);
  // The day each sport's first questions join (football's is launch).
  const sportStart = new Map();
  for (const x of questions.QUESTIONS) {
    const sp = questions.sportOf(x);
    if (sp === "nfl") continue;
    const d = x.added ?? LAUNCH;
    if (!sportStart.has(sp) || d < sportStart.get(sp)) sportStart.set(sp, d);
  }
  const ROTATIONS = [
    ...["sql", "python", "r", "excel"].map((lang) => ({ label: lang, lang, sport: "nfl", front: false })),
    { label: "sql · baseball", lang: "sql", sport: "mlb", front: false },
    { label: "sql · basketball", lang: "sql", sport: "nba", front: false },
    ...["nfl", "mlb", "nba"].map((sport) => ({ label: `front door · ${sport}`, lang: "sql", sport, front: true })),
  ];
  for (const rot of ROTATIONS) {
    const lang = rot.label;
    const isFront = rot.front;
    const all = isFront ? [] : questions.questionsIn(rot.lang).filter((q) => questions.sportOf(q) === rot.sport);
    if (!isFront && all.length === 0) {
      problems.push(`no questions at all in ${lang} — the nav offers a filter with nothing behind it`);
      continue;
    }
    const last = new Map();
    let bad = 0;
    for (let day = LAUNCH; day <= end && bad < 3; day = addDays(day, 1)) {
      // Before a sport's first questions join there's no rotation to check.
      if (day < (sportStart.get(rot.sport) ?? LAUNCH)) continue;
      const q = isFront ? questions.frontDoorQuestion(day, rot.sport).question : questions.questionOfTheDay(day, rot.lang, rot.sport);
      if (questions.sportOf(q) !== rot.sport && day >= (sportStart.get(rot.sport) ?? LAUNCH)) {
        problems.push(`${lang} rotation: ${day} dealt "${q.id}", which isn't ${rot.sport}`);
        bad++;
      }
      const enforce = day >= CUTOVER;
      if (enforce && last.has(q.id)) {
        const gap = (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${last.get(q.id)}T00:00:00Z`)) / 86400000;
        // A pool smaller than two weeks has to come round sooner; the
        // no-repeat rule below still holds, so the floor is its size.
        const poolNow = isFront
          ? questions.QUESTIONS.filter((x) => x.lang === "sql" && x.difficulty === "easy" && questions.sportOf(x) === rot.sport && (!x.added || x.added <= day)).length
          : all.filter((x) => (!x.added || x.added <= day) && (!(rot.lang === "sql" && rot.sport === "nfl" && day >= questions.DAILY_TIERS_FROM) || questions.tierOf(x) === questions.tierOf(q))).length;
        const floor = Math.min(GAP, poolNow - 1);
        if (gap <= floor) {
          problems.push(`${lang} rotation: "${q.id}" on ${day} again after ${gap} days (it was on ${last.get(q.id)})`);
          bad++;
        }
      }
      // The football SQL daily deals by weekday tier from DAILY_TIERS_FROM,
      // so each tier is its own pool for the rules below.
      const tiered = rot.lang === "sql" && rot.sport === "nfl" && !isFront && day >= questions.DAILY_TIERS_FROM;
      if (tiered && questions.tierOf(q) !== questions.dailyTierFor(day)) {
        problems.push(`${lang} rotation: ${day} is a ${questions.dailyTierFor(day)} day but dealt "${q.id}" (${questions.tierOf(q)})`);
        bad++;
      }
      const inPool = (x) => (!x.added || x.added <= day) && (!tiered || questions.tierOf(x) === questions.tierOf(q));
      if (enforce && !isFront && last.has(q.id)) {
        // A repeat is only allowed once every other question in the pool has
        // had a day since this one last did.
        const since = last.get(q.id);
        const waiting = all.filter((x) => inPool(x) && x.id !== q.id && !(last.get(x.id) > since));
        if (waiting.length > 0) {
          problems.push(`${lang} rotation: "${q.id}" repeats on ${day} while ${waiting.length} questions (e.g. "${waiting[0].id}") haven't had a day since it last did`);
          bad++;
        }
      }
      last.set(q.id, day);
    }
    // Every question gets a day at all.
    if (!isFront) {
      const never = all.filter((x) => !last.has(x.id));
      if (never.length) problems.push(`${lang} rotation: ${never.length} questions never get a day (e.g. "${never[0].id}")`);
    }
  }
}

stage("Facts the prose quotes");
// ── Facts the prose quotes ────────────────────────────────────
// Lesson text reads numbers from lib/lesson-facts.generated.ts instead of
// typing them. The builder computes those in JavaScript; this re-derives each
// one with SQL against the seeded database, so a builder bug cannot put a
// wrong number in front of a learner either.
let factsChecked = 0;
{
  const { FACTS } = await loadProjectTs(path.join(root, "lib/lesson-facts.generated.ts"), root);
  const one = (sql) => run(sql).values[0][0];
  const same = (label, got, want) => {
    factsChecked++;
    if (JSON.stringify(got) !== JSON.stringify(want)) {
      problems.push(`FACTS.${label} is ${JSON.stringify(want)} but the database says ${JSON.stringify(got)}`);
    }
  };
  same("rows", one("SELECT COUNT(*) FROM week_results"), FACTS.rows);
  same("gamesTable", one("SELECT COUNT(*) FROM games"), FACTS.gamesTable);
  same("players", one("SELECT COUNT(DISTINCT player) FROM week_results"), FACTS.players);
  same("teams", one("SELECT COUNT(DISTINCT team) FROM week_results"), FACTS.teams);
  same("playerTeamPairs", one("SELECT COUNT(*) FROM (SELECT DISTINCT player, team FROM week_results)"), FACTS.playerTeamPairs);
  same("movers", one("SELECT COUNT(*) FROM (SELECT player FROM week_results GROUP BY player HAVING COUNT(DISTINCT team) > 1)"), FACTS.movers);
  same("over25", one("SELECT COUNT(*) FROM week_results WHERE fantasy_pts > 25"), FACTS.over25);
  same("boom30", one("SELECT COUNT(*) FROM week_results WHERE fantasy_pts >= 30"), FACTS.boom30);
  same("seasons", run("SELECT DISTINCT season FROM games ORDER BY season").values.map((r) => r[0]), [...FACTS.seasons]);
  same("latest.week", one("SELECT MAX(week) FROM games WHERE season = (SELECT MAX(season) FROM games)"), FACTS.latest.week);
  same(
    "possibleGames",
    one(`SELECT SUM(g) FROM (SELECT season, MAX(n) AS g FROM (
           SELECT season, team, COUNT(*) AS n FROM (
             SELECT season, home_team AS team FROM games UNION ALL SELECT season, away_team FROM games
           ) GROUP BY season, team) GROUP BY season)`),
    FACTS.possibleGames,
  );
  same(
    "gamesPlayed",
    Object.fromEntries(run("SELECT player, COUNT(*) FROM week_results GROUP BY player").values.sort((a, b) => (a[0] < b[0] ? -1 : 1))),
    Object.fromEntries(Object.entries(FACTS.gamesPlayed).sort((a, b) => (a[0] < b[0] ? -1 : 1))),
  );
  same(
    "maxGame",
    run("SELECT player, season, week, fantasy_pts FROM week_results WHERE fantasy_pts = (SELECT MAX(fantasy_pts) FROM week_results) ORDER BY season, week").values,
    FACTS.maxGame.games.map((g) => [g.player, g.season, g.week, FACTS.maxGame.pts]),
  );
  for (const [player, arc] of Object.entries(FACTS.seasonPpg)) {
    same(
      `seasonPpg["${player}"]`,
      run(`SELECT season, ROUND(AVG(fantasy_pts), 1) FROM week_results WHERE player = '${player.replace(/'/g, "''")}' GROUP BY season ORDER BY season`).values,
      arc.map((x) => [...x]),
    );
  }
  const L = FACTS.league;
  same("league.drafted", one("SELECT COUNT(*) FROM rosters"), L.drafted);
  same("league.undrafted", one("SELECT COUNT(DISTINCT w.player) FROM week_results w LEFT JOIN rosters r ON w.player = r.player WHERE r.player IS NULL"), L.undrafted);
  same("league.wireRows", one("SELECT COUNT(*) FROM waiver_wire"), L.wireRows);
  same(
    "league.leader",
    run(`SELECT r.team_name, ROUND(SUM(w.fantasy_pts), 1) FROM rosters r JOIN week_results w ON r.player = w.player
         WHERE w.season = ${L.season} GROUP BY r.team_name ORDER BY 2 DESC LIMIT 1`).values[0],
    [L.leader.team, L.leader.pts],
  );
  same(
    "league.undraftedByPoints",
    run(`SELECT w.player FROM week_results w LEFT JOIN rosters r ON w.player = r.player
         WHERE w.season = ${L.season} AND r.player IS NULL GROUP BY w.player ORDER BY SUM(w.fantasy_pts) DESC`).values.map((r) => r[0]),
    [...L.undraftedByPoints],
  );
  same(
    "league.topRostered",
    run(`SELECT r.player, ROUND(SUM(w.fantasy_pts), 1) FROM rosters r JOIN week_results w ON r.player = w.player
         WHERE w.season = ${L.season} GROUP BY r.player ORDER BY 2 DESC LIMIT 1`).values[0],
    [L.topRostered.player, L.topRostered.pts],
  );
  same(
    "league.topRiser",
    run("SELECT player, trend FROM waiver_wire ORDER BY trend DESC LIMIT 1").values[0],
    [L.topRiser.player, L.topRiser.trend],
  );
}

stage("SQL Teasers");
// ── SQL Teasers ───────────────────────────────────────────────
// Every "what does this return?" teaser is run here, on SQLite like the
// browser's, and its marked choice must be the answer and the only one.
// The rest (errors, clause order, dialects) are checked by reading.
{
  const teasers = await loadProjectTs(path.join(root, "lib/teasers.ts"), root);
  const seen = new Set();
  const topics = new Set(teasers.TEASER_TOPICS.map((t) => t.id));
  let ran = 0;
  for (const t of teasers.TEASERS) {
    const label = `teaser ${t.id}`;
    if (seen.has(t.id)) problems.push(`${label}: duplicate id`);
    seen.add(t.id);
    if (!topics.has(t.topic)) problems.push(`${label}: unknown topic ${t.topic}`);
    if (t.choices.length < 2 || t.choices.length > 4) problems.push(`${label}: needs 2–4 choices`);
    if (!(t.answer >= 0 && t.answer < t.choices.length)) problems.push(`${label}: answer is out of range`);
    if (new Set(t.choices).size !== t.choices.length) problems.push(`${label}: two choices are the same`);
    if (!t.explain?.trim()) problems.push(`${label}: no explain`);
    if (t.run && !t.code) problems.push(`${label}: run is set but there's no code`);
    if (!t.run || !t.code) continue;
    ran++;
    let res;
    try {
      res = db.exec(t.code);
    } catch (e) {
      problems.push(`${label}: the query FAILED: ${e.message}`);
      continue;
    }
    const last = res[res.length - 1];
    if (t.run === "rows") {
      const n = last ? last.values.length : 0;
      const want = parseInt(t.choices[t.answer], 10);
      if (n !== want) problems.push(`${label}: returns ${n} rows, but the answer says ${t.choices[t.answer]}`);
      const also = t.choices.filter((c, i) => i !== t.answer && parseInt(c, 10) === n);
      if (also.length) problems.push(`${label}: another choice also says ${n} rows`);
    } else {
      if (!last || last.values.length !== 1 || last.columns.length !== 1) {
        problems.push(`${label}: a value teaser must return exactly one cell`);
        continue;
      }
      const got = teasers.cellText(last.values[0][0]);
      const marked = teasers.choiceText(t.choices[t.answer]);
      if (got !== marked) problems.push(`${label}: returns ${got}, but the marked choice is ${t.choices[t.answer]}`);
      const also = t.choices.filter((c, i) => i !== t.answer && teasers.choiceText(c) === got);
      if (also.length) problems.push(`${label}: another choice (${also[0]}) is also right`);
    }
  }
  for (const topic of topics) {
    if (teasers.teasersIn(topic).length < teasers.TEASER_SET_SIZE) {
      problems.push(`teasers: topic ${topic} has fewer than a set (${teasers.TEASER_SET_SIZE})`);
    }
  }
  console.log(`SQL Teasers: ${teasers.TEASERS.length} teasers, ${ran} run against SQLite`);
}

stage("Stat Duel");
// ── Stat Duel ─────────────────────────────────────────────────
// Each round's numbers are computed in JavaScript and shown first; the SQL is
// what "Prove it" shows and runs. Generate half a year of future days and
// fail on any disagreement between the two, a tie, a mismatched position, a
// first row that isn't the answer, or a day that can't fill five rounds.
// Box-score rounds run on `player_weeks`, seeded from the same JSON the
// browser fetches for "Run it yourself"; from DUEL_V2 a day never repeats a
// category and always has box-score rounds when the season has a week in.
let duelChecked = 0;
let duelLaunchDay = "2026-10-02";
{
  const duel = await loadProjectTs(path.join(root, "lib/stat-duel.ts"), root);
  const fsDuel = await import("node:fs");
  const boxTable = JSON.parse(fsDuel.readFileSync(path.join(root, "public", duel.BOX_DATA_URL), "utf8"));
  const boxDb = new SQL.Database();
  boxDb.run(
    `CREATE TABLE player_weeks (${boxTable.columns
      .map((c) => `${c} ${["player_id", "player", "position", "team", "opponent"].includes(c) ? "TEXT" : c === "fantasy_points_ppr" ? "REAL" : "INTEGER"}`)
      .join(", ")});`,
  );
  const boxIns = boxDb.prepare(`INSERT INTO player_weeks VALUES (${boxTable.columns.map(() => "?").join(", ")})`);
  for (const row of boxTable.rows) boxIns.run(row);
  boxIns.free();
  const runFor = (r) => (r.source === "player_weeks" ? boxDb.exec(r.sql)[0] : run(r.sql));
  duelLaunchDay = duel.DUEL_LAUNCH;
  const start = Date.parse(`${duel.DUEL_LAUNCH}T00:00:00Z`);
  for (let d = 0; d < 180; d++) {
    const day = new Date(start + d * 86_400_000).toISOString().slice(0, 10);
    const today = duel.dailyDuel(day);
    if (today.rounds.length !== 5) problems.push(`Stat Duel ${day}: only ${today.rounds.length} rounds`);
    if (JSON.stringify(duel.dailyDuel(day)) !== JSON.stringify(today)) {
      problems.push(`Stat Duel ${day} is not the same duel twice`);
    }
    const names = today.rounds.flatMap((r) => [r.a.name, r.b.name]);
    if (new Set(names).size !== names.length) problems.push(`Stat Duel ${day}: a name appears in two rounds`);
    if (day >= duel.DUEL_V2) {
      const cats = today.rounds.map((r) => r.category);
      if (new Set(cats).size !== cats.length) problems.push(`Stat Duel ${day}: a category twice (${cats.join(", ")})`);
      if (!today.rounds.some((r) => r.source === "player_weeks")) problems.push(`Stat Duel ${day}: no box-score round`);
    }
    for (const r of today.rounds) {
      duelChecked++;
      const tag = `Stat Duel ${day} round ${r.n}`;
      let res;
      try {
        res = runFor(r);
      } catch (e) {
        problems.push(`${tag} SQL failed: ${e.message}`);
        continue;
      }
      const got = new Map((res?.values ?? []).map((row) => [row[0], row[1]]));
      for (const side of [r.a, r.b]) {
        if (!got.has(side.name)) problems.push(`${tag}: the SQL returns no row for ${side.name}`);
        else if (Math.abs(Number(got.get(side.name)) - side.value) > 1e-9) {
          problems.push(`${tag}: shows ${side.name} at ${side.value} but the SQL says ${got.get(side.name)}`);
        }
      }
      if (r.a.value.toFixed(r.decimals) === r.b.value.toFixed(r.decimals)) problems.push(`${tag}: a tie`);
      const winner = duel.duelWinner(r) === 0 ? r.a.name : r.b.name;
      if (res?.values?.[0]?.[0] !== winner) {
        problems.push(`${tag}: the SQL ranks ${res?.values?.[0]?.[0]} first but the answer is ${winner}`);
      }
      if (r.a.kind === "player" && r.a.position !== r.b.position) {
        problems.push(`${tag}: ${r.a.position} against ${r.b.position}`);
      }
    }
  }
}

// The baseball and basketball duels (lib/sport-duel.ts) get the same checks,
// their SQL run on the same mlb_/nba_ tables the questions use, plus a check
// that the pools file is current: rerun scripts/build-sport-duel-data.mjs
// after rebuilding either dataset.
{
  const sd = await loadProjectTs(path.join(root, "lib/sport-duel.ts"), root);
  const fsSd = await import("node:fs");
  // Line endings ignored: a Windows checkout has CRLF and the builder writes LF.
  const readSd = () => fsSd.readFileSync(path.join(root, "lib/sport-duel-data.generated.ts"), "utf8").replaceAll("\r\n", "\n");
  const before = readSd();
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, [path.join(root, "scripts/build-sport-duel-data.mjs")], { stdio: "ignore" });
  if (readSd() !== before) {
    problems.push("lib/sport-duel-data.generated.ts is stale: rerun node scripts/build-sport-duel-data.mjs");
  }
  const start = Date.parse(`${duelLaunchDay}T00:00:00Z`);
  for (const sport of ["mlb", "nba"]) {
    for (let d = 0; d < 180; d++) {
      const day = new Date(start + d * 86_400_000).toISOString().slice(0, 10);
      const today = sd.sportDuel(day, sport);
      const tagDay = `Stat Duel (${sport}) ${day}`;
      if (today.rounds.length !== 5) problems.push(`${tagDay}: only ${today.rounds.length} rounds`);
      if (JSON.stringify(sd.sportDuel(day, sport)) !== JSON.stringify(today)) problems.push(`${tagDay} is not the same duel twice`);
      const names = today.rounds.flatMap((r) => [r.a.name, r.b.name]);
      if (new Set(names).size !== names.length) problems.push(`${tagDay}: a name appears in two rounds`);
      const cats = today.rounds.map((r) => r.category);
      if (new Set(cats).size !== cats.length) problems.push(`${tagDay}: a category twice (${cats.join(", ")})`);
      for (const r of today.rounds) {
        duelChecked++;
        const tag = `${tagDay} round ${r.n}`;
        let res;
        try {
          res = run(r.sql);
        } catch (e) {
          problems.push(`${tag} SQL failed: ${e.message}`);
          continue;
        }
        const got = new Map((res?.values ?? []).map((row) => [row[0], row[1]]));
        if (got.size !== 2) problems.push(`${tag}: the SQL returns ${got.size} rows, not 2`);
        for (const side of [r.a, r.b]) {
          if (!got.has(side.name)) problems.push(`${tag}: the SQL returns no row for ${side.name}`);
          else if (Math.abs(Number(got.get(side.name)) - side.value) > 1e-9) {
            problems.push(`${tag}: shows ${side.name} at ${side.value} but the SQL says ${got.get(side.name)}`);
          }
        }
        if (r.a.value.toFixed(r.decimals) === r.b.value.toFixed(r.decimals)) problems.push(`${tag}: a tie`);
        const winner = r.higherWins === (r.a.value > r.b.value) ? r.a.name : r.b.name;
        if (res?.values?.[0]?.[0] !== winner) problems.push(`${tag}: the SQL ranks ${res?.values?.[0]?.[0]} first but the answer is ${winner}`);
      }
    }
  }
}

stage("Draft Room");
// ── Draft Room ────────────────────────────────────────────────
// The scouting database must never contain the season being drafted (that
// would make the draft a lookup), every scouting preset has to run and
// return players, and the engine has to be deterministic, fill every
// lineup, and give each pair of teams exactly two regular-season games.
let draftChecked = 0;
{
  const fs = await import("node:fs");
  const sim = await loadProjectTs(path.join(root, "lib/draft-sim.ts"), root);
  const scout = await loadProjectTs(path.join(root, "lib/draft-scout.ts"), root);
  const { DRAFT_SEASONS } = await loadProjectTs(path.join(root, "lib/draft-seasons.generated.ts"), root);
  if (!DRAFT_SEASONS.length) problems.push("Draft Room: no seasons built");
  for (const meta of DRAFT_SEASONS) {
    const tag = `Draft Room ${meta.season}`;
    const data = JSON.parse(fs.readFileSync(path.join(root, "public/draft", `${meta.season}.json`), "utf8"));
    if (data.board.length < sim.TOTAL_PICKS + 48) problems.push(`${tag}: board of ${data.board.length} is too small`);
    if (new Set(data.board.map((p) => p.id)).size !== data.board.length) problems.push(`${tag}: duplicate player ids`);
    if (data.scout.some((r) => r[1] >= data.season)) problems.push(`${tag}: scouting rows from the season being drafted`);
    for (const p of data.board) {
      if (!(p.adp > 0)) problems.push(`${tag}: ${p.name} has no ADP`);
      if ((data.points[p.id] ?? []).length !== sim.LAST_WEEK) problems.push(`${tag}: ${p.name} has no ${sim.LAST_WEEK}-week points`);
    }

    // The scouting desk, on the real data, with picks in flight.
    const db = new SQL.Database();
    scout.seedScouting(db, data);
    const league = sim.makeLeague(data.season, "verify", 2);
    const picks = sim.autodraftRest(league, data, []);
    scout.syncPicks(db, data, league, picks.slice(0, 30));
    for (const preset of scout.scoutPresets(data)) {
      draftChecked++;
      try {
        const res = db.exec(preset.sql)[0];
        if (!res || !res.values.length) problems.push(`${tag} preset "${preset.label}" returns no rows`);
        else if (!res.columns.includes("player")) problems.push(`${tag} preset "${preset.label}" has no player column to draft from`);
        else {
          const gone = new Set(picks.slice(0, 30).map((id) => data.board.find((p) => p.id === id)?.name));
          const leaked = res.values.map((r) => r[res.columns.indexOf("player")]).filter((n) => gone.has(n));
          if (leaked.length) problems.push(`${tag} preset "${preset.label}" shows drafted players: ${leaked.slice(0, 3).join(", ")}`);
        }
      } catch (e) {
        problems.push(`${tag} preset "${preset.label}" failed: ${e.message}`);
      }
    }
    scout.addResults(db, data);
    if (meta.season === 2024) {
      const dv = await loadProjectTs(path.join(root, "lib/draft-value.ts"), root);
      const grade = await loadProjectTs(path.join(root, "lib/sql-grade.ts"), root);
      const first = { scoreboard: "Lamar Jackson", steals: "Bo Nix", busts: "Christian McCaffrey" };
      for (const q of dv.DRAFT_VALUE) {
        draftChecked++;
        try {
          const got = grade.execGrid(db, q.expected);
          if (!got.values.length) problems.push(`ADP vs Outcome "${q.id}" returns no rows`);
          else if (got.values.length !== 5) problems.push(`ADP vs Outcome "${q.id}" returned ${got.values.length} rows`);
          else if (got.values[0][0] !== first[q.id]) problems.push(`ADP vs Outcome "${q.id}" leads with ${got.values[0][0]}, expected ${first[q.id]}`);
          const wrong = grade.execGrid(db, "SELECT player FROM players ORDER BY adp LIMIT 1");
          if (grade.resultsMatch(wrong, got, true)) problems.push(`ADP vs Outcome "${q.id}" accepts a one-column query`);
        } catch (e) {
          problems.push(`ADP vs Outcome "${q.id}" failed: ${e.message}`);
        }
      }
    }
    try {
      if (!db.exec(scout.resultsQuery(data))[0]?.values.length) problems.push(`${tag}: the results query returns nothing`);
    } catch (e) {
      problems.push(`${tag}: the results query failed: ${e.message}`);
    }
    db.close();

    // The engine, from every slot.
    for (let slot = 0; slot < sim.TEAMS; slot++) {
      draftChecked++;
      const lg = sim.makeLeague(data.season, `v${slot}x`, slot);
      const all = sim.autodraftRest(lg, data, []);
      if (all.length !== sim.TOTAL_PICKS || new Set(all).size !== all.length) {
        problems.push(`${tag} slot ${slot + 1}: the draft didn't produce ${sim.TOTAL_PICKS} different picks`);
        continue;
      }
      if (JSON.stringify(sim.autodraftRest(lg, data, [])) !== JSON.stringify(all)) {
        problems.push(`${tag} slot ${slot + 1}: the same draft twice came out differently`);
      }
      sim.rosters(all).forEach((roster, team) => {
        const lineup = sim.bestLineup(data, roster, 1);
        if (lineup.spots.some((x) => x.id === null)) {
          problems.push(`${tag} slot ${slot + 1}: team ${team + 1} can't fill a lineup`);
        }
      });
      const games = new Map();
      sim.schedule(lg).forEach((week) =>
        week.forEach(([a, b]) => {
          const k = [a, b].sort().join("-");
          games.set(k, (games.get(k) ?? 0) + 1);
        }),
      );
      if (games.size !== (sim.TEAMS * (sim.TEAMS - 1)) / 2 || [...games.values()].some((n) => n !== 2)) {
        problems.push(`${tag} slot ${slot + 1}: the schedule isn't everyone-plays-everyone-twice`);
      }
      const result = sim.simulateSeason(lg, data, all);
      const me = sim.summarize(result, slot);
      const code = sim.encodeResult({ season: data.season, seed: lg.seed, slot, w: me.w, l: me.l, pf: me.pf, finish: me.finish });
      const back = sim.parseResult(code);
      if (!back || back.seed !== lg.seed || back.slot !== slot || back.w !== me.w) {
        problems.push(`${tag} slot ${slot + 1}: the share code ${code} doesn't read back`);
      }
    }
  }
}

stage("Interview prep");
// ── Interview prep ────────────────────────────────────────────
// Every interview pattern needs enough questions to be practice, and Query
// Doctor has to keep naming the right mistake for the classic wrong answers.
// Each case is a real wrong query against a real question's key; the
// expected finding is the one a tutor would lead with.
let doctorChecked = 0;
{
  const ip = await loadProjectTs(path.join(root, "lib/interview-patterns.ts"), root);
  // A sport that isn't open (LIVE_SPORTS in lib/sport.ts) shows as "Coming
  // soon", so nothing that lists questions may hand one out.
  {
    const sp = await loadProjectTs(path.join(root, "lib/sport.ts"), root);
    const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
    const search = await loadProjectTs(path.join(root, "lib/site-search.ts"), root);
    const locked = new Set(qs.QUESTIONS.filter((q) => !sp.isSportLive(qs.sportOf(q))).map((q) => q.id));
    if (!sp.isSportLive("nfl")) problems.push("football has to stay in LIVE_SPORTS: it's what everything falls back to");
    if (qs.LIVE_QUESTIONS.length + locked.size !== qs.QUESTIONS.length) problems.push("LIVE_QUESTIONS isn't the bank less the locked sports");
    for (const p of ip.PATTERNS) for (const q of ip.questionsFor(p)) if (locked.has(q.id)) problems.push(`Interview pattern "${p.name}" offers "${q.id}", whose sport is locked`);
    for (const h of search.SEARCH_INDEX) if (locked.has(h.href.replace("/questions/", ""))) problems.push(`Site search offers "${h.href}", whose sport is locked`);
  }
  for (const p of ip.PATTERNS) {
    const n = ip.questionsFor(p).length;
    if (n < ip.MIN_PER_PATTERN) problems.push(`Interview pattern "${p.name}" has ${n} SQL questions; it needs ${ip.MIN_PER_PATTERN}`);
  }
  // Topics (the bank's LeetCode-style row) are worked out from tags and keys:
  // every question lands in at least one, and every topic is worth a click.
  {
    const tp = await loadProjectTs(path.join(root, "lib/topics.ts"), root);
    const qsT = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
    const count = Object.fromEntries(tp.TOPICS.map((t) => [t.id, 0]));
    for (const q of qsT.QUESTIONS) {
      const ts = tp.topicsOf(q);
      if (!ts.length) problems.push(`Question ${q.id} falls in no topic (lib/topics.ts): tag it, or widen a topic's rule`);
      for (const id of ts) count[id]++;
    }
    for (const t of tp.TOPICS) {
      if (count[t.id] < tp.MIN_PER_TOPIC) problems.push(`Topic "${t.name}" has ${count[t.id]} questions; it needs ${tp.MIN_PER_TOPIC}`);
    }
    // The hint ladder (lib/hint-ladder.ts): every question gets the approach
    // and the method, and the shape step never names a column, table or value.
    const hl = await loadProjectTs(path.join(root, "lib/hint-ladder.ts"), root);
    let rungs = 0;
    for (const q of qsT.QUESTIONS) {
      const steps = hl.hintLadder(q, tp.topicsOf(q));
      rungs += steps.length;
      if (steps.length < 2) problems.push(`Question ${q.id} has a hint ladder of ${steps.length}; it needs its hint and a method`);
      const shape = steps.find((s) => s.label === "The shape");
      if (shape && q.lang === "sql" && /'|\d|\b[a-z_]+\b/.test(shape.code)) problems.push(`Question ${q.id}: the hint ladder's shape gives away part of the key (${shape.code.match(/'|\d|\b[a-z_]+\b/)[0]})`);
      if (shape && q.lang === "excel" && /[a-z0-9$:"]/.test(shape.code.slice(1))) problems.push(`Question ${q.id}: the hint ladder's shape gives away part of the formula`);
      if (shape && q.tests?.length && /['"\d]/.test(shape.code)) problems.push(`Question ${q.id}: the hint ladder's shape gives away a value from the key`);
    }
    console.log(`hint ladder rungs      : ${rungs} (${qsT.QUESTIONS.length} questions, none giving away its key)`);
  }
  // The solve calendar's streak: alive through yesterday, broken by a gap,
  // best counted across the whole log.
  {
    const sl = await loadProjectTs(path.join(root, "lib/solve-log.ts"), root);
    const log = { "2026-12-01": ["a"], "2026-12-02": ["b"], "2026-12-03": ["c"], "2026-12-05": ["d"], "2026-12-06": ["e", "f"] };
    const cases = [
      ["2026-12-06", 2, 3, true],
      ["2026-12-07", 2, 3, false],
      ["2026-12-08", 0, 3, false],
    ];
    for (const [today, current, best, done] of cases) {
      const s = sl.solveStreak(log, today);
      if (s.current !== current || s.best !== best || s.today !== done) {
        problems.push(`Solve streak on ${today}: got ${JSON.stringify(s)}, want current ${current}, best ${best}, today ${done}`);
      }
    }
    const weeks = sl.calendarWeeks(log, "2026-12-06", 26);
    if (weeks.length !== 26 || weeks.some((w) => w.length !== 7) || weeks.at(-1)[0]?.day !== "2026-12-06") {
      problems.push("Solve calendar: 26 Sunday-first weeks should end on the week holding today");
    }
    if (sl.milestoneCrossed(9, 10) !== 10 || sl.milestoneCrossed(10, 11) !== null) problems.push("Solve milestones: 10 should be crossed once");
  }
  // Cross-device merge: what a new device shows once the account's row lands.
  // A streak belongs to its last day, so it comes from whichever side played
  // last; lessons and solves are unions; counters are the larger.
  {
    const ps = await loadProjectTs(path.join(root, "lib/progress-sync.ts"), root);
    const pr = await loadProjectTs(path.join(root, "lib/progress.ts"), root);
    const row = (o) => ({ user_id: "u", xp: 0, completed_lessons: [], streak: 0, last_active_day: "", playbook_style: null, username: null, drafted_track: null, sport: null, module_id: null, badges: [], best_combo: 0, perfect_lessons: 0, total_yards: 0, favorite_team: null, solved_questions: [], qotd_streak: 0, qotd_last_day: "", days_active: 0, ...o });
    const fresh = { ...pr.EMPTY_PROGRESS };
    const onNew = ps.mergeProgress(fresh, row({ xp: 420, completed_lessons: ["u1-l1", "u1-l2"], streak: 4, last_active_day: "2026-12-07", solved_questions: ["week-3-hammer"], qotd_streak: 2, qotd_last_day: "2026-12-07", days_active: 6, badges: ["first-snap"] }));
    if (onNew.xp !== 420 || onNew.completedLessons.length !== 2 || onNew.streak !== 4 || onNew.solvedQuestions.length !== 1 || onNew.qotdStreak !== 2 || onNew.daysActive !== 6 || onNew.badges.length !== 1) {
      problems.push(`Progress merge: a new device should take the account's numbers whole, got ${JSON.stringify({ xp: onNew.xp, lessons: onNew.completedLessons.length, streak: onNew.streak, qotd: onNew.qotdStreak })}`);
    }
    const local = { ...pr.EMPTY_PROGRESS, xp: 100, completedLessons: ["u1-l3"], streak: 2, lastActiveDay: "2026-12-08", solvedQuestions: ["the-quarterbacks"] };
    const both = ps.mergeProgress(local, row({ xp: 420, completed_lessons: ["u1-l1"], streak: 10, last_active_day: "2026-11-01", solved_questions: ["week-3-hammer"] }));
    if (both.streak !== 2 || both.lastActiveDay !== "2026-12-08") problems.push(`Progress merge: an old 10-day streak came back beside today's date (streak ${both.streak})`);
    if (both.xp !== 420 || both.completedLessons.length !== 2 || both.solvedQuestions.length !== 2) problems.push("Progress merge: lessons and solves should union and XP take the larger");
    const tie = ps.mergeProgress({ ...local, streak: 3 }, row({ streak: 5, last_active_day: "2026-12-08" }));
    if (tie.streak !== 5) problems.push("Progress merge: on the same last day the longer streak should win");
    const live = (q, d) => pr.liveQotdStreak({ ...pr.EMPTY_PROGRESS, qotdStreak: 7, qotdLastDay: q }, d);
    if (live("2026-12-08", "2026-12-08") !== 7 || live("2026-12-07", "2026-12-08") !== 7 || live("2026-12-05", "2026-12-08") !== 0 || live("2026-11-30", "2026-12-01") !== 7) {
      problems.push("Daily streak: alive through yesterday (across a month boundary), ended after a missed day");
    }
    console.log("progress merge         : a new device, a stale streak and a tie all come out right");
  }
  // Roll Call on the account (lib/roll-call-store.ts): each day's board is
  // played once. The board finished first stands, so another device can't
  // replay the day; a newer day beats an older one; scores follow the board.
  {
    const rc = await loadProjectTs(path.join(root, "lib/roll-call-store.ts"), root);
    const g = (o) => ({ key: "2026-w14-leaders-rush", day: "2026-12-16", found: [], misses: [], clues: [], startedAt: 1000, endedAt: null, gaveUp: false, ...o });
    const book = (board, history = {}) => ({ board, history });
    const done10 = g({ found: Array.from({ length: 10 }, (_, i) => `p${i}`), misses: [{ id: "x", name: "X" }, { id: "y", name: "Y" }, { id: "z", name: "Z" }], endedAt: 5000 });
    const done15 = g({ found: Array.from({ length: 15 }, (_, i) => `p${i}`), endedAt: 9000 });
    const open = g({ found: ["p1", "p2"] });
    const checks = [
      ["a finished board beats an open one, either side", rc.mergeRollCall(book(open), book(done10)).board === done10 && rc.mergeRollCall(book(done10), book(open)).board === done10],
      ["the board finished first stands", rc.mergeRollCall(book(done15), book(done10)).board === done10],
      ["its score is the day's score", rc.mergeRollCall(book(done15, { "2026-12-16": 15 }), book(done10, { "2026-12-16": 10 })).history["2026-12-16"] === 10],
      ["two open boards: the one further along", rc.mergeRollCall(book(g({})), book(open)).board === open],
      ["a newer day beats an older board", rc.mergeRollCall(book(done10), book(g({ key: "2026-w14-big-game", day: "2026-12-17" }))).board.day === "2026-12-17"],
      ["scores from both sides are kept", Object.keys(rc.mergeRollCall(book(null, { "2026-12-01": 4 }), book(null, { "2026-12-02": 9 })).history).length === 2],
      ["a fresh device takes the account's board", rc.mergeRollCall(book(null), book(done10)).board === done10],
      ["junk from the account is refused", rc.parseBook({ board: { key: 3, found: "all" }, history: { yesterday: 99, "2026-12-01": -1, "2026-12-02": 7 } }).board === null],
      ["only real days and sane scores are kept", JSON.stringify(rc.parseBook({ history: { yesterday: 99, "2026-12-01": -1, "2026-12-02": 7 } }).history) === '{"2026-12-02":7}'],
      ["a year and a bit of scores, no more", Object.keys(rc.parseHistory(Object.fromEntries(Array.from({ length: 500 }, (_, i) => [new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10), 5])))).length === rc.HISTORY_DAYS],
      ["a saved board survives a round trip", rc.bookJson(rc.parseBook(JSON.parse(rc.bookJson(book(done10, { "2026-12-16": 10 }))))) === rc.bookJson(book(done10, { "2026-12-16": 10 }))],
    ];
    for (const [label, ok] of checks) if (!ok) problems.push(`Roll Call sync: ${label}`);
    console.log(`roll call sync         : ${checks.length} merge rules hold (first finish stands, newer day wins)`);
  }
  // The site's link preview is a static file (lib/site-meta.ts, shot from
  // app/brand/og). Missing, every shared link loses its picture; heavy, a
  // chat app may give up on it.
  {
    const fsOg = await import("node:fs");
    const sm = await loadProjectTs(path.join(root, "lib/site-meta.ts"), root);
    const file = path.join(root, "public", sm.SITE_CARD.url);
    if (!fsOg.existsSync(file)) problems.push(`Link preview: ${sm.SITE_CARD.url} isn't in public/`);
    else if (fsOg.statSync(file).size > 400_000) problems.push(`Link preview: ${sm.SITE_CARD.url} is over 400 KB`);
  }
  // Profile pictures (lib/avatar.ts): what a default looks like, what a
  // stored choice may hold, and which device's choice wins.
  {
    const av = await loadProjectTs(path.join(root, "lib/avatar.ts"), root);
    const init = [["Sam Draft", "SD"], ["jomck", "J"], ["  ", null], [null, null], ["mary-kate o'neil", "MO"], ["ölaf", "Ö"]];
    for (const [name, want] of init) if (av.initialsOf(name) !== want) problems.push(`Avatar initials: ${JSON.stringify(name)} gave ${av.initialsOf(name)}, want ${want}`);
    if (av.colorFor("Sam Draft") !== av.colorFor(" sam draft ")) problems.push("Avatar colour: the same name should keep its colour");
    const who = { username: "Sam Draft", favoriteTeam: null };
    if (av.resolveAvatar(null, who).kind !== "initials") problems.push("Avatar: a named member with no team should default to initials");
    if (av.resolveAvatar(null, { ...who, favoriteTeam: "KC" }).kind !== "team") problems.push("Avatar: a member with a team should default to its crest");
    if (av.resolveAvatar(null, { username: null, favoriteTeam: null }).kind !== "placeholder") problems.push("Avatar: no name and no team should be the placeholder");
    const photo = "data:image/webp;base64," + "A".repeat(200);
    if (av.parseAvatar({ kind: "photo", color: "gold", photo, updatedAt: "2026-12-08T00:00:00Z" })?.photo !== photo) problems.push("Avatar: a small WebP photo should be kept");
    const bad = [
      { kind: "photo", photo: "javascript:alert(1)" },
      { kind: "photo", photo: "data:image/svg+xml;base64,PHN2Zz4=" },
      { kind: "photo", photo: "data:image/webp;base64," + "A".repeat(av.MAX_PHOTO_CHARS) },
      { kind: "provider", providerUrl: "https://evil.example/x.png" },
      { kind: "provider", providerUrl: "http://lh3.googleusercontent.com/a" },
      { kind: "hologram" },
    ];
    for (const b of bad) if (av.parseAvatar(b)) problems.push(`Avatar: should refuse ${JSON.stringify(b).slice(0, 80)}`);
    if (!av.parseAvatar({ kind: "provider", providerUrl: "https://avatars.githubusercontent.com/u/1?v=4" })) problems.push("Avatar: a GitHub picture link should be kept");
    const older = av.parseAvatar({ kind: "initials", color: "turf", updatedAt: "2026-12-07T10:00:00Z" });
    const newer = av.parseAvatar({ kind: "team", color: "ice", updatedAt: "2026-12-08T10:00:00Z" });
    if (av.newerAvatar(older, newer) !== newer || av.newerAvatar(newer, older) !== newer || av.newerAvatar(null, older) !== older) problems.push("Avatar: the newer choice should win between devices");
    console.log("profile pictures       : defaults, initials, what may be stored, and the newer device wins");
  }
  const doc = await loadProjectTs(path.join(root, "lib/query-doctor.ts"), root);
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  const schemaOf = (q) => qs.schemaFor(q).map((t) => ({ name: t.table, columns: t.columns }));
  const cases = [
    ["week-3-hammer", "SELECT player, team, pts FROM week_results", "no-such-column"],
    ["week-3-hammer", "SELECT TOP 1 player, team, fantasy_pts FROM week_results", "top"],
    ["week-3-hammer", "SELECT player, team, fantasy_pts, FROM week_results", "trailing-comma"],
    ["rough-afternoon", "SELECT PLAYER, SEASON, WEEK, FANTASY_PTS FROM WEEK_RESULTS ORDER BY FANTASY_PTS ASC, PLAYER LIMTI 5", "keyword-typo"],
    ["rough-afternoon", "SELCT player, season, week, fantasy_pts FROM week_results ORDER BY fantasy_pts, player LIMIT 5", "keyword-typo"],
    ["week-3-hammer", "SELECT player, team, fantasy_pts FROM week_results WHERE season = 2024 AND week = 3 ORDR BY fantasy_pts DESC LIMIT 1", "keyword-typo"],
    ["week-3-hammer", "SELECT player, team, fantasy_pts FROM week_results WHERE season = 2024 AND week = 3 ORDER BY fantasy_pts LIMIT 1", "limit-sort"],
    ["week-3-hammer", "SELECT player, team, fantasy_pts FROM week_results WHERE season = 2024 AND week = 3 ORDER BY fantasy_pts DESC", "too-many-rows"],
    ["donut-week", "SELECT r.team_name, r.player, COALESCE(w.fantasy_pts, 0) AS week1_pts FROM rosters r JOIN week_results w ON w.player = r.player AND w.season = 2024 AND w.week = 1 ORDER BY week1_pts DESC, r.player", "too-few-rows"],
    ["donut-week", "SELECT r.team_name, r.player, w.fantasy_pts AS week1_pts FROM rosters r LEFT JOIN week_results w ON w.player = r.player AND w.season = 2024 AND w.week = 1 ORDER BY week1_pts DESC, r.player", "values"],
    ["donut-week", "SELECT r.team_name, r.player, COALESCE(w.fantasy_pts, 0) AS week1_pts FROM rosters r LEFT JOIN week_results w ON w.player = r.player WHERE w.season = 2024 AND w.week = 1 ORDER BY week1_pts DESC, r.player", "left-join-where"],
    ["above-the-line", "WITH ppg AS (SELECT player, position, AVG(fantasy_pts) AS ppg FROM week_results WHERE season = 2024 GROUP BY player, position) SELECT player, position, ppg FROM ppg p WHERE ppg > (SELECT AVG(ppg) FROM ppg x WHERE x.position = p.position) ORDER BY position, ppg DESC", "rounding"],
    ["above-the-line", "SELECT player, position, AVG(fantasy_pts) AS ppg FROM week_results WHERE AVG(fantasy_pts) > 10 GROUP BY player", "aggregate-in-where"],
    ["have-you-seen-this-running-back", "SELECT week FROM week_results WHERE season = 2024 AND player = 'Christian McCaffrey' AND fantasy_pts = NULL", "no-rows"],
    // One value read off a row: the advice is about the WHERE, never "which aggregate".
    ["opening-day", "SELECT fantasy_pts FROM week_results WHERE player = 'Lamar Jackson' AND season = 2024 AND week = 2", "values", /WHERE/, /SUM|AVG|COUNT|aggregate/],
  ];
  for (const [id, sql, want, detailIs, detailIsNot] of cases) {
    doctorChecked++;
    const q = qs.QUESTIONS.find((x) => x.id === id);
    if (!q) {
      problems.push(`Query Doctor case: no question ${id}`);
      continue;
    }
    let mine = null;
    let error = null;
    try {
      mine = run(sql) ?? null;
    } catch (e) {
      error = e.message;
    }
    const found = doc.diagnoseSql({ sql, error, mine, key: run(q.expected), keySql: q.expected, orderMatters: q.orderMatters ?? false, schema: schemaOf(q) });
    if (!found.some((f) => f.kind === want)) {
      problems.push(`Query Doctor on ${id}: expected "${want}", got ${found.map((f) => f.kind).join(", ") || "nothing"} for: ${sql.slice(0, 70)}…`);
    } else if (detailIs) {
      const detail = found.find((f) => f.kind === want).detail;
      if (!detailIs.test(detail) || (detailIsNot && detailIsNot.test(detail))) problems.push(`Query Doctor on ${id}: "${want}" advice reads "${detail}"`);
    }
  }
  // A wrong number gets advice that fits the question: "which aggregate"
  // only where one is in play (2026-12-15: Opening Day reads one value off a
  // row and was told to check its SUM, AVG or COUNT). Synthetic one-cell
  // grids, so only the two queries' text decides.
  {
    const cell = (v) => ({ columns: ["n"], values: [[v]] });
    const advice = (sql, keySql) => doc.diagnoseSql({ sql, mine: cell(16.4), key: cell(25.1), keySql }).find((f) => f.kind === "values")?.detail ?? "";
    const checks = [
      ["neither aggregates", "SELECT n FROM t WHERE week = 2", "SELECT n FROM t WHERE week = 1", /which rows go in/, /SUM|AVG|COUNT|aggregate|worked out/],
      ["the answer aggregates and the query doesn't", "SELECT n FROM t WHERE week = 2", "SELECT SUM(n) AS n FROM t", /across several rows/, null],
      ["both aggregate", "SELECT SUM(n) AS n FROM t WHERE week > 2", "SELECT SUM(n) AS n FROM t", /which aggregate/, null],
      ["the query aggregates and the answer doesn't", "SELECT MAX(n) AS n FROM t", "SELECT n FROM t WHERE week = 1", /doesn't need SUM/, null],
      ["the answer computes its number", "SELECT n FROM t", "SELECT ROUND(n * 1.5, 1) AS n FROM t", /how the number is worked out/, null],
      ["a join is named", "SELECT a.n FROM t a JOIN u b ON b.id = a.id", "SELECT a.n FROM t a JOIN u b ON b.id = a.id WHERE a.week = 1", /JOIN/, null],
    ];
    for (const [label, sql, keySql, want, not] of checks) {
      doctorChecked++;
      const d = advice(sql, keySql);
      if (!want.test(d) || (not && not.test(d))) problems.push(`Query Doctor advice (${label}): got "${d}"`);
    }
  }
}

stage("Pattern guides");
// ── Pattern guides ────────────────────────────────────────────
// Every interview pattern has a guide page, slugs are unique, and each
// guide's worked example is a SQL question in its own pattern (its key is
// shown in full on the page, so it has to be the right question).
let guidesChecked = 0;
{
  const ip = await loadProjectTs(path.join(root, "lib/interview-patterns.ts"), root);
  const pg = await loadProjectTs(path.join(root, "lib/pattern-guides.ts"), root);
  const slugs = new Set();
  for (const g of pg.PATTERN_GUIDES) {
    guidesChecked++;
    if (slugs.has(g.slug)) problems.push(`Pattern guide slug "${g.slug}" is used twice`);
    slugs.add(g.slug);
    const p = ip.patternOf(g.pattern);
    if (!p) {
      problems.push(`Pattern guide "${g.slug}" names pattern "${g.pattern}", which doesn't exist`);
      continue;
    }
    if (!ip.questionsFor(p).some((q) => q.id === g.example)) {
      problems.push(`Pattern guide "${g.slug}": worked example "${g.example}" isn't a SQL question in ${p.name}`);
    }
    if (g.mistakes.length < 3 || g.faq.length < 2) problems.push(`Pattern guide "${g.slug}" needs 3+ mistakes and 2+ FAQs`);
  }
  for (const p of ip.PATTERNS) {
    if (!pg.guideForPattern(p.id)) problems.push(`Interview pattern "${p.name}" has no guide page (lib/pattern-guides.ts)`);
  }
  for (const d of practiceSchemas.DATASETS) {
    if (d.guide && !pg.TOPIC_GUIDES.some((g) => g.slug === d.guide.slug && g.dataset === d.id)) {
      problems.push(`Dataset "${d.id}" links to guide "${d.guide.slug}", which isn't a topic guide on that database`);
    }
  }
  // Topic guides practise a whole database; their example must be a SQL
  // question on it, and their slugs share the URL space with the patterns.
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  for (const g of pg.TOPIC_GUIDES) {
    guidesChecked++;
    if (slugs.has(g.slug)) problems.push(`Guide slug "${g.slug}" is used twice`);
    slugs.add(g.slug);
    const ex = qs.QUESTIONS.find((q) => q.id === g.example);
    if (!ex || ex.lang !== "sql" || practiceSchemas.datasetOf(ex.tables) !== g.dataset) {
      problems.push(`Topic guide "${g.slug}": worked example "${g.example}" isn't a SQL question on the ${g.dataset} database`);
    }
    if (g.mistakes.length < 3 || g.faq.length < 2) problems.push(`Topic guide "${g.slug}" needs 3+ mistakes and 2+ FAQs`);
  }
  // The pandas and Excel guides: each example is a question in its
  // language, and there are some to practise on.
  for (const g of [pg.PANDAS_GUIDE, pg.EXCEL_GUIDE]) {
    guidesChecked++;
    const ex = qs.QUESTIONS.find((q) => q.id === g.example);
    if (!ex || ex.lang !== g.lang) problems.push(`${g.name} guide: worked example "${g.example}" isn't a ${g.lang} question`);
    if (!qs.QUESTIONS.some((q) => q.lang === g.lang)) problems.push(`${g.name} guide has no questions to practise on`);
    if (g.mistakes.length < 3 || g.faq.length < 2) problems.push(`${g.name} guide needs 3+ mistakes and 2+ FAQs`);
  }
}

stage("The analyst path");
// ── The analyst path ──────────────────────────────────────────
// Its catalog has lessons and enough questions per pattern to tick, a fresh
// learner starts on step one, and a learner who has done everything is
// done (lib/analyst-path.ts).
let pathChecks = 0;
{
  const ap = await loadProjectTs(path.join(root, "lib/analyst-path.ts"), root);
  const cat = (await loadProjectTs(path.join(root, "lib/analyst-path-catalog.ts"), root)).pathCatalog();
  pathChecks++;
  if (!cat.lessons.length) problems.push("Analyst path: SQL Fundamentals has no live lessons");
  for (const p of cat.patterns) {
    pathChecks++;
    if (p.questions.length < ap.PER_PATTERN) {
      problems.push(`Analyst path: pattern "${p.name}" has ${p.questions.length} questions, fewer than the ${ap.PER_PATTERN} the path asks for`);
    }
  }
  const fresh = ap.analystPath({ completedLessons: [], solvedQuestions: [], mocks: [], screens: [], challengeSolved: 0, marks: {} }, cat);
  if (ap.currentStep(fresh)?.id !== "foundations") problems.push("Analyst path: a fresh learner doesn't start on Foundations");
  const all = ap.analystPath(
    {
      completedLessons: cat.lessons,
      solvedQuestions: cat.sqlQuestions,
      mocks: [{ format: "phone", solved: 2, of: 2 }, { format: "technical", solved: 3, of: 3 }],
      screens: [],
      challengeSolved: 0,
      marks: { leagueLoaded: "2026-10-05", portfolio: true },
    },
    cat,
  );
  pathChecks++;
  if (ap.currentStep(all) !== null) problems.push(`Analyst path: everything done still leaves "${ap.currentStep(all)?.title}" open`);
}

stage("Film Room");
// ── Film Room ─────────────────────────────────────────────────
// Every SQL answer can be replayed clause by clause (lib/sql-steps.ts). Each
// step has to run on its own, and the last has to land on the key's result,
// or the replay would teach a different answer from the one being graded.
let filmSteps = 0;
{
  const st = await loadProjectTs(path.join(root, "lib/sql-steps.ts"), root);
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  for (const q of qs.QUESTIONS.filter((x) => x.lang === "sql")) {
    const plan = st.planSteps(q.expected);
    if (!plan || plan.steps.length < 2) {
      problems.push(`Film Room can't replay ${q.id}: ${plan ? "only one step" : "the planner couldn't read it"}`);
      continue;
    }
    for (const step of plan.steps) {
      filmSteps++;
      try {
        // The count runs the whole step inside SQLite; the preview steps a
        // prepared statement eight rows, as the browser's Film Room does.
        // Materialising every step with exec() (a FROM plays step is 36k
        // rows x 29 columns as JS arrays) crashed Node on Windows about half
        // the time once the play-by-play and app tables were seeded.
        db.exec(st.stepCountSql(step));
        const preview = db.prepare(st.stepSql(step));
        try {
          for (let i = 0; i < 8 && preview.step(); i++) preview.get();
        } finally {
          preview.free();
        }
      } catch (e) {
        problems.push(`Film Room step "${step.label}" of ${q.id} doesn't run: ${e.message}`);
      }
    }
    const last = run(st.stepSql(plan.steps[plan.steps.length - 1]));
    if (JSON.stringify(last) !== JSON.stringify(run(q.expected))) {
      problems.push(`Film Room's last step of ${q.id} isn't the key's result`);
    }
  }
}

stage("Card art coverage");
// ── Card art coverage ─────────────────────────────────────────
// A course, build or case with no scene renders an empty picture slot on
// its card. The scene maps live in TSX the loader does not transpile, so
// read their keys straight out of the source.
let artChecked = 0;
{
  const fs = await import("node:fs");
  const hasScene = (file, id) => {
    artChecked++;
    return new RegExp(`(^|\\s)"?${id.replace(/[-]/g, "\\-")}"?: \\{ tone:`, "m").test(
      fs.readFileSync(path.join(root, file), "utf8"),
    );
  };
  const courses = await loadProjectTs(path.join(root, "lib/courses.ts"), root);
  for (const course of courses.COURSES) {
    if (!hasScene("components/course-art.tsx", course.id)) {
      problems.push(`course "${course.id}" has no scene in components/course-art.tsx`);
    }
  }
  const projects = await loadProjectTs(path.join(root, "lib/projects.ts"), root);
  const cases = await loadProjectTs(path.join(root, "lib/interview-cases.ts"), root);
  for (const id of [
    ...projects.PROJECTS.map((p) => p.id),
    ...cases.INTERVIEW_CASES.map((c) => c.id),
  ]) {
    if (!hasScene("components/project-art.tsx", id)) {
      problems.push(`project/case "${id}" has no scene in components/project-art.tsx`);
    }
  }
  // Every unit a course shows on its roadmap carries its own picture.
  const unitIds = new Set(
    curriculum.MODULES.filter((m) => m.id !== curriculum.ALL_MODULE).flatMap((m) => m.unitIds),
  );
  for (const id of unitIds) {
    if (!hasScene("components/unit-art.tsx", id)) {
      problems.push(`unit "${id}" has no scene in components/unit-art.tsx`);
    }
  }
}

stage("Interview cases (dedicated seeds, not the lesson DB)");
// ── Interview cases (dedicated seeds, not the lesson DB) ─────────────
const interview = await loadProjectTs(
  path.join(root, "lib/interview-cases.ts"),
  root,
);
let interviewChecked = 0;
for (const c of interview.INTERVIEW_CASES) {
  const caseDb = new SQL.Database();
  try {
    caseDb.run(c.seedSql);
  } catch (e) {
    problems.push(`interview ${c.id} seed FAILED: ${e.message}`);
    continue;
  }
  for (const [qi, q] of c.questions.entries()) {
    interviewChecked++;
    const label = `interview ${c.id} q${qi + 1}`;
    let res;
    try {
      res = caseDb.exec(q.expected)[0];
    } catch (e) {
      problems.push(`${label} answer key FAILED: ${e.message}`);
      continue;
    }
    if (!res || res.values.length === 0) {
      problems.push(`${label} answer key returned NO ROWS`);
    }
  }
}

stage("Python answer keys");
// ── Python answer keys ────────────────────────────────────────────
// R keys are not checked here: WebR has no supported Node build, so those
// are verified in-browser instead. Anything skipped is reported below rather
// than silently passing.
const pyExercises = [];
let skippedR = 0;
for (const unit of curriculum.COURSE.units) {
  for (const lesson of unit.lessons ?? []) {
    for (const [i, ex] of (lesson.exercises ?? []).entries()) {
      if (ex.type !== "code") continue;
      if (ex.lang === "python") pyExercises.push([`${lesson.id} ex${i + 1}`, ex]);
      else skippedR++;
    }
  }
}

let pyChecked = 0;
for (const [label, ex] of pyExercises) {
  pyChecked++;
  const res = await runPython(ex.expected);
  if (res.error) {
    problems.push(`${label} python answer key FAILED: ${res.error}`);
  } else if (!res.stdout.trim()) {
    problems.push(
      `${label} python answer key printed NOTHING — grading compares printed output, so every learner would be marked wrong`,
    );
  }
}

// NumPy 2 prints dict(series) as {'WR': np.int64(8)} where the key's
// series.to_dict() prints {'WR': 8}. Grading (lib/runtimes.ts outputsMatch)
// has to call those the same answer, and still tell a wrong one apart.
// Checked on real Pyodide output, so a NumPy that prints differently shows up.
{
  const rt = await loadProjectTs(path.join(root, "lib/runtimes.ts"), root);
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  const q = qs.QUESTIONS.find((x) => x.id === "py-count-by-position");
  const key = await runPython(`${q.setup}
${q.expected}`);
  const wrapped = await runPython(`${q.setup}
print(dict(df["position"].value_counts()))`);
  const wrong = await runPython(`${q.setup}
print(dict(df["team"].value_counts().head(4)))`);
  if (!rt.outputsMatch(wrapped.stdout, key.stdout)) {
    problems.push(`grading marks print(dict(series)) wrong against series.to_dict(): "${wrapped.stdout.trim()}" vs "${key.stdout.trim()}"`);
  }
  if (rt.outputsMatch(wrong.stdout, key.stdout)) {
    problems.push("grading can't tell a wrong printed dict from the right one");
  }
}

// Function grading (lib/fn-tests.ts) behaves as the workspace relies on:
// each run starts from a fresh namespace, a learner's own prints stay apart
// from the results, and the mistakes people actually make fail a test. Each
// wrong answer below is a real slip, and a test set that passes it isn't
// testing the edge case it claims to.
{
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  const fnQ = (id) => qs.QUESTIONS.find((x) => x.id === id);
  const top = fnQ("fn-top-scorer");
  await runFn(top.expected, top.tests);
  const empty = await runFn("x = 1", top.tests);
  if (!empty.results || empty.results.some((r) => !r.raised)) {
    problems.push("function grading leaks a definition from an earlier run: code that defines nothing still passed a test");
  }
  if (empty.results && fnTests.failSentence(empty.results)?.startsWith("There's no function") !== true) {
    problems.push("a missing function isn't reported as missing");
  }
  const noisy = await runFn(`print("hello")\n${top.expected}`, top.tests);
  if (noisy.printed !== "hello" || noisy.results?.some((r) => !r.pass)) {
    problems.push("a learner's own print() gets mixed up with the test results");
  }
  if (!fnTests.reprsMatch("0.30000000000000004", "0.3") || fnTests.reprsMatch("0.31", "0.3") || fnTests.reprsMatch("'3'", "3")) {
    problems.push("reprsMatch: float tolerance or str/number distinction is wrong");
  }
  const WRONG = [
    ["fn-top-scorer", "def top_scorer(points):\n    return max(points, key=points.get)"],
    ["fn-longest-gain", "def longest_gain(plays):\n    return max(plays) if plays else 0"],
    ["fn-roster-count", "def count_positions(roster):\n    return {p: roster.count(p) for p in sorted(set(roster))}"],
    ["fn-duplicate-numbers", "def has_duplicate(numbers):\n    seen = set()\n    for n in numbers:\n        if n and n in seen:\n            return True\n        seen.add(n)\n    return False"],
    ["fn-completion-rate", "def completion_pct(completions, attempts):\n    return round(completions / attempts * 100, 1)"],
    ["fn-box-score-name", "def box_name(full_name):\n    first, *rest = full_name.split(' ')\n    return first[0] + '.' + ' '.join(rest)"],
    ["fn-win-streak", "def longest_win_streak(results):\n    best = run = 0\n    for r in results:\n        if r == 'W':\n            run += 1\n        elif r == 'L':\n            best = max(best, run)\n            run = 0\n    return best"],
    ["fn-standings", "def standings(games):\n    wins = {}\n    for h, a, hp, ap in games:\n        w = h if hp > ap else a\n        wins[w] = wins.get(w, 0) + 1\n    return sorted(wins.items(), key=lambda t: (-t[1], t[0]))"],
    ["fn-cap-pair", "def cap_pair(salaries, cap):\n    where = {s: i for i, s in enumerate(salaries)}\n    for i, s in enumerate(salaries):\n        if cap - s in where:\n            return (i, where[cap - s])\n    return None"],
    ["fn-hot-stretch", "def best_stretch(points, k):\n    if len(points) < k:\n        return None\n    best = 0\n    for i in range(len(points) - k + 1):\n        best = max(best, sum(points[i:i + k]))\n    return round(best, 1)"],
    ["fn-under-the-cap", "def best_pair_under(salaries, cap):\n    best = None\n    for a in salaries:\n        for b in salaries:\n            if a + b <= cap and (best is None or a + b > best):\n                best = a + b\n    return best"],
    ["fn-undo-button", "def final_score(log):\n    pts = {'TD': 6, 'XP': 1, '2PT': 2, 'FG': 3, 'SAFETY': 2}\n    s = []\n    for e in log:\n        if e == 'UNDO':\n            s.pop()\n        else:\n            s.append(pts[e])\n    return sum(s)"],
    ["fn-rolling-average", "def rolling_avg(points, k):\n    return [round(sum(points[i:i + k]) / k, 1) for i in range(len(points))]"],
    ["fn-team-rosters", "def by_team(players):\n    teams = {}\n    for name, team in players:\n        teams.setdefault(team, []).append(name)\n    return teams"],
    ["fn-points-by-quarter", "def by_quarter(scores):\n    t = [0, 0, 0, 0]\n    for q, p in scores:\n        if q <= 4:\n            t[q - 1] += p\n    return t"],
    ["fn-lead-changes", "def lead_changes(scores):\n    n, last = 0, None\n    for h, a in scores:\n        now = 'h' if h > a else 'a' if a > h else None\n        if last and now != last:\n            n += 1\n        last = now\n    return n"],
    ["fn-top-n-ties", "def top_n(points, n):\n    return [p for p, _ in sorted(points.items(), key=lambda t: (-t[1], t[0]))[:n]]"],
    ["fn-fresh-opponents", "def longest_fresh_run(opponents):\n    last, start, best = {}, 0, 0\n    for i, t in enumerate(opponents):\n        if t in last:\n            start = last[t] + 1\n        last[t] = i\n        best = max(best, i - start + 1)\n    return best"],
    ["fn-games-until-better", "def games_until_better(points):\n    out = [0] * len(points)\n    st = []\n    for i, p in enumerate(points):\n        while st and points[st[-1]] <= p:\n            j = st.pop()\n            out[j] = i - j\n        st.append(i)\n    return out"],
    ["fn-injury-windows", "def merge_windows(windows):\n    m = []\n    for s, e in sorted(windows):\n        if m and s <= m[-1][1]:\n            m[-1] = (m[-1][0], max(m[-1][1], e))\n        else:\n            m.append((s, e))\n    return m"],
    ["fn-best-lineup", "def best_lineup(players):\n    slots = {'QB': 1, 'RB': 2, 'WR': 3, 'TE': 1}\n    by = {}\n    for n, p, pts in players:\n        by.setdefault(p, []).append(pts)\n    total, left = 0.0, []\n    for p, s in by.items():\n        s.sort(reverse=True)\n        total += sum(s[:slots.get(p, 0)])\n        left += s[slots.get(p, 0):]\n    return round(total + (max(left) if left else 0), 1)"],
    ["fn-rolling-waivers", "def run_waivers(order, claims):\n    out = []\n    for player, wanted in claims:\n        w = next((t for t in order if t in wanted), None)\n        out.append((player, w))\n    return out"],
  ];
  const fnIds = qs.QUESTIONS.filter((x) => x.tests?.length).map((x) => x.id);
  for (const id of fnIds) if (!WRONG.some(([w]) => w === id)) problems.push(`${id} has no known-wrong answer in the verifier; add the slip it's meant to catch`);
  let caught = 0;
  for (const [id, code] of WRONG) {
    const q = fnQ(id);
    if (!q) {
      problems.push(`known-wrong answer for ${id}, which isn't in the bank`);
      continue;
    }
    const res = await runFn(code, q.tests);
    if (res.results && res.results.every((r) => r.pass)) problems.push(`${id}: a known-wrong answer passes every test`);
    else caught++;
  }
  console.log(`function questions         : ${questionFn} keys checked against their tests; ${caught} of ${WRONG.length} known-wrong answers caught`);
}

// Column order isn't graded (lib/sql-grade.ts alignColumns, 2026-12-07):
// the right columns in any order pass when the names match, in any case.
// Wrong values, a renamed column out of order, or a missing column still
// fail. The first query is the one a tester was marked wrong for.
{
  const grade = await loadProjectTs(path.join(root, "lib/sql-grade.ts"), root);
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  const q = qs.QUESTIONS.find((x) => x.id === "rough-afternoon");
  const key = db.exec(q.expected)[0];
  const cases = [
    [true, "SELECT PLAYER,FANTASY_PTS, season, week FROM WEEK_RESULTS ORDER BY FANTASY_PTS ASC, player LIMIT 5"],
    [true, "SELECT week, season, fantasy_pts, player FROM week_results ORDER BY fantasy_pts, player LIMIT 5"],
    [true, "SELECT player AS p, season, week, fantasy_pts AS pts FROM week_results ORDER BY fantasy_pts, player LIMIT 5"],
    [false, "SELECT player, fantasy_pts AS pts, season, week FROM week_results ORDER BY fantasy_pts, player LIMIT 5"],
    [false, "SELECT player, fantasy_pts, season, week FROM week_results ORDER BY fantasy_pts DESC, player LIMIT 5"],
    [false, "SELECT player, fantasy_pts, season FROM week_results ORDER BY fantasy_pts, player LIMIT 5"],
  ];
  for (const [want, sql] of cases) {
    const got = grade.resultsMatch(db.exec(sql)[0], key, q.orderMatters ?? false);
    if (got !== want) problems.push(`column-order grading: ${want ? "marks a right answer wrong" : "passes a wrong answer"}: ${sql}`);
  }
}

// The free Spreadsheet's drill book (lib/excel-drills.ts): ungraded, but a
// suggested formula that errors is a broken promise on a free page.
let sheetDrillsChecked = 0;
{
  const drills = await loadProjectTs(path.join(root, "lib/excel-drills.ts"), root);
  for (const d of drills.EXCEL_DRILLS) {
    sheetDrillsChecked++;
    const res = await excel.evaluateFormula(d.solution, "Practice");
    if (res.error || res.value === null || res.value === "") {
      problems.push(`Spreadsheet drill ${d.id}: ${d.solution} gave ${res.error ?? "nothing"}`);
    }
  }
}

stage("Excel formula answer keys");
// ── Excel formula answer keys ─────────────────────────────────
// Evaluated by the SHIPPED engine (lib/excel-engine.ts), not a copy of it —
// a re-implementation here would happily agree with itself while the real one
// was broken. Four failure modes, all of which grade a correct learner wrong:
//
//   1. the key errors (#N/A, bad syntax, a function the parser lacks)
//   2. the key returns blank — nothing to compare against
//   3. the key hardcodes its answer instead of reading the sheet, which means
//      the exercise's own anti-hardcode guard would reject the model answer
//   4. brief previewSheet names a tab that doesn't exist
const formulaExercises = [];
const sheetProblems = [];
for (const unit of curriculum.COURSE.units) {
  for (const lesson of unit.lessons ?? []) {
    if (lesson.brief?.previewSheet) {
      if (!excelData.WORKBOOK[lesson.brief.previewSheet]) {
        sheetProblems.push(
          `${lesson.id} brief previewSheet "${lesson.brief.previewSheet}" is not a sheet in the workbook`,
        );
      }
    }
    for (const [i, ex] of (lesson.exercises ?? []).entries()) {
      if (ex.type === "formula") formulaExercises.push([`${lesson.id} ex${i + 1}`, ex]);
    }
  }
}
problems.push(...sheetProblems);

stage("Tableau-style and Power BI-style drills");
// ── Tableau-style and Power BI-style drills ────────────────────
// A viz key (lib/viz.ts) is a view; its SQL has to run, return rows, use
// fields the data pane offers, and not stop a Top N on a tie, or a correct
// learner view grades wrong. A DAX key (lib/dax.ts) has to evaluate in its
// visual without an error and show at least one row.
let vizChecked = 0;
let daxChecked = 0;
{
  const vizLib = await loadProjectTs(path.join(root, "lib/viz.ts"), root);
  const daxLib = await loadProjectTs(path.join(root, "lib/dax.ts"), root);
  const daxRows = daxLib.rowsFromResult(db.exec(daxLib.DAX_LOAD_SQL)[0].values);
  for (const unit of curriculum.COURSE.units) {
    for (const lesson of unit.lessons ?? []) {
      for (const [i, ex] of (lesson.exercises ?? []).entries()) {
        const label = `${lesson.id} ex${i + 1}`;
        if (ex.type === "viz") {
          vizChecked++;
          const spec = ex.expected;
          const known = new Set(vizLib.VIZ_FIELDS[spec.source].map((f) => f.name));
          const used = [...spec.columns, ...spec.rows, ...spec.color, ...spec.detail, ...spec.filters].map((p) => p.field);
          for (const f of used) if (!known.has(f)) problems.push(`${label} viz key uses "${f}", which isn't a field of ${spec.source}`);
          const sql = vizLib.specToSql(spec, { canonical: true });
          let res;
          try {
            res = db.exec(sql)[0];
          } catch (e) {
            problems.push(`${label} viz key FAILED: ${e.message}`);
            continue;
          }
          if (!res || res.values.length === 0) problems.push(`${label} viz key returned no rows`);
          if (spec.top && res) {
            const all = db.exec(vizLib.specToSql({ ...spec, top: undefined }, { canonical: true }))[0].values;
            const m = res.columns.length - 1;
            if (all.length > spec.top && all[spec.top - 1][m] === all[spec.top][m]) {
              problems.push(`${label} viz key's Top ${spec.top} stops on a tie (${all[spec.top - 1][m]})`);
            }
          }
        }
        if (ex.type === "dax") {
          daxChecked++;
          const m = daxLib.evaluateMatrix(ex.expected, ex.visual, { rows: daxRows, measures: ex.measures ?? {} });
          if (m.error) problems.push(`${label} DAX key FAILED: ${m.error}`);
          else if (m.rows.length === 0) problems.push(`${label} DAX key shows no rows in its visual`);
          if (ex.starter && !daxLib.evaluateMatrix(ex.starter, ex.visual, { rows: daxRows, measures: ex.measures ?? {} }).error) {
            const s = daxLib.evaluateMatrix(ex.starter, ex.visual, { rows: daxRows, measures: ex.measures ?? {} });
            if (daxLib.matricesMatch(s, m)) problems.push(`${label} DAX starter already matches the key`);
          }
        }
      }
    }
  }
}

// The engine's own functions (customFunctions in lib/excel-engine.ts), each
// against an answer worked out by hand from the workbook. These are the
// places it differs from the library, so an upgrade that changes either side
// shows up here first.
for (const [sheet, f, want] of [
  ["Roster", '=MAXIFS(E2:E17,C2:C17,"WR")', 403],
  ["Roster", '=MINIFS(E2:E17,C2:C17,"QB")', 282.9],
  ["Roster", "=RANK(E10,E2:E17)", 9],
  ["Roster", "=RANK.EQ(E2,E2:E17,1)", 16],
  ["Roster", '=IFERROR(XLOOKUP("Puka Nacua",A2:A17,E2:E17),"none")', "none"],
  ["Roster", "=IFERROR(MATCH(1,E2:E17,0),0)", 0],
  ["Roster", "=INDEX(E2:E17,14)", 236.6],
  ["Roster", "=INDEX(A1:G1,3)", "Pos"],
  ["Roster", "=INDEX(B2:F17,3,4)", 379.1],
  ["Roster", "=SUM(INDEX(B2:F17,0,4))", 5016.8],
  ["Weeks", "=INDEX(B1:S1,MATCH(MAX(B2:S2),B2:S2,0))", "W15"],
  ["Weeks", "=COUNTBLANK(B14:S14)", 4],
  // Spread, percentiles and mode (added 2026-10-06), against Python's
  // statistics module on the same cells.
  ["Roster", "=ROUND(STDEV.S(E2:E17),4)", 65.5736],
  ["Roster", "=ROUND(STDEV(E2:E17),4)", 65.5736],
  ["Roster", "=ROUND(STDEV.P(E2:E17),4)", 63.4914],
  ["Roster", "=ROUND(VAR.S(E2:E17),3)", 4299.896],
  ["Roster", "=ROUND(VAR.P(E2:E17),4)", 4031.1525],
  ["Roster", "=ROUND(PERCENTILE.INC(E2:E17,0.9),2)", 391.05],
  ["Roster", "=ROUND(QUARTILE(E2:E17,1),3)", 257.875],
  ["Roster", "=QUARTILE.INC(E2:E17,4)", 430.4],
  ["Roster", "=MODE(D2:D17)", 17],
  ["Roster", "=ROUND(CORREL(E2:E17,F2:F17),4)", 0.1214],
  ["Weeks", "=ROUND(PERCENTILE(B2:S2,0.9),1)", 33.8],
  ["Weeks", "=ROUND(STDEV.S(B2:S2),2)", 6.18],
  // Operators cell by cell on ranges (Excel 365 arrays), 2026-10-06. Each
  // is the same answer a SUMIFS or COUNTIF question already checks.
  ["Roster", '=SUMPRODUCT((C2:C17="QB")*E2:E17)', 1407.4],
  ["Roster", "=SUMPRODUCT(E2:E17*D2:D17)", 81046.8],
  ["Roster", '=SUMPRODUCT(--(G2:G17="Jordan"),E2:E17)', 1902.9],
  ["Weeks", "=SUMPRODUCT(--(B3:S3>=20))", 9],
  ["Weeks", "=SUMPRODUCT((B2:S2>=20)*1)", 14],
  ["Weeks", "=SUMPRODUCT((B2:S2>=20))", 0],
  ["Roster", '=SUM((C2:C17="WR")*1)', 7],
  ["Roster", "=E2-E3", 27.4],
]) {
  const res = await excel.evaluateFormula(f, sheet);
  if (res.error || !excel.valuesMatch(res.value, want)) {
    problems.push(`excel engine: ${f} on ${sheet} gave ${res.error ?? JSON.stringify(res.value)}, expected ${JSON.stringify(want)}`);
  }
}

// A question's page is /questions/<id>, and a folder under app/questions wins
// over it. Until 2026-12-08 the question "roll-call" sat under the Roll Call
// game's page and couldn't be opened, on the day it was the home page's
// warm-up. Fail any id that a page has taken.
{
  const { readdirSync } = await import("node:fs");
  const qs = await loadProjectTs(path.join(root, "lib/questions.ts"), root);
  const taken = readdirSync(path.join(root, "app/questions"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("[") && !d.name.startsWith("("))
    .map((d) => d.name);
  for (const q of qs.QUESTIONS) {
    if (taken.includes(q.id)) problems.push(`question ${q.id}: app/questions/${q.id} is a page, so /questions/${q.id} never opens the question. Rename the id (and add it to RENAMED_QUESTIONS and ORDER_ALIAS)`);
  }
}

// A formula the engine can't evaluate says what kind of mistake it is, after
// Excel's own code (2026-12-08: the library answered every one with a bare
// "#ERROR!"). Each case pins the code and a word from the sentence.
for (const [f, code, word] of [
  ["=SUM(E2:E17", "#ERROR!", "never closed"],
  ["=SUM(E2:E17))", "#ERROR!", "no ( to match"],
  ["=SUMM(E2:E17)", "#NAME?", "SUMM"],
  ["=COUNTIF(C2:C17,QB)", "#NAME?", '"QB"'],
  ["=IF(E2>400,Yes,No)", "#NAME?", '"Yes"'],
  ['=COUNTIF(C2:C17,"QB)', "#ERROR!", "quote"],
  ["=E2+", "#ERROR!", "stops in the middle"],
  ["=Nope!A1", "#REF!", "no sheet called Nope"],
  ['=XLOOKUP("Nobody",A2:A17,E2:E17)', "#N/A", "match"],
  ["=1/0", "#DIV/0!", "zero"],
]) {
  const res = await excel.evaluateFormula(f, "Roster");
  if (!res.error || !res.error.startsWith(code) || !res.error.includes(word)) {
    problems.push(`excel errors: ${f} should explain itself as ${code} (…${word}…), got ${res.error ?? JSON.stringify(res.value)}`);
  }
}
for (const f of ["=SUM(E:E)", '=COUNTIF(C:C,"QB")', "=Roster!E2", "=Weeks!B2", "=sum(e2:e17)"]) {
  const res = await excel.evaluateFormula(f, "Roster");
  if (res.error) problems.push(`excel errors: ${f} is valid but came back ${res.error}`);
}

// The Weeks sheet and the Python/R `weekly` table are the database's rows
// (scripts/build-question-frames.mjs). Re-derive both, so a rebuild that
// drifted from week_results can't put a wrong number in front of anyone.
{
  const frames = await loadProjectTs(path.join(root, "lib/question-frames.generated.ts"), root);
  const fromDb = db.exec(
    "SELECT player, position, team, week, fantasy_pts FROM week_results WHERE season = 2024 ORDER BY player, week",
  )[0].values;
  const key = (r) => r.join("|");
  const mine = [...frames.WEEKLY_2024].sort((a, b) => a[0].localeCompare(b[0]) || a[3] - b[3]);
  const dbSorted = [...fromDb].sort((a, b) => String(a[0]).localeCompare(String(b[0])) || a[3] - b[3]);
  if (mine.length !== dbSorted.length || mine.some((r, i) => key(r) !== key(dbSorted[i]))) {
    problems.push(`weekly frame: lib/question-frames.generated.ts disagrees with week_results 2024 — rerun scripts/build-question-frames.mjs`);
  }
  const sheet = excelData.WORKBOOK.Weeks;
  const roster = excelData.WORKBOOK.Roster.slice(1).map((r) => r[0]);
  sheet.slice(1).forEach((row, i) => {
    if (row[0] !== roster[i]) problems.push(`Weeks sheet row ${i + 2} is ${row[0]}, but the Roster sheet's row ${i + 2} is ${roster[i]}`);
    for (let w = 1; w <= 18; w++) {
      const hit = fromDb.find((r) => r[0] === row[0] && r[3] === w);
      const want = hit ? hit[4] : null;
      if (row[w] !== want) {
        problems.push(`Weeks sheet: ${row[0]} week ${w} is ${row[w]}, the database says ${want}`);
        break;
      }
    }
  });
}

let formulaChecked = 0;
for (const [label, ex] of formulaExercises) {
  formulaChecked++;
  if (ex.sheet && !excelData.WORKBOOK[ex.sheet]) {
    problems.push(`${label} names sheet "${ex.sheet}", which does not exist`);
    continue;
  }
  const res = await excel.evaluateFormula(ex.expected, ex.sheet ?? excelData.MAIN_SHEET);
  if (res.error) {
    problems.push(`${label} formula answer key FAILED: ${ex.expected} → ${res.error}`);
    continue;
  }
  if (res.value === null || res.value === "") {
    problems.push(
      `${label} formula answer key returned BLANK — there is nothing for a learner answer to match`,
    );
    continue;
  }
  if (!ex.allowLiteral && !excel.referencesCells(ex.expected)) {
    problems.push(
      `${label} answer key references no cell (${ex.expected}) — the exercise's anti-hardcode guard would reject this exact answer`,
    );
  }
}

// No `\\b` inside a template literal anywhere in the app. Next's server
// minifier rewrites such a template as a string and turns the regex word
// boundary into a backspace character, so the pattern silently stops
// matching on the server only (it broke /field's hydration). Write the
// pattern as a regex literal and use its .source instead.
let templatesChecked = 0;

// The Practice Field's play-by-play drills run on the same plays table the
// questions use; each solution must run and return rows.
let playDrillsChecked = 0;
{
  const fd = await loadProjectTs(path.join(root, "lib/field-data.ts"), root);
  for (const d of fd.PLAY_DRILLS) {
    playDrillsChecked++;
    try {
      const r = db.exec(d.solution)[0];
      if (!r || r.values.length === 0) problems.push(`Practice Field drill "${d.id}" returns no rows`);
    } catch (e) {
      problems.push(`Practice Field drill "${d.id}" doesn't run: ${e.message}`);
    }
  }
}

// lib/lesson-facts.generated.ts repeats three constants from the dataset so
// the credit line doesn't import it. Both are written by the same builder;
// fail if anyone edits one and not the other.
{
  const facts = await loadProjectTs(path.join(root, "lib/lesson-facts.generated.ts"), root);
  const full = await loadProjectTs(path.join(root, "lib/lesson-data.generated.ts"), root);
  for (const k of ["SEASONS_ON_FILE", "LATEST", "LEAGUE_META"]) {
    if (JSON.stringify(facts[k]) !== JSON.stringify(full[k])) {
      problems.push(`${k} differs between lesson-facts.generated.ts and lesson-data.generated.ts: rerun node scripts/build-lesson-dataset.mjs`);
    }
  }
}

// The Hall of Fame counts courses through lib/unit-modules.generated.ts, not
// the curriculum. Check the map is current and that every lesson lands in the
// course the curriculum puts it in.
let courseMapChecked = 0;
{
  const { UNIT_MODULE } = await loadProjectTs(path.join(root, "lib/unit-modules.generated.ts"), root);
  const { courseOfLesson } = await loadProjectTs(path.join(root, "lib/achievements.ts"), root);
  const expected = {};
  for (const mod of curriculum.MODULES) {
    if (mod.id === curriculum.ALL_MODULE) continue;
    for (const unitId of mod.unitIds) if (!(unitId in expected)) expected[unitId] = mod.id;
  }
  if (JSON.stringify(expected) !== JSON.stringify(UNIT_MODULE)) {
    problems.push("lib/unit-modules.generated.ts is stale: run node scripts/build-curriculum-index.mjs");
  }

  const skillLib = await loadProjectTs(path.join(root, "lib/skills.ts"), root);
  const skillIndex = await loadProjectTs(path.join(root, "lib/skill-index.generated.ts"), root);
  const expectedSkills = {};
  const seenUnits = {};
  for (const mod of curriculum.MODULES) {
    for (const unit of curriculum.moduleUnits(mod.id)) {
      if (seenUnits[unit.id]) continue;
      seenUnits[unit.id] = true;
      const read = skillLib.readLabels(unit.skills ?? []);
      for (const label of read.missed) problems.push(`unit ${unit.id} skill "${label}" is not in the shared record`);
      for (const lesson of unit.lessons) {
        if (!expectedSkills[lesson.id]) expectedSkills[lesson.id] = read.skills;
      }
    }
  }
  if (JSON.stringify(expectedSkills) !== JSON.stringify(skillIndex.LESSON_SKILLS)) {
    problems.push("lib/skill-index.generated.ts is stale: run node scripts/build-curriculum-index.mjs");
  }
  for (const id of Object.keys(expectedSkills)) {
    if (!expectedSkills[id].length) problems.push(`lesson ${id} teaches no shared skill`);
  }
  const projects = await loadProjectTs(path.join(root, "lib/projects.ts"), root);
  for (const project of projects.PROJECTS) {
    const read = skillLib.readLabels(project.skills);
    for (const label of read.missed) problems.push(`project ${project.id} skill "${label}" is not in the shared record`);
    const rec = skillLib.projectSkills(project.skills);
    if (!rec.requires.length && !rec.teaches.length) problems.push(`project ${project.id} points at no skill`);
  }
  for (const item of interview.INTERVIEW_CASES) {
    for (const label of item.skills ?? []) {
      if (skillLib.SOURCE_LABELS.includes(label)) continue;
      if (!skillLib.skillsForLabel(label).length) problems.push(`case ${item.id} skill "${label}" is not in the shared record`);
    }
  }
  const topicLib = await loadProjectTs(path.join(root, "lib/topics.ts"), root);
  for (const topic of topicLib.TOPICS) {
    if (!skillLib.SKILLS.some((s) => s.id === topic.id)) problems.push(`topic ${topic.id} is not a shared skill`);
  }
  const li = await loadProjectTs(path.join(root, "lib/lesson-index.generated.ts"), root);
  const joinLessons = skillLib.lessonsForSkill("joins", expectedSkills);
  const reused = joinLessons.filter(
    (id) =>
      (li.LIVE_LESSONS["sql-fundamentals"] ?? []).includes(id) &&
      (li.LIVE_LESSONS[curriculum.ALL_MODULE] ?? []).includes(id),
  );
  if (!reused.length) problems.push("no joins lesson is shared by SQL Fundamentals and the all-in-one path");

  const studyPaths = await loadProjectTs(path.join(root, "lib/study-paths.ts"), root);
  const courseLib = await loadProjectTs(path.join(root, "lib/courses.ts"), root);
  const analystPathView = studyPaths.STUDY_PATHS.find((p) => p.id === "analyst");
  const engineerPathView = studyPaths.STUDY_PATHS.find((p) => p.id === "engineer");
  if (!analystPathView || !engineerPathView) problems.push("study paths are missing the analyst or engineer view");
  const courseStepIds = (view) => (view?.steps ?? []).filter((s) => s.kind === "course").map((s) => s.moduleId);
  if (JSON.stringify(courseStepIds(analystPathView)) !== JSON.stringify(["sql-fundamentals", "excel", "python", "stats"])) {
    problems.push("the analyst path is not SQL, Excel, Python, then statistics");
  }
  if (analystPathView?.steps.at(-1)?.projectId !== "my-league-scorecard") {
    problems.push("the analyst path does not end on the league scorecard");
  }
  if (engineerPathView?.steps.at(-1)?.projectId !== "nflverse-dbt-warehouse") {
    problems.push("the engineer path does not end on the warehouse project");
  }
  if (!courseStepIds(engineerPathView).includes("sql-fundamentals") || !courseStepIds(analystPathView).includes("sql-fundamentals")) {
    problems.push("both paths have to include SQL Fundamentals");
  }
  const sqlLessons = li.LIVE_LESSONS["sql-fundamentals"] ?? [];
  const courseTitle = (moduleId) => courseLib.COURSES.find((c) => c.moduleId === moduleId)?.title;
  const analystAfterOne = analystPathView
    ? studyPaths.buildStudyPath(analystPathView, [sqlLessons[0]], li.LIVE_LESSONS, courseTitle, () => false)
    : [];
  const engineerAfterOne = engineerPathView
    ? studyPaths.buildStudyPath(engineerPathView, [sqlLessons[0]], li.LIVE_LESSONS, courseTitle, () => false)
    : [];
  if (!sqlLessons[0] || analystAfterOne[0]?.done !== 1 || engineerAfterOne[0]?.done !== 1) {
    problems.push("a finished SQL lesson does not count on both paths");
  }
  for (const view of studyPaths.STUDY_PATHS) {
    for (const step of view.steps) {
      if (step.kind === "course") {
        if ((li.LIVE_LESSONS[step.moduleId] ?? []).length < 1) problems.push(`${view.id} path step ${step.moduleId} has no live lessons`);
        if (!courseLib.COURSES.some((c) => c.moduleId === step.moduleId && c.status === "live")) {
          problems.push(`${view.id} path step ${step.moduleId} is not a live course`);
        }
      } else if (!projects.PROJECTS.some((p) => p.id === step.projectId && p.status === "live")) {
        problems.push(`${view.id} path step ${step.projectId} is not a live project`);
      }
    }
  }

  const warehouseNotes = await loadProjectTs(path.join(root, "lib/warehouse-dialects.ts"), root);
  const liveLessonIds = new Set(curriculum.allLiveLessons().map((row) => row.lesson.id));
  const noteIds = new Set();
  for (const note of warehouseNotes.WAREHOUSE_NOTES) {
    if (noteIds.has(note.id)) problems.push(`warehouse note ${note.id} is repeated`);
    noteIds.add(note.id);
    if (!liveLessonIds.has(note.lessonId)) problems.push(`warehouse note ${note.id} points at ${note.lessonId}, which is not a live lesson`);
    for (const key of ["idea", "here", "redshift", "snowflake", "bigquery"]) {
      if (!note[key]) problems.push(`warehouse note ${note.id} is missing ${key}`);
    }
  }
  for (const id of ["distribution", "sort-key", "copy", "workload"]) {
    if (!noteIds.has(id)) problems.push(`warehouse notes are missing ${id}`);
  }

  const capstone = await loadProjectTs(path.join(root, "lib/redshift-capstone.ts"), root);
  const lab = capstone.redshiftLabStatus();
  if (lab.on || lab.spentUsd !== 0) problems.push("the Redshift lab is spending money; the cluster stays off until the Pass is for sale");
  if (!(lab.capUsd > 0)) problems.push("the Redshift lab has no monthly cap");
  if (!capstone.REDSHIFT_DDL.includes("DISTKEY") || !capstone.REDSHIFT_DDL.includes("SORTKEY") || !capstone.REDSHIFT_DDL.includes("COPY")) {
    problems.push("the Redshift definition is missing DISTKEY, SORTKEY, or COPY");
  }
  if (/arn:aws:iam::\d{12}/.test(capstone.REDSHIFT_DDL)) problems.push("the COPY names a real AWS account");
  const fsCap = await import("node:fs");
  const fileDb = new SQL.Database();
  try {
    capstone.loadWarehouseCsvs(fileDb, {
      week_results: fsCap.readFileSync(path.join(root, "public/data/week_results.csv"), "utf8"),
      games: fsCap.readFileSync(path.join(root, "public/data/games.csv"), "utf8"),
    });
  } catch (e) {
    problems.push(`warehouse files failed to load: ${e.message}`);
  }
  for (const check of capstone.REDSHIFT_CHECKS) {
    let fromLesson;
    let fromFiles;
    try {
      fromLesson = run(check.sql);
    } catch (e) {
      problems.push(`redshift check ${check.id} FAILED: ${e.message}`);
      continue;
    }
    if (!fromLesson || fromLesson.values.length === 0) problems.push(`redshift check ${check.id} returned no rows`);
    try {
      fromFiles = fileDb.exec(check.sql)[0];
    } catch (e) {
      problems.push(`redshift check ${check.id} failed on the CSVs: ${e.message}`);
      continue;
    }
    if (JSON.stringify(fromLesson?.values) !== JSON.stringify(fromFiles?.values)) {
      problems.push(`redshift check ${check.id} disagrees between the lesson database and the CSVs`);
    }
  }

  const factPath = path.join(root, "dbt/nfl_capstone/models/marts/fct_player_week.sql");
  const factYml = path.join(root, "dbt/nfl_capstone/models/marts/schema.yml");
  const profilePath = path.join(root, "dbt/nfl_capstone/profiles.example.yml");
  const factModel = fsCap.readFileSync(factPath, "utf8");
  const factTests = fsCap.readFileSync(factYml, "utf8");
  const factProfile = fsCap.readFileSync(profilePath, "utf8");
  if (!factModel.includes("stg_week_results") || !factModel.includes("stg_games") || !factModel.includes("player_week_key")) {
    problems.push("fct_player_week does not join the two staging models on a grain column");
  }
  if (!factTests.includes("player_week_key") || !factTests.includes("tests: [not_null, unique]")) {
    problems.push("fct_player_week does not test player_week_key unique and not null");
  }
  if (/arn:aws:iam::\d{12}|redshift:\/\//i.test(factProfile)) {
    problems.push("the capstone dbt profile names a real warehouse");
  }
  let fact;
  try {
    fact = fileDb.exec(capstone.CAPSTONE_FACT_CHECK)[0];
  } catch (e) {
    problems.push(`capstone fact FAILED: ${e.message}`);
  }
  const factRows = fact?.values?.[0]?.[0];
  const factKeys = fact?.values?.[0]?.[1];
  const sourceRows = fileDb.exec("SELECT COUNT(*) FROM week_results")[0]?.values?.[0]?.[0];
  if (factRows == null || factRows !== factKeys || factRows !== sourceRows) {
    problems.push(`capstone fact grain is ${factRows} rows and ${factKeys} keys against ${sourceRows} source rows`);
  }

  const spark = capstone.sparkLabStatus();
  if (spark.on || spark.spentUsd !== 0) problems.push("the Spark lab is spending money; the cluster stays off");
  if (!(spark.capUsd > 0)) problems.push("the Spark lab has no monthly cap");
  const sparkPy = fsCap.readFileSync(path.join(root, "spark/nfl_capstone/reduce_passes.py"), "utf8");
  if (!sparkPy.includes("local[*]")) problems.push("the Spark job does not pin local mode");
  if (!sparkPy.includes('groupBy("passer", "week")')) problems.push("the Spark job does not reduce to passer and week");
  if (/spark:\/\/|databricks\.com|arn:aws/i.test(sparkPy)) problems.push("the Spark job names a cluster");
  let reduced;
  try {
    reduced = run(capstone.SPARK_REDUCE_SQL);
  } catch (e) {
    problems.push(`spark reduction FAILED: ${e.message}`);
  }
  const playCount = reduced?.values?.[0]?.[0];
  const passCount = reduced?.values?.[0]?.[1];
  const weekCount = reduced?.values?.[0]?.[2];
  if (!(playCount > passCount && passCount > weekCount && weekCount > 0)) {
    problems.push(`spark reduction counted plays ${playCount}, passes ${passCount}, passer-weeks ${weekCount}`);
  }

  if (!capstone.CAPSTONE_MODEL_SCORE.includes("1 PRECEDING")) {
    problems.push("the capstone model can see the week it is scoring");
  }
  let modelScore;
  let modelChart;
  try {
    modelScore = fileDb.exec(capstone.CAPSTONE_MODEL_SCORE)[0];
    modelChart = fileDb.exec(capstone.CAPSTONE_MODEL_CHART)[0];
  } catch (e) {
    problems.push(`capstone model FAILED: ${e.message}`);
  }
  const mae = modelScore?.values?.[0]?.[0];
  const scored = modelScore?.values?.[0]?.[1];
  if (!(mae > 0) || !(scored > 0)) problems.push(`capstone model score is mae ${mae} on ${scored} rows`);
  const series = new Set((modelChart?.values ?? []).map((row) => row[1]));
  if (!series.has("actual") || !series.has("predicted")) {
    problems.push("capstone model chart is missing the actual or predicted line");
  }
  if ((modelChart?.values ?? []).length < 4) problems.push("capstone model chart has fewer than two weeks on each line");

  // The lesson player's navigation reads the index too: each course's unit
  // order, the next lesson in every course and the course that owns a unit.
  const nav = await loadProjectTs(path.join(root, "lib/lesson-nav.ts"), root);
  for (const mod of curriculum.MODULES) {
    if (JSON.stringify(li.MODULE_UNIT_IDS[mod.id]) !== JSON.stringify(mod.unitIds)) {
      problems.push(`lib/lesson-index.generated.ts has stale units for ${mod.id}: run node scripts/build-curriculum-index.mjs`);
    }
    for (const { lesson } of curriculum.allLiveLessons()) {
      if (nav.nextLiveLessonId(lesson.id, mod.id) !== curriculum.nextLessonId(lesson.id, mod.id)) {
        problems.push(`lesson-nav's next lesson after ${lesson.id} in ${mod.id} disagrees with the curriculum`);
      }
    }
  }
  // Every live lesson but a course's last has somewhere to go, whatever
  // course the learner last picked.
  for (const { lesson, unit } of curriculum.allLiveLessons()) {
    const own = nav.courseModuleOfUnit(unit.id);
    const ownList = own ? curriculum.liveLessons(own).map((e) => e.lesson.id) : [];
    const lastInOwn = ownList[ownList.length - 1] === lesson.id;
    for (const mod of curriculum.MODULES) {
      if (!lastInOwn && own && nav.nextLessonFor(lesson.id, mod.id, unit.id) === null && !curriculum.liveLessons(mod.id).some((e) => e.lesson.id === lesson.id)) {
        problems.push(`lesson ${lesson.id} offers no next lesson when the learner's course is ${mod.id}`);
      }
    }
  }
  for (const unit of curriculum.COURSE.units) {
    const want = curriculum.MODULES.find((m) => m.id !== curriculum.ALL_MODULE && m.id !== "sql-foundations" && m.unitIds.includes(unit.id))?.id ?? null;
    if (nav.courseModuleOfUnit(unit.id) !== want) problems.push(`lesson-nav puts unit ${unit.id} in ${nav.courseModuleOfUnit(unit.id)}, the curriculum in ${want}`);
  }
  // The big moments (lib/big-moments.ts): finishing a course's last lesson
  // is the bucket, a unit's last lesson the game ball, anything else (or a
  // replay of a cleared one) a touchdown, built the way the lesson player
  // builds them, from the course outline and the live lesson index.
  {
    const bm = await loadProjectTs(path.join(root, "lib/big-moments.ts"), root);
    const tenure = await loadProjectTs(path.join(root, "lib/tenure.ts"), root);
    const li2 = await loadProjectTs(path.join(root, "lib/lesson-index.generated.ts"), root);
    for (const mod of curriculum.MODULES) {
      if (mod.id === curriculum.ALL_MODULE || mod.id === "sql-foundations") continue;
      const courseLessons = li2.LIVE_LESSONS[mod.id] ?? [];
      if (!courseLessons.length) continue;
      const units = curriculum.moduleUnits(mod.id).map((u) => ({
        id: u.id,
        title: u.title,
        lessons: u.lessons.map((l) => l.id).filter((id) => courseLessons.includes(id)),
      }));
      const course = { id: mod.id, title: mod.name, lessons: courseLessons };
      const momentFor = (lessonId, before) => {
        const unit = units.find((u) => u.lessons.includes(lessonId));
        return bm.lessonMoment({
          lessonId,
          lessonTitle: lessonId,
          unit: unit ?? null,
          course,
          before,
          after: [...new Set([...before, lessonId])],
        });
      };
      const last = courseLessons[courseLessons.length - 1];
      const allButLast = courseLessons.filter((id) => id !== last);
      if (momentFor(last, allButLast).kind !== "bucket") problems.push(`big moments: clearing ${mod.id} doesn't get the bucket`);
      if (momentFor(last, courseLessons).kind !== "touchdown") problems.push(`big moments: replaying ${mod.id}'s last lesson replays the bucket`);
      for (const u of units) {
        if (!u.lessons.length) continue;
        const end = u.lessons[u.lessons.length - 1];
        const rest = u.lessons.filter((id) => id !== end);
        const got = momentFor(end, rest);
        if (got.kind !== "game-ball") problems.push(`big moments: clearing unit ${u.id} in ${mod.id} gets ${got.kind}, not the game ball`);
        if (u.lessons.length > 1 && momentFor(u.lessons[0], []).kind !== "touchdown") {
          problems.push(`big moments: the first lesson of unit ${u.id} isn't a plain touchdown`);
        }
      }
    }
    // Every rank above the first has a depth chart whose circled row is it.
    for (const rank of tenure.RANKS.slice(1)) {
      const m = bm.promotedMoment(rank, tenure.RANKS);
      if (!m.chart || m.chart.rows[m.chart.to] !== rank.name || m.chart.rows.length < 2) {
        problems.push(`big moments: the depth chart for ${rank.id} doesn't circle it`);
      }
    }
    // The stage's sound cues and the holds cover the same kinds.
    const stage = (await import("node:fs")).readFileSync(path.join(root, "components/big-moment-stage.tsx"), "utf8");
    for (const kind of Object.keys(bm.MOMENT_HOLD)) {
      if (!stage.includes(`${/^[a-z]+$/.test(kind) ? kind : `"${kind}"`}: [`)) problems.push(`big moments: ${kind} has no sound cues in big-moment-stage.tsx`);
    }
  }

  // And the lesson index /learn and the dashboard read instead of the curriculum.
  const { LIVE_LESSONS, LESSON_INFO } = await loadProjectTs(path.join(root, "lib/lesson-index.generated.ts"), root);
  for (const mod of curriculum.MODULES) {
    const want = curriculum.liveLessons(mod.id).map((e) => e.lesson.id);
    if (JSON.stringify(want) !== JSON.stringify(LIVE_LESSONS[mod.id])) {
      problems.push(`lib/lesson-index.generated.ts is stale for ${mod.id}: run node scripts/build-curriculum-index.mjs`);
    }
    for (const id of want) {
      const { lesson } = curriculum.getLesson(id);
      const have = LESSON_INFO[id];
      if (!have || have.title !== lesson.title || have.blurb !== lesson.blurb) {
        problems.push(`lib/lesson-index.generated.ts has a stale title or blurb for ${id}: run node scripts/build-curriculum-index.mjs`);
      }
    }
  }
  for (const unit of curriculum.COURSE.units) {
    for (const lesson of unit.lessons ?? []) {
      courseMapChecked++;
      const want = expected[unit.id];
      const got = courseOfLesson(lesson.id);
      if (want !== got) problems.push(`lesson ${lesson.id} counts toward course ${got ?? "none"}, but the curriculum puts it in ${want ?? "none"}`);
    }
  }
}
{
  const fs = await import("node:fs");
  const TEMPLATE = /`(?:[^`\\]|\\.)*`/gs;
  const WORD_BOUNDARY = /(?<!\\)\\\\b/;
  for (const dir of ["lib", "components", "app"]) {
    for (const f of fs.readdirSync(path.join(root, dir), { recursive: true })) {
      if (!/\.tsx?$/.test(f)) continue;
      const src = fs.readFileSync(path.join(root, dir, f), "utf8");
      for (const m of src.matchAll(TEMPLATE)) {
        templatesChecked++;
        if (WORD_BOUNDARY.test(m[0])) {
          const line = src.slice(0, m.index).split("\n").length;
          problems.push(`${dir}/${f}:${line} has \\\\b inside a template literal; the server minifier turns it into a backspace. Use a regex literal's .source.`);
        }
      }
    }
  }
}

// Roll Call (lib/roll-call.ts): every list (each kind, at each week on file)
// is its SQL's result, in order, on the same rows the browser loads; the
// browser's JSON and the published CSV are the generated rows; the pandas
// version prints the same names; every tile has a clue and its team a crest;
// a day comes out the same twice, never repeats yesterday, and all eight
// kinds come up. The R and Excel versions aren't run here (no Node WebR, no
// GROUPBY in the engine); the R ones were run in real R when they changed.
let rollCallChecked = 0;
let rollCallLists = 0;
let rollCallPy = 0;
{
  const fs = await import("node:fs");
  const rc = await loadProjectTs(path.join(root, "lib/roll-call.ts"), root);
  const gen = await loadProjectTs(path.join(root, "lib/roll-call-data.generated.ts"), root);
  const crests = await loadProjectTs(path.join(root, "lib/team-colors.ts"), root);
  const share = await loadProjectTs(path.join(root, "lib/daily-share.ts"), root);
  {
    // The daily's share card: tries count up to the first accepted one that
    // day, other days don't count, an unsolved day shares nothing, and the
    // message carries the squares and the challenge link.
    const rows = [
      { t: 1, day: "2026-12-07", ok: false, hints: 0 },
      { t: 2, day: "2026-12-08", ok: false, hints: 0 },
      { t: 3, day: "2026-12-08", ok: false, hints: 1 },
      { t: 4, day: "2026-12-08", ok: true, hints: 1 },
      { t: 5, day: "2026-12-08", ok: true, hints: 2 },
    ];
    const o = share.dailyOutcome(rows, "2026-12-08");
    if (!o || o.tries !== 3 || o.hints !== 1) problems.push(`daily share: dailyOutcome gave ${JSON.stringify(o)}, expected 3 tries with 1 hint`);
    if (share.dailyOutcome(rows, "2026-12-07") !== null) problems.push("daily share: a day with no accepted try should share nothing");
    const msg = share.dailyShareMessage({ lang: "SQL", sportLabel: "Baseball", number: 68, tries: 3, hints: 0, streak: 4, url: "https://x/q/vs/68-3" });
    const want = "DataDraft Baseball Daily SQL #68\n🟨🟨🟩\nSolved in 3 tries · no hints · 🔥 4-day streak\nCan you beat it? https://x/q/vs/68-3";
    if (msg !== want) problems.push(`daily share: message was ${JSON.stringify(msg)}`);
  }
  const season = gen.ROLL_CALL_SEASON;
  const json = fs.readFileSync(path.join(root, `public/roll-call/${season}.json`), "utf8");
  const table = JSON.parse(json);
  const expanded = gen.ROLL_CALL_ROWS.map(([id, team, opp, week, ...nums]) => [
    id,
    gen.ROLL_CALL_PLAYERS[id][0],
    gen.ROLL_CALL_PLAYERS[id][1],
    team,
    opp,
    season,
    week,
    ...nums,
  ]);
  if (JSON.stringify(expanded) !== JSON.stringify(table.rows)) {
    problems.push(`roll call: public/roll-call/${season}.json disagrees with lib/roll-call-data.generated.ts (rerun node scripts/build-roll-call-dataset.mjs)`);
  }
  const csvFile = path.join(root, "public", rc.PLAYER_WEEKS_CSV(season));
  // A Windows checkout may hand back CRLF line endings.
  const csvLines = fs.existsSync(csvFile) ? fs.readFileSync(csvFile, "utf8").trim().split(/\r?\n/) : [];
  const downloads = (await loadProjectTs(path.join(root, "lib/data-source.ts"), root)).DOWNLOADS;
  if (!downloads.some((d) => d.file === rc.PLAYER_WEEKS_CSV(season))) problems.push(`roll call: /data doesn't offer ${rc.PLAYER_WEEKS_CSV(season)} (lib/data-source.ts DOWNLOADS)`);
  if (csvLines[0] !== table.columns.join(",") || csvLines.length !== table.rows.length + 1) {
    problems.push(`roll call: ${rc.PLAYER_WEEKS_CSV(season)} is missing or stale (rerun node scripts/build-roll-call-dataset.mjs)`);
  }

  const rcDb = new SQL.Database();
  rcDb.run(rc.seedSql(table.columns));
  const ins = rcDb.prepare(`INSERT INTO player_weeks VALUES (${table.columns.map(() => "?").join(", ")})`);
  for (const row of table.rows) ins.run(row);
  ins.free();

  // A board is its SQL's result in order: the player column (wherever it
  // sits) and the value in the last column.
  const sqlMatches = (label, list) => {
    let got = [];
    try {
      const res = rcDb.exec(list.code.sql)[0];
      if (res) {
        const pi = res.columns.indexOf("player");
        got = res.values.map((r) => `${r[pi]}|${r[r.length - 1]}`);
      }
    } catch (e) {
      problems.push(`roll call ${label}: the SQL errors: ${e.message}`);
      return;
    }
    const want = list.answers.map((a) => `${a.name}|${a.value}`);
    if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`roll call ${label}: the SQL's list isn't the board`);
  };

  // Every list every kind offers, at every cutoff week on file, not just the
  // ones the next 200 days happen to pick.
  const lists = new Map();
  for (const w of Object.keys(gen.ROLL_CALL_WEEK_ENDS).map(Number)) {
    for (const kind of rc.KINDS) {
      for (const list of rc.listsFor(kind.id, w)) {
        const label = `w${w} ${list.key}`;
        lists.set(label, list);
        rollCallLists++;
        sqlMatches(label, list);
        if (list.answers.length < rc.MIN_ANSWERS || list.answers.length > rc.MAX_ANSWERS) {
          problems.push(`roll call ${label}: ${list.answers.length} answers, outside ${rc.MIN_ANSWERS}–${rc.MAX_ANSWERS}`);
        }
        for (const a of list.answers) {
          if (!crests.teamCrest(a.team)) problems.push(`roll call ${label}: no crest for ${a.team}`);
          if (!a.clue) problems.push(`roll call ${label}: ${a.name}'s tile has no clue`);
        }
      }
    }
  }

  // The days: deterministic, never before a week opens, every kind in the
  // rotation, and never the same list two days running.
  const kindsSeen = new Set();
  let yesterday = null;
  for (let i = 0; i < 200; i++) {
    const day = rc.addDays(share.DAILY_LAUNCH, i);
    const p = rc.rollCallFor(day);
    if (!p) continue;
    rollCallChecked++;
    kindsSeen.add(p.kind);
    if (JSON.stringify(rc.rollCallFor(day)) !== JSON.stringify(p)) problems.push(`roll call ${day}: came out differently twice`);
    if (day < (rc.weekOpens(p.week) ?? "9999")) problems.push(`roll call ${day}: uses week ${p.week} before it opens`);
    if (yesterday === p.key) problems.push(`roll call ${day}: the same list as the day before (${p.key})`);
    yesterday = p.key;
    sqlMatches(`${day} (${p.key})`, p);
  }
  if (!rollCallChecked && Object.keys(gen.ROLL_CALL_WEEK_ENDS).length) problems.push("roll call: weeks on file but no day has a list");
  const latest = Math.max(0, ...Object.keys(gen.ROLL_CALL_WEEK_ENDS).map(Number));
  if (latest >= 4) {
    for (const kind of rc.KINDS) if (!kindsSeen.has(kind.id)) problems.push(`roll call: the ${kind.id} lists never come up in 200 days`);
  }

  // The pandas version of every list, on the same rows (the CSV read is
  // swapped for the JSON the browser loads; they're the same table).
  const py = await getPy();
  py.globals.set("RC_JSON", json);
  for (const [label, list] of lists) {
    const code = list.code.python.replace(
      /^player_weeks = pd\.read_csv\(.*\)$/m,
      'import json\n_t = json.loads(RC_JSON)\nplayer_weeks = pd.DataFrame(_t["rows"], columns=_t["columns"])',
    );
    const { stdout, error } = await runPython(code);
    rollCallPy++;
    if (error) {
      problems.push(`roll call ${label}: the pandas version errors: ${error}`);
      continue;
    }
    const lines = stdout.trim().split("\n").slice(1).map((l) => l.trim());
    const ok = lines.length === list.answers.length && list.answers.every((a, i) => lines[i].includes(a.name));
    if (!ok) problems.push(`roll call ${label}: the pandas version prints a different list`);
  }
}

console.log(`brief previews checked : ${previews}`);
console.log(`query answer keys checked: ${checked}`);
console.log(`interview keys checked   : ${interviewChecked}`);
console.log(`question bank keys checked: ${questionChecked} (sql ${questionChecked - questionPy - questionXl - questionR}, python ${questionPy}, excel ${questionXl})`);
if (questionR) console.log(`question R keys skipped (no Node WebR): ${questionR}`);
console.log(`python answer keys run    : ${pyChecked}`);
console.log(`excel formula keys checked: ${formulaChecked}`);
console.log(`viz drills checked       : ${vizChecked} (Tableau-style views, run as SQL)`);
console.log(`dax drills checked       : ${daxChecked} (Power BI-style measures, every matrix cell)`);
if (skippedR) console.log(`R keys skipped (no Node WebR): ${skippedR}`);
console.log(`card art ids checked      : ${artChecked} (courses, builds, cases, units)`);

stage("Catalogue says what runs");
{
  const courses = await loadProjectTs(path.join(root, "lib/courses.ts"), root);
  const byId = new Map(curriculum.COURSE.units.map((u) => [u.id, u]));
  const codeTypes = ["query", "code", "formula"];
  for (const course of courses.COURSES) {
    if (typeof course.liveCode !== "boolean") problems.push(`course ${course.id} has no liveCode flag`);
    if (typeof course.runs !== "string" || course.runs.length < 8) problems.push(`course ${course.id} has no runs line`);
    const mod = curriculum.MODULES.find((m) => m.id === course.moduleId);
    if (!mod) {
      problems.push(`course ${course.id} has no module`);
      continue;
    }
    const types = [];
    for (const id of mod.unitIds) {
      const unit = byId.get(id);
      if (!unit) continue;
      for (const lesson of unit.lessons) {
        for (const ex of lesson.exercises ?? []) types.push(ex.type);
      }
    }
    const runsCode = types.some((t) => codeTypes.includes(t));
    if (course.liveCode !== runsCode) {
      problems.push(
        `course ${course.id} liveCode is ${course.liveCode}, but its lessons ${runsCode ? "do" : "do not"} grade SQL, Python, R, or Excel`,
      );
    }
  }
  const notes = courses.LESSON_ONLY_UNITS;
  for (const id of Object.keys(notes)) {
    const unit = byId.get(id);
    if (!unit) {
      problems.push(`lesson-only unit ${id} is not in the curriculum`);
      continue;
    }
    if (typeof notes[id] !== "string" || notes[id].length < 8) problems.push(`lesson-only unit ${id} has no note`);
    const queries = [];
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises ?? []) {
        if (ex.type === "query" || ex.type === "code" || ex.type === "formula") queries.push(ex);
      }
    }
    if (id === "u20" || id === "u21") {
      if (queries.length) problems.push(`${id} grades runnable code; it is marked as a lesson`);
    } else {
      for (const ex of queries) {
        const sql = String(ex.expected ?? "");
        if (/^\s*create\s+(index|view|temp|trigger)/i.test(sql)) {
          problems.push(`${id} grades a CREATE statement`);
        }
      }
      if (id === "u22" && !queries.some((ex) => /^\s*explain\b/i.test(String(ex.expected ?? "")))) {
        problems.push("u22 no longer runs an EXPLAIN query");
      }
      if (id === "sa-temp" && queries.length === 0) {
        problems.push("sa-temp lost the SELECT that stands in for the temp table");
      }
    }
  }
}

console.log(`prose facts checked       : ${factsChecked} (lib/lesson-facts.generated.ts vs the database)`);
console.log(`stat duel rounds checked  : ${duelChecked} (180 days from launch, numbers vs their SQL)`);
console.log(`roll call lists checked   : ${rollCallLists} lists at every week on file and ${rollCallChecked} days, board vs its SQL; pandas run for ${rollCallPy}`);
console.log(`draft room checks         : ${draftChecked} (scouting presets per season, drafts from every slot)`);
console.log(`query doctor cases        : ${doctorChecked} (known wrong answers, the diagnosis a tutor would lead with)`);
console.log(`pattern guides            : ${guidesChecked} (one per interview pattern plus topic guides, each example where it belongs)`);
console.log(`analyst path checks       : ${pathChecks} (catalog, patterns tickable, fresh and finished learners)`);
console.log(`film room steps           : ${filmSteps} (every SQL answer replayed clause by clause, each step run)`);
console.log(`lesson → course map      : ${courseMapChecked} lessons (Hall of Fame course counts, without the curriculum)`);
console.log(`field play drills         : ${playDrillsChecked} (Practice Field, on the 2025 play-by-play)`);
console.log(`spreadsheet drills        : ${sheetDrillsChecked} (the free Spreadsheet's drill book)`);
console.log(`template literals scanned : ${templatesChecked} (none with an escaped b, which the server minifier mangles)`);

if (problems.length === 0) {
  console.log("\nAll answer keys run, return rows, and have no cutoff ties.");
} else {
  console.log(`\n${problems.length} PROBLEM(S):`);
  problems.forEach((p) => console.log("  - " + p));
  process.exitCode = 1;
}

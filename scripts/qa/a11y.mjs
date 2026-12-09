#!/usr/bin/env node
/**
 * Accessibility and responsive sweep (roadmap stage 3).
 *
 * For every page in the sitemap (questions sampled, see QUESTION_SAMPLE) plus
 * the pages the sitemap leaves out, at phone (390) and laptop (1280) width:
 *   - axe-core with the WCAG 2.0/2.1/2.2 A and AA rules, failing on any
 *     serious or critical finding;
 *   - no sideways scroll.
 * At 320 px (WCAG 1.4.10 reflow) every page is checked for sideways scroll.
 * Then the states a page load never shows: each header menu open, the phone
 * drawer open, the profile-picture editor, and the daily's share card; and
 * the keyboard: a header menu opens with Enter, Escape closes it and puts
 * focus back on its button, and the same for the phone drawer.
 *
 *   node scripts/qa/a11y.mjs                       # http://localhost:3000
 *   node scripts/qa/a11y.mjs https://www.getdatadraft.com
 *   A11Y_ALL=1 node scripts/qa/a11y.mjs            # every question page too
 *   A11Y_STATES_ONLY=1 node scripts/qa/a11y.mjs    # just the menus, drawer, editor, share card
 *
 * Exempt on purpose (CLAUDE.md, Accessibility): colour contrast inside a
 * locked unit card, which is an inactive control and dimmed to say so.
 *
 * Uses whichever Playwright is installed and the axe-core that eslint's a11y
 * plugin already brings in (falling back to cdnjs). Never signs in.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
let chromium;
for (const from of [process.cwd() + "/", "/opt/node22/lib/node_modules/", "/usr/local/lib/node_modules/", "/usr/lib/node_modules/"]) {
  try {
    ({ chromium } = require(require.resolve("playwright", { paths: [from] })));
    break;
  } catch {
    /* try the next place */
  }
}
if (!chromium) {
  console.error("Playwright isn't installed here. npm i -g playwright && npx playwright install chromium");
  process.exit(2);
}

let AXE;
try {
  AXE = readFileSync(require.resolve("axe-core/axe.min.js", { paths: [process.cwd() + "/"] }), "utf8");
} catch {
  AXE = await (await fetch("https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js")).text();
}

const BASE = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const QUESTION_SAMPLE = 12;

/** Pages that aren't in the sitemap but people reach. */
const EXTRA = [
  "/account",
  "/questions/duel",
  "/questions/roll-call",
  "/questions/teasers",
  "/questions/mock",
  "/questions/prep",
  "/questions/screen",
  "/learn/rapid",
  "/learn/u1-l1",
  "/viz",
  "/dax",
  "/this-page-does-not-exist",
];

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

async function pageList() {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const isQuestion = (p) => /^\/questions\/[^/]+$/.test(p) && !EXTRA.includes(p);
  const questions = paths.filter(isQuestion);
  const step = Math.max(1, Math.floor(questions.length / QUESTION_SAMPLE));
  const sample = process.env.A11Y_ALL ? questions : questions.filter((_, i) => i % step === 0);
  return [...new Set([...paths.filter((p) => !isQuestion(p)), ...sample, ...EXTRA])];
}

const failures = [];
const fail = (where, what) => {
  failures.push(`${where}: ${what}`);
  console.log(`  ✗ ${where}: ${what}`);
};

async function newPage(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, reducedMotion: "reduce" });
  await ctx.addInitScript(() => {
    try {
      sessionStorage.setItem("sqlsports.gate.v1", "1");
      localStorage.setItem("sqlsports.welcome.v1", JSON.stringify({ seen: true }));
      if (!localStorage.getItem("sqlsports.sport.v1")) localStorage.setItem("sqlsports.sport.v1", "nfl");
    } catch {
      /* storage blocked */
    }
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fail(`${page.url().replace(BASE, "")} @${width}`, `page error: ${e.message.slice(0, 120)}`));
  return page;
}

async function axe(page, where) {
  if (!(await page.evaluate(() => typeof window.axe === "object"))) await page.addScriptTag({ content: AXE });
  const res = await page.evaluate(async (tags) => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
    return r.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => ({
        id: v.id,
        nodes: v.nodes
          .filter((n) => !(v.id === "color-contrast" && n.target.some((t) => document.querySelector(t)?.closest(".section-card-locked"))))
          .map((n) => n.target.join(" ")),
      }))
      .filter((v) => v.nodes.length);
  }, TAGS);
  for (const v of res) fail(where, `${v.id} × ${v.nodes.length}: ${v.nodes.slice(0, 3).join(" | ")}`);
  return res.length;
}

async function sideways(page, where) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 1) fail(where, `scrolls sideways by ${over}px`);
}

async function load(page, path) {
  const res = await page.goto(BASE + path, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(600);
  return res?.status() ?? 0;
}

const browser = await chromium.launch();
const pages = process.env.A11Y_STATES_ONLY ? [] : await pageList();
console.log(`${pages.length} pages at 390 and 1280 px, reflow at 320 px, against ${BASE}\n`);

for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  for (const path of pages) {
    const where = `${path} @${width}`;
    const status = await load(page, path);
    if (status >= 500) fail(where, `HTTP ${status}`);
    await axe(page, where);
    await sideways(page, where);
  }
  await page.context().close();
}

{
  const page = await newPage(browser, 320);
  for (const path of pages) {
    await load(page, path);
    await sideways(page, `${path} @320`);
  }
  await page.context().close();
}

console.log("\nStates a page load doesn't show");

// Every header menu open, at laptop width.
{
  const page = await newPage(browser, 1280);
  await load(page, "/dashboard");
  const buttons = page.locator('header button[aria-label$=" menu"]:not([aria-label="Open menu"]):visible');
  const n = await buttons.count();
  for (let i = 0; i < n; i++) {
    const b = buttons.nth(i);
    const label = await b.getAttribute("aria-label");
    await b.click();
    await page.waitForTimeout(500);
    if ((await b.getAttribute("aria-expanded")) !== "true") fail(label, "didn't open on click");
    await axe(page, `${label} open @1280`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
  }

  // Keyboard: Enter opens, the first link is reachable with Tab, Escape closes and returns focus.
  const b = buttons.first();
  const label = await b.getAttribute("aria-label");
  await b.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  if ((await b.getAttribute("aria-expanded")) !== "true") fail(`${label} (keyboard)`, "Enter didn't open it");
  await page.keyboard.press("Tab");
  const inPanel = await page.evaluate(() => !!document.activeElement?.closest('[role="menu"], [data-nav-panel], nav'));
  if (!inPanel) fail(`${label} (keyboard)`, "Tab after opening didn't reach the menu's links");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  if ((await b.getAttribute("aria-expanded")) !== "false") fail(`${label} (keyboard)`, "Escape didn't close it");
  if (!(await b.evaluate((el) => el === document.activeElement))) fail(`${label} (keyboard)`, "Escape didn't return focus to the button");
  await page.context().close();
}

// The phone drawer, in the app and on the landing page.
for (const path of ["/dashboard", "/"]) {
  const page = await newPage(browser, 390);
  await load(page, path);
  const open = page.getByRole("button", { name: "Open menu" }).first();
  await open.click();
  await page.waitForTimeout(600);
  await axe(page, `drawer ${path} @390`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  const closed = await page.evaluate(() => ![...document.querySelectorAll("[aria-expanded]")].some((el) => el.getAttribute("aria-label")?.match(/menu$/i) && el.getAttribute("aria-expanded") === "true"));
  if (!closed) fail(`drawer ${path}`, "Escape didn't close it");
  const back = await page.evaluate(() => /Open menu/.test(document.activeElement?.getAttribute("aria-label") ?? ""));
  if (!back) fail(`drawer ${path}`, "Escape didn't return focus to the menu button");
  await page.context().close();
}

// The profile-picture editor.
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  await load(page, "/account?avatar=1");
  await page.waitForTimeout(600);
  const dialog = page.locator('[role="dialog"]');
  if (await dialog.count()) await axe(page, `avatar editor @${width}`);
  await page.context().close();
}

// Today's SQL daily, solved: the share card on the question and on the bank.
for (const width of [390, 1280]) {
  const page = await newPage(browser, width);
  // The of-the-day route redirects to today's football SQL daily.
  await load(page, "/questions/of-the-day/nfl");
  const path = new URL(page.url()).pathname;
  const href = /^\/questions\/[a-z0-9-]+$/.test(path) && !path.endsWith("/of-the-day") ? path : null;
  if (!href) {
    fail(`share card @${width}`, "couldn't find today's daily on /questions");
  } else {
    const id = href.split("/").pop();
    await page.evaluate(
      ({ id, day }) => {
        const t = Date.now();
        localStorage.setItem(
          "sqlsports.attempts.v1",
          JSON.stringify({ [id]: [{ t: t - 60000, day, ok: false, kind: "wrong", ms: 30000, hints: 0 }, { t, day, ok: true, kind: "accepted", ms: 40000, hints: 1 }] }),
        );
        // A real solve also records the daily in progress, which is what the bank's card reads.
        localStorage.setItem("sqlsports.progress.v1", JSON.stringify({ solvedQuestions: [id], qotdLastDay: day, qotdStreak: 1 }));
      },
      { id, day: today },
    );
    for (const p of [href, "/questions"]) {
      await load(page, p);
      await page.waitForTimeout(800);
      const card = page.getByRole("button", { name: /Copy result/ });
      if (!(await card.count())) fail(`share card ${p} @${width}`, "not shown after a solve");
      await axe(page, `share card ${p} @${width}`);
    }
  }
  await page.context().close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} problem(s).` : "\nClean: no serious or critical findings, no sideways scroll, keyboard paths work.");
process.exit(failures.length ? 1 : 0);

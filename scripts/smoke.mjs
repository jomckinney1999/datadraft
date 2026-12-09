#!/usr/bin/env node
/**
 * A repeatable end-to-end smoke test of the paths a beta tester takes:
 * the home page, the question bank, a solve (wrong, then right), an empty
 * result, the dashboard, and the account page with its progress export.
 * It drives a real browser against a running site and fails on any step
 * that doesn't hold, or on any uncaught error in a page.
 *
 *   node scripts/smoke.mjs                      # http://localhost:3000
 *   node scripts/smoke.mjs https://www.getdatadraft.com
 *
 * Playwright isn't a dependency of the app on purpose (roadmap section 4,
 * 2026-12-08): the script uses whichever copy is installed (a Claude cloud
 * session has one; elsewhere `npm i -g playwright && npx playwright install
 * chromium`). It never signs in, so it touches no account and writes
 * nothing anywhere but this browser's storage. Sign-in and sync need a real
 * inbox, which is a hand test (docs/BETA_READINESS_ROADMAP.md, stage 16).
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
  try {
    ({ chromium } = require("playwright"));
  } catch {
    console.error("Playwright isn't installed here. npm i -g playwright && npx playwright install chromium");
    process.exit(2);
  }
}

const BASE = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];
const errors = [];

async function step(name, fn) {
  try {
    await fn();
    results.push([true, name]);
    console.log(`  ok   ${name}`);
  } catch (e) {
    results.push([false, name]);
    console.log(`  FAIL ${name}\n       ${String(e?.message ?? e).split("\n")[0]}`);
  }
}
function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch();
// SMOKE_DEVICE="iPhone 13" or "Pixel 7" emulates that phone (its size, touch, user agent); the default is a plain 390px window.
const device = process.env.SMOKE_DEVICE;
const pw = require(require.resolve("playwright", { paths: [process.cwd() + "/", "/opt/node22/lib/node_modules/", "/usr/local/lib/node_modules/"] }));
if (device && !pw.devices[device]) {
  console.error(`No Playwright device called "${device}".`);
  process.exit(2);
}
const ctx = await browser.newContext({
  ...(device ? pw.devices[device] : { viewport: { width: 390, height: 844 } }),
  acceptDownloads: true,
});
// Past the title screen and the tour offer, on the football site.
await ctx.addInitScript(() => {
  sessionStorage.setItem("sqlsports.gate.v1", "1");
  localStorage.setItem("sqlsports.welcome.v1", JSON.stringify({ seen: true }));
  localStorage.setItem("sqlsports.sport.v1", "nfl");
});
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));

console.log(`Smoke test against ${BASE}`);

await step("home page loads with its one heading", async () => {
  const res = await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  expect(res?.ok(), `status ${res?.status()}`);
  expect((await page.locator("h1").count()) === 1, "expected one h1");
});

await step("question bank shows a page of questions and Show more adds the next", async () => {
  await page.goto(`${BASE}/questions`, { waitUntil: "networkidle" });
  const rows = page.locator("[data-bank-list] > li");
  const first = await rows.count();
  expect(first > 0 && first <= 40, `${first} rows on the first page`);
  const more = page.getByRole("button", { name: /^Show \d+ more/ });
  if (await more.count()) {
    await more.click();
    await page.waitForTimeout(300);
    expect((await rows.count()) > first, "Show more added nothing");
  }
});

const editor = () => page.locator("textarea").first();
const submit = () => page.getByRole("button", { name: /^Submit/ }).first();

await step("a wrong answer isn't accepted", async () => {
  await page.goto(`${BASE}/questions/opening-day`, { waitUntil: "networkidle" });
  await editor().fill("SELECT fantasy_pts FROM week_results WHERE player = 'Lamar Jackson' AND season = 2024 AND week = 2;");
  await submit().click();
  await page.waitForTimeout(2500);
  expect(!/Accepted/.test(await page.locator("main").innerText()), "a wrong answer read Accepted");
});

await step("the right answer is Accepted and recorded", async () => {
  await editor().fill("SELECT fantasy_pts FROM week_results WHERE player = 'Lamar Jackson' AND season = 2024 AND week = 1;");
  await submit().click();
  await page.waitForSelector("text=Accepted", { timeout: 15000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sqlsports.progress.v1") ?? "{}"));
  expect((saved.solvedQuestions ?? []).includes("opening-day"), "the solve isn't in progress");
});

await step("a query that matches nothing says so", async () => {
  await page.goto(`${BASE}/questions/week-one-lineup`, { waitUntil: "networkidle" });
  await editor().fill("SELECT player FROM week_results WHERE season = 1999;");
  await page.getByRole("button", { name: /^Run/ }).first().click();
  await page.waitForSelector("text=No rows came back", { timeout: 15000 });
});

await step("dashboard loads", async () => {
  const res = await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  expect(res?.ok(), `status ${res?.status()}`);
  expect(await page.locator("main").count(), "no main");
});

await step("account page offers sign-in and exports progress", async () => {
  await page.goto(`${BASE}/account`, { waitUntil: "networkidle" });
  expect(await page.getByText(/Sign in/).first().isVisible(), "no sign-in");
  const [dl] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download my progress" }).click(),
  ]);
  const file = JSON.parse(readFileSync(await dl.path(), "utf8"));
  expect(file.data?.["sqlsports.progress.v1"], "the export has no progress");
});

await step("no page threw an uncaught error", async () => {
  expect(errors.length === 0, errors.join(" | "));
});

await browser.close();
const failed = results.filter(([ok]) => !ok).length;
console.log(failed ? `\n${failed} of ${results.length} steps failed.` : `\nAll ${results.length} steps passed.`);
process.exit(failed ? 1 : 0);

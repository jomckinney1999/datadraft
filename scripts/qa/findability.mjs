#!/usr/bin/env node
/**
 * Can each hallway-test task be done from the menus, and in how many clicks?
 * (docs/NAV-HALLWAY-TEST.md, roadmap stage 2.)
 *
 * It walks every task the way a person would, by visible labels only (a menu
 * button, then a link by its name), once at phone size through the drawer
 * and once at laptop size through the header menus, and checks it lands on
 * the right page. It proves a path exists and how short it is. It can't say
 * whether a newcomer would think to take it, which is what the hallway test
 * itself is for.
 *
 *   node scripts/qa/findability.mjs                       # http://localhost:3000
 *   node scripts/qa/findability.mjs https://www.getdatadraft.com
 *
 * Like scripts/smoke.mjs it uses whichever Playwright is installed and never
 * signs in.
 */
import { createRequire } from "node:module";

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

const BASE = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * Each task: where it starts, the clicks (a section menu to open, then a
 * link's visible name), and how to tell it worked. `menu` is a header
 * section; on a phone the drawer stands in for every section menu.
 */
const TASKS = [
  {
    task: "Start the SQL course",
    from: "/dashboard",
    clicks: [{ menu: "Courses" }, { link: "SQL", exact: true }],
    done: (p) => p.url().includes("/learn/track/sql-fundamentals"),
  },
  {
    task: "Find today's question",
    from: "/dashboard",
    clicks: [{ menu: "Questions" }, { link: "Question bank", phoneSection: true }],
    done: async (p) => p.url().endsWith("/questions") && (await p.getByText(/question of the day/i).first().isVisible()),
  },
  {
    task: "Find your progress and trophies",
    from: "/questions",
    clicks: [{ profile: true }, { link: "Progress & trophies", role: "menuitem" }],
    done: (p) => p.url().includes("/achievements"),
  },
  {
    task: "Get help or report a problem",
    from: "/questions",
    clicks: [{ menu: "Resources" }, { link: "Help and feedback" }],
    done: async (p) => p.url().includes("/account") && (await p.getByRole("heading", { name: "Help and feedback" }).isVisible()),
  },
  {
    task: "Practise for an interview",
    from: "/dashboard",
    clicks: [{ menu: "Questions" }, { link: "Mock SQL screens" }],
    done: (p) => p.url().includes("/questions/mock"),
  },
  {
    task: "Switch to baseball",
    from: "/dashboard",
    clicks: [{ button: "Switch sport" }, { link: "Baseball", role: "any" }],
    done: async (p) => (await p.evaluate(() => document.documentElement.dataset.sport)) === "mlb",
  },
  {
    task: "Sign in",
    from: "/dashboard",
    clicks: [{ profile: true }, { link: /^Sign in/, role: "menuitem" }],
    done: async (p) => p.url().includes("/account") && (await p.getByLabel(/email/i).first().isVisible()),
  },
  {
    task: "See what's free and what the Pass adds",
    from: "/dashboard",
    clicks: [{ menu: "Pricing" }, { link: "Free vs Season Pass" }],
    done: (p) => p.url().includes("/pricing"),
  },
];

async function click(page, c, phone) {
  if (c.menu) {
    if (phone) await page.getByRole("button", { name: "Open menu" }).click();
    else await page.locator(`header button[aria-label="${c.menu} menu"]`).click();
    return;
  }
  if (c.profile) {
    await page.locator("header button[aria-label$='Account menu']").first().click();
    return;
  }
  if (c.button) {
    await page.getByRole("button", { name: c.button }).first().click();
    return;
  }
  // A section's front door is its heading in the drawer, not an item under it.
  const role = c.role === "menuitem" ? "menuitem" : c.role === "any" ? null : "link";
  const opts = { name: c.link, exact: c.exact };
  let target = role ? page.getByRole(role, opts) : page.getByText(c.link, { exact: true });
  if (phone && c.phoneSection) target = page.getByRole("link", { name: "Questions", exact: true });
  const visible = target.filter({ visible: true }).first();
  await visible.waitFor({ timeout: 5000 });
  await visible.click();
}

/**
 * Open a menu and wait until it shows something. On a live site the header
 * can still be hydrating after the page reports idle, and a click then opens
 * nothing; a person would just click again, so this does too.
 */
async function openThen(page, c, next, phone) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await click(page, c, phone);
    // Let the drawer or panel finish sliding in: a click while it moves can
    // land on the link above the one meant (seen on the live site, where the
    // drawer's "Questions" heading took a click aimed at Help and feedback).
    await page.waitForTimeout(700);
    try {
      await click(page, next, phone);
      return;
    } catch {
      await page.keyboard.press("Escape").catch(() => {});
      await page.waitForTimeout(500);
    }
  }
  throw new Error(`couldn't open the menu for "${next.link ?? next.button}"`);
}

const browser = await chromium.launch();
let failed = 0;
for (const [label, viewport] of [
  ["phone", { width: 390, height: 844 }],
  ["laptop", { width: 1366, height: 900 }],
]) {
  console.log(`\n${label} (${viewport.width}px)`);
  for (const t of TASKS) {
    const ctx = await browser.newContext({ viewport });
    await ctx.addInitScript(() => {
      sessionStorage.setItem("sqlsports.gate.v1", "1");
      localStorage.setItem("sqlsports.welcome.v1", JSON.stringify({ seen: true }));
      localStorage.setItem("sqlsports.sport.v1", "nfl");
    });
    const page = await ctx.newPage();
    let ok = false;
    let why = "";
    try {
      await page.goto(`${BASE}${t.from}`, { waitUntil: "networkidle" });
      const [first, second] = t.clicks;
      await openThen(page, first, second, label === "phone");
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(500);
      ok = await t.done(page);
      if (!ok) why = `ended on ${page.url().replace(BASE, "")}`;
    } catch (e) {
      why = String(e?.message ?? e).split("\n")[0];
    }
    if (!ok) failed++;
    console.log(`  ${ok ? "ok  " : "FAIL"} ${t.task} · ${t.clicks.length} clicks from ${t.from}${ok ? "" : `\n       ${why}`}`);
    await ctx.close();
  }
}
await browser.close();
console.log(failed ? `\n${failed} task(s) couldn't be done from the menus.` : "\nEvery task can be done from the menus.");
process.exit(failed ? 1 : 0);

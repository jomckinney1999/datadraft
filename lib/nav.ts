/**
 * The site's map. Both headers read it — the in-product AppNav and the
 * landing page's SiteNav — so crossing between them doesn't re-arrange
 * the world.
 *
 * Product sections first (Dashboard · Questions · Courses · Projects),
 * then Resources (orientation / data / account) and Pricing (Season Pass).
 * Each section opens a menu of its own pages.
 *
 * Every href here has to be a real page or a real anchor on one.
 */

export type NavItem = {
  href: string;
  label: string;
  /** One line under the label: what you'd do there. */
  blurb: string;
  /** A small tag, for the things that change every day. */
  badge?: string;
  /** Built on football data only: hidden on the baseball and basketball sites. */
  nflOnly?: boolean;
};

/**
 * A compact link: a course you can jump straight into, shown as a small
 * icon and name rather than a full card, so eleven of them fit.
 */
export type NavChip = {
  href: string;
  label: string;
  /** The course's full name, for the tooltip. Its icon is keyed by href in components/nav-icons.tsx. */
  blurb: string;
};

export type NavGroup = {
  title: string;
  /** Every item is football-only, so the heading goes too on the other sites. */
  nflOnly?: boolean;
  items: NavItem[];
  /** Compact links under the items, with a caption of their own. */
  chips?: { title: string; items: NavChip[] };
};

export type NavSection = {
  href: string;
  label: string;
  groups: NavGroup[];
};

export const NAV: NavSection[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    groups: [
      {
        title: "Your locker",
        items: [
          { href: "/dashboard", label: "Home", blurb: "What's next — today's question and the next lesson" },
          { href: "/achievements", label: "Hall of Fame", blurb: "Trophies you've earned, and the next enshrinement" },
        ],
      },
    ],
  },
  {
    href: "/questions",
    label: "Questions",
    groups: [
      {
        title: "Practice",
        items: [
          { href: "/questions", label: "Question bank", blurb: "Today's question, and the whole bank in SQL, Python, R and Excel", badge: "Daily" },
          { href: "/questions/teasers", label: "SQL Teasers", blurb: "Quick multiple-choice SQL puzzles. No typing", badge: "Free" },
        ],
      },
      {
        title: "Interview prep",
        items: [
          { href: "/sql-interview-questions", label: "Interview patterns", blurb: "Guides to the nine kinds of SQL question interviews ask" },
          { href: "/questions/prep", label: "Analyst path", blurb: "A step-by-step plan to get ready for analyst interviews", badge: "Pass" },
          { href: "/questions/mock", label: "Mock SQL screens", blurb: "A 20- or 45-minute SQL interview on the clock, then a report", badge: "Pass" },
          { href: "/questions/screen", label: "Analyst Screen", blurb: "An online assessment like companies send: SQL plus stats and A/B tests", badge: "Pass" },
        ],
      },
      {
        title: "Play",
        items: [
          { href: "/questions/duel", label: "Stat Duel", blurb: "Pick who had more: five real stat matchups a day", badge: "Daily" },
          { href: "/questions/roll-call", label: "Roll Call", blurb: "Name every player on today's list, then see the SQL behind it", badge: "Daily", nflOnly: true },
          { href: "/draft", label: "Draft Room", blurb: "Draft a fantasy team with SQL, then play the real season", nflOnly: true },
          { href: "/learn/rapid", label: "Rapid Fire", blurb: "Timed multiple choice: 12 seconds a question" },
          { href: "/learn/arcade", label: "Arcade", blurb: "Quick games that test SQL ideas: spot the pattern, call the mistake" },
        ],
      },
    ],
  },
  {
    href: "/learn",
    label: "Courses",
    groups: [
      {
        title: "Learn",
        items: [
          { href: "/learn", label: "All courses", blurb: "SQL, Python, Excel, R and more, one short lesson at a time" },
          { href: "/learn#paths", label: "Paths", blurb: "Analyst or engineer. Finished lessons stay finished if you switch." },
        ],
        chips: {
          title: "Pick a language",
          items: [
            { href: "/learn/track/sql-fundamentals", label: "SQL", blurb: "SQL Fundamentals" },
            { href: "/learn/track/sql-advanced", label: "Advanced SQL", blurb: "Advanced SQL" },
            { href: "/learn/track/python", label: "Python", blurb: "Python & pandas" },
            { href: "/learn/track/r", label: "R", blurb: "R & the Tidyverse" },
            { href: "/learn/track/excel", label: "Excel", blurb: "Excel for Analysts" },
            { href: "/learn/track/stats", label: "Statistics", blurb: "Statistics That Hold Up" },
            { href: "/learn/track/viz", label: "Visualization", blurb: "Chart choice, honest axes, bars, lines and scatters" },
            { href: "/learn/track/tableau", label: "Tableau", blurb: "Tableau for Data Visualization" },
            { href: "/learn/track/powerbi", label: "Power BI", blurb: "Power BI & DAX" },
            { href: "/learn/track/git", label: "Git", blurb: "Git & GitHub" },
            { href: "/learn/track/ai", label: "AI", blurb: "LLMs & AI for Analysts" },
          ],
        },
      },
      {
        title: "Sandboxes",
        items: [
          { href: "/field", label: "Practice Field", blurb: "Free-play SQL on this season's real stats", badge: "Free", nflOnly: true },
          { href: "/excel", label: "Spreadsheet", blurb: "Real formulas on a real workbook", badge: "Free" },
          { href: "/viz", label: "Viz Builder", blurb: "A Tableau-style chart builder. Not Tableau itself", badge: "Free" },
          { href: "/dax", label: "DAX Lab", blurb: "Practice DAX measures in our own evaluator. Not Power BI itself", badge: "Free" },
        ],
      },
    ],
  },
  {
    href: "/projects",
    label: "Projects",
    groups: [
      {
        title: "Builds",
        nflOnly: true,
        items: [
          { href: "/projects/my-league-scorecard", label: "Your League Scorecard", blurb: "Chart your own fantasy league", badge: "Free", nflOnly: true },
          { href: "/projects/adp-vs-outcome", label: "ADP vs Outcome", blurb: "Grade steals and busts on the 2024 draft board", nflOnly: true },
          { href: "/projects/nflverse-dbt-warehouse", label: "Build the Warehouse", blurb: "Build a real data warehouse (dbt) from NFL stats", nflOnly: true },
          { href: "/projects/nfl-redshift", label: "The NFL warehouse", blurb: "COPY, distribution, sort keys, and a budget. The cluster is off.", nflOnly: true },
          { href: "/projects/fantasy-points-model", label: "Prediction Model", blurb: "Predict fantasy points with Python, then test it", nflOnly: true },
        ],
      },
      {
        title: "Cases",
        items: [
          { href: "/projects#cases", label: "Data cases", blurb: "30-minute business problems on data you've never seen" },
          { href: "/projects/challenge", label: "Data Challenge", blurb: "A take-home project: clean messy data and make a call", badge: "Pass" },
        ],
      },
    ],
  },
  {
    href: "/resources",
    label: "Resources",
    groups: [
      {
        title: "Find your way",
        items: [
          { href: "/resources", label: "Resource hub", blurb: "Start here, the data, your account — the map of the site" },
          { href: "/welcome", label: "Start here", blurb: "A full map of Questions, Courses, Projects and Play" },
          { href: "/data", label: "The data", blurb: "Where every row comes from, with free downloads" },
        ],
      },
      {
        title: "Help and account",
        items: [
          { href: "/account#help", label: "Help and feedback", blurb: "Stuck, or found something broken? Tell us, and we'll see the page you were on" },
          { href: "/account", label: "Account", blurb: "Sign in to keep your progress on every device" },
        ],
      },
    ],
  },
  {
    href: "/pricing",
    label: "Pricing",
    groups: [
      {
        title: "Season Pass",
        items: [
          { href: "/pricing", label: "Season Pass", blurb: "Every question, Query Doctor, mocks and every course", badge: "Pass" },
          { href: "/pricing#compare", label: "Free vs Season Pass", blurb: "What's free, and what the Pass adds. Everything is free during the beta" },
        ],
      },
    ],
  },
];

const pathOf = (href: string) => href.split("#")[0];

/**
 * The section a page belongs to. A page listed in a menu belongs to that
 * menu's section even when its URL lives elsewhere (Rapid Fire is under
 * /learn but is a game, so it lights up Questions); otherwise the longest
 * matching section prefix wins.
 */
export function currentSection(pathname: string): string | null {
  for (const s of NAV) {
    if (s.groups.some((g) => g.items.some((i) => pathOf(i.href) === pathname && pathOf(i.href) !== s.href))) return s.href;
  }
  // A page under a menu item's own path (the pattern guides under
  // /sql-interview-questions) belongs to that item's section, unless the
  // item is a section's front door, which the prefix match below handles.
  const roots = new Set(NAV.map((s) => s.href));
  for (const s of NAV) {
    if (s.groups.some((g) => g.items.some((i) => !roots.has(pathOf(i.href)) && pathname.startsWith(`${pathOf(i.href)}/`)))) return s.href;
  }
  const hit = NAV.filter((s) => pathname === s.href || pathname.startsWith(`${s.href}/`)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
  return hit?.href ?? null;
}

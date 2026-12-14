/**
 * The Content Security Policy, in REPORT-ONLY mode (2026-12-14). It blocks
 * nothing: a browser that would have refused something posts a report to
 * /api/csp-report, which writes a `[csp]` line to the Vercel logs. Read those
 * for a week of real visits, add whatever's missing, then switch the header
 * to `Content-Security-Policy` to enforce it.
 *
 * Every outside host is here for a reason:
 * - accounts.google.com: Google sign-in's script, styles and iframe.
 * - cdn.jsdelivr.net: Pyodide and its packages (Python questions).
 * - webr.r-wasm.org / repo.r-wasm.org: WebR and its R packages.
 * - static.www.nfl.com / a.espncdn.com: headshots and team crests.
 * - *.googleusercontent.com / avatars.githubusercontent.com: a member's
 *   Google or GitHub picture.
 * - the Supabase project: sign-in and progress sync (https and its socket).
 * - api.sleeper.app: the League Scorecard loads a league from the visitor's tab.
 * - vercel.live: Vercel's toolbar on preview deploys.
 * 'unsafe-inline' scripts are the first-paint scripts (sport, look, title
 * gate) and Next's own; 'wasm-unsafe-eval' is sql.js, Pyodide and WebR.
 */
const SUPABASE = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin;
  } catch {
    return "";
  }
})();
const SUPABASE_WS = SUPABASE.replace(/^https:/, "wss:");

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://accounts.google.com https://cdn.jsdelivr.net https://webr.r-wasm.org https://vercel.live",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https://static.www.nfl.com https://a.espncdn.com https://*.googleusercontent.com https://avatars.githubusercontent.com https://vercel.live https://vercel.com",
  "font-src 'self' data: https://vercel.live",
  `connect-src 'self' ${SUPABASE} ${SUPABASE_WS} https://accounts.google.com https://api.sleeper.app https://cdn.jsdelivr.net https://webr.r-wasm.org https://repo.r-wasm.org https://vercel.live wss://ws-us3.pusher.com`,
  "worker-src 'self' blob: https://webr.r-wasm.org",
  "frame-src https://accounts.google.com https://vercel.live",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // report-uri only, on purpose: with report-to beside it Chromium ignored
  // report-uri, and in testing its Reporting API sent nothing at all.
  "report-uri /api/csp-report",
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Routes that moved when the site narrowed to questions / courses /
  // projects. Anyone holding a link from before — a bookmark, a shared URL,
  // a search result — lands on the thing that replaced it instead of a 404.
  async redirects() {
    return [
      { source: "/interview", destination: "/projects", permanent: true },
      {
        source: "/interview/:caseId",
        destination: "/projects/case/:caseId",
        permanent: true,
      },
      {
        source: "/learn/project/:projectId",
        destination: "/projects/:projectId",
        permanent: true,
      },
      // The career surfaces are gone entirely, so these land on the nearest
      // thing that still exists rather than pretending they moved.
      // /resources is a real hub again (orientation / data / account) — not
      // the retired career kit.
      { source: "/learn/path", destination: "/learn", permanent: false },
      { source: "/learn/path/:roleId", destination: "/learn", permanent: false },
      { source: "/learn/start", destination: "/learn", permanent: false },
      { source: "/learn/studio", destination: "/learn", permanent: false },
      {
        source: "/learn/studio/:courseId",
        destination: "/learn",
        permanent: false,
      },
      { source: "/learn/draft", destination: "/learn", permanent: false },
      // "Courses" is what the nav calls it; /learn is where it has always
      // lived. Support the obvious URL rather than rewriting every link.
      { source: "/courses", destination: "/learn", permanent: false },
    ];
  },
  // Baseline security headers (2026-12-14 audit), and the CSP above in
  // report-only mode.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Nobody frames the site; a page framed elsewhere is clickjacking.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // The profile picture is a file pick, never the camera.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Content-Security-Policy-Report-Only", value: CSP },
        ],
      },
    ];
  },
};

export default nextConfig;

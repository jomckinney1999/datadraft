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
  // Baseline security headers (2026-12-14 audit). No CSP yet: Pyodide, WebR,
  // Google sign-in and the inline first-paint scripts need a careful
  // allowlist, and a wrong one breaks the site silently.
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
        ],
      },
    ];
  },
};

export default nextConfig;

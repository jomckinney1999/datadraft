import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { LIVE_SPORTS } from "@/lib/sport";
import { SITE_CARD, SITE_DESCRIPTION, SITE_OPEN_GRAPH, SITE_TITLE } from "@/lib/site-meta";
import SiteAnalytics from "@/components/site-analytics";
import ErrorReporter from "@/components/error-reporter";
import CoachEyes from "@/components/coach-eyes";
import RouteTransition from "@/components/route-transition";
import RouteProgress from "@/components/route-progress";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  // "./" resolves against each route's own path (Next resolves a relative
  // canonical with the pathname), so every page gets its own canonical URL
  // without repeating it, query strings dropped. A page that sets its own
  // `alternates` (the pattern guides) overrides this. Same for og:url, which
  // pointed every page at the home page: a shared question link told
  // Facebook and LinkedIn it was the home page.
  alternates: { canonical: "./" },
  // The home page sets its own "/": on the root route Next resolves "./"
  // to /index, which told link previews and search the home page lived there.
  openGraph: {
    ...SITE_OPEN_GRAPH,
    url: "./",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SITE_CARD.url],
  },
};

export const viewport: Viewport = {
  themeColor: "#131F24",
};

/**
 * The chosen sport (components/sport-picker.tsx), on <html> before first
 * paint, so every page's per-sport content and the picker are right in the
 * server's HTML. Read from the same key as lib/sport.ts (SPORT_KEY), and a
 * sport that's locked (not in LIVE_SPORTS) counts as no choice. The
 * minimal look (lib/look.ts, LOOK_KEY) rides along for the same reason.
 */
const SPORT_SCRIPT = `
(function(){try{
var s=localStorage.getItem("sqlsports.sport.v1");
var d=document.documentElement;d.setAttribute("data-sport-ready","");
if(${JSON.stringify(LIVE_SPORTS)}.indexOf(s)>-1)d.setAttribute("data-sport",s);
if(localStorage.getItem("sqlsports.look.v1")==="minimal")d.setAttribute("data-look","minimal");
}catch(e){}})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${inter.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPORT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased bg-stadium">
        {children}
        <SiteAnalytics />
        <ErrorReporter />
        <CoachEyes />
        <RouteTransition />
        <RouteProgress />
      </body>
    </html>
  );
}

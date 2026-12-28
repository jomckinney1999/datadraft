import { LIVE_LEAGUES } from "@/lib/sport";

/**
 * The site's own title, description and link preview, in one place: the
 * root layout uses them for every page, and a page that sets its own
 * `openGraph` (which replaces the layout's whole) spreads SITE_OPEN_GRAPH so
 * it keeps the picture.
 *
 * The preview is a picture, not words on a gradient (2026-12-15, the
 * owner's ask: an iMessage link should show "a more visual thumbnail").
 * It's drawn by app/brand/og from the site's own art and shot to a static
 * JPEG, so a link preview is one fast file. Re-shoot it when the look
 * changes; the per-question and per-game cards stay on /api/og/*.
 */
export const SITE_TITLE = `DataDraft — SQL practice on real ${LIVE_LEAGUES} data`;
export const SITE_DESCRIPTION = `You already love sports. Put it to work: practice SQL, Python and Excel on real ${LIVE_LEAGUES} stats, chart your own league, and take the skills to work.`;

export const SITE_CARD = {
  url: "/brand/og-card.jpg",
  width: 1200,
  height: 630,
  alt: "DataDraft: You already love sports. Put it to work. Coach Query, a panda in a green varsity jacket, cheering on a lit field.",
};

export const SITE_OPEN_GRAPH = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  siteName: "DataDraft",
  type: "website" as const,
  images: [SITE_CARD],
};

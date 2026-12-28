import type { Metadata } from "next";
import FieldBackdrop from "@/components/field-backdrop";
import Coach from "@/components/coach";
import { Football } from "@/components/art-kit";
import { Baseball, Basketball } from "@/components/ball-props";
import { LIVE_LEAGUES } from "@/lib/sport";

/**
 * The site's link preview (og:image), drawn from the site's own parts and
 * shot once into public/brand/og-card.jpg. Not linked from anywhere, like
 * /brand/cover. Shoot it at 1200×630:
 *
 *   chrome --headless=new --hide-scrollbars --window-size=1200,630
 *     --virtual-time-budget=9000 --screenshot=og.png http://localhost:3000/brand/og
 *
 * then save it as a JPEG under ~250 KB.
 *
 * A preview is mostly seen small (an iMessage bubble is ~300 px wide), so it
 * is one big picture (Coach on the lit field, a ball from each sport) and
 * one big line, with nothing that needs reading at that size. No numbers, no
 * team marks, no faces: a stale count or someone else's logo is the wrong
 * first impression, and the card is re-shot rarely.
 */
export const metadata: Metadata = {
  title: "DataDraft link preview",
  robots: { index: false, follow: false },
};

export default function OgCard() {
  return (
    <main className="field-stage relative h-[630px] w-[1200px] overflow-hidden [&_.ball-x]:hidden [&_.field-plays]:!hidden">
      <FieldBackdrop />
      <div aria-hidden className="field-layer dot-field" />

      <div className="relative flex h-full items-center pl-[72px]">
        <div className="w-[600px] shrink-0">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- a static brand SVG on an unlinked page */}
            <img src="/brand/datadraft-avatar.svg" alt="" className="h-[72px] w-[72px] rounded-full shadow-lg" />
            <p className="font-display text-[52px] font-bold tracking-tight text-pop">
              Data<span className="title-glow-turf text-turf">Draft</span>
            </p>
          </div>
          <p className="mt-9 font-display text-[44px] font-bold leading-[1.05] text-ink">You already love sports.</p>
          <p className="title-glow-turf mt-1 whitespace-nowrap font-display text-[92px] font-bold leading-[1] tracking-tight text-turf">
            Put it to work.
          </p>
          <p className="mt-8 font-mono text-[17px] font-bold uppercase tracking-[0.16em] text-gold">
            SQL · Python · Excel · R
          </p>
          <p className="mt-2 text-[26px] text-ink-soft">Daily questions on real {LIVE_LEAGUES} data</p>
        </div>

        <div className="relative h-full flex-1">
          {/* Light behind him, the way the art kit lights every object. */}
          <div aria-hidden className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-turf/20 blur-3xl" />
          <div
            aria-hidden
            className="rays-gold absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 [mask-image:radial-gradient(circle,black_30%,transparent_70%)]"
          />
          <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2">
            <Coach mood="cheer" size={430} animated={false} />
          </div>
          {/* A ball from each sport, thrown around him. */}
          <svg aria-hidden viewBox="0 0 528 630" className="absolute inset-0 h-full w-full">
            <Football x={92} y={150} rx={44} rot={-28} />
            <Baseball x={448} y={128} r={34} />
            <Basketball x={452} y={488} r={42} />
          </svg>
        </div>
      </div>
    </main>
  );
}

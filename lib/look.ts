/**
 * The site's look (2026-12-05, the owner's ask: "a stylistic option that's
 * minimalistic too so people really can see the leetcode style they know and
 * love"). Two looks over the same pages:
 *
 * - "arcade" (the default): the art, Coach, faces, glows, stingers and
 *   transitions.
 * - "minimal": a plain problem list and a plain workspace, LeetCode-shaped.
 *   No drawings, no mascot, no motion, flat panels, system type.
 *
 * Remembered per browser and put on <html data-look> by the inline script in
 * app/layout.tsx before first paint, so the choice never flashes. The look is
 * CSS on that attribute (globals.css, "Minimal look"); components only tag
 * what's decoration (`data-deco`) and read `isMinimal()` where something is
 * behaviour rather than style (the route curtain).
 */

export type Look = "arcade" | "minimal";

export const LOOK_KEY = "sqlsports.look.v1";

export function readLook(): Look {
  try {
    return localStorage.getItem(LOOK_KEY) === "minimal" ? "minimal" : "arcade";
  } catch {
    return "arcade";
  }
}

export function saveLook(look: Look) {
  try {
    if (look === "minimal") localStorage.setItem(LOOK_KEY, "minimal");
    else localStorage.removeItem(LOOK_KEY);
  } catch {
    /* private mode: the look still applies for this page */
  }
  if (look === "minimal") document.documentElement.setAttribute("data-look", "minimal");
  else document.documentElement.removeAttribute("data-look");
  window.dispatchEvent(new CustomEvent<Look>("datadraft:look", { detail: look }));
}

/** True when the minimal look is on (read from <html>, set before paint). */
export function isMinimal(): boolean {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-look") === "minimal";
}

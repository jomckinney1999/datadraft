/**
 * An image that fails before React hydrates fires its `error` event before
 * `onError` is attached, so the fallback never runs and the browser's broken
 * image icon stays on screen (seen on 2026-12-14 with the NFL headshot CDN
 * unreachable). Pass the result as the `<img>`'s `ref`: once it's attached it
 * checks whether the image already failed. `complete` with no natural width is
 * a finished, broken load; a lazy image that hasn't started yet reads
 * `complete: false`, so it's left alone for `onError` to catch later.
 */
export function failedBeforeHydration(onFail: () => void) {
  return (img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth === 0 && img.getAttribute("src")) onFail();
  };
}

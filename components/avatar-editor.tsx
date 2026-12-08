"use client";

/**
 * Change your profile picture (lib/avatar.ts), the way most sites do it:
 * upload a photo and crop it to a circle, use the picture Google or GitHub
 * shared, use your team's crest, or your initials on a turf, ice or gold
 * disc. One dialog, a big preview and the nav-sized one beside it, Save.
 *
 * The photo never leaves the page at full size: it's drawn into a 256px
 * canvas at the crop you chose and kept as a WebP (JPEG where the browser
 * can't write WebP) data URL. HEIC and other formats the browser can't open
 * get a plain sentence, not a broken image.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AvatarFace } from "@/components/player-mark";
import {
  AVATAR_COLORS,
  AVATAR_PX,
  MAX_PHOTO_CHARS,
  colorFor,
  initialsOf,
  isProviderUrl,
  loadAvatar,
  makeChoice,
  resolveAvatar,
  saveAvatar,
  type AvatarChoice,
  type AvatarKind,
} from "@/lib/avatar";
import { hasSessionCookie } from "@/lib/session-hint";
import { nflTeam, type NflTeamAbbr } from "@/lib/nfl-team-avatars";
import type { KitAccent } from "@/lib/progress";

const VIEW = 240;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

const SWATCH: Record<KitAccent, string> = {
  turf: "avatar-disc avatar-disc-turf",
  ice: "avatar-disc avatar-disc-ice",
  gold: "avatar-disc avatar-disc-gold",
};
const COLOR_NAME: Record<KitAccent, string> = { turf: "Turf green", ice: "Ice blue", gold: "Gold" };

type Provider = { url: string; name: "Google" | "GitHub" };

export default function AvatarEditor({
  open,
  onClose,
  username,
  favoriteTeam,
  onChooseTeam,
}: {
  open: boolean;
  onClose: () => void;
  username: string | null;
  favoriteTeam: NflTeamAbbr | null;
  onChooseTeam?: () => void;
}) {
  const [draft, setDraft] = useState<AvatarChoice | null>(null);
  const [provider, setProvider] = useState<Provider | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const team = nflTeam(favoriteTeam);

  // Start from what's saved (or what you'd see with nothing saved).
  useEffect(() => {
    if (!open) return;
    setError(null);
    setCropSrc(null);
    const saved = loadAvatar();
    setDraft(
      saved ??
        makeChoice(null, {
          kind: team ? "team" : "initials",
          color: colorFor(username),
        }),
    );
  }, [open, team, username]);

  // The picture Google or GitHub shared, if you signed in with one.
  useEffect(() => {
    if (!open || provider || !hasSessionCookie()) return;
    let live = true;
    import("@/lib/supabase/client")
      .then(async ({ createClient, supabaseConfigured }) => {
        if (!supabaseConfigured()) return;
        const { data } = await createClient().auth.getUser();
        const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
        const url = [meta.avatar_url, meta.picture].find(isProviderUrl);
        if (!live || !url) return;
        const name = /githubusercontent/.test(url) ? "GitHub" : "Google";
        setProvider({ url, name });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open, provider]);

  // Escape closes (or leaves the crop), focus goes into the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (cropSrc) setCropSrc(null);
      else onClose();
    };
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus());
    return () => document.removeEventListener("keydown", onKey);
  }, [open, cropSrc, onClose]);

  useEffect(() => {
    return () => {
      if (cropSrc) URL.revokeObjectURL(cropSrc);
    };
  }, [cropSrc]);

  if (!open || !draft) return null;

  const pick = (kind: AvatarKind, patch: Partial<AvatarChoice> = {}) =>
    setDraft((d) => makeChoice(d, { kind, ...patch }));

  function onFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file isn't a picture. Try a JPG, PNG or WebP.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("That picture is over 15 MB. Try a smaller one.");
      return;
    }
    setCropSrc(URL.createObjectURL(file));
  }

  function save() {
    if (!draft) return;
    saveAvatar({ ...draft, updatedAt: new Date().toISOString() });
    onClose();
  }

  function removePhoto() {
    setDraft((d) => makeChoice(d, { kind: d?.kind === "photo" ? (team ? "team" : "initials") : d!.kind, photo: null }));
  }

  const who = { username, favoriteTeam };
  const preview = resolveAvatar(draft, who);
  const initials = initialsOf(username);

  const option = (kind: AvatarKind, label: string, detail: string, face: React.ReactNode, disabled = false) => {
    const on = draft.kind === kind;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        disabled={disabled}
        onClick={() => pick(kind)}
        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          on ? "border-turf bg-turf/10" : "border-panel-border bg-night/40 hover:border-ice/50"
        }`}
      >
        {face}
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-bold text-ink">{label}</span>
          <span className="block text-xs text-ink-muted">{detail}</span>
        </span>
        <span
          aria-hidden
          className={`h-4 w-4 shrink-0 rounded-full border-2 ${on ? "border-turf bg-turf" : "border-panel-border"}`}
        />
      </button>
    );
  };

  // Portalled to <body>: a card with a filter or transform would otherwise trap a fixed overlay.
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-night/80 p-0 sm:items-center sm:p-4" onClick={(e) => e.target === e.currentTarget && (cropSrc ? setCropSrc(null) : onClose())}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-editor-title"
        className="surface max-h-[92svh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-panel-border bg-panel p-5 sm:rounded-2xl"
      >
        {cropSrc ? (
          <Cropper
            src={cropSrc}
            onCancel={() => setCropSrc(null)}
            onError={(msg) => {
              setCropSrc(null);
              setError(msg);
            }}
            onDone={(photo) => {
              setCropSrc(null);
              pick("photo", { photo });
            }}
          />
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <h2 id="avatar-editor-title" className="font-display text-lg font-bold text-ink">
                Profile picture
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 -mt-1 rounded-lg p-1.5 text-ink-muted hover:bg-panel-hover hover:text-ink"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                  <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="mt-4 flex items-end justify-center gap-4">
              <AvatarFace avatar={preview} size={112} label="Preview" />
              <AvatarFace avatar={preview} size={32} label="Preview at header size" />
            </div>

            {error && (
              <p role="alert" className="mt-4 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-sm text-gold">
                {error}
              </p>
            )}

            <div role="radiogroup" aria-label="Kind of picture" className="mt-5 space-y-2">
              {draft.photo ? (
                option(
                  "photo",
                  "Your photo",
                  "The one you uploaded",
                  <AvatarFace avatar={{ kind: "photo", src: draft.photo }} size={40} label="" />,
                )
              ) : null}
              {provider &&
                option(
                  "provider",
                  `Your ${provider.name} picture`,
                  `The picture ${provider.name} shares at sign-in`,
                  <AvatarFace avatar={{ kind: "provider", src: provider.url }} size={40} label="" />,
                )}
              {option(
                "team",
                team ? `${team.name} logo` : "Team logo",
                team ? "Your team's crest" : "Draft a team first",
                <AvatarFace
                  avatar={team ? { kind: "team", abbr: team.abbr } : { kind: "placeholder", color: "ice" }}
                  size={40}
                  label=""
                />,
                !team,
              )}
              {option(
                "initials",
                initials ? "Initials" : "Plain",
                initials ? `${initials} on a colour` : "Set a callsign to show your initials",
                <AvatarFace
                  avatar={initials ? { kind: "initials", text: initials, color: draft.color } : { kind: "placeholder", color: draft.color }}
                  size={40}
                  label=""
                />,
              )}
            </div>

            {draft.kind === "initials" && (
              <div className="mt-3 flex items-center gap-2" role="radiogroup" aria-label="Colour">
                <span className="mr-1 text-xs text-ink-muted">Colour</span>
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={draft.color === c}
                    aria-label={COLOR_NAME[c]}
                    onClick={() => pick("initials", { color: c })}
                    className={`h-8 w-8 rounded-full border-2 ${SWATCH[c]} ${
                      draft.color === c ? "border-ink ring-2 ring-ink/30" : "border-night/60"
                    }`}
                  />
                ))}
              </div>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-autofocus
                onClick={() => fileRef.current?.click()}
                className="rounded-lg border border-ice/50 bg-ice/10 px-4 py-2 text-sm font-semibold text-ice hover:bg-ice/20"
              >
                {draft.photo ? "Upload a different photo" : "Upload a photo"}
              </button>
              {draft.photo && (
                <button type="button" onClick={removePhoto} className="px-2 py-2 text-sm text-ink-muted hover:text-ink">
                  Remove photo
                </button>
              )}
              {!team && onChooseTeam && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onChooseTeam();
                  }}
                  className="px-2 py-2 text-sm text-ink-muted hover:text-ink"
                >
                  Draft a team
                </button>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              JPG, PNG or WebP. It&apos;s cropped to a circle and saved small, in this browser and on your account
              if you&apos;re signed in. Nobody else sees it.
            </p>

            <div className="mt-5 flex justify-end gap-2 border-t border-panel-border pt-4">
              <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-ink-muted hover:text-ink">
                Cancel
              </button>
              <button type="button" onClick={save} className="btn-turf rounded-lg px-5 py-2 text-sm font-bold text-night">
                Save
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Drag to move, slide (or scroll, or +/-) to zoom; the circle is what's kept. */
function Cropper({
  src,
  onCancel,
  onDone,
  onError,
}: {
  src: string;
  onCancel: () => void;
  onDone: (photo: string) => void;
  onError: (message: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () =>
      onError("Your browser couldn't open that picture. iPhone HEIC photos often can't be opened here: try a JPG or PNG.");
    img.src = src;
  }, [src, onError]);

  const base = natural ? Math.max(VIEW / natural.w, VIEW / natural.h) : 1;
  const sizeAt = (z: number) => ({
    w: natural ? natural.w * base * z : VIEW,
    h: natural ? natural.h * base * z : VIEW,
  });
  const { w, h } = sizeAt(zoom);

  // Keep the picture covering the square the circle sits in.
  const clampAt = useCallback(
    (z: number, p: { x: number; y: number }) => {
      const s = { w: natural ? natural.w * base * z : VIEW, h: natural ? natural.h * base * z : VIEW };
      return { x: Math.min(0, Math.max(VIEW - s.w, p.x)), y: Math.min(0, Math.max(VIEW - s.h, p.y)) };
    },
    [natural, base],
  );
  const clamp = (p: { x: number; y: number }) => clampAt(zoom, p);

  // Centred when it loads.
  useEffect(() => {
    if (!natural) return;
    setZoom(1);
    setPos({ x: (VIEW - natural.w * base) / 2, y: (VIEW - natural.h * base) / 2 });
  }, [natural, base]);

  // Zoom about the centre of the circle.
  function zoomTo(next: number) {
    const z = Math.min(4, Math.max(1, next));
    const ratio = z / zoom;
    setPos((p) => clampAt(z, { x: VIEW / 2 - (VIEW / 2 - p.x) * ratio, y: VIEW / 2 - (VIEW / 2 - p.y) * ratio }));
    setZoom(z);
  }

  function done() {
    const img = imgRef.current;
    if (!img) return;
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_PX;
    canvas.height = AVATAR_PX;
    const ctx = canvas.getContext("2d");
    if (!ctx) return onError("Couldn't crop that picture here.");
    const k = AVATAR_PX / VIEW;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, pos.x * k, pos.y * k, w * k, h * k);
    let url = canvas.toDataURL("image/webp", 0.85);
    if (!url.startsWith("data:image/webp")) url = canvas.toDataURL("image/jpeg", 0.88);
    for (let q = 0.75; url.length > MAX_PHOTO_CHARS && q >= 0.4; q -= 0.15) url = canvas.toDataURL("image/jpeg", q);
    if (url.length > MAX_PHOTO_CHARS) return onError("That picture is too detailed to save small. Try another.");
    onDone(url);
  }

  const nudge = (dx: number, dy: number) => setPos((p) => clampAt(zoom, { x: p.x + dx, y: p.y + dy }));

  return (
    <>
      <h2 id="avatar-editor-title" className="font-display text-lg font-bold text-ink">
        Crop your photo
      </h2>
      <p className="mt-1 text-sm text-ink-muted">Drag to move it. Use the slider to zoom.</p>
      <div
        tabIndex={0}
        data-autofocus
        aria-label="Photo crop. Arrow keys move it, plus and minus zoom."
        className="relative mx-auto mt-4 touch-none overflow-hidden rounded-xl bg-night outline-none focus-visible:ring-2 focus-visible:ring-ice"
        style={{ width: VIEW, height: VIEW, cursor: drag.current ? "grabbing" : "grab" }}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          setPos(clamp({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onWheel={(e) => zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 20 : 6;
          if (e.key === "ArrowLeft") nudge(step, 0);
          else if (e.key === "ArrowRight") nudge(-step, 0);
          else if (e.key === "ArrowUp") nudge(0, step);
          else if (e.key === "ArrowDown") nudge(0, -step);
          else if (e.key === "+" || e.key === "=") zoomTo(zoom * 1.1);
          else if (e.key === "-") zoomTo(zoom / 1.1);
          else if (e.key === "Enter") done();
          else return;
          e.preventDefault();
        }}
      >
        {natural && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
            style={{ width: w, height: h, transform: `translate(${pos.x}px, ${pos.y}px)` }}
          />
        )}
        <span aria-hidden className="avatar-crop-ring pointer-events-none absolute inset-0 rounded-xl" />
      </div>
      <label className="mx-auto mt-4 flex max-w-[15rem] items-center gap-3 text-xs text-ink-muted">
        <span aria-hidden>−</span>
        <input
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={zoom}
          onChange={(e) => zoomTo(Number(e.target.value))}
          aria-label="Zoom"
          className="flex-1 accent-turf"
        />
        <span aria-hidden>+</span>
      </label>
      <div className="mt-5 flex justify-end gap-2 border-t border-panel-border pt-4">
        <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm text-ink-muted hover:text-ink">
          Back
        </button>
        <button
          type="button"
          onClick={done}
          disabled={!natural}
          className="btn-turf rounded-lg px-5 py-2 text-sm font-bold text-night disabled:opacity-50"
        >
          Use this photo
        </button>
      </div>
    </>
  );
}

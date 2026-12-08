"use client";

/**
 * "Download my progress": everything this browser keeps for DataDraft (the
 * `sqlsports.*` keys: progress, the solve calendar, drafts, accepted answers,
 * saved questions, game history) as one JSON file. It's built here and saved
 * by the browser; nothing is sent anywhere. Roadmap section 4, "No data
 * export" (2026-12-08). Test players' snapshots are left out: they're a
 * testing tool, not the learner's record.
 */
export default function ExportProgress({ className = "" }: { className?: string }) {
  function download() {
    const data: Record<string, unknown> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith("sqlsports.") || key.startsWith("sqlsports.testplayer")) continue;
        const raw = localStorage.getItem(key);
        try {
          data[key] = raw === null ? null : JSON.parse(raw);
        } catch {
          data[key] = raw;
        }
      }
    } catch {
      /* storage blocked: the file says so by being empty */
    }
    const day = new Date().toISOString().slice(0, 10);
    const file = new Blob([JSON.stringify({ site: "DataDraft", exported: new Date().toISOString(), data }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = `datadraft-progress-${day}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <button
      type="button"
      onClick={download}
      className={`rounded-lg border border-panel-border px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted transition-colors hover:border-ice/50 hover:text-ice ${className}`}
    >
      Download my progress
    </button>
  );
}

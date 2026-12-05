/**
 * The baseball and basketball databases, fetched only by a question that uses
 * them, like the play-by-play. Built by scripts/build-mlb-dataset.mjs and
 * scripts/build-nba-dataset.mjs; seeded with the same multi-table seeder as
 * Benchwarmer (lib/app-dataset.ts), which also holds their indexes.
 *
 *   mlb-2025.json  ~7.6 MB as JSON, ~1.1 MB on the wire
 *   nba-2026.json  ~3.1 MB as JSON, ~0.7 MB on the wire
 */

import type { Database } from "sql.js";
import { seedTables, type TablesFile } from "@/lib/app-dataset";

export const MLB_URL = "/practice/mlb-2025.json";
export const NBA_URL = "/practice/nba-2026.json";

async function load(db: Database, url: string, name: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  seedTables(db, (await res.json()) as TablesFile);
}

export const loadMlb = (db: Database) => load(db, MLB_URL, "mlb");
export const loadNba = (db: Database) => load(db, NBA_URL, "nba");

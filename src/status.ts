import { readdirSync } from 'node:fs';
import type { RigConfig } from './config.js';
import { readNight } from './digest/reader.js';
import type { RunStatus } from './digest/types.js';
import { lastBeat, type Beat } from './heartbeat.js';

export type NightCounts = { night: string; ok: number; retry: number; fail: number };

export type Status = {
  adapter: string;
  installed: string;
  lastBeat: Beat | null;
  nights: string[];
  nightCounts: NightCounts[];
};

// Nights on disk = runs/<YYYY-MM-DD>.jsonl, newest first.
export function nightsOnDisk(runsDir: string): string[] {
  try {
    return readdirSync(runsDir)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f))
      .map((f) => f.slice(0, 10))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

// ok/retry/fail counts per night, from the latest status of every job (not every run), so a
// job that retried then succeeded counts once, as ok.
function countNight(runsDir: string, night: string): NightCounts {
  const counts: Record<RunStatus, number> = { ok: 0, retry: 0, fail: 0 };
  const result = readNight(runsDir, night);
  for (const row of result?.rows ?? []) counts[row.lastStatus] += 1;
  return { night, ...counts };
}

export function readStatus(config: RigConfig): Status {
  const nights = nightsOnDisk(config.runsDir);
  return {
    adapter: config.adapter,
    installed: config.installed,
    lastBeat: lastBeat(),
    nights,
    nightCounts: nights.map((night) => countNight(config.runsDir, night)),
  };
}

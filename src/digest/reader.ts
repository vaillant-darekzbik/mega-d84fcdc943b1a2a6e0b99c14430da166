import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DigestResult, DigestRow, RunLine } from './types.js';

// Reads runs/<night>.jsonl into one row per job (plan.md § 1). A line that doesn't parse is
// counted in badLines, never thrown — the night still renders. Returns null when the night
// has no file at all (section 2a turns that into a 404).
export function readNight(runsDir: string, night: string): DigestResult | null {
  const path = join(runsDir, `${night}.jsonl`);
  if (!existsSync(path)) return null;

  const text = readFileSync(path, 'utf8');
  const lines = text.split('\n').filter((line) => line.trim().length > 0);

  const byJob = new Map<string, DigestRow>();
  let badLines = 0;

  for (const line of lines) {
    let parsed: RunLine;
    try {
      parsed = JSON.parse(line) as RunLine;
    } catch {
      badLines += 1;
      continue;
    }
    if (!parsed || typeof parsed.job !== 'string' || typeof parsed.at !== 'string' || typeof parsed.status !== 'string') {
      badLines += 1;
      continue;
    }

    const existing = byJob.get(parsed.job);
    const owner = parsed.owner ?? null;
    if (!existing) {
      byJob.set(parsed.job, {
        job: parsed.job,
        owner,
        runs: 1,
        retries: parsed.status === 'retry' ? 1 : 0,
        lastStatus: parsed.status,
        lastError: parsed.error ?? null,
        first: parsed.at,
        last: parsed.at,
      });
      continue;
    }

    existing.runs += 1;
    if (parsed.status === 'retry') existing.retries += 1;
    // Lines are read in file order, so the latest one seen is the latest in time.
    existing.lastStatus = parsed.status;
    existing.lastError = parsed.error ?? null;
    existing.owner = owner ?? existing.owner;
    existing.last = parsed.at;
  }

  return {
    night,
    rows: [...byJob.values()].sort((a, b) => a.job.localeCompare(b.job)),
    badLines,
  };
}

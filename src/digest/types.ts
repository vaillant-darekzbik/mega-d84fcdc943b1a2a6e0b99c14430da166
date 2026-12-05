export type RunStatus = 'ok' | 'retry' | 'fail';

export type RunLine = {
  at: string;
  job: string;
  status: RunStatus;
  owner: string | null;
  error?: string;
};

export type DigestRow = {
  job: string;
  owner: string | null;
  runs: number;
  retries: number;
  lastStatus: RunStatus;
  lastError: string | null;
  first: string;
  last: string;
};

export type DigestResult = {
  night: string;
  rows: DigestRow[];
  badLines: number;
};

// readNight(runsDir, night): DigestResult | null — implementation in reader.ts.
// Committed here first (plan.md § 1) so section 2 can start against the shape.

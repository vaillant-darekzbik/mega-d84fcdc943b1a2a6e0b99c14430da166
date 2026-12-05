import { describe, expect, it } from 'vitest';
import { readNight } from '../src/digest/reader.js';

describe('readNight', () => {
  it('reads runs/2026-10-28.jsonl into 5 jobs with 1 bad line', () => {
    const result = readNight('runs', '2026-10-28');
    expect(result).not.toBeNull();
    expect(result!.rows).toHaveLength(5);
    expect(result!.badLines).toBe(1);
  });

  it('flags a job with repeated retries and keeps the latest status', () => {
    const result = readNight('runs', '2026-10-28')!;
    const refresh = result.rows.find((r) => r.job === 'fixtures/refresh');
    expect(refresh).toBeDefined();
    expect(refresh!.retries).toBe(3);
    expect(refresh!.lastStatus).toBe('ok');
  });

  it('keeps a row with a null owner', () => {
    const result = readNight('runs', '2026-10-28')!;
    const digest = result.rows.find((r) => r.job === 'digest/render');
    expect(digest).toBeDefined();
    expect(digest!.owner).toBeNull();
  });

  it('returns null for a night with no file', () => {
    expect(readNight('runs', '1999-01-01')).toBeNull();
  });
});

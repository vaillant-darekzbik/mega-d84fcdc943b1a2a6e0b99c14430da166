import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const config = { adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60, runsDir: '' };

let runsDir: string;

beforeEach(() => {
  runsDir = mkdtempSync(join(tmpdir(), 'rig-digest-'));
  config.runsDir = runsDir;
});

afterEach(() => {
  rmSync(runsDir, { recursive: true, force: true });
});

describe('digest routes', () => {
  it('renders the page for a night with jobs', async () => {
    writeFileSync(
      join(runsDir, '2026-11-01.jsonl'),
      [
        JSON.stringify({ at: '2026-11-01T01:00:00+00:00', job: 'lane/sync', status: 'ok', owner: 'rook' }),
        JSON.stringify({ at: '2026-11-01T02:00:00+00:00', job: 'notes/backup', status: 'fail', owner: 'lane-07', error: 'quota' }),
      ].join('\n'),
    );
    const res = await createApp(config).request('/digest/2026-11-01');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('lane/sync');
    expect(html).toContain('notes/backup');
  });

  it('answers the same jobs, in the same order, as JSON', async () => {
    writeFileSync(
      join(runsDir, '2026-11-01.jsonl'),
      [
        JSON.stringify({ at: '2026-11-01T01:00:00+00:00', job: 'lane/sync', status: 'ok', owner: 'rook' }),
        JSON.stringify({ at: '2026-11-01T02:00:00+00:00', job: 'notes/backup', status: 'fail', owner: 'lane-07', error: 'quota' }),
      ].join('\n'),
    );
    const pageRes = await createApp(config).request('/digest/2026-11-01');
    const html = await pageRes.text();
    const jsonRes = await createApp(config).request('/api/digest/2026-11-01');
    expect(jsonRes.status).toBe(200);
    const body = await jsonRes.json();
    const jobs = body.rows.map((r: { job: string }) => r.job);
    expect(jobs).toEqual(['lane/sync', 'notes/backup']);
    for (const job of jobs) {
      expect(html.indexOf('lane/sync')).toBeLessThan(html.indexOf('notes/backup'));
    }
  });

  it('404s a night with no file, on the page and the JSON', async () => {
    const pageRes = await createApp(config).request('/digest/2099-01-01');
    expect(pageRes.status).toBe(404);
    const jsonRes = await createApp(config).request('/api/digest/2099-01-01');
    expect(jsonRes.status).toBe(404);
  });

  it('renders "nothing ran" for an empty night', async () => {
    writeFileSync(join(runsDir, '2026-11-02.jsonl'), '');
    const res = await createApp(config).request('/digest/2026-11-02');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('nothing ran');
  });

  it('counts a bad line without throwing', async () => {
    writeFileSync(
      join(runsDir, '2026-11-03.jsonl'),
      [JSON.stringify({ at: '2026-11-03T01:00:00+00:00', job: 'lane/sync', status: 'ok', owner: 'rook' }), '{not json'].join('\n'),
    );
    const res = await createApp(config).request('/digest/2026-11-03');
    expect(res.status).toBe(200);
    const jsonRes = await createApp(config).request('/api/digest/2026-11-03');
    const body = await jsonRes.json();
    expect(body.badLines).toBe(1);
  });
});

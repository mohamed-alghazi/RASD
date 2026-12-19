import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app';

let app: Awaited<ReturnType<typeof createApp>>;
let dir: string;
let cookie: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'rasd-template-'));
  app = await createApp({
    dir,
    logger: false,
    ai: async () => {
      throw Error('Template workflow must not invoke a chat provider');
    },
  });
  const response = await app.inject({ method: 'GET', url: '/api/health' });
  cookie = response.cookies[0].name + '=' + response.cookies[0].value;
});
afterAll(async () => {
  await app.close();
  await rm(dir, { recursive: true, force: true });
});
const req = (method: 'GET' | 'POST', url: string, payload?: object) =>
  app.inject({ method, url, headers: { cookie }, ...(payload ? { payload } : {}) });

describe('reviewable local templates', () => {
  it.each([
    ['employees', 'employees'],
    ['commerce', 'customers'],
    ['university', 'students'],
  ])('builds, generates, validates and exports %s without chat', async (domain, table) => {
    const prepared = await req('POST', '/api/plans/template', { domain, count: 24 });
    expect(prepared.statusCode).toBe(200);
    const { plan } = prepared.json();
    expect(plan.tables.find((t: any) => t.name === table).count).toBe(24);
    expect((await req('GET', '/api/jobs')).json()).toEqual(
      expect.not.arrayContaining([expect.objectContaining({ plan })]),
    );
    const start = await req('POST', '/api/jobs/generate', plan);
    expect(start.statusCode).toBe(200);
    const id = start.json().id;
    let status = '';
    for (let n = 0; n < 150; n++) {
      status = (await req('GET', '/api/jobs/' + id)).json().status;
      if (['complete', 'failed', 'cancelled'].includes(status)) break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(status).toBe('complete');
    expect((await req('GET', '/api/jobs/' + id + '/validation')).json().valid).toBe(true);
    const output = await req('GET', '/api/jobs/' + id + '/download?format=json');
    expect(output.statusCode).toBe(200);
    expect(output.json()[table]).toHaveLength(24);
  });
  it('rejects unexpected domain, fractional counts, and resource limits', async () => {
    for (const payload of [
      { domain: 'other', count: 10 },
      { domain: 'employees', count: 0 },
      { domain: 'employees', count: 1.5 },
      { domain: 'commerce', count: 1001 },
      { domain: 'university', count: 24, extra: true },
    ]) {
      expect((await req('POST', '/api/plans/template', payload)).statusCode).toBe(400);
    }
  });
});

describe('offline chat', () => {
  it.each([
    ['employees', '٣٠ موظف', 'employees'],
    ['commerce', 'Generate 30 customers', 'customers'],
    ['university', '30 students', 'students'],
  ])('reviews a %s plan without a provider', async (domain, message, table) => {
    const session = (await req('POST', '/api/sessions', { domain })).json();
    const root = '/api/sessions/' + session.id;
    const turn = (await req('POST', root + '/messages', { message, local: true })).json();
    expect(turn.plan.tables.find((t: any) => t.name === table).count).toBe(30);
    expect((await req('POST', root + '/generate')).statusCode).toBe(409);
    expect((await req('POST', root + '/approve', { revision: turn.revision })).statusCode).toBe(
      200,
    );
    const invalid = (
      await req('POST', root + '/messages', { message: '2000', local: true })
    ).json();
    expect(invalid.plan).toBeUndefined();
    expect(invalid.approved).toBe(false);
  });
});

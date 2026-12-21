import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/logger.js';

const ALLOWED = 'https://app.example.com';
const OTHER = 'https://evil.example.com';

const app = createApp({
  config: { corsOrigins: [ALLOWED] },
  logger: createLogger({ logLevel: 'silent' }),
});

describe('CORS', () => {
  it('allows a listed origin to read the response', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', ALLOWED);

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
    expect(res.headers.vary).toContain('Origin');
  });

  it('does not allow any other origin', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', OTHER);

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not affect requests without an Origin header (curl, servers)', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers a preflight from a listed origin', async () => {
    const res = await request(app)
      .options('/api/v1/health')
      .set('Origin', ALLOWED)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
    expect(res.headers['access-control-allow-headers']).toBe('Authorization,Content-Type');
    expect(res.headers['access-control-max-age']).toBe('600');
  });

  it('does not allow a preflight from any other origin', async () => {
    const res = await request(app)
      .options('/api/v1/health')
      .set('Origin', OTHER)
      .set('Access-Control-Request-Method', 'POST');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('never allows credentials (cookies)', async () => {
    const res = await request(app).get('/api/v1/health').set('Origin', ALLOWED);

    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('allows no origin at all when the list is empty', async () => {
    const closed = createApp({
      config: { corsOrigins: [] },
      logger: createLogger({ logLevel: 'silent' }),
    });

    const res = await request(closed).get('/api/v1/health').set('Origin', ALLOWED);

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

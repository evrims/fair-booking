import { HealthResponseSchema } from '@fair-booking/shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/logger.js';

const app = createApp({
  config: { corsOrigins: [] },
  logger: createLogger({ logLevel: 'silent' }),
});

describe('GET /api/v1/health', () => {
  it('returns 200 with a body that matches the shared contract', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(HealthResponseSchema.parse(res.body)).toEqual({ status: 'ok' });
  });

  it('sets security headers and hides the framework', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/unknown');

    expect(res.status).toBe(404);
  });
});

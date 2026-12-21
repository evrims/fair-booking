import { Writable } from 'node:stream';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createLogger } from '../src/logger.js';

/** Creates an app whose logger writes JSON lines into an array. */
function appWithCapturedLogs() {
  const lines: Record<string, unknown>[] = [];
  const destination = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      callback();
    },
  });
  const app = createApp({
    config: { corsOrigins: [] },
    logger: createLogger({ logLevel: 'info' }, destination),
  });
  return { app, lines };
}

describe('request logging', () => {
  it('logs one line per request with id, method, path, status and duration', async () => {
    const { app, lines } = appWithCapturedLogs();

    await request(app).get('/api/v1/health');

    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 30, // info
      msg: 'request completed',
      req: { method: 'GET', path: '/api/v1/health' },
      res: { statusCode: 200 },
    });
    expect(lines[0]).toHaveProperty('req.id', expect.any(String));
    expect(lines[0]).toHaveProperty('responseTime', expect.any(Number));
  });

  it('never logs headers, tokens, cookies, the query string or the client IP', async () => {
    const { app, lines } = appWithCapturedLogs();

    await request(app)
      .get('/api/v1/health?code=secret-access-code')
      .set('Authorization', 'Bearer secret-token')
      .set('Cookie', 'session=secret-cookie');

    const output = JSON.stringify(lines);
    expect(output).not.toContain('secret');
    expect(output).not.toContain('headers');
    expect(output).not.toContain('remoteAddress');
    expect(lines[0]).toMatchObject({ req: { path: '/api/v1/health' } });
  });

  it('logs client errors as warn', async () => {
    const { app, lines } = appWithCapturedLogs();

    await request(app).get('/api/v1/unknown');

    expect(lines[0]).toMatchObject({ level: 40, res: { statusCode: 404 } });
  });

  it('redacts credentials if headers are ever logged', () => {
    const lines: string[] = [];
    const destination = new Writable({
      write(chunk: Buffer, _encoding, callback) {
        lines.push(chunk.toString());
        callback();
      },
    });
    const logger = createLogger({ logLevel: 'info' }, destination);

    logger.info({ req: { headers: { authorization: 'Bearer secret-token' } } }, 'test');

    expect(lines[0]).toContain('[Redacted]');
    expect(lines[0]).not.toContain('secret-token');
  });
});

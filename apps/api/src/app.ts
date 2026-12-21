import type { HealthResponse } from '@fair-booking/shared';
import express, { type Express } from 'express';
import helmet from 'helmet';

/**
 * Builds the Express app without starting a server, so tests can call it
 * in-process with Supertest.
 */
export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health', (_req, res) => {
    const body: HealthResponse = { status: 'ok' };
    res.json(body);
  });

  return app;
}

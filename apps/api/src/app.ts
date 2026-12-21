import type { HealthResponse } from '@fair-booking/shared';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Config } from './config.js';
import { corsPolicy } from './cors.js';
import type { Logger } from './logger.js';
import { requestLogger } from './request-logger.js';

export interface AppDependencies {
  config: Pick<Config, 'corsOrigins'>;
  logger: Logger;
}

/**
 * Builds the Express app without starting a server, so tests can call it
 * in-process with Supertest.
 */
export function createApp({ config, logger }: AppDependencies): Express {
  const app = express();

  app.use(requestLogger(logger));
  app.use(corsPolicy(config.corsOrigins));
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health', (_req, res) => {
    const body: HealthResponse = { status: 'ok' };
    res.json(body);
  });

  return app;
}

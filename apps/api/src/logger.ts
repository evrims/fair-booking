import { pino, type DestinationStream, type Logger } from 'pino';
import type { Config } from './config.js';

export type { Logger };

/**
 * Creates the application logger. It writes one JSON object per line to stdout
 * (in dev, `pnpm dev` pipes it through pino-pretty). Tests pass their own
 * destination to read the output.
 */
export function createLogger(
  config: Pick<Config, 'logLevel'>,
  destination?: DestinationStream,
): Logger {
  const options = {
    level: config.logLevel,
    // Safety net: if headers are ever logged, credentials are replaced.
    redact: {
      paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
      censor: '[Redacted]',
    },
  };

  return destination ? pino(options, destination) : pino(options);
}

import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('uses defaults when nothing is set', () => {
    expect(loadConfig({})).toEqual({ nodeEnv: 'development', port: 3000, logLevel: 'info' });
  });

  it('reads and coerces values from the environment', () => {
    expect(loadConfig({ NODE_ENV: 'production', PORT: '8080', LOG_LEVEL: 'debug' })).toEqual({
      nodeEnv: 'production',
      port: 8080,
      logLevel: 'debug',
    });
  });

  it('ignores unrelated environment variables', () => {
    expect(loadConfig({ PATH: '/usr/bin', HOME: '/home/x' })).toEqual({
      nodeEnv: 'development',
      port: 3000,
      logLevel: 'info',
    });
  });

  it.each([['abc'], ['0'], ['70000'], ['30.5']])('rejects PORT=%s', (port) => {
    expect(() => loadConfig({ PORT: port })).toThrow(ConfigError);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => loadConfig({ NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('rejects an unknown LOG_LEVEL', () => {
    expect(() => loadConfig({ LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
  });

  it('names every invalid variable in one error', () => {
    expect(() => loadConfig({ NODE_ENV: 'staging', PORT: 'abc' })).toThrow(
      /NODE_ENV[\s\S]*PORT|PORT[\s\S]*NODE_ENV/,
    );
  });

  it('never includes the invalid value in the message', () => {
    let message = '';
    try {
      loadConfig({ PORT: 'super-secret-value' });
    } catch (error) {
      message = error instanceof Error ? error.message : '';
    }

    expect(message).toContain('PORT');
    expect(message).not.toContain('super-secret-value');
  });
});

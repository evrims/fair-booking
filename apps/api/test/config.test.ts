import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('uses defaults when nothing is set', () => {
    expect(loadConfig({})).toEqual({
      nodeEnv: 'development',
      port: 3000,
      logLevel: 'info',
      corsOrigins: [],
    });
  });

  it('reads and coerces values from the environment', () => {
    expect(loadConfig({ NODE_ENV: 'production', PORT: '8080', LOG_LEVEL: 'debug' })).toEqual({
      nodeEnv: 'production',
      port: 8080,
      logLevel: 'debug',
      corsOrigins: [],
    });
  });

  it('ignores unrelated environment variables', () => {
    expect(loadConfig({ PATH: '/usr/bin', HOME: '/home/x' })).toEqual({
      nodeEnv: 'development',
      port: 3000,
      logLevel: 'info',
      corsOrigins: [],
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

  describe('CORS_ORIGINS', () => {
    it('parses a comma-separated list and trims spaces', () => {
      const config = loadConfig({
        CORS_ORIGINS: ' https://app.example.com , http://localhost:5173 ',
      });

      expect(config.corsOrigins).toEqual(['https://app.example.com', 'http://localhost:5173']);
    });

    it('treats an empty value as no origins', () => {
      expect(loadConfig({ CORS_ORIGINS: '' }).corsOrigins).toEqual([]);
    });

    it.each([
      ['*'],
      ['app.example.com'],
      ['https://app.example.com/'],
      ['https://app.example.com/path'],
      ['https://app.example.com:443'],
      ['https://App.Example.com'],
      ['ftp://app.example.com'],
    ])('rejects %s', (origin) => {
      expect(() => loadConfig({ CORS_ORIGINS: origin })).toThrow(/CORS_ORIGINS/);
    });

    it('allows http origins outside production', () => {
      expect(loadConfig({ CORS_ORIGINS: 'http://localhost:5173' }).corsOrigins).toEqual([
        'http://localhost:5173',
      ]);
    });

    it('allows https origins in production', () => {
      const config = loadConfig({
        NODE_ENV: 'production',
        CORS_ORIGINS: 'https://app.example.com',
      });

      expect(config.corsOrigins).toEqual(['https://app.example.com']);
    });

    it('rejects http origins in production', () => {
      expect(() =>
        loadConfig({
          NODE_ENV: 'production',
          CORS_ORIGINS: 'https://app.example.com,http://localhost:5173',
        }),
      ).toThrow(/CORS_ORIGINS: only https origins are allowed in production/);
    });
  });
});

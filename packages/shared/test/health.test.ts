import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from '../src/index.js';

describe('HealthResponseSchema', () => {
  it('accepts a valid health response', () => {
    expect(HealthResponseSchema.safeParse({ status: 'ok' }).success).toBe(true);
  });

  it('rejects unknown fields', () => {
    const result = HealthResponseSchema.safeParse({ status: 'ok', version: '1.0.0' });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.code).toBe('unrecognized_keys');
  });

  it('rejects any status other than ok', () => {
    expect(HealthResponseSchema.safeParse({ status: 'down' }).success).toBe(false);
  });
});

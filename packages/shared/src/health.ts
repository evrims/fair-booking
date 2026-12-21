import { z } from 'zod';

/** Response body of `GET /api/v1/health`. Unknown fields are rejected. */
export const HealthResponseSchema = z.strictObject({
  status: z.literal('ok'),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

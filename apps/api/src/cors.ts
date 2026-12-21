import cors from 'cors';
import type { RequestHandler } from 'express';

/**
 * Lets browsers on the listed origins call the API. For any other origin the
 * response carries no Access-Control-Allow-Origin header, so the browser
 * blocks the page from reading it. Requests without an Origin header
 * (curl, server-to-server) are not affected: CORS is not access control.
 */
export function corsPolicy(allowedOrigins: readonly string[]): RequestHandler {
  return cors({
    origin: [...allowedOrigins],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    // Bearer tokens in the Authorization header, no cookies.
    credentials: false,
    // Browsers may cache a preflight answer for 10 minutes.
    maxAge: 600,
  });
}

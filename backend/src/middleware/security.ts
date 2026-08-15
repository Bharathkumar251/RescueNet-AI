import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Express } from 'express';

/**
 * Applies baseline security middleware to the app: security headers, CORS
 * locked to the configured frontend origin, and a global rate limiter.
 * Individual agent routes add their own x402 payment gate on top of this.
 */
export function applySecurity(app: Express) {
  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(',') || 'http://localhost:3000',
      credentials: true,
    }),
  );

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down.' },
  });
  app.use('/api', limiter);
}

import express from 'express';
import dotenv from 'dotenv';
import { applySecurity } from '@/middleware/security';
import { errorHandler, notFoundHandler } from '@/middleware/error-handler';
import apiRoutes from '@/routes';

dotenv.config();

export function createApp() {
  const app = express();

  applySecurity(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      name: 'RescueNet AI - Emergency Intelligence Hub API',
      status: 'running',
      docs: '/api/agents',
    });
  });

  app.use('/api', apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

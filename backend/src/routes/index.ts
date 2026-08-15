import { Router } from 'express';
import weatherRoutes from '@/agents/weather/weather.routes';
import floodRoutes from '@/agents/flood/flood.routes';
import hospitalRoutes from '@/agents/hospital/hospital.routes';
import coordinatorRoutes from '@/coordinator/coordinator.routes';
import devRoutes from '@/routes/dev.routes';
import { AGENT_REGISTRY } from '@/coordinator/agent-registry';

const router = Router();

// Premium, x402-gated agent endpoints
router.use('/weather', weatherRoutes);
router.use('/flood', floodRoutes);
router.use('/hospital', hospitalRoutes);

// Free orchestration endpoint used by the chat UI
router.use('/coordinator', coordinatorRoutes);

// Dev/demo-only: signs and submits a real TestNet payment on the backend's
// own demo wallet so the dashboard can show the x402 flow without a browser
// wallet integration. Not mounted in production, and inert unless a demo
// wallet mnemonic is configured (see dev.routes.ts).
if (process.env.NODE_ENV !== 'production') {
  router.use('/dev', devRoutes);
}

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

router.get('/agents', (_req, res) => {
  res.json(
    AGENT_REGISTRY.map((a) => ({ name: a.name, implemented: a.implemented, keywords: a.keywords })),
  );
});

export default router;

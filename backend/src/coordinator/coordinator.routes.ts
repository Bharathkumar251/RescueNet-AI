import { Router } from 'express';
import { CoordinatorController } from './coordinator.controller';

// The coordinator endpoint itself is NOT x402-gated — it's the free entry
// point for the chat UI. It internally calls agent *services* directly
// (see agent-registry.ts), so it doesn't pay its own agents' x402 tolls;
// the toll applies when a third-party developer calls an agent's HTTP route
// directly (e.g. GET /api/weather) rather than going through the assistant.
const router = Router();
const controller = new CoordinatorController();

router.post('/query', controller.handleQuery.bind(controller));

export default router;

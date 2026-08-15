import { Router } from 'express';
import { FloodController } from './flood.controller';
import { x402 } from '@/middleware/x402.middleware';

const router = Router();
const controller = new FloodController();

const PRICE = Number(process.env.X402_PRICE_FLOOD || 0.02);

router.get('/', x402(PRICE, 'ALGO', 'Flood Prediction Agent access', 'FLOOD'), controller.getFloodRisk.bind(controller));

export default router;

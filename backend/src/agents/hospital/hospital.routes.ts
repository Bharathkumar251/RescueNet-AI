import { Router } from 'express';
import { HospitalController } from './hospital.controller';
import { x402 } from '@/middleware/x402.middleware';

const router = Router();
const controller = new HospitalController();

const PRICE = Number(process.env.X402_PRICE_HOSPITAL || 0.01);

router.get('/', x402(PRICE, 'ALGO', 'Hospital Finder Agent access', 'HOSPITAL'), controller.findHospitals.bind(controller));

export default router;

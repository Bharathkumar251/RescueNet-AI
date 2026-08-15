import { Router } from 'express';
import { WeatherController } from './weather.controller';
import { x402 } from '@/middleware/x402.middleware';

const router = Router();
const controller = new WeatherController();

const PRICE = Number(process.env.X402_PRICE_WEATHER || 0.01);

router.get('/', x402(PRICE, 'ALGO', 'Weather Agent access', 'WEATHER'), controller.getWeather.bind(controller));

export default router;

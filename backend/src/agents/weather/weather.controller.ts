import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { WeatherService } from './weather.service';

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const service = new WeatherService();

export class WeatherController {
  async getWeather(req: Request, res: Response, next: NextFunction) {
    try {
      const query = querySchema.parse(req.query);
      const result = await service.getWeather(query);
      res.json({ agent: 'weather', payment: req.payment ? { txId: req.payment.txId } : undefined, data: result });
    } catch (err) {
      next(err);
    }
  }
}

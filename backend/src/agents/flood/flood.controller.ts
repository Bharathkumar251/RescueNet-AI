import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { FloodService } from './flood.service';

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const service = new FloodService();

export class FloodController {
  async getFloodRisk(req: Request, res: Response, next: NextFunction) {
    try {
      const query = querySchema.parse(req.query);
      const result = await service.predictFlood(query);
      res.json({ agent: 'flood', payment: req.payment ? { txId: req.payment.txId } : undefined, data: result });
    } catch (err) {
      next(err);
    }
  }
}

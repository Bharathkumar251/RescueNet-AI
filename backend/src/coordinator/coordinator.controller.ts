import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { CoordinatorService } from './coordinator.service';

const bodySchema = z.object({
  query: z.string().min(3).max(500),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  locationLabel: z.string().max(200).optional(),
});

const service = new CoordinatorService();

export class CoordinatorController {
  async handleQuery(req: Request, res: Response, next: NextFunction) {
    try {
      const body = bodySchema.parse(req.body);
      const report = await service.handleQuery(body);
      res.json(report);
    } catch (err) {
      next(err);
    }
  }
}

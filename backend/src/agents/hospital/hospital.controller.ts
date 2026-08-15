import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { HospitalService } from './hospital.service';

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(0.5).max(50).optional(),
});

const service = new HospitalService();

export class HospitalController {
  async findHospitals(req: Request, res: Response, next: NextFunction) {
    try {
      const query = querySchema.parse(req.query);
      const result = await service.findHospitals(query);
      res.json({ agent: 'hospital', payment: req.payment ? { txId: req.payment.txId } : undefined, data: result });
    } catch (err) {
      next(err);
    }
  }
}

import { WeatherService } from '@/agents/weather/weather.service';
import { FloodQuery, FloodResult } from './flood.types';

/**
 * Flood Prediction Agent.
 * Combines live/mock rainfall data from the Weather Agent with a
 * deterministic terrain-risk model (mocked here as an elevation/proximity
 * heuristic — in production this would call a DEM/hydrology API) to produce
 * a 0-100 flood risk score.
 */
export class FloodService {
  private weatherService = new WeatherService();

  async predictFlood(query: FloodQuery): Promise<FloodResult> {
    const weather = await this.weatherService.getWeather(query);

    const seed = Math.abs(Math.cos(query.lat * 45.164 + query.lng * 21.317) * 10000) % 1;
    const elevationRiskFactor = Number(seed.toFixed(2));
    const nearbyWaterBody = seed > 0.55;

    let score = 0;
    score += Math.min(weather.rainfallMm * 1.2, 55);
    score += elevationRiskFactor * 30;
    score += nearbyWaterBody ? 15 : 0;
    score = Math.min(Math.round(score), 100);

    const riskLevel: FloodResult['riskLevel'] =
      score >= 70 ? 'severe' : score >= 40 ? 'high' : score >= 15 ? 'moderate' : 'low';

    const reasoning = `Based on ${weather.rainfallMm}mm rainfall, ${
      nearbyWaterBody ? 'proximity to a water body' : 'no major nearby water body'
    }, and a terrain risk factor of ${elevationRiskFactor}.`;

    return {
      location: query,
      riskScore: score,
      riskLevel,
      reasoning,
      factors: {
        rainfallMm24h: weather.rainfallMm,
        elevationRiskFactor,
        nearbyWaterBody,
      },
      fetchedAt: new Date().toISOString(),
    };
  }
}

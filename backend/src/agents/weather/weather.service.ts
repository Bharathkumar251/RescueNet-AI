import { WeatherQuery, WeatherResult } from './weather.types';

/**
 * Weather Agent service layer.
 * Uses OpenWeatherMap when OPENWEATHER_API_KEY is set; otherwise falls back
 * to a deterministic mock generator seeded by lat/lng so results are stable
 * and demo-safe without any external key.
 */
export class WeatherService {
  async getWeather(query: WeatherQuery): Promise<WeatherResult> {
    const apiKey = process.env.OPENWEATHER_API_KEY;
    if (apiKey) {
      return this.fetchFromOpenWeather(query, apiKey);
    }
    return this.mockWeather(query);
  }

  private async fetchFromOpenWeather(query: WeatherQuery, apiKey: string): Promise<WeatherResult> {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${query.lat}&lon=${query.lng}&units=metric&appid=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      // Graceful degradation: fall back to mock rather than failing the whole request.
      return this.mockWeather(query);
    }
    const data = (await res.json()) as any;
    const alerts: string[] = [];
    if (data.wind?.speed > 15) alerts.push('High wind advisory');
    if (data.rain?.['1h'] > 10) alerts.push('Heavy rainfall advisory');

    return {
      location: query,
      condition: data.weather?.[0]?.description ?? 'unknown',
      temperatureC: Math.round(data.main?.temp ?? 0),
      humidityPercent: data.main?.humidity ?? 0,
      windKph: Math.round((data.wind?.speed ?? 0) * 3.6),
      rainfallMm: data.rain?.['1h'] ?? 0,
      alerts,
      source: 'openweather',
      fetchedAt: new Date().toISOString(),
    };
  }

  private mockWeather(query: WeatherQuery): WeatherResult {
    const seed = Math.abs(Math.sin(query.lat * 12.9898 + query.lng * 78.233) * 43758.5453) % 1;
    const conditions = ['clear sky', 'partly cloudy', 'overcast', 'light rain', 'heavy rain', 'thunderstorm'];
    const condition = conditions[Math.floor(seed * conditions.length)];
    const rainfallMm = condition.includes('rain') || condition.includes('thunder') ? Math.round(seed * 60) : Math.round(seed * 4);
    const windKph = Math.round(10 + seed * 40);
    const alerts: string[] = [];
    if (rainfallMm > 40) alerts.push('Heavy rainfall advisory');
    if (windKph > 40) alerts.push('High wind advisory');

    return {
      location: query,
      condition,
      temperatureC: Math.round(18 + seed * 16),
      humidityPercent: Math.round(40 + seed * 50),
      windKph,
      rainfallMm,
      alerts,
      source: 'mock',
      fetchedAt: new Date().toISOString(),
    };
  }
}

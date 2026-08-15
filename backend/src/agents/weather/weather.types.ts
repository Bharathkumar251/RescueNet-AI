export interface WeatherQuery {
  lat: number;
  lng: number;
}

export interface WeatherResult {
  location: { lat: number; lng: number };
  condition: string;
  temperatureC: number;
  humidityPercent: number;
  windKph: number;
  rainfallMm: number;
  alerts: string[];
  source: 'openweather' | 'mock';
  fetchedAt: string;
}

export interface FloodQuery {
  lat: number;
  lng: number;
}

export interface FloodResult {
  location: { lat: number; lng: number };
  riskScore: number; // 0-100
  riskLevel: 'low' | 'moderate' | 'high' | 'severe';
  reasoning: string;
  factors: {
    rainfallMm24h: number;
    elevationRiskFactor: number; // 0-1, higher = lower elevation / more flood-prone
    nearbyWaterBody: boolean;
  };
  fetchedAt: string;
}

export interface HospitalQuery {
  lat: number;
  lng: number;
  radiusKm?: number;
}

export interface Hospital {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  address: string;
  emergencyServices: boolean;
  phone: string;
}

export interface HospitalResult {
  location: { lat: number; lng: number };
  results: Hospital[];
  source: 'google_places' | 'mock';
  fetchedAt: string;
}

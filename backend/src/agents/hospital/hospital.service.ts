import { HospitalQuery, HospitalResult, Hospital } from './hospital.types';

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(h));
}

/**
 * Hospital Finder Agent.
 * Uses Google Places when GOOGLE_PLACES_API_KEY is set; otherwise generates
 * deterministic mock hospitals scattered around the query location so the
 * map and report always have something real to render in a demo.
 */
export class HospitalService {
  async findHospitals(query: HospitalQuery): Promise<HospitalResult> {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (apiKey) {
      const fromApi = await this.fetchFromGooglePlaces(query, apiKey);
      if (fromApi) return fromApi;
    }
    return this.mockHospitals(query);
  }

  private async fetchFromGooglePlaces(query: HospitalQuery, apiKey: string): Promise<HospitalResult | null> {
    const radius = (query.radiusKm ?? 5) * 1000;
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${query.lat},${query.lng}&radius=${radius}&type=hospital&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    if (!Array.isArray(data.results)) return null;

    const results: Hospital[] = data.results.slice(0, 8).map((r: any) => ({
      id: r.place_id,
      name: r.name,
      lat: r.geometry?.location?.lat,
      lng: r.geometry?.location?.lng,
      distanceKm: Number(
        haversineKm(query, { lat: r.geometry?.location?.lat, lng: r.geometry?.location?.lng }).toFixed(2),
      ),
      address: r.vicinity ?? 'Address unavailable',
      emergencyServices: true,
      phone: 'N/A',
    }));

    results.sort((a, b) => a.distanceKm - b.distanceKm);

    return { location: query, results, source: 'google_places', fetchedAt: new Date().toISOString() };
  }

  private mockHospitals(query: HospitalQuery): HospitalResult {
    const names = [
      'City General Hospital',
      'St. Mary Emergency Center',
      'Riverside Medical Center',
      'Unity Trauma Hospital',
      'Hopewell Community Hospital',
    ];

    const results: Hospital[] = names.map((name, i) => {
      const angle = (i / names.length) * 2 * Math.PI;
      const offset = 0.01 + (i % 3) * 0.006;
      const lat = query.lat + Math.cos(angle) * offset;
      const lng = query.lng + Math.sin(angle) * offset;
      return {
        id: `mock-hospital-${i}`,
        name,
        lat,
        lng,
        distanceKm: Number(haversineKm(query, { lat, lng }).toFixed(2)),
        address: `${100 + i * 12} Emergency Ave, near ${query.lat.toFixed(2)}, ${query.lng.toFixed(2)}`,
        emergencyServices: i % 4 !== 3,
        phone: `+1-555-01${i}0-000${i}`,
      };
    });

    results.sort((a, b) => a.distanceKm - b.distanceKm);

    return { location: query, results, source: 'mock', fetchedAt: new Date().toISOString() };
  }
}

import { WeatherService } from '@/agents/weather/weather.service';
import { FloodService } from '@/agents/flood/flood.service';
import { HospitalService } from '@/agents/hospital/hospital.service';

export type AgentName =
  | 'weather'
  | 'flood'
  | 'hospital'
  | 'traffic'
  | 'shelter'
  | 'wildfire'
  | 'earthquake'
  | 'satellite'
  | 'news'
  | 'route';

export interface AgentDescriptor {
  name: AgentName;
  /** Keywords the intent parser matches against the user's free-text query. */
  keywords: string[];
  /** Calls the agent's own service layer directly (in-process) so the
   *  coordinator doesn't pay its own x402 tax when composing a report —
   *  the payment gate lives on the public HTTP route, not here. */
  run: (params: { lat: number; lng: number }) => Promise<unknown>;
  implemented: boolean;
}

const weatherService = new WeatherService();
const floodService = new FloodService();
const hospitalService = new HospitalService();

/**
 * AGENT REGISTRY
 * ---------------
 * This is the single place to add a new agent to the coordinator. To wire up
 * one of the remaining agents (Traffic, Shelter, Wildfire, Earthquake,
 * Satellite, News, Route):
 *
 *   1. Create src/agents/<name>/{<name>.types,service,controller,routes}.ts
 *      following the pattern used by weather/flood/hospital.
 *   2. Mount its router in src/routes/index.ts behind an x402() gate.
 *   3. Add an entry below with keywords + a `run` function calling its
 *      service, and flip `implemented` to true.
 *
 * No changes to intent-parser.ts or coordinator.service.ts are needed —
 * both iterate this registry generically.
 */
export const AGENT_REGISTRY: AgentDescriptor[] = [
  {
    name: 'weather',
    keywords: ['weather', 'rain', 'rainfall', 'storm', 'temperature', 'wind', 'cyclone', 'forecast'],
    run: (p) => weatherService.getWeather(p),
    implemented: true,
  },
  {
    name: 'flood',
    keywords: ['flood', 'flooding', 'water level', 'safe', 'safety', 'risk'],
    run: (p) => floodService.predictFlood(p),
    implemented: true,
  },
  {
    name: 'hospital',
    keywords: ['hospital', 'hospitals', 'medical', 'clinic', 'doctor', 'injured', 'injury'],
    run: (p) => hospitalService.findHospitals(p),
    implemented: true,
  },
  { name: 'traffic', keywords: ['traffic', 'road', 'blocked', 'route', 'jam'], run: async () => null, implemented: false },
  { name: 'shelter', keywords: ['shelter', 'evacuation center', 'relief camp'], run: async () => null, implemented: false },
  { name: 'wildfire', keywords: ['wildfire', 'fire', 'smoke', 'burning'], run: async () => null, implemented: false },
  { name: 'earthquake', keywords: ['earthquake', 'tremor', 'seismic', 'quake'], run: async () => null, implemented: false },
  { name: 'satellite', keywords: ['satellite', 'imagery', 'aerial'], run: async () => null, implemented: false },
  { name: 'news', keywords: ['news', 'verify', 'rumor', 'confirm'], run: async () => null, implemented: false },
  { name: 'route', keywords: ['evacuation route', 'safest route', 'escape route'], run: async () => null, implemented: false },
];

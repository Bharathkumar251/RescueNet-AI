import { CoordinatorService } from '@/coordinator/coordinator.service';
import { parseIntent } from '@/coordinator/intent-parser';

describe('intent-parser', () => {
  it('matches weather-related queries to the weather agent', () => {
    expect(parseIntent('what is the rainfall forecast today')).toContain('weather');
  });

  it('matches flood-safety queries to weather + flood', () => {
    const agents = parseIntent('is my area safe from flooding?');
    expect(agents).toEqual(expect.arrayContaining(['flood']));
  });

  it('matches hospital queries to the hospital agent', () => {
    expect(parseIntent('find the nearest hospitals')).toContain('hospital');
  });

  it('defaults to weather + flood when nothing matches', () => {
    expect(parseIntent('hello there')).toEqual(['weather', 'flood']);
  });
});

describe('CoordinatorService.handleQuery', () => {
  const service = new CoordinatorService();

  it('produces a structured report with confidence score and recommendations', async () => {
    const report = await service.handleQuery({
      query: 'Is there any flood risk near me? Find nearest hospitals.',
      lat: 19.076,
      lng: 72.8777,
      locationLabel: 'Mumbai, India',
    });

    expect(report.agentsConsulted).toEqual(
      expect.arrayContaining(['flood', 'hospital']),
    );
    expect(report.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(report.confidenceScore).toBeLessThanOrEqual(100);
    expect(['low', 'moderate', 'high', 'severe']).toContain(report.riskLevel);
    expect(report.recommendations.length).toBeGreaterThan(0);
    expect(report.dataSources.every((d) => d.status === 'ok')).toBe(true);
    expect(report.agentResults.hospital).toBeDefined();
    expect(report.agentResults.flood).toBeDefined();
  });

  it('always returns a report even for an unrelated free-text query', async () => {
    const report = await service.handleQuery({
      query: 'good morning',
      lat: 40.7128,
      lng: -74.006,
    });
    expect(report.agentsConsulted).toEqual(['weather', 'flood']);
    expect(report.summary).toBeTruthy();
  });
});

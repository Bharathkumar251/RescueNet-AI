/**
 * Pluggable AI provider used by the Coordinator to turn merged agent data
 * into a single natural-language emergency report.
 *
 * Default is `mock`: a deterministic, template-based generator so the whole
 * platform runs out of the box with zero API keys — important for a judge
 * cloning the repo five minutes before a demo. Set AI_PROVIDER=anthropic (or
 * openai) and the matching API key to use a real model instead; the calling
 * code in coordinator.service.ts doesn't change either way.
 */

export interface AiSynthesisInput {
  userQuery: string;
  location: { lat: number; lng: number; label?: string };
  agentResults: Record<string, unknown>;
}

export interface AiSynthesisOutput {
  summary: string;
  recommendations: string[];
  riskLevel: 'low' | 'moderate' | 'high' | 'severe';
}

export interface AiProvider {
  synthesize(input: AiSynthesisInput): Promise<AiSynthesisOutput>;
}

class MockAiProvider implements AiProvider {
  async synthesize(input: AiSynthesisInput): Promise<AiSynthesisOutput> {
    const { agentResults, location } = input;
    const flags: string[] = [];
    let riskScore = 0;

    const weather = agentResults.weather as any;
    const flood = agentResults.flood as any;
    const hospitals = agentResults.hospital as any;

    if (weather) {
      flags.push(
        `Current conditions near ${location.label || 'your location'}: ${weather.condition}, ${weather.temperatureC}°C, wind ${weather.windKph} km/h, ${weather.rainfallMm}mm rainfall in the last 24h.`,
      );
      if (weather.alerts?.length) {
        riskScore += 2;
        flags.push(`Active weather alerts: ${weather.alerts.join(', ')}.`);
      }
    }

    if (flood) {
      riskScore += flood.riskScore >= 70 ? 3 : flood.riskScore >= 40 ? 2 : flood.riskScore >= 15 ? 1 : 0;
      flags.push(
        `Flood risk assessment: ${flood.riskLevel.toUpperCase()} (score ${flood.riskScore}/100). ${flood.reasoning}`,
      );
    }

    if (hospitals) {
      flags.push(
        `${hospitals.results.length} hospital(s) found nearby, closest is ${hospitals.results[0]?.name} (${hospitals.results[0]?.distanceKm} km away).`,
      );
    }

    const riskLevel: AiSynthesisOutput['riskLevel'] =
      riskScore >= 4 ? 'severe' : riskScore >= 3 ? 'high' : riskScore >= 1 ? 'moderate' : 'low';

    const recommendations: string[] = [];
    if (riskLevel === 'severe' || riskLevel === 'high') {
      recommendations.push('Avoid low-lying areas and underpasses; move to higher ground if flooding is indicated.');
      recommendations.push('Keep an emergency kit (water, torch, power bank, medication) ready to leave at short notice.');
    }
    if (flood && flood.riskScore >= 15) {
      recommendations.push('Monitor local flood advisories every few hours; avoid crossing moving water on foot or by vehicle.');
    }
    if (hospitals?.results?.length) {
      recommendations.push(`If you need medical help, ${hospitals.results[0].name} is closest — keep its address handy.`);
    }
    if (recommendations.length === 0) {
      recommendations.push('No immediate action required — conditions look stable. Recheck if weather changes.');
    }

    const summary = `Emergency assessment for ${location.label || `(${location.lat.toFixed(3)}, ${location.lng.toFixed(3)})`}: overall risk is ${riskLevel.toUpperCase()}. ${flags.join(' ')}`;

    return { summary, recommendations, riskLevel };
  }
}

class AnthropicAiProvider implements AiProvider {
  async synthesize(input: AiSynthesisInput): Promise<AiSynthesisOutput> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

    const prompt = `You are RescueNet AI, an emergency intelligence assistant. A user asked: "${input.userQuery}".
Location: ${JSON.stringify(input.location)}.
Data collected from specialist agents: ${JSON.stringify(input.agentResults)}.

Respond ONLY with JSON matching this shape, no prose, no markdown fences:
{"summary": string, "recommendations": string[], "riskLevel": "low"|"moderate"|"high"|"severe"}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as any;
    const text = data.content?.map((c: any) => c.text || '').join('\n') ?? '{}';
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean) as AiSynthesisOutput;
  }
}

class OpenAiProvider implements AiProvider {
  async synthesize(input: AiSynthesisInput): Promise<AiSynthesisOutput> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY is not set');

    const prompt = `You are RescueNet AI, an emergency intelligence assistant. A user asked: "${input.userQuery}".
Location: ${JSON.stringify(input.location)}.
Data collected from specialist agents: ${JSON.stringify(input.agentResults)}.

Respond ONLY with JSON matching this shape, no prose, no markdown fences:
{"summary": string, "recommendations": string[], "riskLevel": "low"|"moderate"|"high"|"severe"}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as any;
    const text = data.choices?.[0]?.message?.content ?? '{}';
    return JSON.parse(text) as AiSynthesisOutput;
  }
}

export function getAiProvider(): AiProvider {
  const provider = (process.env.AI_PROVIDER || 'mock').toLowerCase();
  if (provider === 'anthropic') return new AnthropicAiProvider();
  if (provider === 'openai') return new OpenAiProvider();
  return new MockAiProvider();
}

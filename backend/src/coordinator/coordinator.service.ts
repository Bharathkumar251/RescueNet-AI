import { AGENT_REGISTRY, AgentName } from './agent-registry';
import { parseIntent } from './intent-parser';
import { getAiProvider } from '@/ai/ai-provider';

export interface CoordinatorRequest {
  query: string;
  lat: number;
  lng: number;
  locationLabel?: string;
}

export interface CoordinatorReport {
  query: string;
  location: { lat: number; lng: number; label?: string };
  agentsConsulted: AgentName[];
  dataSources: { agent: AgentName; status: 'ok' | 'error' | 'not_implemented' }[];
  agentResults: Record<string, unknown>;
  confidenceScore: number; // 0-100
  summary: string;
  recommendations: string[];
  riskLevel: 'low' | 'moderate' | 'high' | 'severe';
  generatedAt: string;
}

/**
 * The AI Coordinator: the orchestration brain of the platform.
 *
 *   query -> parseIntent() -> [agent names] -> run each agent in parallel ->
 *   merge results -> AI provider synthesizes one structured report ->
 *   attach confidence score + data source list.
 */
export class CoordinatorService {
  private aiProvider = getAiProvider();

  async handleQuery(req: CoordinatorRequest): Promise<CoordinatorReport> {
    const agentNames = parseIntent(req.query);
    const agentResults: Record<string, unknown> = {};
    const dataSources: CoordinatorReport['dataSources'] = [];

    const settled = await Promise.allSettled(
      agentNames.map(async (name) => {
        const agent = AGENT_REGISTRY.find((a) => a.name === name);
        if (!agent) throw new Error(`Unknown agent ${name}`);
        const result = await agent.run({ lat: req.lat, lng: req.lng });
        return { name, result };
      }),
    );

    for (let i = 0; i < settled.length; i++) {
      const name = agentNames[i];
      const outcome = settled[i];
      if (outcome.status === 'fulfilled') {
        agentResults[name] = outcome.value.result;
        dataSources.push({ agent: name, status: 'ok' });
      } else {
        dataSources.push({ agent: name, status: 'error' });
      }
    }

    const synthesis = await this.aiProvider.synthesize({
      userQuery: req.query,
      location: { lat: req.lat, lng: req.lng, label: req.locationLabel },
      agentResults,
    });

    const successCount = dataSources.filter((d) => d.status === 'ok').length;
    const confidenceScore = agentNames.length === 0 ? 0 : Math.round((successCount / agentNames.length) * 100);

    return {
      query: req.query,
      location: { lat: req.lat, lng: req.lng, label: req.locationLabel },
      agentsConsulted: agentNames,
      dataSources,
      agentResults,
      confidenceScore,
      summary: synthesis.summary,
      recommendations: synthesis.recommendations,
      riskLevel: synthesis.riskLevel,
      generatedAt: new Date().toISOString(),
    };
  }
}

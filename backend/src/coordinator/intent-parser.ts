import { AGENT_REGISTRY, AgentName } from './agent-registry';

/**
 * Very small, dependency-free intent parser: scores each registered,
 * implemented agent by keyword overlap with the user's query and returns
 * the ones that matched. If nothing matches, defaults to weather + flood so
 * a bare "is my area safe?" still produces a useful report.
 *
 * This is intentionally simple (no external NLU call) so the coordinator
 * has zero latency/cost on the routing step itself — the AI provider is
 * reserved for synthesizing the final report, not for routing.
 */
export function parseIntent(query: string): AgentName[] {
  const q = query.toLowerCase();
  const matched: AgentName[] = [];

  for (const agent of AGENT_REGISTRY) {
    if (!agent.implemented) continue;
    if (agent.keywords.some((kw) => q.includes(kw))) {
      matched.push(agent.name);
    }
  }

  if (matched.length === 0) {
    return ['weather', 'flood'];
  }

  return Array.from(new Set(matched));
}

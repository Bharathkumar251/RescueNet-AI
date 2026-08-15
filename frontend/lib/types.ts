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

export type RiskLevel = 'low' | 'moderate' | 'high' | 'severe';

export interface DataSource {
  agent: AgentName;
  status: 'ok' | 'error' | 'not_implemented';
}

export interface CoordinatorReport {
  query: string;
  location: { lat: number; lng: number; label?: string };
  agentsConsulted: AgentName[];
  dataSources: DataSource[];
  agentResults: Record<string, any>;
  confidenceScore: number;
  summary: string;
  recommendations: string[];
  riskLevel: RiskLevel;
  generatedAt: string;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  report?: CoordinatorReport;
}

import { Panel } from '@/components/ui/Panel';
import { Badge } from '@/components/ui/Badge';

const TIERS = [
  {
    name: 'Free coordinator',
    price: '$0',
    unit: '/ query',
    desc: 'Ask the AI Coordinator anything. It orchestrates agents in-process — you never pay the x402 toll directly.',
    features: ['Unlimited chat queries', 'Merged emergency reports', 'Confidence scoring', 'Map + risk dashboard'],
  },
  {
    name: 'Pay-per-call agents',
    price: '0.01–0.02',
    unit: 'ALGO / call',
    desc: 'Hit an agent endpoint directly (for your own integration) and settle its x402 toll per request.',
    features: ['Weather — 0.01 ALGO', 'Flood prediction — 0.02 ALGO', 'Hospital finder — 0.01 ALGO', 'Simulated or live settlement'],
    highlighted: true,
  },
  {
    name: 'Developer / hackathon',
    price: 'Self-hosted',
    unit: '',
    desc: 'Clone the repo, run everything locally with mock providers — zero API keys, zero cost, full demo.',
    features: ['Deterministic mock data', 'x402 simulated mode', 'Full Prisma schema included', 'MIT-style hackathon use'],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="border-b border-line bg-panel/30 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <span className="font-mono text-xs uppercase tracking-widest text-data">Pricing</span>
        <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Metered by the call, not the seat
        </h2>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {TIERS.map((t) => (
            <Panel
              key={t.name}
              className={`p-7 ${t.highlighted ? 'border-signal/50 bg-panel2' : ''}`}
            >
              {t.highlighted && <Badge tone="high" className="mb-4">Most metered</Badge>}
              <h3 className="font-display text-2xl font-bold tracking-tight">{t.name}</h3>
              <div className="mt-3 flex items-baseline gap-1 font-mono">
                <span className="text-3xl text-paper">{t.price}</span>
                <span className="text-sm text-fog">{t.unit}</span>
              </div>
              <p className="mt-3 text-sm text-fog">{t.desc}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-fog">
                    <span className="h-1 w-1 rounded-full bg-data" />
                    {f}
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      </div>
    </section>
  );
}

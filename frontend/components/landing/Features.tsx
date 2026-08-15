import { CloudRain, HeartPulse, Route, Satellite, ShieldCheck, Newspaper } from 'lucide-react';
import { Panel } from '@/components/ui/Panel';

const FEATURES = [
  {
    icon: CloudRain,
    title: 'Flood & weather intelligence',
    body: 'Live rainfall, wind, and terrain-risk modeling combine into a single 0–100 flood risk score with plain-language reasoning.',
  },
  {
    icon: HeartPulse,
    title: 'Hospitals & shelters, ranked by distance',
    body: 'The Hospital Finder Agent returns the nearest emergency-capable facilities, sorted and mapped, the moment you ask.',
  },
  {
    icon: Route,
    title: 'Evacuation routing',
    body: 'The Emergency Route Agent (in progress) will chart the safest path out, avoiding reported closures and hazard zones.',
  },
  {
    icon: Satellite,
    title: 'Satellite verification',
    body: 'The Satellite Analysis Agent (in progress) cross-checks ground reports against recent imagery for disasters like wildfire spread.',
  },
  {
    icon: Newspaper,
    title: 'News verification',
    body: 'The News Verification Agent (in progress) flags unconfirmed rumors so you act on facts, not panic.',
  },
  {
    icon: ShieldCheck,
    title: 'Pay-per-call data, not subscriptions',
    body: 'Every premium agent is metered with x402: you settle a micropayment only for the specific data you actually pull.',
  },
];

export function Features() {
  return (
    <section id="agents" className="border-b border-line bg-panel/30 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-widest text-data">Capabilities</span>
          <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            Ten specialists.
            <br /> One coordinator.
          </h2>
          <p className="mt-4 text-fog">
            Three agents are live in this build — Weather, Flood Prediction, and Hospital
            Finder. The other seven are registered and wired for intent-routing;
            adding one is a drop-in service + route, no coordinator changes required.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Panel key={f.title} className="p-6 transition-colors hover:border-data/40">
              <f.icon className="h-6 w-6 text-signal" strokeWidth={1.75} />
              <h3 className="mt-4 font-display text-xl font-bold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fog">{f.body}</p>
            </Panel>
          ))}
        </div>
      </div>
    </section>
  );
}

import { Waves, Flame, Activity, Wind, CloudRain, Car } from 'lucide-react';

const DISASTERS = [
  { icon: Waves, label: 'Floods' },
  { icon: Activity, label: 'Earthquakes' },
  { icon: Flame, label: 'Wildfires' },
  { icon: Wind, label: 'Cyclones' },
  { icon: CloudRain, label: 'Heavy rain' },
  { icon: Car, label: 'Road accidents' },
];

export function SupportedDisasters() {
  return (
    <section className="border-b border-line bg-panel/30 py-20">
      <div className="mx-auto max-w-7xl px-6">
        <span className="font-mono text-xs uppercase tracking-widest text-data">Coverage</span>
        <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Built for every kind of emergency
        </h2>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {DISASTERS.map((d) => (
            <div
              key={d.label}
              className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-8 text-center transition-colors hover:border-signal/40"
            >
              <d.icon className="h-7 w-7 text-signal" strokeWidth={1.75} />
              <span className="font-mono text-xs uppercase tracking-wide text-fog">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

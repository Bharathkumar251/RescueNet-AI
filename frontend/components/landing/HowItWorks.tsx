const STEPS = [
  {
    n: '01',
    title: 'You ask',
    body: '"Is my area safe from flooding?" — typed or GPS-triggered, from the chat dashboard.',
  },
  {
    n: '02',
    title: 'Coordinator parses intent',
    body: 'The AI Coordinator matches your query against the agent registry and picks exactly which specialists to call — no wasted calls.',
  },
  {
    n: '03',
    title: 'Agents settle via x402',
    body: 'Each premium agent responds 402 Payment Required, the coordinator settles a micropayment, and the agent returns live data.',
  },
  {
    n: '04',
    title: 'One report, synthesized',
    body: 'Results merge into a single AI-written brief: risk level, confidence score, data sources, and concrete recommendations.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-b border-line py-24">
      <div className="mx-auto max-w-7xl px-6">
        <span className="font-mono text-xs uppercase tracking-widest text-data">Pipeline</span>
        <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          How a query becomes a decision
        </h2>

        <div className="mt-14 grid gap-0 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.n} className="relative border-t border-line py-8 pr-6 lg:border-t-0 lg:border-l lg:py-0 lg:pl-6">
              <span className="font-mono text-sm text-signal">{s.n}</span>
              <h3 className="mt-3 font-display text-2xl font-bold tracking-tight">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fog">{s.body}</p>
              {i < STEPS.length - 1 && (
                <div className="absolute -right-px top-8 hidden h-px w-6 bg-line lg:block" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

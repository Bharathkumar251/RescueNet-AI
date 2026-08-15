import { Panel } from '@/components/ui/Panel';

const SNIPPET = `$ curl "https://api.rescuenet.ai/api/weather?lat=19.07&lng=72.87"
HTTP/1.1 402 Payment Required
{
  "x402Version": 1,
  "accepts": [{
    "scheme": "exact",
    "network": "algorand-testnet",
    "maxAmountRequired": "0.01",
    "asset": "ALGO",
    "payTo": "RESCUENET_WALLET...",
    "resource": "/api/weather?lat=19.07&lng=72.87"
  }]
}

# wallet settles the payment, then retries with proof:
$ curl "https://api.rescuenet.ai/api/weather?lat=19.07&lng=72.87" \\
    -H "X-PAYMENT: <base64 payment proof>"
HTTP/1.1 200 OK
{ "agent": "weather", "data": { "condition": "light rain", ... } }`;

export function DeveloperApi() {
  return (
    <section id="api" className="border-b border-line py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-2">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest text-data">Developer API</span>
          <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            Every agent is a plain REST endpoint
          </h2>
          <p className="mt-4 text-fog">
            No SDK required. Hit the endpoint, receive a 402 challenge with
            price and recipient, settle it, retry with an{' '}
            <code className="rounded bg-panel2 px-1.5 py-0.5 font-mono text-sm text-data">X-PAYMENT</code>{' '}
            header. The coordinator&apos;s own <code className="rounded bg-panel2 px-1.5 py-0.5 font-mono text-sm text-data">/api/coordinator/query</code>{' '}
            route is free — it calls agents in-process so it never pays its own toll.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 font-mono text-xs">
            {['GET /api/weather', 'GET /api/flood', 'GET /api/hospital', 'POST /api/coordinator/query'].map((r) => (
              <div key={r} className="rounded-lg border border-line bg-panel2 px-3 py-2 text-fog">{r}</div>
            ))}
          </div>
        </div>

        <Panel className="overflow-x-auto p-6">
          <pre className="font-mono text-xs leading-relaxed text-fog">
            <code>{SNIPPET}</code>
          </pre>
        </Panel>
      </div>
    </section>
  );
}

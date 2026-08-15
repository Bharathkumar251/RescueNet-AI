'use client';

import { useState } from 'react';
import { CheckCircle2, Circle, Loader2, ExternalLink, Zap, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { runRealX402Flow, X402Status, X402FlowResult } from '@/lib/api';

const STEPS: { key: X402Status; label: string }[] = [
  { key: 'payment_required', label: 'Payment Required' },
  { key: 'wallet_connected', label: 'Wallet Connected' },
  { key: 'payment_submitted', label: 'Payment Submitted' },
  { key: 'payment_verified', label: 'Payment Verified' },
  { key: 'unlocked', label: 'Emergency Data Unlocked' },
];

const AGENTS: { key: 'weather' | 'flood' | 'hospital'; label: string }[] = [
  { key: 'weather', label: 'Weather' },
  { key: 'flood', label: 'Flood' },
  { key: 'hospital', label: 'Hospital' },
];

export function X402PaymentDemo() {
  const [agent, setAgent] = useState<'weather' | 'flood' | 'hospital'>('weather');
  const [status, setStatus] = useState<X402Status>('idle');
  const [result, setResult] = useState<Partial<X402FlowResult>>({});
  const [running, setRunning] = useState(false);

  const stepIndex = STEPS.findIndex((s) => s.key === status);

  async function run() {
    setRunning(true);
    setStatus('payment_required');
    setResult({});
    try {
      const final = await runRealX402Flow(agent, 19.076, 72.8777, (s, partial) => {
        setStatus(s);
        setResult((prev) => ({ ...prev, ...partial }));
      });
      setResult(final);
    } finally {
      setRunning(false);
    }
  }

  return (
    <Panel className="p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-signal" />
          <span className="font-mono text-xs uppercase tracking-widest text-fog">
            x402 Payment Demo — Algorand TestNet
          </span>
        </div>
        <div className="flex gap-1.5">
          {AGENTS.map((a) => (
            <button
              key={a.key}
              onClick={() => setAgent(a.key)}
              disabled={running}
              className={clsx(
                'rounded-full border px-2.5 py-1 font-mono text-xs',
                agent === a.key ? 'border-signal/50 text-signal' : 'border-line text-fog hover:text-paper',
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm text-fog">
        Calls the real <code className="rounded bg-panel2 px-1 py-0.5 font-mono text-xs text-data">GET /api/{agent}</code>{' '}
        endpoint directly (bypassing the free coordinator). The backend&apos;s TestNet demo wallet signs and
        submits an actual Algorand payment; the server then verifies it against the Algorand Indexer before
        returning data.
      </p>

      <div className="mt-6 space-y-3">
        {STEPS.map((s, i) => {
          const done = status === 'error' ? i < stepIndex : i <= stepIndex && status !== 'idle';
          const active = status !== 'error' && i === stepIndex && running;
          return (
            <div key={s.key} className="flex items-center gap-3">
              {active ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-data" />
              ) : done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-line" />
              )}
              <span className={clsx('font-mono text-xs', done ? 'text-paper' : 'text-fog')}>{s.label}</span>
            </div>
          );
        })}
      </div>

      {status === 'error' && (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-alert/30 bg-alert/10 p-3 text-xs text-alert">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{result.error}</span>
        </div>
      )}

      {result.txId && (
        <div className="mt-5 space-y-2 rounded-lg border border-line bg-panel2 p-3 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-fog">Transaction</span>
            {result.simulated ? (
              <span className="rounded-full border border-warn/30 bg-warn/10 px-2 py-0.5 text-warn">SIMULATED — no chain lookup</span>
            ) : (
              <span className="rounded-full border border-ok/30 bg-ok/10 px-2 py-0.5 text-ok">REAL — verified on-chain</span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-fog">Transaction ID</span>
            <span className="text-paper">{result.txId.slice(0, 18)}…</span>
          </div>
          {result.confirmedRound !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-fog">Confirmed round</span>
              <span className="text-paper">{result.confirmedRound}</span>
            </div>
          )}
          {result.explorerUrl && (
            <a
              href={result.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 pt-1 text-data hover:underline"
            >
              Verify independently on Algorand TestNet Explorer <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      <Button onClick={run} disabled={running} className="mt-5 w-full justify-center">
        {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
        {running ? 'Running…' : 'Run real x402 payment'}
      </Button>

      <p className="mt-3 text-center text-xs text-fog">
        With a funded <code className="text-data">DEMO_WALLET_MNEMONIC</code> and{' '}
        <code className="text-data">X402_MODE=live</code> on the backend, this submits and verifies a real
        Algorand TestNet transaction. Otherwise it demonstrates the same request/response shape with a clearly
        labeled simulated proof — see docs/SETUP.md.
      </p>
    </Panel>
  );
}

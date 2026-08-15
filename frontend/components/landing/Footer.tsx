import Link from 'next/link';
import { Radio } from 'lucide-react';

export function Footer() {
  return (
    <footer className="py-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-line pb-10 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-signal" strokeWidth={2.5} />
            <span className="font-display text-lg font-bold uppercase tracking-wide">
              RescueNet <span className="text-signal">AI</span>
            </span>
          </div>
          <div className="flex gap-8 text-sm text-fog">
            <a href="#agents" className="hover:text-paper">Agents</a>
            <a href="#pricing" className="hover:text-paper">Pricing</a>
            <a href="#api" className="hover:text-paper">Developer API</a>
            <Link href="/dashboard" className="hover:text-paper">Dashboard</Link>
          </div>
        </div>
        <div className="mt-8 flex flex-col justify-between gap-4 text-xs text-fog sm:flex-row">
          <span>Built for the Algorand x402 Global Challenge. Not a substitute for official emergency services.</span>
          <span className="font-mono">In a real emergency, always call your local emergency number first.</span>
        </div>
      </div>
    </footer>
  );
}

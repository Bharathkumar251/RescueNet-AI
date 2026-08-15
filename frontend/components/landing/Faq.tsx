'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import clsx from 'clsx';

const FAQS = [
  {
    q: 'Is RescueNet AI a blockchain application?',
    a: 'No. It\'s a Web2 AI SaaS platform. Algorand and x402 are used only to meter and settle micropayments on premium data endpoints — the coordination, agents, and reports are ordinary REST + AI services.',
  },
  {
    q: 'What happens if I don\'t pay the x402 toll?',
    a: 'Direct calls to a premium agent endpoint (e.g. GET /api/weather) return HTTP 402 with a machine-readable payment challenge. The free /api/coordinator/query endpoint used by the chat UI calls agents in-process, so end users chatting with the assistant never see a 402.',
  },
  {
    q: 'Do I need API keys to run this locally?',
    a: 'No. Every agent and the AI synthesis step fall back to deterministic mock data/logic when no key is set, so the full pipeline — including the x402 402→200 flow — runs out of the box.',
  },
  {
    q: 'How do I add one of the remaining seven agents?',
    a: 'Copy the folder structure of an existing agent (types/service/controller/routes), mount its router behind an x402() gate in routes/index.ts, and add one entry to the agent registry with its keywords. The coordinator and intent parser need no changes.',
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="border-b border-line py-24">
      <div className="mx-auto max-w-3xl px-6">
        <span className="font-mono text-xs uppercase tracking-widest text-data">FAQ</span>
        <h2 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Questions, answered
        </h2>

        <div className="mt-10 divide-y divide-line border-y border-line">
          {FAQS.map((f, i) => (
            <div key={f.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between py-5 text-left"
                aria-expanded={open === i}
              >
                <span className="font-display text-lg font-bold tracking-tight">{f.q}</span>
                <ChevronDown
                  className={clsx('h-5 w-5 shrink-0 text-fog transition-transform', open === i && 'rotate-180 text-signal')}
                />
              </button>
              {open === i && <p className="pb-5 text-sm leading-relaxed text-fog">{f.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { Radio, ArrowLeft } from 'lucide-react';
import { ChatInterface } from '@/components/dashboard/ChatInterface';
import { EmergencyReportCard } from '@/components/dashboard/EmergencyReportCard';
import { X402PaymentDemo } from '@/components/dashboard/X402PaymentDemo';
import { CoordinatorReport } from '@/lib/types';

// Leaflet touches `window` at import time, so the map must never render on
// the server.
const MapView = dynamic(() => import('@/components/dashboard/MapView').then((m) => m.MapView), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-2xl border border-line bg-panel font-mono text-xs text-fog">
      Loading map…
    </div>
  ),
});

export default function DashboardPage() {
  const [report, setReport] = useState<CoordinatorReport | null>(null);

  return (
    <div className="flex h-screen flex-col bg-void">
      <header className="flex items-center justify-between border-b border-line px-6 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-1.5 text-xs text-fog hover:text-paper">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
          <div className="h-4 w-px bg-line" />
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-signal" strokeWidth={2.5} />
            <span className="font-display text-lg font-bold uppercase tracking-wide">
              RescueNet <span className="text-signal">AI</span>
            </span>
          </div>
        </div>
        <span className="font-mono text-xs text-fog">Emergency Intelligence Hub · Dashboard</span>
      </header>

      <main className="grid flex-1 gap-4 overflow-hidden p-4 lg:grid-cols-[380px_1fr_360px]">
        <div className="min-h-0">
          <ChatInterface onReport={setReport} />
        </div>

        <div className="min-h-[320px]">
          <MapView report={report} />
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto risk-tile">
          {report ? (
            <EmergencyReportCard report={report} />
          ) : (
            <div className="flex items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center font-mono text-xs text-fog">
              Ask a question in the chat to generate an emergency report here.
            </div>
          )}
          <X402PaymentDemo />
        </div>
      </main>
    </div>
  );
}

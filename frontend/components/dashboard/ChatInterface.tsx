'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, LocateFixed, Loader2, Radio } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { askCoordinator, ApiError } from '@/lib/api';
import { ChatTurn, CoordinatorReport } from '@/lib/types';

const SUGGESTIONS = [
  'Is my area safe?',
  'Is there any flood risk nearby?',
  'Find the nearest hospitals',
  'Show emergency preparedness checklist',
];

let idCounter = 0;
const nextId = () => `turn-${++idCounter}-${Date.now()}`;

export function ChatInterface({ onReport }: { onReport: (report: CoordinatorReport) => void }) {
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: nextId(),
      role: 'assistant',
      content:
        "I'm RescueNet AI. Ask about flood risk, nearby hospitals, weather, or type \"is my area safe?\" and I'll coordinate the right agents for you.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState({ lat: 19.076, lng: 72.8777, label: 'Mumbai, India' });
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns, loading]);

  function useGps() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'Current GPS location' });
    });
  }

  async function send(query: string) {
    if (!query.trim() || loading) return;
    const userTurn: ChatTurn = { id: nextId(), role: 'user', content: query };
    setTurns((t) => [...t, userTurn]);
    setInput('');
    setLoading(true);

    try {
      const report = await askCoordinator({ query, lat: coords.lat, lng: coords.lng, locationLabel: coords.label });
      onReport(report);
      setTurns((t) => [
        ...t,
        { id: nextId(), role: 'assistant', content: report.summary, report },
      ]);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not reach the coordinator backend. Is it running on the configured API URL?';
      setTurns((t) => [...t, { id: nextId(), role: 'assistant', content: message }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-signal" />
          <span className="font-mono text-xs uppercase tracking-widest text-fog">AI Coordinator Chat</span>
        </div>
        <button
          onClick={useGps}
          className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1 font-mono text-xs text-fog hover:border-data/50 hover:text-data"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          Use GPS
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5 risk-tile">
        {turns.map((t) => (
          <div key={t.id} className={t.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={
                t.role === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-signal px-4 py-2.5 text-sm text-void'
                  : 'max-w-[85%] rounded-2xl rounded-bl-sm border border-line bg-panel2 px-4 py-2.5 text-sm text-paper'
              }
            >
              {t.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 font-mono text-xs text-fog">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Dispatching agents…
          </div>
        )}
      </div>

      {turns.length <= 1 && (
        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-line px-3 py-1.5 font-mono text-xs text-fog hover:border-signal/50 hover:text-signal"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-line p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about flood risk, hospitals, weather…"
          className="flex-1 rounded-lg border border-line bg-panel2 px-4 py-2.5 text-sm text-paper placeholder:text-fog focus:border-data/50 focus:outline-none"
        />
        <Button type="submit" disabled={loading || !input.trim()} className="px-4">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Panel>
  );
}

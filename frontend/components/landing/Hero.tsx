'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Badge } from '@/components/ui/Badge';

const TICKER_ITEMS = [
  'FLOOD', 'EARTHQUAKE', 'WILDFIRE', 'CYCLONE', 'HEAVY RAIN', 'ROAD ACCIDENT',
  'LANDSLIDE', 'STORM SURGE', 'HEATWAVE', 'TSUNAMI WATCH',
];

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.09, duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div className="bg-scanline pointer-events-none absolute inset-0 opacity-40" />
      <div className="absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-signal/10 blur-[120px]" />

      {/* Ticker */}
      <div className="relative border-b border-line bg-panel/50 py-2">
        <div className="flex whitespace-nowrap">
          <div className="flex animate-ticker gap-8 font-mono text-xs tracking-widest text-fog">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span key={i} className="flex items-center gap-2">
                <span className="h-1 w-1 rounded-full bg-signal" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28">
        <div>
          <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}>
            <Badge tone="ok" className="mb-6">
              <span className="h-1.5 w-1.5 animate-pulse_dot rounded-full bg-ok" />
              Live · x402 agent network operational
            </Badge>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={1}
            className="font-display text-6xl font-bold uppercase leading-[0.95] tracking-tight text-paper sm:text-7xl"
          >
            One question.
            <br />
            <span className="text-signal">Ten agents.</span>
            <br />
            One decision.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={2}
            className="mt-6 max-w-lg text-lg text-fog"
          >
            Ask RescueNet AI what&apos;s happening where you are. The coordinator
            dispatches specialist AI agents over x402-metered endpoints, merges
            what comes back, and hands you one clear, confidence-scored
            emergency report — in seconds.
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="show"
            custom={3}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <Link href="/dashboard">
              <Button className="text-base">
                Ask RescueNet AI <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="secondary" className="text-base">
                See how it works
              </Button>
            </a>
          </motion.div>
        </div>

        {/* Signature element: live SITSTAT console tile */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <Panel className="overflow-hidden shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="font-mono text-xs uppercase tracking-widest text-fog">
                SITSTAT // Situation Status
              </span>
              <span className="flex items-center gap-1.5 font-mono text-xs text-ok">
                <span className="h-1.5 w-1.5 animate-pulse_dot rounded-full bg-ok" />
                LIVE
              </span>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex items-center gap-2 font-mono text-sm text-fog">
                <MapPin className="h-4 w-4 text-data" />
                19.0760° N, 72.8777° E — Mumbai, IN
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-mono text-fog">
                  <span>CONFIDENCE SCORE</span>
                  <span className="text-paper">92%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-panel2">
                  <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-data to-ok" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-line bg-panel2 p-3">
                  <div className="text-xs font-mono text-fog">RISK LEVEL</div>
                  <Badge tone="moderate" className="mt-1.5">Moderate</Badge>
                </div>
                <div className="rounded-lg border border-line bg-panel2 p-3">
                  <div className="text-xs font-mono text-fog">AGENTS CONSULTED</div>
                  <div className="mt-1.5 font-mono text-sm text-paper">3 / 3 ok</div>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-line bg-panel2 p-3 font-mono text-xs text-fog">
                <div className="flex justify-between"><span>weather</span><span className="text-ok">200 · settled</span></div>
                <div className="flex justify-between"><span>flood</span><span className="text-ok">200 · settled</span></div>
                <div className="flex justify-between"><span>hospital</span><span className="text-ok">200 · settled</span></div>
              </div>

              <p className="text-sm text-fog">
                &quot;Rainfall trending upward near your coastline. 5 hospitals
                within 3km, closest is Unity Trauma Hospital. Avoid low-lying
                underpasses tonight.&quot;
              </p>
            </div>
          </Panel>
        </motion.div>
      </div>
    </section>
  );
}

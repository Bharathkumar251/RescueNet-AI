import Link from 'next/link';
import { Radio } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-void/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <Radio className="h-5 w-5 text-signal" strokeWidth={2.5} />
          <span className="font-display text-xl font-bold uppercase tracking-wide">
            RescueNet <span className="text-signal">AI</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-fog md:flex">
          <a href="#agents" className="hover:text-paper">Agents</a>
          <a href="#how-it-works" className="hover:text-paper">How it works</a>
          <a href="#pricing" className="hover:text-paper">Pricing</a>
          <a href="#api" className="hover:text-paper">Developer API</a>
        </nav>
        <Link href="/dashboard">
          <Button className="text-xs">Open Dashboard</Button>
        </Link>
      </div>
    </header>
  );
}

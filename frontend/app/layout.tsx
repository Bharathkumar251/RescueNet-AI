import type { Metadata } from 'next';
import { Big_Shoulders_Display, Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const display = Big_Shoulders_Display({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const body = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'RescueNet AI — Emergency Intelligence Hub',
  description:
    'AI-powered emergency intelligence: ask about flood risk, nearby hospitals, weather, and evacuation guidance. Multi-agent orchestration settled with x402 micropayments.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="font-body bg-void text-paper antialiased">{children}</body>
    </html>
  );
}

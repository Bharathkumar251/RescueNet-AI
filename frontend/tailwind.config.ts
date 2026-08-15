import type { Config } from 'tailwindcss';

// RescueNet AI design tokens — "mission control" direction:
// a live emergency-operations console, not a marketing gradient page.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#0A0E14',      // page background — deep charcoal-blue, not pure black
        panel: '#121826',     // card / panel surfaces
        panel2: '#1A2233',    // raised panel surfaces (hover, nested cards)
        line: '#232C3D',      // hairline borders
        signal: '#FF6B35',    // primary accent — signal amber (action, CTAs)
        data: '#29D3C6',      // secondary accent — data cyan (live data, map, links)
        alert: '#FF3B4E',     // severe risk / critical state
        warn: '#FFB020',      // moderate risk
        ok: '#34D399',        // low risk / healthy state
        paper: '#F3F5F8',     // headline / primary text on dark
        fog: '#8A94A6',       // muted / secondary text
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      backgroundImage: {
        scanline: 'repeating-linear-gradient(180deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 1px, transparent 1px, transparent 3px)',
      },
      keyframes: {
        pulse_dot: {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(255,107,53,0.5)' },
          '50%': { opacity: '0.6', boxShadow: '0 0 0 6px rgba(255,107,53,0)' },
        },
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pulse_dot: 'pulse_dot 2s ease-in-out infinite',
        ticker: 'ticker 28s linear infinite',
        rise: 'rise 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;

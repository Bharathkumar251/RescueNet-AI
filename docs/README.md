# RescueNet AI — Emergency Intelligence Hub

An AI-powered Emergency Intelligence Platform built for the **Algorand x402 Global
Challenge**. Ask a plain-English question about your safety during a flood,
storm, or other emergency; an AI Coordinator dispatches the right specialist
agents, settles their x402 micropayments on **Algorand TestNet**, merges the
results, and hands back one confidence-scored report.

> **This is not a blockchain application.** It's a Web2 AI SaaS platform.
> Algorand x402 is used only to meter and settle micropayments on premium
> data endpoints.

## What's in this MVP

| Layer | Status |
|---|---|
| AI Coordinator (intent → agents → merge → report) | ✅ Working |
| Weather Agent | ✅ Working (mock fallback, OpenWeatherMap-ready) |
| Flood Prediction Agent | ✅ Working (rule-based risk model) |
| Hospital Finder Agent | ✅ Working (mock fallback, Google Places-ready) |
| x402 payment middleware | ✅ **Real Algorand TestNet verification** in `X402_MODE=live` — see below |
| Replay protection | ✅ Unique `txId` constraint (Prisma `Payment` table, or in-memory fallback) |
| Prisma schema (all 10 agents' tables) | ✅ Complete |
| Landing page, AI chat, map, report dashboard | ✅ Working |
| x402 payment status stepper in dashboard | ✅ Working — real or clearly-labeled simulated |
| Traffic / Shelter / Wildfire / Earthquake / Satellite / News / Route agents | 🔲 Registered, not yet implemented — see [Adding a new agent](#adding-a-new-agent) |
| Admin dashboard, auth, CI/CD, Docker | 🔲 Not included in this MVP — see `docs/DEPLOYMENT.md` |

## Is the x402 payment real?

**Yes, when configured for it — and honestly labeled when it isn't.**

- `X402_MODE=live` (recommended for anything you'd call "real x402"): the
  server verifies a transaction's `txId` directly against the Algorand
  TestNet Indexer — confirmed on-chain, correct recipient, correct amount,
  correct network — before returning data. Nothing about the payment is
  trusted from the client except the `txId` itself. See
  `docs/ARCHITECTURE.md` for the exact flow and `docs/SETUP.md` for wallet
  setup, funding, running it, and independently verifying a transaction on
  a block explorer.
- `X402_MODE=simulated` (the `.env.example` default): trusts client-supplied
  fields instead of checking the chain. This exists **only** for the Jest
  suite and network-restricted local dev — every response is labeled
  `"mode": "simulated"`, and the dashboard shows a `SIMULATED` badge rather
  than pretending it's a verified transaction.

This project previously shipped with `simulated` as the *only* mode, which
was an honest architecture demo but not a real payment integration — see
`docs/ARCHITECTURE.md` for what changed and why.

## Quick start

```bash
# 1. Backend
cd backend
cp .env.example .env
npm install
npm run dev          # http://localhost:4000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev           # http://localhost:3000
```

By default `X402_MODE=simulated`, so the dashboard runs completely out of
the box with no wallet setup. To see a **real** Algorand TestNet payment,
follow the wallet creation + funding steps in `docs/SETUP.md`, set
`X402_MODE=live` and `DEMO_WALLET_MNEMONIC`, then use the "x402 Payment
Demo" card on `/dashboard`.

## Try the x402 flow directly

```bash
curl "http://localhost:4000/api/weather?lat=19.07&lng=72.87"
# → HTTP 402 Payment Required, with a JSON payment challenge (includes "mode")

# In X402_MODE=live: pay for real, then retry with the resulting txId
npx tsx backend/src/scripts/demo-pay.ts 0.01
curl "http://localhost:4000/api/weather?lat=19.07&lng=72.87" \
  -H "X-PAYMENT: $(node -e "console.log(Buffer.from(JSON.stringify({txId:'<txId from demo-pay.ts>'})).toString('base64'))")"
# → HTTP 200 OK, weather data, only if that txId is a confirmed payment to
#   X402_PAY_TO_ADDRESS for >= the required amount on Algorand TestNet
```

## Project structure

```
rescuenet-ai/
├── backend/                 Express + TypeScript API
│   ├── src/
│   │   ├── agents/          weather/, flood/, hospital/ — each: types, service, controller, routes
│   │   ├── coordinator/     agent-registry, intent-parser, coordinator service/controller/routes
│   │   ├── ai/               pluggable AI provider (mock | anthropic | openai)
│   │   ├── payments/          algorand-verifier (real Indexer lookup), payment-store (replay protection)
│   │   ├── config/            algorand.ts — env-driven Algorand/x402 config
│   │   ├── scripts/           demo-pay.ts — signs + submits a real TestNet payment (CLI or dev route)
│   │   ├── middleware/        x402.middleware, security, error-handler
│   │   ├── lib/                prisma client singleton (lazy — safe without `prisma generate`)
│   │   └── routes/             route mounting, dev.routes (POST /api/dev/pay)
│   ├── prisma/schema.prisma   full data model (current + future agents)
│   └── tests/                  jest: x402 live-mode + simulated-mode + coordinator (20 tests, all passing)
├── frontend/                 Next.js 14 + TypeScript + Tailwind
│   ├── app/                   landing page, /dashboard
│   ├── components/
│   │   ├── landing/           Hero, Features, HowItWorks, Pricing, DeveloperApi, Faq, Footer
│   │   ├── dashboard/         ChatInterface, MapView (Leaflet), EmergencyReportCard, X402PaymentDemo
│   │   └── ui/                 Button, Panel, Badge
│   └── lib/                   api client (real x402 flow orchestration), shared types
└── docs/                      ARCHITECTURE, SETUP (wallet + funding + verification), DEPLOYMENT
```

## Adding a new agent

The registry pattern means a new agent is additive, not invasive:

1. Create `backend/src/agents/<name>/{<name>.types,service,controller,routes}.ts`
   following the pattern in `agents/weather/`.
2. Mount its router in `backend/src/routes/index.ts` behind
   `x402(price, 'ALGO', description, 'AGENT_ENUM_VALUE')` — the fourth
   argument records verified payments against that agent in the `Payment`
   table.
3. Add one entry to `AGENT_REGISTRY` in `backend/src/coordinator/agent-registry.ts`
   with its keywords and a `run()` that calls its service, and flip `implemented: true`.

No changes to `intent-parser.ts`, `coordinator.service.ts`, or the x402
verification logic are needed — all three iterate/apply generically. The
seven remaining agents (Traffic, Shelter, Wildfire, Earthquake, Satellite,
News, Route) already have placeholder entries with keywords pre-filled, and
their Prisma tables (`RoadClosure`, `Shelter`, `Disaster`, `Alert`) already
exist.

## Tech stack

**Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS, Framer Motion, Leaflet (react-leaflet)
**Backend:** Node.js, Express, TypeScript, Zod validation, algosdk
**Database:** PostgreSQL + Prisma (schema included; falls back to an in-memory payment store if `DATABASE_URL` is unset)
**Payments:** x402 protocol, verified directly against the Algorand TestNet Indexer (see "Is the x402 payment real?" above)
**AI:** Pluggable provider — deterministic mock by default, or Anthropic/OpenAI via env var

## Disclaimer

RescueNet AI is a hackathon MVP and is **not** a substitute for official
emergency services. In a real emergency, always contact your local emergency
number first.

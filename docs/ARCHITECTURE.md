# Architecture

## System overview

```
                        ┌─────────────────────────────┐
                        │        Next.js Frontend      │
                        │  Landing · Chat · Map · Report│
                        └───────────────┬───────────────┘
                                        │ POST /api/coordinator/query (free)
                                        ▼
                        ┌─────────────────────────────┐
                        │        AI Coordinator         │
                        │  1. parseIntent(query)        │
                        │  2. dispatch matched agents    │
                        │  3. merge results               │
                        │  4. AI provider synthesizes      │
                        │  5. attach confidence score       │
                        └───────┬────────┬────────┬────────┘
                                │        │        │  (in-process calls — no
                                ▼        ▼        ▼   x402 toll paid here)
                        ┌──────────┐┌──────────┐┌──────────┐
                        │ Weather   ││ Flood     ││ Hospital │  ... 7 more
                        │ Agent     ││ Agent     ││ Agent    │  registered,
                        └──────────┘└──────────┘└──────────┘  not yet built
                                │
                                │  Each agent's HTTP route (used by 3rd-party
                                ▼  developers calling directly) is gated:
                        ┌─────────────────────────────┐
                        │   x402 middleware             │
                        │   no X-PAYMENT → 402 challenge │
                        │   valid proof  → 200 + data     │
                        └─────────────────────────────┘
```

## Why the coordinator doesn't pay its own x402 toll

The x402 gate lives on the **public HTTP route** of each agent
(`GET /api/weather`, etc.) — that's the boundary a third-party developer or
another service would cross to consume the data. The Coordinator calls each
agent's **service layer directly, in-process** (see
`backend/src/coordinator/agent-registry.ts`), so the chat experience stays
free for end users while the metering still applies to raw API access. This
mirrors how a real x402 deployment would separate "internal orchestration"
from "external paid API."

## Request lifecycle (a single chat query)

1. User types "Is there any flood risk near me? Find nearest hospitals." and
   the frontend calls `POST /api/coordinator/query` with `{ query, lat, lng }`.
2. `intent-parser.ts` scores the query against each implemented agent's
   keyword list. Matches: `flood`, `hospital`.
3. `coordinator.service.ts` runs both agents' `run()` functions in parallel
   via `Promise.allSettled`, so one agent failing doesn't take down the
   whole report.
4. Each agent that succeeds contributes to `agentResults`; a `dataSources`
   list records per-agent `ok` / `error` status — this becomes the report's
   "data sources" panel.
5. The merged `agentResults` are handed to the pluggable **AI provider**
   (`ai/ai-provider.ts`) which returns `{ summary, recommendations, riskLevel }`.
   Default is a deterministic rule-based `MockAiProvider` so the whole
   pipeline runs with zero API keys; setting `AI_PROVIDER=anthropic` or
   `openai` swaps in a real model call with no other code changes.
6. `confidenceScore` is computed as `(agents that succeeded / agents consulted) × 100`.
7. The full `CoordinatorReport` JSON is returned and rendered by
   `EmergencyReportCard.tsx`; hospital coordinates (if any) are plotted on
   `MapView.tsx`.

## x402 payment flow (direct agent access) — REAL, Algorand TestNet

```
Client                    Agent route          x402 middleware        Algorand TestNet
  │  GET /api/weather?lat&lng   │                     │                       │
  │ ───────────────────────────▶│ ───────────────────▶│                       │
  │                              │   no X-PAYMENT       │                       │
  │ ◀───────── 402 + challenge (price, payTo, network) ┤                       │
  │                              │                     │                       │
  │  (wallet signs + submits a real `pay` transaction) │ ─────────────────────▶│
  │                              │                     │  ◀── confirmed txId ──│
  │                              │                     │                       │
  │  GET /api/weather                                  │                       │
  │  X-PAYMENT: base64({ txId })│                     │                       │
  │ ───────────────────────────▶│ ───────────────────▶│                       │
  │                              │  1. replay check     │                       │
  │                              │     (Payment.txId    │                       │
  │                              │      unique)          │                       │
  │                              │  2. GET Indexer      │ ─────────────────────▶│
  │                              │     /v2/transactions/│  ◀── txn record ──────│
  │                              │     {txId}            │                       │
  │                              │  3. check: confirmed, │                       │
  │                              │     receiver==payTo,  │                       │
  │                              │     amount>=price      │                       │
  │                              │  4. record settlement │                       │
  │ ◀───── 200 OK + data (X-PAYMENT-RESPONSE: txId) ────┤                       │
```

This is implemented in `backend/src/middleware/x402.middleware.ts`,
`backend/src/payments/algorand-verifier.ts`, and
`backend/src/payments/payment-store.ts`. Two modes:

- **`X402_MODE=live`** (what a real deployment should run): the middleware
  trusts nothing the client sends except the `txId`. Everything else —
  recipient, amount, confirmation, transaction type — is re-derived by
  querying the Algorand Indexer's own record of that transaction
  (`verifyAlgorandPayment()`). A `txId` that doesn't exist on TestNet, or
  exists but doesn't satisfy those checks, is rejected with a specific
  reason. Verified settlements are recorded in the `Payment` table (or an
  in-memory store if no `DATABASE_URL`), keyed uniquely by `txId` — a second
  request presenting the same `txId` is rejected as a replay **before** any
  chain lookup even happens, and the table's unique constraint is the
  authoritative guard against a race between two concurrent requests.
- **`X402_MODE=simulated`** (the `.env.example` default, and what the Jest
  suite runs against): skips the Indexer call and instead checks the
  client-supplied `amount`/`asset` fields directly. This exists solely so
  the request/response shape and rejection logic can be exercised in CI or
  a network-restricted environment without real TestNet funds — it must
  never be described as "real" or used as evidence of on-chain settlement.
  Every challenge and error response includes `"mode": "simulated"` or
  `"mode": "live"` so this is never ambiguous from the outside.

### No official/third-party x402 facilitator is used

Verification here talks directly to Algorand's own public Indexer
(AlgoNode's free TestNet endpoint) rather than a separate x402 facilitator
service. If the Algorand x402 Global Challenge specifies a required
facilitator, swap the body of `verifyAlgorandPayment()` in
`algorand-verifier.ts` for a call to that facilitator's verify endpoint —
it's the single isolated seam for this, same as before.

### What a non-custodial production flow would sign client-side

For this MVP, `backend/src/scripts/demo-pay.ts` and the dev-only
`POST /api/dev/pay` route sign and submit the payment using a TestNet-only
mnemonic held in the backend's environment, purely so the dashboard can
demonstrate a real settlement without a browser wallet integration (see
`docs/SETUP.md` "Security notes" for why this is explicitly demo-only). The
verification path (`x402.middleware.ts` / `algorand-verifier.ts`) doesn't
care how the transaction was signed — a production frontend would instead
have a real user's wallet (Pera, Defly, etc.) construct and sign the same
kind of `pay` transaction client-side, and only the resulting `txId` would
ever reach the backend.

## Data model

`backend/prisma/schema.prisma` includes tables for everything the full spec
describes, not just the three implemented agents:

- **Core**: `User`, `Chat`, `ChatMessage`, `EmergencyRequest` (one row per
  coordinator query — query, location, agents consulted, confidence,
  risk level, summary, recommendations, raw agent JSON)
- **Payments/usage**: `Payment` (x402 settlements), `ApiCall` (per-request
  logging for usage/analytics dashboards)
- **Implemented agents' data**: `Hospital`
- **Reserved for future agents**: `Shelter`, `RoadClosure` (Traffic/Route),
  `Disaster` + `Alert` (Earthquake/Wildfire/News), `Notification`,
  `AnalyticsSnapshot` (admin dashboard rollups)

The schema is designed so wiring up a new agent's persistence is additive —
no migration surprises for the tables that already exist.

## Extensibility pattern

Adding an agent touches exactly two places beyond its own folder:

1. `backend/src/routes/index.ts` — mount its router behind `x402(...)`.
2. `backend/src/coordinator/agent-registry.ts` — one `AgentDescriptor` entry.

`intent-parser.ts` and `coordinator.service.ts` iterate the registry
generically and require **no changes** — this is the "minimal code to add a
new agent" requirement from the brief, implemented as an actual registry
pattern rather than a promise in prose.

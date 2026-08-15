# Deployment Guide

Target setup: **Frontend → Vercel**, **Backend → Railway**, per the brief.

## Backend → Railway

1. Push the `backend/` folder to a Git repo (or connect the monorepo and set
   Railway's root directory to `backend`).
2. New Railway project → Deploy from GitHub repo.
3. Set the build/start commands (Railway usually auto-detects Node, but set
   explicitly if needed):
   - Build: `npm install && npm run build`
   - Start: `npm start`
4. Set environment variables in Railway's dashboard — copy every key from
   `backend/.env.example`. For a real deployment you almost certainly want:
   ```
   PORT=4000
   CORS_ORIGIN=https://your-frontend.vercel.app
   AI_PROVIDER=mock
   X402_MODE=live
   X402_NETWORK=testnet
   X402_PAY_TO_ADDRESS=<your Algorand TestNet receiving address>
   ALGOD_SERVER=https://testnet-api.algonode.cloud
   INDEXER_SERVER=https://testnet-idx.algonode.cloud
   DEMO_WALLET_MNEMONIC=<TestNet-only demo wallet, funded via the TestNet dispenser>
   ```
   `X402_MODE=simulated` is only appropriate for a build you explicitly
   want to demo without real settlement — don't ship that as your "live"
   deployment and call it real x402.
   Add a PostgreSQL plugin in Railway and set `DATABASE_URL` to its
   connection string so verified payments persist to the `Payment` table
   (unique `txId`) instead of the in-memory fallback.
5. Note the generated public URL (e.g. `https://rescuenet-backend.up.railway.app`)
   — the frontend needs it next.

## Frontend → Vercel

1. Import the repo into Vercel, set the root directory to `frontend`.
2. Framework preset: Next.js (auto-detected).
3. Environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://rescuenet-backend.up.railway.app
   ```
4. Deploy. Vercel's build environment has normal outbound network access, so
   the `next/font/google` fetches (Big Shoulders Display, Inter, IBM Plex
   Mono) succeed there even though they can't in a network-isolated sandbox.

## CORS

Make sure `CORS_ORIGIN` on the backend matches the exact Vercel URL
(including `https://`, no trailing slash) or the browser will block the
coordinator/agent calls.

## Going from MainNet-shaped demo to a production payment integration

`X402_MODE=live` already performs real on-chain verification against
Algorand TestNet — see `docs/ARCHITECTURE.md` for exactly how. What's still
demo-shaped, and would need to change before this touched real user funds:

1. **Replace the backend demo payer with a browser wallet.** Today
   `POST /api/dev/pay` (backend-held `DEMO_WALLET_MNEMONIC`) signs on the
   user's behalf, purely so the dashboard can demo a real settlement
   without a wallet-connect integration. A production frontend should
   instead integrate a non-custodial wallet (Pera Wallet Connect, Defly)
   so the transaction is signed client-side with the user's own key, and
   remove `/api/dev/pay` and `demoWalletMnemonic` entirely.
2. **Point at MainNet, not TestNet**, once you're ready for real value:
   `X402_NETWORK=mainnet`, `ALGOD_SERVER`/`INDEXER_SERVER` pointed at
   MainNet endpoints, and a MainNet `X402_PAY_TO_ADDRESS`.
3. **If the x402 Global Challenge requires a specific official
   facilitator** rather than direct Indexer verification, swap the body of
   `verifyAlgorandPayment()` in `backend/src/payments/algorand-verifier.ts`
   for a call to that facilitator's endpoint — it's the one isolated seam
   for this.
4. **Set `DATABASE_URL`** so verified payments persist durably (see above)
   rather than relying on the in-memory fallback.

## What's not included yet (see README for full scope)

Docker/Docker Compose, GitHub Actions CI, and an admin dashboard weren't
built for this MVP pass so that everything shipped could be verified
working rather than left as placeholders. If you want these next:

- **Docker**: two straightforward `Dockerfile`s (Node 18-alpine base,
  `npm ci && npm run build`, `CMD ["npm", "start"]`) plus a
  `docker-compose.yml` wiring backend + frontend + a `postgres:16` service
  would map directly onto the existing `npm run build` / `npm start`
  scripts in both packages.
- **CI**: a GitHub Actions workflow running `npm ci && npm run build && npm test`
  in `backend/` (tests already exist and pass) and `npm ci && npm run build`
  in `frontend/` on every PR.
- **Admin dashboard**: the Prisma schema already has `ApiCall`,
  `AnalyticsSnapshot`, and `Payment` tables to power it — it would be a new
  set of `/dashboard/admin/*` routes reading from those tables.

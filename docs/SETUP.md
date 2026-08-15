# Setup Guide

## Prerequisites

- Node.js 18.18+ (Next.js 14 requirement)
- npm 9+
- (Optional) PostgreSQL 14+ — only needed if you want verified x402
  settlements persisted durably to the `Payment` table. Without it, the
  backend falls back to a non-durable in-memory replay-protection store,
  which is fine for a local demo.

## 1. Backend

```bash
cd backend
cp .env.example .env
npm install
```

### Create an Algorand TestNet wallet (the recipient — `X402_PAY_TO_ADDRESS`)

You need an address that will receive payments. Generate one with algosdk
(already a backend dependency):

```bash
node -e "
const algosdk = require('algosdk');
const acct = algosdk.generateAccount();
console.log('ADDRESS: ', acct.addr.toString());
console.log('MNEMONIC:', algosdk.secretKeyToMnemonic(acct.sk));
"
```

Save the address into `.env` as `X402_PAY_TO_ADDRESS`. You don't need this
wallet's mnemonic for anything — it only ever *receives* funds.

### Create a demo payer wallet (optional — powers the dashboard's "Run real
x402 payment" button)

Generate a second address the same way. This one needs a mnemonic in
`.env` as `DEMO_WALLET_MNEMONIC`, because the backend uses it to sign and
submit a real payment on your behalf for the demo (see "Security notes"
below for why this is demo-only).

### Fund the demo payer wallet

TestNet ALGO is free. Use the official dispenser:

1. Go to https://bank.testnet.algorand.network
2. Paste the demo payer's address (not the pay-to address)
3. Request funds (a few ALGO is enough for many 0.01–0.02 ALGO demo payments)
4. Wait ~10 seconds, then verify the balance:
   ```bash
   curl "https://testnet-api.algonode.cloud/v2/accounts/<DEMO_PAYER_ADDRESS>"
   ```

### Configure `.env`

```env
X402_MODE=live                      # live = real on-chain verification (see note below)
X402_NETWORK=testnet
X402_PAY_TO_ADDRESS=<address from step above>
ALGOD_SERVER=https://testnet-api.algonode.cloud
INDEXER_SERVER=https://testnet-idx.algonode.cloud
DEMO_WALLET_MNEMONIC=<25-word mnemonic from step above>
```

> **`X402_MODE=simulated` is the `.env.example` default.** It skips the
> chain lookup entirely and trusts whatever the client claims — it exists
> only for the Jest suite and for trying the request/response shape without
> any wallet setup. Set `X402_MODE=live` for a real settlement flow. See
> `docs/ARCHITECTURE.md` for exactly what changes between the two modes.

Run it:

```bash
npm run dev      # tsx watch, http://localhost:4000
```

### Run the test suite

```bash
npm test
# 3 suites, 20 tests: x402 live-mode verification (mocked indexer),
# x402 simulated-mode (dev/test-only path), coordinator orchestration
```

### Perform a real payment from the command line

```bash
npx tsx src/scripts/demo-pay.ts 0.01
```

This builds, signs, and submits an actual `pay` transaction on Algorand
TestNet from your demo wallet to `X402_PAY_TO_ADDRESS`, waits for
confirmation, and prints the result as JSON — including a real `txId` and
an explorer URL. Retry a protected endpoint with that txId to see the full
loop close:

```bash
curl "http://localhost:4000/api/weather?lat=19.07&lng=72.87" \
  -H "X-PAYMENT: $(node -e "console.log(Buffer.from(JSON.stringify({txId:'<paste txId here>'})).toString('base64'))")"
```

### Verify the transaction on-chain independently

Don't just trust this server's word for it — check the transaction
yourself on a block explorer:

```
https://testnet.explorer.perawallet.app/tx/<txId>/
```

or query the public Indexer directly:

```bash
curl "https://testnet-idx.algonode.cloud/v2/transactions/<txId>"
```

You should see `confirmed-round` set, `payment-transaction.receiver`
matching your `X402_PAY_TO_ADDRESS`, and the amount in microAlgos.

### Build for production

```bash
npm run build   # tsc -> dist/, then tsc-alias rewrites @/ path aliases to
                 # relative imports so `node dist/server.js` resolves correctly
npm start
```

### (Optional) Wire up PostgreSQL for durable payment records

```bash
# set DATABASE_URL in .env, e.g.:
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rescuenet?schema=public"
npx prisma generate
npx prisma migrate dev --name init
```

With `DATABASE_URL` set, verified settlements are written to the `Payment`
table (unique constraint on `txId` — see `prisma/schema.prisma`), and
replay protection survives server restarts. Without it, replay protection
still works correctly within a single running process, via an in-memory
store — just not across restarts.

### (Optional) Real data providers

Set any of these in `.env` to replace mock agent data with live sources:

| Env var | Powers |
|---|---|
| `OPENWEATHER_API_KEY` | Weather Agent → real conditions via OpenWeatherMap |
| `GOOGLE_PLACES_API_KEY` | Hospital Agent → real nearby hospitals via Google Places |
| `ANTHROPIC_API_KEY` + `AI_PROVIDER=anthropic` | Coordinator report synthesis via Claude |
| `OPENAI_API_KEY` + `AI_PROVIDER=openai` | Coordinator report synthesis via GPT |

## 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev       # http://localhost:3000
```

`.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Open `http://localhost:3000/dashboard`. Below the emergency report panel is
an **"x402 Payment Demo — Algorand TestNet"** card. Pick an agent, click
**Run real x402 payment**, and watch the status stepper move through:

```
Payment Required → Wallet Connected → Payment Submitted →
Payment Verified → Emergency Data Unlocked
```

If the backend has a funded `DEMO_WALLET_MNEMONIC` and `X402_MODE=live`,
this is a genuine signed-and-verified TestNet transaction, and the result
panel shows the real `txId`, confirmed round, and a link to independently
verify it on the Algorand TestNet Explorer. Without that setup, the same
UI runs with a clearly labeled `SIMULATED` badge instead of silently
pretending.

### Build for production

```bash
npm run build
npm start
```

> Note: the layout uses `next/font/google`, which fetches font files at
> build time and needs outbound network access to `fonts.googleapis.com`.
> Works on any normal machine, CI runner, or Vercel build.

## Security notes

- **The demo payer pattern (`DEMO_WALLET_MNEMONIC` + `/api/dev/pay`) is a
  hackathon-demo convenience, not a production design.** The mnemonic lives
  only in the backend's environment and is never sent to, or reachable
  from, the frontend — but the backend *does* hold a private key and signs
  on the user's behalf, which is the opposite of how a real payments
  product should work.
- **A production integration should use a non-custodial browser wallet**
  (e.g. Pera Wallet Connect, Defly) so the end user's own key signs
  client-side, and the backend never touches a private key at all. The
  `/api/dev/pay` route is deliberately isolated and gated (`NODE_ENV !==
  'production'` and requires an explicit mnemonic) so it can't end up live
  in a real deployment by accident.
- **Never commit a real `.env` file** — both `backend/.gitignore` and
  `frontend/.gitignore` already exclude it.
- **Use TestNet-only wallets for `DEMO_WALLET_MNEMONIC`.** Never put a
  MainNet mnemonic in this project.

## Troubleshooting

- **Frontend chat says "Could not reach the coordinator backend"** — confirm
  the backend is running on the port in `NEXT_PUBLIC_API_URL` and that
  `CORS_ORIGIN` in the backend `.env` matches the frontend's origin.
- **`prisma generate` fails to download engines** — happens in
  network-restricted environments; doesn't block the MVP demo since
  payments work fine on the in-memory store without it. Run it once you
  have normal network access, before relying on durable payment records.
- **402 even after paying, in `X402_MODE=live`** — check: the demo wallet
  actually has a TestNet balance; `X402_PAY_TO_ADDRESS` is set correctly;
  the transaction has had a few seconds to confirm before you retry; and
  that you're not reusing a `txId` from an earlier successful request
  (replay protection will correctly reject that).
- **402 even after paying, in `X402_MODE=simulated`** — check that the
  `X-PAYMENT` header's `amount` is ≥ the challenge's `maxAmountRequired`
  and `asset` matches exactly (`ALGO`).

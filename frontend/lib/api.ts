import { CoordinatorReport } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiError extends Error {}

/**
 * Calls the free /api/coordinator/query endpoint — the AI Coordinator
 * parses intent, fans out to the relevant agents in-process, and returns
 * one merged, AI-synthesized emergency report.
 */
export async function askCoordinator(params: {
  query: string;
  lat: number;
  lng: number;
  locationLabel?: string;
}): Promise<CoordinatorReport> {
  const res = await fetch(`${API_BASE}/api/coordinator/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error || `Request failed with status ${res.status}`);
  }

  return res.json();
}

/**
 * Demonstrates the REAL x402 flow against a premium agent endpoint (used by
 * the payment-status stepper in the dashboard):
 *
 *   1. GET the agent endpoint with no payment header -> 402 challenge.
 *   2. POST to the backend's dev-only demo payer (/api/dev/pay), which
 *      signs and submits an ACTUAL Algorand TestNet payment transaction
 *      using a TestNet-only wallet held server-side (never exposed here).
 *   3. Retry the agent endpoint with `X-PAYMENT: base64({ txId })` — the
 *      real txId returned by step 2 — which the server verifies against
 *      the Algorand Indexer before returning data.
 *
 * `onStatus` fires after each stage so the UI can render:
 *   Payment Required -> Wallet Connected -> Payment Submitted ->
 *   Payment Verified -> Emergency Data Unlocked
 *
 * This is a demo convenience (see docs/README "Security notes") — a
 * production integration would have a browser wallet sign in step 2
 * instead of asking the backend to pay on the user's behalf.
 */
export type X402Status =
  | 'idle'
  | 'payment_required'
  | 'wallet_connected'
  | 'payment_submitted'
  | 'payment_verified'
  | 'unlocked'
  | 'error';

export interface X402FlowResult {
  status: X402Status;
  challenge?: any;
  txId?: string;
  explorerUrl?: string;
  confirmedRound?: number;
  data?: any;
  error?: string;
  /** True if this settlement was a client-fabricated simulated proof rather
   *  than a real signed-and-submitted Algorand transaction. Only possible
   *  when the server itself is running in X402_MODE=simulated — the server
   *  ignores this fabrication entirely in X402_MODE=live. */
  simulated?: boolean;
}

export async function runRealX402Flow(
  agent: 'weather' | 'flood' | 'hospital',
  lat: number,
  lng: number,
  onStatus?: (status: X402Status, partial: Partial<X402FlowResult>) => void,
): Promise<X402FlowResult> {
  const url = `${API_BASE}/api/${agent}?lat=${lat}&lng=${lng}`;
  const emit = (status: X402Status, partial: Partial<X402FlowResult> = {}) => onStatus?.(status, partial);

  // Step 1: hit the endpoint unpaid -> expect a 402 challenge.
  const challengeRes = await fetch(url);
  const challenge = await challengeRes.json();
  if (challengeRes.status !== 402) {
    emit('unlocked', { data: challenge });
    return { status: 'unlocked', data: challenge, challenge };
  }
  emit('payment_required', { challenge });
  const price = challenge.accepts[0].maxAmountRequired;

  // Step 2: try the backend's real demo payer (signs + submits an actual
  // Algorand TestNet transaction). If it isn't configured (no funded demo
  // wallet) AND the server itself is only running in simulated verification
  // mode anyway, fall back to a client-fabricated proof so the flow shape
  // is still demonstrable without setup — but never silently: the result is
  // flagged `simulated: true` and the UI must say so.
  emit('wallet_connected', { challenge });

  const payRes = await fetch(`${API_BASE}/api/dev/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: price }),
  });

  let txId: string;
  let explorerUrl: string | undefined;
  let confirmedRound: number | undefined;
  let simulated = false;

  if (payRes.ok) {
    const payBody = await payRes.json();
    txId = payBody.txId;
    explorerUrl = payBody.explorerUrl;
    confirmedRound = payBody.confirmedRound;
  } else if (challenge.mode === 'simulated') {
    // Server isn't verifying against the chain anyway — fabricate a proof
    // purely to demonstrate the request/response shape end-to-end.
    simulated = true;
    txId = `SIMULATED-${crypto.randomUUID()}`;
  } else {
    const payBody = await payRes.json().catch(() => ({}));
    const errorMsg = payBody.error || `Demo payer unavailable (status ${payRes.status}) and server requires real payment (X402_MODE=live)`;
    emit('error', { error: errorMsg, challenge });
    return { status: 'error', error: errorMsg, challenge };
  }

  emit('payment_submitted', { challenge, txId, explorerUrl, confirmedRound, simulated });

  // Step 3: retry the agent endpoint with the txId. In live mode the server
  // looks this up on the Algorand Indexer; in simulated mode it trusts the
  // fabricated proof fields instead — see backend/src/middleware/x402.middleware.ts.
  const proofPayload = simulated
    ? { txId, asset: 'ALGO', amount: price, payer: 'SIMULATED_WALLET', network: challenge.accepts[0].network, timestamp: Date.now() }
    : { txId };
  const paymentHeader = btoa(JSON.stringify(proofPayload));
  const paidRes = await fetch(url, { headers: { 'X-PAYMENT': paymentHeader } });
  const data = await paidRes.json();

  if (!paidRes.ok) {
    const errorMsg = data.error || `Payment verification failed with status ${paidRes.status}`;
    emit('error', { error: errorMsg, challenge, txId, simulated });
    return { status: 'error', error: errorMsg, challenge, txId, simulated };
  }

  emit('payment_verified', { challenge, txId, explorerUrl, confirmedRound, simulated });
  emit('unlocked', { data, simulated });

  return { status: 'unlocked', challenge, txId, explorerUrl, confirmedRound, data, simulated };
}

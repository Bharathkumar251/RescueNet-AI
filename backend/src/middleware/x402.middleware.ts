import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { X402Challenge, X402PaymentProof, X402VerificationResult } from '@/types/x402';
import { algorandConfig } from '@/config/algorand';
import { verifyAlgorandPayment } from '@/payments/algorand-verifier';
import { getPaymentStore, SupportedAgent } from '@/payments/payment-store';

/**
 * x402 middleware factory — REAL Algorand TestNet settlement.
 *
 * Usage:
 *   router.get('/', x402(0.01, 'ALGO', 'Weather Agent access', 'WEATHER'), controller.getWeather)
 *
 * Flow:
 *   1. Client calls the endpoint with no `X-PAYMENT` header -> 402 with a
 *      machine-readable challenge (price, asset, recipient wallet, network).
 *   2. Client (a real Algorand wallet, or backend/scripts/demo-pay.ts for the
 *      demo) signs and submits an actual `pay` transaction on Algorand
 *      TestNet to `payTo` for at least the required amount, then retries the
 *      request with `X-PAYMENT: base64({ txId })`.
 *   3. In X402_MODE=live (the default outside tests), we:
 *        a. Reject immediately if this txId was already used (replay
 *           protection, backed by the Payment table's unique txId constraint).
 *        b. Look up the txId on the Algorand Indexer and verify — from the
 *           indexer's own record, never from client-supplied fields — that
 *           it's a confirmed payment of >= the required amount to the exact
 *           payTo address, on the network this server trusts.
 *        c. Record the verified settlement (replay protection for future
 *           requests) and let the request through.
 *   4. In X402_MODE=simulated, step 3b is replaced by a check against the
 *      client-supplied proof fields instead of a real chain lookup — this
 *      exists ONLY so the test suite and local dev can exercise the 402 /
 *      replay / rejection logic without real testnet funds or network
 *      access. It is never the default in a deployed environment and every
 *      response built in this mode is labeled `mode: "simulated"`.
 */

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      payment?: X402PaymentProof & { confirmedRound?: number };
    }
  }
}

function buildChallenge(
  price: string,
  asset: string,
  resource: string,
  description: string,
): X402Challenge {
  return {
    x402Version: 1,
    accepts: [
      {
        scheme: 'exact',
        network: `algorand-${algorandConfig.network}`,
        maxAmountRequired: price,
        asset,
        payTo: algorandConfig.payToAddress || 'X402_PAY_TO_ADDRESS_NOT_CONFIGURED',
        resource,
        description,
      },
    ],
  };
}

function decodePaymentHeader(header: string): X402PaymentProof | null {
  try {
    const json = Buffer.from(header, 'base64').toString('utf-8');
    const parsed = JSON.parse(json);
    // txId is the only field we actually trust downstream in live mode —
    // everything else the client sends is informational/for simulated mode.
    if (!parsed.txId) return null;
    return parsed as X402PaymentProof;
  } catch {
    return null;
  }
}

/**
 * SIMULATED verification — trusts client-supplied amount/asset fields.
 * Only reachable when X402_MODE=simulated. Used by the Jest suite and local
 * dev without real testnet funds. Never used when X402_MODE=live.
 */
async function verifyPaymentSimulated(
  proof: X402PaymentProof,
  price: string,
  asset: string,
): Promise<X402VerificationResult> {
  if (proof.asset !== asset) {
    return { valid: false, reason: `Expected asset ${asset}, got ${proof.asset}` };
  }
  if (Number(proof.amount) < Number(price)) {
    return { valid: false, reason: 'Insufficient payment amount' };
  }
  // Recipient/network are not checkable here by design — simulated mode has
  // no chain to look them up on. Real recipient/network checking only
  // happens in verifyPaymentLive(), against the actual indexer record.
  return { valid: true, proof };
}

/**
 * REAL verification — looks up the transaction on Algorand TestNet via the
 * Indexer and checks recipient, amount, confirmation, and network. This is
 * the path used whenever X402_MODE=live.
 */
async function verifyPaymentLive(
  proof: X402PaymentProof,
  price: string,
): Promise<X402VerificationResult> {
  const onChain = await verifyAlgorandPayment(proof.txId, price);
  if (!onChain.valid) {
    return { valid: false, reason: onChain.reason };
  }
  return { valid: true, proof };
}

export function x402(
  price: number,
  asset = 'ALGO',
  description = 'Premium agent access',
  agent: SupportedAgent = 'WEATHER',
) {
  const priceStr = price.toFixed(2);

  return async (req: Request, res: Response, next: NextFunction) => {
    const paymentHeader = req.header('X-PAYMENT');
    const mode = algorandConfig.mode;

    if (!paymentHeader) {
      const challenge = { ...buildChallenge(priceStr, asset, req.originalUrl, description), mode };
      res.status(402).json(challenge);
      return;
    }

    const proof = decodePaymentHeader(paymentHeader);
    if (!proof) {
      res.status(402).json({
        ...buildChallenge(priceStr, asset, req.originalUrl, description),
        mode,
        error: 'Malformed X-PAYMENT header: could not decode a txId',
      });
      return;
    }

    const store = getPaymentStore();

    // Replay protection check #1 (fast path). The authoritative check is the
    // Payment table's unique constraint on txId, enforced in recordSettlement().
    if (await store.hasBeenUsed(proof.txId)) {
      res.status(402).json({
        ...buildChallenge(priceStr, asset, req.originalUrl, description),
        mode,
        error: `Transaction ${proof.txId} has already been used to settle a previous request`,
      });
      return;
    }

    const result =
      mode === 'live'
        ? await verifyPaymentLive(proof, priceStr)
        : await verifyPaymentSimulated(proof, priceStr, asset);

    if (!result.valid) {
      res.status(402).json({
        ...buildChallenge(priceStr, asset, req.originalUrl, description),
        mode,
        error: result.reason,
      });
      return;
    }

    try {
      await store.recordSettlement({
        txId: proof.txId,
        agent,
        amountAlgo: priceStr,
        payerWallet: proof.payer || 'unknown',
        network: `algorand-${algorandConfig.network}`,
      });
    } catch (err) {
      // Lost the race to a concurrent request replaying the same txId —
      // this is replay protection working correctly, not a server error.
      res.status(402).json({
        ...buildChallenge(priceStr, asset, req.originalUrl, description),
        mode,
        error: `Transaction ${proof.txId} has already been used to settle a previous request`,
      });
      return;
    }

    req.payment = proof;
    res.setHeader(
      'X-PAYMENT-RESPONSE',
      Buffer.from(JSON.stringify({ settled: true, txId: proof.txId, mode })).toString('base64'),
    );
    next();
  };
}

/**
 * TEST/DEV-ONLY helper: fabricates a payment proof header without touching
 * any blockchain. Only meaningful when X402_MODE=simulated (the middleware
 * ignores its amount/asset claims entirely in live mode, where only a txId
 * that the Indexer actually confirms will pass). Exported separately from
 * the real verification path so it's never mistaken for it.
 */
export function simulatePaymentHeader(price: string, asset: string, payer = 'DEMOWALLETADDRESS'): string {
  const proof: X402PaymentProof = {
    network: `algorand-${algorandConfig.network}`,
    asset,
    amount: price,
    payer,
    txId: randomUUID(),
    timestamp: Date.now(),
  };
  return Buffer.from(JSON.stringify(proof)).toString('base64');
}

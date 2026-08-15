import { algorandConfig, algoToMicroAlgos, microAlgosToAlgo } from '@/config/algorand';

export interface OnChainVerification {
  valid: boolean;
  reason?: string;
  confirmedRound?: number;
  amountMicroAlgos?: number;
  sender?: string;
}

interface IndexerTransactionResponse {
  transaction?: {
    id: string;
    sender: string;
    'confirmed-round'?: number;
    'tx-type'?: string;
    'payment-transaction'?: {
      receiver: string;
      amount: number; // microAlgos
    };
  };
  message?: string; // present on 404s
}

function indexerUrl(path: string): string {
  const base = algorandConfig.indexerServer.replace(/\/$/, '');
  const port = algorandConfig.indexerPort ? `:${algorandConfig.indexerPort}` : '';
  return `${base}${port}${path}`;
}

/**
 * Looks up a transaction by ID on the configured Algorand Indexer and
 * verifies it against the price/recipient this specific agent call requires.
 *
 * Because we only ever query the TestNet indexer (see ALGOD/INDEXER_SERVER
 * in .env.example), a txId that only exists on a different network — or
 * doesn't exist at all — simply won't be found here, which is what makes
 * "wrong network" and "invalid/nonexistent transaction" both surface as the
 * same, correct rejection: the payment cannot be confirmed on the network
 * this server trusts.
 *
 * We deliberately do NOT trust any amount/asset/payer fields the client
 * sends — only the txId is used, and everything else is re-derived from
 * the indexer's own record of the confirmed transaction.
 */
export async function verifyAlgorandPayment(
  txId: string,
  priceAlgo: string,
): Promise<OnChainVerification> {
  if (!algorandConfig.payToAddress) {
    return { valid: false, reason: 'Server misconfiguration: X402_PAY_TO_ADDRESS is not set' };
  }

  const requiredMicroAlgos = algoToMicroAlgos(priceAlgo);

  let res: Response;
  try {
    res = await fetch(indexerUrl(`/v2/transactions/${encodeURIComponent(txId)}`), {
      headers: algorandConfig.indexerToken ? { 'X-Indexer-API-Token': algorandConfig.indexerToken } : {},
    });
  } catch (err) {
    return {
      valid: false,
      reason: `Could not reach Algorand indexer (${algorandConfig.indexerServer}): ${(err as Error).message}`,
    };
  }

  if (res.status === 404) {
    return {
      valid: false,
      reason: `Transaction ${txId} was not found on ${algorandConfig.network} — it may be invalid, unconfirmed, or from the wrong network`,
    };
  }
  if (!res.ok) {
    return { valid: false, reason: `Indexer returned HTTP ${res.status}` };
  }

  const body = (await res.json()) as IndexerTransactionResponse;
  const txn = body.transaction;

  if (!txn) {
    return { valid: false, reason: 'Transaction not found in indexer response' };
  }
  if (!txn['confirmed-round']) {
    return { valid: false, reason: 'Transaction exists but is not yet confirmed on-chain' };
  }
  if (txn['tx-type'] !== 'pay' || !txn['payment-transaction']) {
    return { valid: false, reason: `Expected a payment transaction, got tx-type "${txn['tx-type']}"` };
  }

  const { receiver, amount } = txn['payment-transaction'];

  if (receiver !== algorandConfig.payToAddress) {
    return {
      valid: false,
      reason: `Wrong recipient: payment was sent to ${receiver}, expected ${algorandConfig.payToAddress}`,
    };
  }
  if (amount < requiredMicroAlgos) {
    return {
      valid: false,
      reason: `Insufficient payment: sent ${microAlgosToAlgo(amount)} ALGO, required ${priceAlgo} ALGO`,
    };
  }

  return {
    valid: true,
    confirmedRound: txn['confirmed-round'],
    amountMicroAlgos: amount,
    sender: txn.sender,
  };
}

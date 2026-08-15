import 'dotenv/config';
/**
 * Central config for Algorand TestNet connectivity and x402 settlement.
 * Every value here is overridable via env — see backend/.env.example.
 */

export const algorandConfig = {
  /** 'simulated' (default, no network calls, for local dev/tests) | 'live' (real on-chain verification) */
  mode: (process.env.X402_MODE || 'simulated') as 'simulated' | 'live',

  network: process.env.X402_NETWORK || 'testnet',

  /** Public Algod REST endpoint. AlgoNode's free TestNet endpoint needs no API token. */
  algodServer: process.env.ALGOD_SERVER || 'https://testnet-api.algonode.cloud',
  algodPort: process.env.ALGOD_PORT || '',
  algodToken: process.env.ALGOD_TOKEN || '',

  /** Public Indexer REST endpoint — used to look up and verify confirmed transactions by txId. */
  indexerServer: process.env.INDEXER_SERVER || 'https://testnet-idx.algonode.cloud',
  indexerPort: process.env.INDEXER_PORT || '',
  indexerToken: process.env.INDEXER_TOKEN || '',

  /** The wallet that must receive payment for a request to be considered settled. */
  payToAddress: process.env.X402_PAY_TO_ADDRESS || '',

  /**
   * TESTNET-ONLY demo wallet mnemonic. Used exclusively by backend/scripts/demo-pay.ts
   * and the dev-only /api/dev/pay route to let the dashboard demonstrate a real
   * signed payment without a browser wallet integration. Never read by, or shipped
   * to, the frontend. Must never hold MainNet funds.
   */
  demoWalletMnemonic: process.env.DEMO_WALLET_MNEMONIC || '',

  prices: {
    weather: Number(process.env.X402_PRICE_WEATHER || 0.01),
    flood: Number(process.env.X402_PRICE_FLOOD || 0.02),
    hospital: Number(process.env.X402_PRICE_HOSPITAL || 0.01),
  },
};

export function algoToMicroAlgos(algo: number | string): number {
  return Math.round(Number(algo) * 1_000_000);
}

export function microAlgosToAlgo(micro: number): string {
  return (micro / 1_000_000).toFixed(6);
}


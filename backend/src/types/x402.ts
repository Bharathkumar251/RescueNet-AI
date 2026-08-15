/**
 * x402 payment protocol types.
 * Modeled on the HTTP 402 "Payment Required" pattern used by Algorand x402
 * facilitators: a client hits a protected endpoint, receives a 402 challenge
 * describing price/asset/recipient, pays (on-chain or via a facilitator),
 * then retries the request with a payment proof header.
 */

export interface X402Challenge {
  x402Version: number;
  accepts: X402PaymentOption[];
  error?: string;
}

export interface X402PaymentOption {
  scheme: 'exact';
  network: string;
  maxAmountRequired: string; // decimal string, e.g. "0.01"
  asset: string; // e.g. "ALGO" or an ASA id
  payTo: string; // wallet address
  resource: string; // the API path being paid for
  description: string;
}

export interface X402PaymentProof {
  network: string;
  asset: string;
  amount: string;
  payer: string;
  txId: string;
  timestamp: number;
  signature?: string;
}

export interface X402VerificationResult {
  valid: boolean;
  reason?: string;
  proof?: X402PaymentProof;
}

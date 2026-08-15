/**
 * Builds, signs, and submits a REAL Algorand TestNet payment transaction
 * using a TestNet-only demo wallet mnemonic (DEMO_WALLET_MNEMONIC in .env).
 *
 * This exists so the hackathon demo can show an actual on-chain settlement
 * without building a full browser wallet-connect integration. The mnemonic
 * is read from the backend's environment only — it is never sent to, read
 * by, or bundled into the frontend. See docs/README "Security notes" for
 * why this is demo-only and what a production integration should do
 * instead (a non-custodial browser wallet signs client-side; the backend
 * never holds a private key).
 *
 * Usage as a CLI (for manual/independent verification):
 *   npx tsx src/scripts/demo-pay.ts 0.01
 *
 * Usage as a module (used by the dev-only /api/dev/pay route):
 *   import { submitDemoPayment } from '@/scripts/demo-pay';
 *   const { txId } = await submitDemoPayment('0.01');
 */
import algosdk from 'algosdk';
import { algorandConfig, algoToMicroAlgos } from '@/config/algorand';

export interface DemoPaymentResult {
  txId: string;
  senderAddress: string;
  receiverAddress: string;
  amountAlgo: string;
  confirmedRound: number;
  explorerUrl: string;
}

function getAlgodClient(): algosdk.Algodv2 {
  return new algosdk.Algodv2(algorandConfig.algodToken, algorandConfig.algodServer, algorandConfig.algodPort);
}

export function explorerUrlFor(txId: string): string {
  return `https://testnet.explorer.perawallet.app/tx/${txId}/`;
}

export async function submitDemoPayment(amountAlgo: string): Promise<DemoPaymentResult> {
  if (!algorandConfig.demoWalletMnemonic) {
    throw new Error(
      'DEMO_WALLET_MNEMONIC is not set. Generate a TestNet-only wallet and fund it — see docs/SETUP.md.',
    );
  }
  if (!algorandConfig.payToAddress) {
    throw new Error('X402_PAY_TO_ADDRESS is not set.');
  }

  const account = algosdk.mnemonicToSecretKey(algorandConfig.demoWalletMnemonic);
  const algod = getAlgodClient();

  const suggestedParams = await algod.getTransactionParams().do();

  const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
    sender: account.addr,
    receiver: algorandConfig.payToAddress,
    amount: algoToMicroAlgos(amountAlgo),
    suggestedParams,
    note: new Uint8Array(Buffer.from('RescueNet AI x402 settlement')),
  });

  const signedTxn = txn.signTxn(account.sk);
  const { txid } = await algod.sendRawTransaction(signedTxn).do();

  const confirmed = await algosdk.waitForConfirmation(algod, txid, 8);
  const confirmedRound = Number(confirmed.confirmedRound ?? 0);

  return {
    txId: txid,
    senderAddress: account.addr.toString(),
    receiverAddress: algorandConfig.payToAddress,
    amountAlgo,
    confirmedRound,
    explorerUrl: explorerUrlFor(txid),
  };
}

// Allow running directly: `npx tsx scripts/demo-pay.ts 0.01`
if (require.main === module) {
  const amount = process.argv[2] || '0.01';
  submitDemoPayment(amount)
    .then((result) => {
      // eslint-disable-next-line no-console
      console.log(JSON.stringify(result, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('Demo payment failed:', err.message || err);
      process.exit(1);
    });
}

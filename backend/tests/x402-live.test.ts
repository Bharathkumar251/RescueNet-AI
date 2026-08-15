/**
 * Tests the REAL x402 verification path (X402_MODE=live): the middleware's
 * logic for accepting/rejecting a payment based on what the Algorand
 * Indexer reports for a given txId.
 *
 * These tests mock `global.fetch` (the only way this middleware talks to
 * Algorand) with realistic Indexer response shapes, so they exercise the
 * exact same code — verifyAlgorandPayment() in
 * src/payments/algorand-verifier.ts — that runs against the real TestNet
 * indexer in production. What they do NOT do is prove a real on-chain
 * transaction exists; that can only be shown by actually running
 * `npx tsx src/scripts/demo-pay.ts` against live TestNet and hitting the
 * server with the resulting txId (see docs/SETUP.md "Verify the transaction
 * on-chain").
 */
process.env.X402_MODE = 'live';
process.env.X402_PAY_TO_ADDRESS = 'RESCUENETTESTPAYTOADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';
process.env.ALGOD_SERVER = 'https://testnet-api.algonode.cloud';
process.env.INDEXER_SERVER = 'https://testnet-idx.algonode.cloud';

import request from 'supertest';
import { createApp } from '@/app';
import { __setPaymentStoreForTests, InMemoryPaymentStore } from '@/payments/payment-store';

const app = createApp();

const PAY_TO = process.env.X402_PAY_TO_ADDRESS!;
const WEATHER_PRICE_MICRO = 10_000; // 0.01 ALGO

function mockFetchOnce(status: number, body: any) {
  (global as any).fetch = jest.fn().mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function confirmedPaymentTxn(overrides: Partial<{ receiver: string; amount: number; confirmedRound: number; txType: string }> = {}) {
  return {
    transaction: {
      id: 'MOCKTXID',
      sender: 'SOMESENDERADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      'confirmed-round': overrides.confirmedRound ?? 5000000,
      'tx-type': overrides.txType ?? 'pay',
      'payment-transaction': {
        receiver: overrides.receiver ?? PAY_TO,
        amount: overrides.amount ?? WEATHER_PRICE_MICRO,
      },
    },
  };
}

function paymentHeaderFor(txId: string): string {
  return Buffer.from(JSON.stringify({ txId })).toString('base64');
}

beforeEach(() => {
  __setPaymentStoreForTests(new InMemoryPaymentStore());
});

describe('x402 live mode — unpaid request', () => {
  it('returns 402 with a payment challenge when no X-PAYMENT header is sent', async () => {
    const res = await request(app).get('/api/weather?lat=19.07&lng=72.87');
    expect(res.status).toBe(402);
    expect(res.body.mode).toBe('live');
    expect(res.body.accepts[0]).toMatchObject({
      scheme: 'exact',
      asset: 'ALGO',
      payTo: PAY_TO,
      network: 'algorand-testnet',
    });
  });
});

describe('x402 live mode — valid confirmed payment', () => {
  it('verifies the transaction against the indexer and returns 200 with data', async () => {
    mockFetchOnce(200, confirmedPaymentTxn());

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('REALTXID001'));

    expect(res.status).toBe(200);
    expect(res.body.agent).toBe('weather');
    expect(res.body.data).toBeDefined();
    expect(res.headers['x-payment-response']).toBeDefined();

    const decoded = JSON.parse(Buffer.from(res.headers['x-payment-response'], 'base64').toString());
    expect(decoded.txId).toBe('REALTXID001');
    expect(decoded.mode).toBe('live');
  });
});

describe('x402 live mode — insufficient payment', () => {
  it('rejects when the confirmed amount is below the required price', async () => {
    mockFetchOnce(200, confirmedPaymentTxn({ amount: 1000 })); // 0.001 ALGO, price is 0.01

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('UNDERPAIDTX'));

    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/insufficient/i);
  });
});

describe('x402 live mode — wrong recipient', () => {
  it('rejects when the payment went to a different address', async () => {
    mockFetchOnce(200, confirmedPaymentTxn({ receiver: 'SOMEOTHERADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX' }));

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('WRONGRECIPIENTTX'));

    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/wrong recipient/i);
  });
});

describe('x402 live mode — wrong network / nonexistent transaction', () => {
  it('rejects when the indexer has no record of the txId (404)', async () => {
    mockFetchOnce(404, { message: 'transaction not found' });

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('NOTFOUNDTX'));

    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/not found/i);
  });
});

describe('x402 live mode — invalid transaction type', () => {
  it('rejects a confirmed transaction that is not a payment (e.g. an asset transfer)', async () => {
    mockFetchOnce(200, confirmedPaymentTxn({ txType: 'axfer' }));

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('NOTAPAYMENTTX'));

    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/payment transaction/i);
  });

  it('rejects a transaction that is not yet confirmed', async () => {
    mockFetchOnce(200, confirmedPaymentTxn({ confirmedRound: 0 }));

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('UNCONFIRMEDTX'));

    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/not yet confirmed/i);
  });
});

describe('x402 live mode — replay protection', () => {
  it('rejects a second request that reuses an already-settled txId', async () => {
    mockFetchOnce(200, confirmedPaymentTxn());
    const first = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('REUSEDTX'));
    expect(first.status).toBe(200);

    // Second call: even if the indexer would still say this txn is valid,
    // the payment store must reject it before we get anywhere near the
    // indexer lookup again.
    const second = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeaderFor('REUSEDTX'));

    expect(second.status).toBe(402);
    expect(second.body.error).toMatch(/already been used/i);
  });
});

describe('x402 live mode — malformed proof', () => {
  it('returns 402 when the X-PAYMENT header cannot be decoded to a txId', async () => {
    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', 'not-valid-base64-json');
    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/malformed/i);
  });
});

/**
 * Tests the SIMULATED x402 path (X402_MODE=simulated — the default).
 * This mode trusts client-supplied proof fields instead of checking Algorand
 * TestNet, and exists only so the flow can be exercised without real
 * network access or funds (this file, coordinator tests, CI). It must never
 * be mistaken for proof that a real payment was verified — see
 * tests/x402-live.test.ts for that, and docs/ARCHITECTURE.md for why the
 * two are kept separate.
 */
process.env.X402_MODE = 'simulated';

import request from 'supertest';
import { createApp } from '@/app';
import { simulatePaymentHeader } from '@/middleware/x402.middleware';
import { __setPaymentStoreForTests, InMemoryPaymentStore } from '@/payments/payment-store';

const app = createApp();

beforeEach(() => {
  __setPaymentStoreForTests(new InMemoryPaymentStore());
});

describe('x402 simulated mode — unpaid request', () => {
  it('returns 402 with a payment challenge labeled mode: simulated', async () => {
    const res = await request(app).get('/api/weather?lat=19.07&lng=72.87');
    expect(res.status).toBe(402);
    expect(res.body.mode).toBe('simulated');
    expect(res.body.accepts[0]).toMatchObject({ scheme: 'exact', asset: 'ALGO' });
  });
});

describe('x402 simulated mode — well-formed proof', () => {
  it('unlocks the endpoint once a proof with sufficient amount/asset is presented', async () => {
    const paymentHeader = simulatePaymentHeader('0.01', 'ALGO');
    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeader);

    expect(res.status).toBe(200);
    expect(res.body.agent).toBe('weather');
    expect(res.body.data.condition).toBeDefined();
  });

  it('rejects an underpaid amount', async () => {
    const paymentHeader = simulatePaymentHeader('0.0001', 'ALGO');
    const res = await request(app)
      .get('/api/flood?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeader);
    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/insufficient/i);
  });
});

describe('x402 simulated mode — replay protection still applies', () => {
  it('rejects a reused txId even in simulated mode', async () => {
    const proof = { txId: 'SIM-REUSED-TX', asset: 'ALGO', amount: '0.01', payer: 'DEMO', network: 'algorand-testnet', timestamp: Date.now() };
    const header = Buffer.from(JSON.stringify(proof)).toString('base64');

    const first = await request(app).get('/api/weather?lat=19.07&lng=72.87').set('X-PAYMENT', header);
    expect(first.status).toBe(200);

    const second = await request(app).get('/api/weather?lat=19.07&lng=72.87').set('X-PAYMENT', header);
    expect(second.status).toBe(402);
    expect(second.body.error).toMatch(/already been used/i);
  });
});

describe('coordinator endpoint (free, not x402-gated)', () => {
  it('returns a merged report without requiring payment', async () => {
    const res = await request(app)
      .post('/api/coordinator/query')
      .send({ query: 'is my area safe?', lat: 19.07, lng: 72.87, locationLabel: 'Test City' });

    expect(res.status).toBe(200);
    expect(res.body.summary).toBeTruthy();
  });
});

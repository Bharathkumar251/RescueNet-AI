import request from 'supertest';
import { createApp } from '@/app';
import { simulatePaymentHeader } from '@/middleware/x402.middleware';

const app = createApp();

describe('x402 payment middleware', () => {
  it('returns HTTP 402 with a payment challenge when no payment header is sent', async () => {
    const res = await request(app).get('/api/weather?lat=19.07&lng=72.87');
    expect(res.status).toBe(402);
    expect(res.body.x402Version).toBe(1);
    expect(res.body.accepts[0]).toMatchObject({
      scheme: 'exact',
      asset: 'ALGO',
    });
  });

  it('returns 402 with an error when the payment proof is malformed', async () => {
    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', 'not-valid-base64-json');
    expect(res.status).toBe(402);
  });

  it('unlocks the endpoint and returns data once a valid payment proof is presented', async () => {
    const challenge = await request(app).get('/api/weather?lat=19.07&lng=72.87');
    const price = challenge.body.accepts[0].maxAmountRequired;
    const paymentHeader = simulatePaymentHeader(price, 'ALGO');

    const res = await request(app)
      .get('/api/weather?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeader);

    expect(res.status).toBe(200);
    expect(res.body.agent).toBe('weather');
    expect(res.body.data.condition).toBeDefined();
    expect(res.headers['x-payment-response']).toBeDefined();
  });

  it('rejects a payment proof with an underpaid amount', async () => {
    const paymentHeader = simulatePaymentHeader('0.00001', 'ALGO');
    const res = await request(app)
      .get('/api/flood?lat=19.07&lng=72.87')
      .set('X-PAYMENT', paymentHeader);
    expect(res.status).toBe(402);
    expect(res.body.error).toMatch(/insufficient/i);
  });
});

describe('coordinator endpoint (free, not x402-gated)', () => {
  it('returns a merged report without requiring payment', async () => {
    const res = await request(app)
      .post('/api/coordinator/query')
      .send({ query: 'is my area safe?', lat: 19.07, lng: 72.87, locationLabel: 'Test City' });

    expect(res.status).toBe(200);
    expect(res.body.summary).toBeTruthy();
    expect(res.body.confidenceScore).toBeGreaterThanOrEqual(0);
  });

  it('rejects an invalid query with 400', async () => {
    const res = await request(app)
      .post('/api/coordinator/query')
      .send({ query: 'hi', lat: 200, lng: 72.87 });
    expect(res.status).toBe(400);
  });
});

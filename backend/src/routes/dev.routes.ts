import { Router } from 'express';
import { algorandConfig } from '@/config/algorand';

const router = Router();

/**
 * POST /api/dev/pay
 * Body: { amount: "0.01" }
 *
 * Dev/demo-only "facilitator": signs and submits a REAL Algorand TestNet
 * payment using the backend's own TestNet-only demo wallet
 * (DEMO_WALLET_MNEMONIC), then returns the resulting txId so the client can
 * retry the protected endpoint with `X-PAYMENT: base64({ txId })`.
 *
 * This intentionally trades "true non-custodial wallet signing" for demo
 * simplicity — the mnemonic never leaves this backend process or reaches
 * the browser. A production integration would instead have a browser
 * wallet (Pera, Defly, etc.) sign the transaction client-side and this
 * route would not exist. See docs/README "Security notes".
 *
 * Disabled unless a demo wallet is configured, so it can never be
 * accidentally live in an environment that hasn't opted in.
 */
router.post('/pay', async (req, res) => {
  if (!algorandConfig.demoWalletMnemonic) {
    res.status(503).json({
      error:
        'Demo payer is not configured. Set DEMO_WALLET_MNEMONIC (a funded TestNet-only wallet) in the backend .env to enable it — see docs/SETUP.md.',
    });
    return;
  }

  const amount = String(req.body?.amount ?? '0.01');

  try {
    // Lazy import so `algosdk` and the demo-pay module are only pulled in
    // when this route is actually invoked.
    const { submitDemoPayment } = await import('@/scripts/demo-pay');
    const result = await submitDemoPayment(amount);
    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: `Demo payment failed: ${(err as Error).message}`,
    });
  }
});

export default router;

import { prisma } from '@/lib/prisma';

export type SupportedAgent = 'WEATHER' | 'FLOOD' | 'HOSPITAL';

export interface SettlementRecord {
  txId: string;
  agent: SupportedAgent;
  amountAlgo: string;
  payerWallet: string;
  network: string;
}

export interface PaymentStore {
  /** True if this txId has already been used to settle a previous request. */
  hasBeenUsed(txId: string): Promise<boolean>;
  /**
   * Atomically records a settlement. Must reject (throw) if the txId was
   * concurrently recorded by another request, so replay protection holds
   * even under a race — not just under the earlier hasBeenUsed() check.
   */
  recordSettlement(record: SettlementRecord): Promise<void>;
}

/**
 * Real store: the existing Prisma `Payment` table, which already has a
 * `@unique` constraint on `txId` (see prisma/schema.prisma). That unique
 * constraint — not just the hasBeenUsed() read — is what actually prevents
 * a race between two concurrent requests replaying the same transaction.
 */
export class PrismaPaymentStore implements PaymentStore {
  async hasBeenUsed(txId: string): Promise<boolean> {
    const existing = await prisma.payment.findUnique({ where: { txId } });
    return existing !== null;
  }

  async recordSettlement(record: SettlementRecord): Promise<void> {
    await prisma.payment.create({
      data: {
        agent: record.agent,
        amount: record.amountAlgo,
        asset: 'ALGO',
        network: record.network,
        payerWallet: record.payerWallet,
        txId: record.txId,
        status: 'SETTLED',
      },
    });
  }
}

/**
 * Non-durable fallback used only when DATABASE_URL isn't configured (so the
 * demo still runs without a live Postgres instance) and by unit tests. Not
 * safe across process restarts or multiple server instances — this is a
 * dev/test convenience, not the production replay-protection mechanism.
 */
export class InMemoryPaymentStore implements PaymentStore {
  private used = new Set<string>();

  async hasBeenUsed(txId: string): Promise<boolean> {
    return this.used.has(txId);
  }

  async recordSettlement(record: SettlementRecord): Promise<void> {
    if (this.used.has(record.txId)) {
      throw new Error(`Transaction ${record.txId} already recorded`);
    }
    this.used.add(record.txId);
  }
}

let storeInstance: PaymentStore | null = null;

export function getPaymentStore(): PaymentStore {
  if (storeInstance) return storeInstance;

  if (process.env.DATABASE_URL) {
    storeInstance = new PrismaPaymentStore();
  } else {
    // eslint-disable-next-line no-console
    console.warn(
      '[payments] DATABASE_URL not set — using an in-memory payment store. ' +
        'Replay protection will NOT persist across restarts. Set DATABASE_URL for production/demo use.',
    );
    storeInstance = new InMemoryPaymentStore();
  }
  return storeInstance;
}

/** Test-only: force a specific store (e.g. a fresh InMemoryPaymentStore per test). */
export function __setPaymentStoreForTests(store: PaymentStore) {
  storeInstance = store;
}

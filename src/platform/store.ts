import { Capacitor } from '@capacitor/core';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { LANG } from '../i18n';
import { CATALOG, ProductId, item } from './catalog';

export type BuyResult =
  | { status: 'ok'; token: string }
  | { status: 'cancelled' | 'pending' | 'owned' | 'error' };

/** A purchase Google Play reports as paid. */
export interface OwnedPurchase { id: ProductId; token: string; acknowledged: boolean }

/** Google Play purchases on Android; an instant test purchase in the browser build. */
export interface Store {
  init(): Promise<void>;
  /** Localised price from Google Play (the catalog's display price in the browser); '' if unknown. */
  price(id: ProductId): string;
  /** Starts the Play payment sheet. A successful purchase must be granted, then passed to finish(). */
  buy(id: ProductId): Promise<BuyResult>;
  /** Every paid purchase Play still holds: non-consumables, plus consumables not yet consumed. */
  purchases(): Promise<OwnedPurchase[]>;
  /** Consumes (hint packs) or acknowledges (Remove Ads) a granted purchase, so Play never refunds it. */
  finish(id: ProductId, token: string, acknowledged?: boolean): Promise<void>;
  available(): boolean;
}

class TestStore implements Store {
  private n = 0;
  async init(): Promise<void> {}
  price(id: ProductId): string {
    return item(id).shownPrice[LANG === 'tr' ? 'tr' : 'en'];
  }
  async buy(): Promise<BuyResult> {
    return { status: 'ok', token: `test-${Date.now()}-${this.n++}` };
  }
  async purchases(): Promise<OwnedPurchase[]> {
    return [];
  }
  async finish(): Promise<void> {}
  available(): boolean {
    return true;
  }
}

class PlayStore implements Store {
  private prices = new Map<string, string>();
  private ready = false;
  private loading: Promise<void> | null = null;
  /**
   * The billing plugin opens and closes one Play connection per call, and a second call closes the
   * first one's connection: run store calls one after another.
   */
  private queue: Promise<unknown> = Promise.resolve();

  private serial<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job);
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Loads prices from Play; safe to call again (e.g. the game started offline). */
  init(): Promise<void> {
    if (this.ready) return Promise.resolve();
    this.loading ??= this.serial(() => this.load()).finally(() => { this.loading = null; });
    return this.loading;
  }

  private async load(): Promise<void> {
    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      if (!isBillingSupported) return;
      const { products } = await NativePurchases.getProducts({
        productIdentifiers: CATALOG.map((c) => c.id),
        productType: PURCHASE_TYPE.INAPP,
      });
      for (const p of products) if (p.priceString) this.prices.set(p.identifier, p.priceString);
      this.ready = this.prices.size > 0;
    } catch {
      this.ready = false; // offline or Play unavailable: the shop says so instead of failing
    }
  }

  price(id: ProductId): string {
    return this.prices.get(id) ?? '';
  }

  available(): boolean {
    return this.ready;
  }

  buy(id: ProductId): Promise<BuyResult> {
    return this.serial(async (): Promise<BuyResult> => {
      try {
        const tx = await NativePurchases.purchaseProduct({
          productIdentifier: id,
          productType: PURCHASE_TYPE.INAPP,
          isConsumable: item(id).consumable,
          // the game grants first and then finishes the purchase itself (see finish), so a purchase
          // is never consumed without the hints being saved
          autoAcknowledgePurchases: false,
        });
        const token = tx.purchaseToken ?? tx.transactionId;
        if (tx.productIdentifier && tx.productIdentifier !== id) return { status: 'error' };
        if (tx.purchaseState !== undefined && tx.purchaseState !== '1') return { status: 'pending' };
        return token ? { status: 'ok', token } : { status: 'error' };
      } catch (e) {
        const code = String((e as { code?: string })?.code ?? '');
        const msg = String((e as Error)?.message ?? e);
        if (code === 'USER_CANCELED' || /cancel/i.test(msg)) return { status: 'cancelled' };
        if (/pending/i.test(msg)) return { status: 'pending' };
        if (code === 'ITEM_ALREADY_OWNED' || /already owned/i.test(msg)) return { status: 'owned' };
        return { status: 'error' };
      }
    });
  }

  purchases(): Promise<OwnedPurchase[]> {
    return this.serial(async () => {
      try {
        const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
        const out: OwnedPurchase[] = [];
        for (const p of purchases) {
          // Android purchaseState: "1" = purchased, "2" = pending (not paid yet)
          if (p.purchaseState !== undefined && p.purchaseState !== '1') continue;
          const token = p.purchaseToken ?? p.transactionId;
          if (!token || !CATALOG.some((c) => c.id === p.productIdentifier)) continue;
          out.push({ id: p.productIdentifier as ProductId, token, acknowledged: p.isAcknowledged ?? false });
        }
        return out;
      } catch {
        return [];
      }
    });
  }

  finish(id: ProductId, token: string, acknowledged = false): Promise<void> {
    return this.serial(async () => {
      try {
        if (item(id).consumable) await NativePurchases.consumePurchase({ purchaseToken: token });
        else if (!acknowledged) await NativePurchases.acknowledgePurchase({ purchaseToken: token });
      } catch {
        /* retried by the next reconcile (startup, resume, Restore) */
      }
    });
  }
}

export const store: Store = Capacitor.isNativePlatform() ? new PlayStore() : new TestStore();

import type { OrderStore } from './orderStore.js';
import type { FillStore } from './fillStore.js';
import type { Outbox } from './outbox.js';

export interface RehydrateService {
  rehydrateOrders(): Promise<void>;
  rehydrateFills(): Promise<void>;
  processOutbox(): Promise<void>;
}

export class DefaultRehydrateService implements RehydrateService {
  constructor(
    private orderStore: OrderStore,
    private fillStore: FillStore,
    private outbox: Outbox
  ) {}

  async rehydrateOrders(): Promise<void> {
    // Stub: load pending orders from storage
    console.log('Rehydrating orders...');
  }

  async rehydrateFills(): Promise<void> {
    // Stub: load unprocessed fills from storage
    console.log('Rehydrating fills...');
  }

  async processOutbox(): Promise<void> {
    // Stub: process pending outbox events
    const events = await this.outbox.getUnprocessed();
    console.log(`Processing ${events.length} outbox events`);
    
    for (const event of events) {
      // Process event
      await this.outbox.markProcessed(event.id);
    }
  }
}

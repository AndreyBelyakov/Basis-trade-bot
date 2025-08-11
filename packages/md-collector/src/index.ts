import type { EventBus } from '@basis/eventbus';

export interface MarketDataPort {
  subscribe(instruments: string[], onSnap: (s: any) => void): Promise<() => void>;
}

export class MarketDataCollector {
  private unsubscribes: (() => void)[] = [];

  constructor(
    private marketDataPort: MarketDataPort,
    private eventBus: EventBus,
    private instruments: string[] = ['BTC-PERPETUAL', 'ETH-PERPETUAL'],
    private logger: (...args: any[]) => void = console.log
  ) {}

  async start(): Promise<void> {
    this.logger('Starting market data collector for instruments:', this.instruments);

    const unsubscribe = await this.marketDataPort.subscribe(
      this.instruments,
      this.handleSnapshot.bind(this)
    );

    this.unsubscribes.push(unsubscribe);
    this.logger('Market data collector started');
  }

  async stop(): Promise<void> {
    this.logger('Stopping market data collector');
    
    for (const unsubscribe of this.unsubscribes) {
      unsubscribe();
    }
    
    this.unsubscribes = [];
    this.logger('Market data collector stopped');
  }

  private async handleSnapshot(snapshot: any): Promise<void> {
    try {
      // Publish raw market data to event bus
      await this.eventBus.publish('market.snapshot.raw', snapshot);
      
      this.logger('Published snapshot:', {
        instrument: snapshot.instrument,
        mid: snapshot.mid,
        ts: new Date(snapshot.ts).toISOString()
      });
    } catch (error) {
      this.logger('Error publishing snapshot:', error);
    }
  }
}

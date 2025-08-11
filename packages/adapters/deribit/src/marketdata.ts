export interface MarketSnapshot {
  ts: number;
  symbol: string;
  instrument: string;
  mid?: number;
  bid?: number;
  ask?: number;
  dte?: number;
}

export class DeribitMarketDataAdapter {
  private subscriptions = new Map<string, (snapshot: MarketSnapshot) => void>();
  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor(
    private baseUrl: string = 'https://test.deribit.com'
  ) {}

  async subscribe(
    instruments: string[], 
    onSnap: (s: MarketSnapshot) => void
  ): Promise<() => void> {
    console.log('Deribit subscribe to instruments:', instruments);

    // Store subscription
    for (const instrument of instruments) {
      this.subscriptions.set(instrument, onSnap);
    }

    // Start mock data generation
    if (!this.intervalId) {
      this.startMockDataGeneration();
    }

    return () => {
      for (const instrument of instruments) {
        this.subscriptions.delete(instrument);
      }
      
      if (this.subscriptions.size === 0 && this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    };
  }

  private startMockDataGeneration(): void {
    this.intervalId = setInterval(() => {
      for (const [instrument, callback] of this.subscriptions) {
        const snapshot = this.generateMockSnapshot(instrument);
        callback(snapshot);
      }
    }, 1000); // Generate mock data every second
  }

  private generateMockSnapshot(instrument: string): MarketSnapshot {
    const basePrice = instrument.includes('BTC') ? 50000 : 3000;
    const spread = basePrice * 0.001; // 0.1% spread
    
    const mid = basePrice + (Math.random() - 0.5) * basePrice * 0.02; // ±1% random walk
    const bid = mid - spread / 2;
    const ask = mid + spread / 2;
    
    const snapshot: MarketSnapshot = {
      ts: Date.now(),
      symbol: instrument.split('-')[0] || instrument,
      instrument,
      mid,
      bid,
      ask
    };
    
    if (!instrument.includes('PERPETUAL')) {
      snapshot.dte = Math.random() * 30 + 1; // 1-31 days
    }
    
    return snapshot;
  }
}

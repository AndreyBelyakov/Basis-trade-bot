import type { EventBus } from '@basis/eventbus';

export interface BasisUpdate {
  symbol: string;
  spotPrice: number;
  futurePrice: number;
  basis: number;
  basisYield: number;
  netYield: number;
  dte: number;
  ts: number;
}

export interface MarketSnapshot {
  ts: number;
  symbol: string;
  instrument: string;
  mid?: number;
  bid?: number;
  ask?: number;
  dte?: number;
}

export class MarketDataAnalytics {
  private snapshots = new Map<string, MarketSnapshot>();
  private basisHistory = new Map<string, number[]>();
  
  constructor(
    private eventBus: EventBus,
    private config = {
      costs: 0.001,
      premium: 0.002,
      windowSize: 100
    },
    private logger: (...args: any[]) => void = console.log
  ) {}

  async start(): Promise<void> {
    this.logger('Starting market data analytics');

    // Subscribe to raw market data
    await this.eventBus.subscribe('market.snapshot.raw', this.handleSnapshot.bind(this));
    
    this.logger('Market data analytics started');
  }

  private async handleSnapshot(snapshot: MarketSnapshot): Promise<void> {
    try {
      // Store latest snapshot
      this.snapshots.set(snapshot.instrument, snapshot);
      
      // Check if we can calculate basis for this symbol
      await this.calculateBasis(snapshot.symbol);
      
    } catch (error) {
      this.logger('Error in market data analytics:', error);
    }
  }

  private async calculateBasis(symbol: string): Promise<void> {
    // Look for spot and future instruments for this symbol
    const spotSnapshot = Array.from(this.snapshots.values())
      .find(s => s.symbol === symbol && (s.instrument.includes('SPOT') || s.instrument.includes('USD')));
    
    const futureSnapshot = Array.from(this.snapshots.values())
      .find(s => s.symbol === symbol && (s.instrument.includes('PERPETUAL') || s.instrument.includes('FUTURE')));

    if (!spotSnapshot?.mid || !futureSnapshot?.mid) {
      return; // Need both spot and future prices
    }

    const dte = futureSnapshot.dte || 365; // Default to 1 year for perpetuals
    const basis = (futureSnapshot.mid - spotSnapshot.mid) / spotSnapshot.mid;
    const basisYield = (basis * 365) / dte;
    const netYield = basisYield - this.config.costs - this.config.premium;

    // Update basis history
    const historyKey = `${symbol}-basis`;
    if (!this.basisHistory.has(historyKey)) {
      this.basisHistory.set(historyKey, []);
    }
    
    const history = this.basisHistory.get(historyKey)!;
    history.push(basis);
    
    if (history.length > this.config.windowSize) {
      history.shift();
    }

    // Calculate statistics
    const mean = history.reduce((a, b) => a + b, 0) / history.length;
    const variance = history.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / history.length;
    const stdDev = Math.sqrt(variance);
    const zScore = (basis - mean) / stdDev;

    const basisUpdate: BasisUpdate = {
      symbol,
      spotPrice: spotSnapshot.mid,
      futurePrice: futureSnapshot.mid,
      basis,
      basisYield,
      netYield,
      dte,
      ts: Math.max(spotSnapshot.ts, futureSnapshot.ts)
    };

    // Publish basis update
    await this.eventBus.publish('market.basis.updated', {
      ...basisUpdate,
      statistics: {
        mean,
        stdDev,
        zScore,
        samples: history.length
      }
    });

    this.logger('Basis calculated:', {
      symbol,
      basis: basis.toFixed(6),
      yield: basisYield.toFixed(4),
      netYield: netYield.toFixed(4),
      zScore: zScore.toFixed(2)
    });
  }
}

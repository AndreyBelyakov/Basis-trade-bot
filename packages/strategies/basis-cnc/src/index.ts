import { BaseStrategy, type MarketSnapshot, type StrategyCtx, type TradeIntent } from '@basis/strategy-sdk';

interface BasisSnapshot {
  symbol: string;
  spot: number;
  future: number;
  basis: number;
  yield: number;
  netYield: number;
  dte: number;
  ts: number;
}

export class BasisCNCStrategy extends BaseStrategy {
  id = 'basis-cnc';
  symbols = ['BTC-PERPETUAL', 'BTC-USD']; // Example symbols

  private config = {
    zIn: 2.0,
    zOut: 0.5,
    costs: 0.001,
    premium: 0.002,
    capitalUsd: 10000,
    windowSize: 100,
  };

  private basisHistory: number[] = [];
  private yieldHistory: number[] = [];
  private lastIntent: TradeIntent | null = null;

  async onInit(ctx: StrategyCtx): Promise<void> {
    await super.onInit(ctx);
    ctx.log('BasisCNC strategy configuration:', this.config);
  }

  async onMarket(s: MarketSnapshot, ctx: StrategyCtx): Promise<void> {
    // This is a stub - in real implementation we'd correlate spot and future prices
    if (s.instrument.includes('PERPETUAL')) {
      // Simulate basis calculation
      const spot = s.mid || 0;
      const future = spot * (1 + Math.random() * 0.01 - 0.005); // Random basis
      const dte = s.dte || 30;
      
      const basis = this.calculateBasis(spot, future);
      const yield_ = this.calculateYield(basis, dte);
      const netYield = this.calculateNetYield(yield_);
      
      this.updateHistory(basis, yield_);
      
      const signal = this.calculateSignal(basis, yield_, netYield);
      
      if (signal !== 'HOLD') {
        const intent = this.generateTradeIntent(signal, s, spot, future, netYield);
        await ctx.publishIntent(intent);
        this.lastIntent = intent;
        
        ctx.log(`BasisCNC signal: ${signal}, basis: ${basis.toFixed(4)}, yield: ${yield_.toFixed(4)}, netYield: ${netYield.toFixed(4)}`);
      }
    }
  }

  async onTimer(ts: number, ctx: StrategyCtx): Promise<void> {
    // Periodic rebalancing logic
    ctx.log(`BasisCNC timer check at ${new Date(ts).toISOString()}`);
  }

  private calculateBasis(spot: number, future: number): number {
    return (future - spot) / spot;
  }

  private calculateYield(basis: number, dte: number): number {
    if (dte <= 0) return 0;
    return (basis * 365) / dte;
  }

  private calculateNetYield(yield_: number): number {
    return yield_ - this.config.costs - this.config.premium;
  }

  private updateHistory(basis: number, yield_: number): void {
    this.basisHistory.push(basis);
    this.yieldHistory.push(yield_);
    
    if (this.basisHistory.length > this.config.windowSize) {
      this.basisHistory.shift();
      this.yieldHistory.shift();
    }
  }

  private calculateSignal(basis: number, yield_: number, netYield: number): 'BUY' | 'SELL' | 'HOLD' {
    if (this.basisHistory.length < 50) return 'HOLD';
    
    const basisMean = this.basisHistory.reduce((a, b) => a + b, 0) / this.basisHistory.length;
    const basisStd = Math.sqrt(
      this.basisHistory.reduce((acc, val) => acc + Math.pow(val - basisMean, 2), 0) / this.basisHistory.length
    );
    
    const zScore = (basis - basisMean) / basisStd;
    
    // Entry conditions
    if (zScore >= this.config.zIn && netYield > 0) {
      return 'BUY'; // Enter basis trade
    }
    
    // Exit conditions
    if (this.lastIntent && Math.abs(zScore) <= this.config.zOut) {
      return 'SELL'; // Exit basis trade
    }
    
    return 'HOLD';
  }

  private generateTradeIntent(
    signal: 'BUY' | 'SELL', 
    snapshot: MarketSnapshot, 
    spot: number, 
    future: number,
    netYield: number
  ): TradeIntent {
    return {
      id: `basis-cnc-${Date.now()}`,
      strategy: this.id,
      symbol: snapshot.symbol,
      S0: spot,
      F0: future,
      capitalUsd: this.config.capitalUsd,
      Q: signal === 'BUY' ? 1 : -1, // Long basis or close
      N: Math.floor(this.config.capitalUsd / spot), // Number of units
    };
  }
}

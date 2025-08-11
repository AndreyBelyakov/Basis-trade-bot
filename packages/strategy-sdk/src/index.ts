export interface MarketSnapshot {
  ts: number;
  symbol: string;
  instrument: string;
  mid?: number;
  bid?: number;
  ask?: number;
  dte?: number;
}

export interface TradeIntent {
  id: string;
  strategy: string;
  symbol: string;
  expiry?: string;
  S0?: number;
  F0?: number;
  capitalUsd?: number;
  Q?: number;
  N?: number;
}

export interface StrategyCtx {
  publishIntent(i: TradeIntent): Promise<void>;
  log: (...args: any[]) => void;
}

export interface Strategy {
  id: string;
  symbols: string[];
  onInit(ctx: StrategyCtx): Promise<void>;
  onMarket(s: MarketSnapshot, ctx: StrategyCtx): Promise<void>;
  onTimer(ts: number, ctx: StrategyCtx): Promise<void>;
  onFill?(fill: any, ctx: StrategyCtx): Promise<void>;
  onRisk?(risk: any, ctx: StrategyCtx): Promise<void>;
}

export abstract class BaseStrategy implements Strategy {
  abstract id: string;
  abstract symbols: string[];

  async onInit(ctx: StrategyCtx): Promise<void> {
    ctx.log(`Strategy ${this.id} initialized`);
  }

  abstract onMarket(s: MarketSnapshot, ctx: StrategyCtx): Promise<void>;
  
  async onTimer(ts: number, ctx: StrategyCtx): Promise<void> {
    // Default timer implementation
  }

  async onFill(fill: any, ctx: StrategyCtx): Promise<void> {
    ctx.log(`Strategy ${this.id} received fill:`, fill);
  }

  async onRisk(risk: any, ctx: StrategyCtx): Promise<void> {
    ctx.log(`Strategy ${this.id} received risk update:`, risk);
  }
}

export interface MarketSnapshot {
  ts: number;
  symbol: string;
  instrument: string;
  mid?: number;
  bid?: number;
  ask?: number;
  dte?: number;
}

export interface MarketDataPort {
  subscribe(
    instruments: string[], 
    onSnap: (s: MarketSnapshot) => void
  ): Promise<() => void>;
}

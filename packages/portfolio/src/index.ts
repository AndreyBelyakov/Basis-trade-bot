export interface PortfolioSnapshot {
  totalValueUsd: number;
  positions: Position[];
  balances: Balance[];
  pnl: PnL;
  timestamp: number;
}

export interface Position {
  instrument: string;
  qty: number;
  avgPx: number;
  marketValue: number;
  unrealizedPnl: number;
}

export interface Balance {
  asset: string;
  free: number;
  locked: number;
  total: number;
}

export interface PnL {
  realized: number;
  unrealized: number;
  total: number;
}

export class PortfolioManager {
  constructor(
    private exchangePort: any,
    private logger: (...args: any[]) => void = console.log
  ) {}

  async getSnapshot(): Promise<PortfolioSnapshot> {
    this.logger('Getting portfolio snapshot');
    
    const [positions, balances] = await Promise.all([
      this.exchangePort.positions(),
      this.exchangePort.balances()
    ]);

    const portfolioPositions: Position[] = positions.map((pos: any) => ({
      instrument: pos.instrument,
      qty: pos.qty,
      avgPx: pos.avgPx || 0,
      marketValue: 0, // Would calculate from current market price
      unrealizedPnl: 0 // Would calculate from avgPx vs current price
    }));

    const portfolioBalances: Balance[] = Object.entries(balances).map(([asset, balance]: [string, any]) => ({
      asset,
      free: balance.free,
      locked: balance.locked,
      total: balance.free + balance.locked
    }));

    const pnl: PnL = {
      realized: 0, // Would track from fill history
      unrealized: portfolioPositions.reduce((sum, pos) => sum + pos.unrealizedPnl, 0),
      total: 0 // realized + unrealized
    };

    return {
      totalValueUsd: portfolioBalances.reduce((sum, bal) => sum + bal.total, 0),
      positions: portfolioPositions,
      balances: portfolioBalances,
      pnl,
      timestamp: Date.now()
    };
  }

  async calculateRisk(): Promise<{ positionRisk: number; liquidationRisk: number }> {
    const snapshot = await this.getSnapshot();
    
    return {
      positionRisk: Math.abs(snapshot.totalValueUsd) / 100000, // Risk as % of 100k capital
      liquidationRisk: 0 // Would calculate based on margin requirements
    };
  }
}

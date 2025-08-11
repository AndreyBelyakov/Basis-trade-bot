export interface RiskLimits {
  maxPositionUsd: number;
  maxDrawdownPct: number;
  stressBuffer: number;
}

export interface RiskCheck {
  passed: boolean;
  reason?: string;
}

export interface RiskEngine {
  checkLimits(positionUsd: number, drawdownPct: number): Promise<RiskCheck>;
  killSwitch(): Promise<void>;
  isKilled(): Promise<boolean>;
}

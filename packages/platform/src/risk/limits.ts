export interface Limit {
  name: string;
  value: number;
  threshold: number;
  breached: boolean;
}

export interface LimitsManager {
  setLimit(name: string, threshold: number): Promise<void>;
  checkLimit(name: string, value: number): Promise<boolean>;
  getAllLimits(): Promise<Limit[]>;
  resetLimit(name: string): Promise<void>;
}

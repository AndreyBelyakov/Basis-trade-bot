export interface FutureContract {
  symbol: string;
  expiry: Date;
  strike?: number;
  underlyingPrice: number;
  futurePrice: number;
}

export interface InverseFuturePricer {
  calculateBasis(spot: number, future: number, dte: number): number;
  calculateYield(basis: number, dte: number): number;
  calculateNetYield(basis: number, dte: number, costs: number, premium: number): number;
  calculateDTE(expiry: Date, now?: Date): number;
}

export class DefaultInverseFuturePricer implements InverseFuturePricer {
  calculateBasis(spot: number, future: number, dte: number): number {
    return (future - spot) / spot;
  }

  calculateYield(basis: number, dte: number): number {
    if (dte <= 0) return 0;
    return (basis * 365) / dte;
  }

  calculateNetYield(basis: number, dte: number, costs: number, premium: number): number {
    const grossYield = this.calculateYield(basis, dte);
    return grossYield - costs - premium;
  }

  calculateDTE(expiry: Date, now: Date = new Date()): number {
    return Math.max(0, (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }
}

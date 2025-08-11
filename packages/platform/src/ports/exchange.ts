export type Side = 'BUY' | 'SELL';
export type TimeInForce = 'GTC' | 'IOC' | 'PO';

export interface OrderRequest {
  clientId: string;
  symbol: string;
  instrument: string;
  side: Side;
  qty: number;
  price?: number;
  tif?: TimeInForce;
}

export interface OrderAck {
  id: string;
  clientId: string;
  status: 'ACCEPTED' | 'REJECTED';
  reason?: string;
}

export interface FillEvent {
  id: string;
  orderId: string;
  qty: number;
  price: number;
  ts: number;
}

export interface Position {
  instrument: string;
  qty: number;
  avgPx?: number;
  meta?: Record<string, any>;
}

export interface Balances {
  [asset: string]: {
    free: number;
    locked: number;
  };
}

export interface ExchangePort {
  place(o: OrderRequest): Promise<OrderAck>;
  cancel(orderId: string): Promise<void>;
  positions(): Promise<Position[]>;
  balances(): Promise<Balances>;
}

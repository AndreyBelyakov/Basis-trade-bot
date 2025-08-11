export interface FillEvent {
  id: string;
  orderId: string;
  qty: number;
  price: number;
  ts: number;
  clientId?: string;
}

export interface FillStore {
  record(fill: FillEvent): Promise<void>;
  byOrderId(orderId: string): Promise<FillEvent[]>;
  byClientId(clientId: string): Promise<FillEvent[]>;
}

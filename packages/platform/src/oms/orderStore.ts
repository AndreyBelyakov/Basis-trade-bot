export interface OrderAckRecord {
  id: string;
  clientId: string;
  ts: number;
}

export interface FillRecord {
  id: string;
  orderId: string;
  qty: number;
  price: number;
  ts: number;
}

export interface OrderStore {
  recordAck(ack: OrderAckRecord): Promise<void>;
  recordFill(fill: FillRecord): Promise<void>;
  byClientId(clientId: string): Promise<{ orderId?: string }>;
}

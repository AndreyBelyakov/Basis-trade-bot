export interface OutboxEvent {
  id: string;
  topic: string;
  payload: any;
  ts: number;
  processed: boolean;
}

export interface Outbox {
  append(topic: string, payload: any): Promise<string>;
  getUnprocessed(): Promise<OutboxEvent[]>;
  markProcessed(id: string): Promise<void>;
}

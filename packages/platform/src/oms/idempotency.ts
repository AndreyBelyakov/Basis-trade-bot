export interface IdempotencyKeys {
  isProcessed(key: string): Promise<boolean>;
  markProcessed(key: string): Promise<void>;
  cleanup(olderThanMs: number): Promise<void>;
}

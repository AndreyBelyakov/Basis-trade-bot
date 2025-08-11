export interface EventBus {
  publish<T>(topic: string, payload: T): Promise<void>;
  subscribe<T>(topic: string, handler: (p: T) => Promise<void> | void): Promise<() => void>;
}

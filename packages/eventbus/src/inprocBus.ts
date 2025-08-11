export interface EventBus {
  publish<T>(topic: string, payload: T): Promise<void>;
  subscribe<T>(topic: string, handler: (p: T) => Promise<void> | void): Promise<() => void>;
}

export class InprocBus implements EventBus {
  private handlers = new Map<string, Set<(payload: any) => Promise<void> | void>>();

  async publish<T>(topic: string, payload: T): Promise<void> {
    const topicHandlers = this.handlers.get(topic);
    if (!topicHandlers) return;

    const promises = Array.from(topicHandlers).map(handler => 
      Promise.resolve(handler(payload))
    );
    
    await Promise.all(promises);
  }

  async subscribe<T>(
    topic: string, 
    handler: (p: T) => Promise<void> | void
  ): Promise<() => void> {
    if (!this.handlers.has(topic)) {
      this.handlers.set(topic, new Set());
    }
    
    const topicHandlers = this.handlers.get(topic)!;
    topicHandlers.add(handler);
    
    return () => {
      topicHandlers.delete(handler);
      if (topicHandlers.size === 0) {
        this.handlers.delete(topic);
      }
    };
  }
}

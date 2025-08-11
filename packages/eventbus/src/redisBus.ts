import Redis from 'ioredis';
import type { EventBus } from './inprocBus.js';

export class RedisBus implements EventBus {
  private redis: Redis;
  private subscriber: Redis;
  private handlers = new Map<string, Set<(payload: any) => Promise<void> | void>>();

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl);
    this.subscriber = new Redis(redisUrl);
  }

  async publish<T>(topic: string, payload: T): Promise<void> {
    const message = JSON.stringify(payload);
    await this.redis.xadd(topic, '*', 'data', message);
  }

  async subscribe<T>(
    topic: string, 
    handler: (p: T) => Promise<void> | void
  ): Promise<() => void> {
    if (!this.handlers.has(topic)) {
      this.handlers.set(topic, new Set());
      this.startListening(topic);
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

  private async startListening(topic: string): Promise<void> {
    // Start consuming from the stream
    setInterval(async () => {
      try {
        const results = await this.redis.xread('BLOCK', 100, 'STREAMS', topic, '$');
        if (results) {
          for (const [stream, messages] of results) {
            for (const [id, fields] of messages) {
              const data = fields[1]; // data field
              const payload = JSON.parse(data);
              
              const handlers = this.handlers.get(topic);
              if (handlers) {
                const promises = Array.from(handlers).map(handler => 
                  Promise.resolve(handler(payload))
                );
                await Promise.all(promises);
              }
            }
          }
        }
      } catch (error) {
        console.error(`Error reading from stream ${topic}:`, error);
      }
    }, 1000);
  }

  async close(): Promise<void> {
    await this.redis.quit();
    await this.subscriber.quit();
  }
}

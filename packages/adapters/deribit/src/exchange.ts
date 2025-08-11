export interface OrderRequest {
  clientId: string;
  symbol: string;
  instrument: string;
  side: 'BUY' | 'SELL';
  qty: number;
  price?: number;
  tif?: string;
}

export interface OrderAck {
  id: string;
  clientId: string;
  status: 'ACCEPTED' | 'REJECTED';
  reason?: string;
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

export class DeribitExchangeAdapter {
  constructor(
    private apiKey: string,
    private apiSecret: string,
    private baseUrl: string = 'https://test.deribit.com'
  ) {}

  async place(order: OrderRequest): Promise<OrderAck> {
    // Stub implementation
    console.log('Deribit place order:', order);
    
    return {
      id: `deribit-${Date.now()}`,
      clientId: order.clientId,
      status: 'ACCEPTED'
    };
  }

  async cancel(orderId: string): Promise<void> {
    // Stub implementation
    console.log('Deribit cancel order:', orderId);
  }

  async positions(): Promise<Position[]> {
    // Stub implementation
    console.log('Deribit get positions');
    
    return [
      {
        instrument: 'BTC-PERPETUAL',
        qty: 0,
        avgPx: 0
      }
    ];
  }

  async balances(): Promise<Balances> {
    // Stub implementation
    console.log('Deribit get balances');
    
    return {
      BTC: { free: 1.0, locked: 0.0 },
      USD: { free: 10000.0, locked: 0.0 }
    };
  }

  private async makeRequest(method: string, path: string, params: any = {}): Promise<any> {
    // Stub - in real implementation would make HTTP request to Deribit API
    console.log(`Deribit API call: ${method} ${path}`, params);
    return { result: null };
  }
}

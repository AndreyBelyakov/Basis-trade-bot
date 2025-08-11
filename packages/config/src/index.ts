export interface Config {
  strategy: {
    'basis-cnc': {
      zIn: number;
      zOut: number;
      altRate: number;
      costs: number;
      premium: number;
      rebalanceMs: number;
      capitalUsd: number;
    };
  };
  risk: {
    maxPositionUsd: number;
    maxDrawdownPct: number;
    stressBuffer: number;
  };
  exchange: {
    deribit: {
      url?: string;
      rateLimit: number;
      timeout: number;
    };
  };
  marketData: {
    snapshots: {
      intervalMs: number;
    };
    analytics: {
      windowSize: number;
      minSamples: number;
    };
  };
}

const defaultConfig: Config = {
  strategy: {
    'basis-cnc': {
      zIn: 2.0,
      zOut: 0.5,
      altRate: 0.05,
      costs: 0.001,
      premium: 0.002,
      rebalanceMs: 30000,
      capitalUsd: 10000
    }
  },
  risk: {
    maxPositionUsd: 50000,
    maxDrawdownPct: 0.15,
    stressBuffer: 0.1
  },
  exchange: {
    deribit: {
      rateLimit: 20,
      timeout: 5000
    }
  },
  marketData: {
    snapshots: {
      intervalMs: 1000
    },
    analytics: {
      windowSize: 100,
      minSamples: 50
    }
  }
};

export class ConfigManager {
  private config: Config = defaultConfig;

  constructor(configEnv: string = 'default') {
    this.loadConfig(configEnv);
  }

  private loadConfig(env: string): void {
    // Stub: In real implementation would load from YAML files
    console.log(`Loading config for environment: ${env}`);
    
    // For now, just use default config
    this.config = { ...defaultConfig };
  }

  get(): Config {
    return this.config;
  }

  getStrategy(name: string): any {
    return (this.config.strategy as any)[name];
  }

  getRisk(): Config['risk'] {
    return this.config.risk;
  }

  getExchange(name: string): any {
    return (this.config.exchange as any)[name];
  }

  getMarketData(): Config['marketData'] {
    return this.config.marketData;
  }
}

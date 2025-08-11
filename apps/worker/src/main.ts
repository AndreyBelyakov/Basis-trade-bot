import { config } from 'dotenv';

// Load environment variables
config();

import { InprocBus } from '@basis/eventbus';
import { DeribitExchangeAdapter, DeribitMarketDataAdapter } from '@basis/adapter-deribit';
import { MarketDataCollector } from '@basis/md-collector';
import { MarketDataAnalytics } from '@basis/md-analytics';
import { BasisCNCStrategy } from '@basis/strategy-basis-cnc';
import { DefaultOrderRouter } from '@basis/order-router';

const logger = (...args: any[]) => {
  console.log(`[${new Date().toISOString()}]`, ...args);
};

async function main() {
  logger('Starting Basis Trading Platform Worker...');

  try {
    // Initialize EventBus
    const eventBus = new InprocBus();
    logger('EventBus initialized (in-process)');

    // Initialize Exchange Adapter
    const exchangeAdapter = new DeribitExchangeAdapter(
      process.env.DERIBIT_KEY || 'test-key',
      process.env.DERIBIT_SECRET || 'test-secret',
      process.env.DERIBIT_URL || 'https://test.deribit.com'
    );
    logger('Deribit exchange adapter initialized');

    // Initialize Market Data Adapter
    const marketDataAdapter = new DeribitMarketDataAdapter(
      process.env.DERIBIT_URL || 'https://test.deribit.com'
    );
    logger('Deribit market data adapter initialized');

    // Initialize Market Data Collector
    const mdCollector = new MarketDataCollector(
      marketDataAdapter,
      eventBus,
      ['BTC-PERPETUAL', 'BTC-USD', 'ETH-PERPETUAL', 'ETH-USD'],
      logger
    );

    // Initialize Market Data Analytics
    const mdAnalytics = new MarketDataAnalytics(
      eventBus,
      {
        costs: 0.001,
        premium: 0.002,
        windowSize: 100
      },
      logger
    );

    // Initialize Order Router
    const orderRouter = new DefaultOrderRouter(
      exchangeAdapter,
      logger
    );

    // Initialize Strategy
    const basisStrategy = new BasisCNCStrategy();
    
    const strategyCtx = {
      publishIntent: async (intent: any) => {
        logger('Strategy published intent:', intent);
        try {
          await orderRouter.routeIntent(intent);
        } catch (error) {
          logger('Error routing intent:', error);
        }
      },
      log: logger
    };

    // Subscribe strategy to basis updates
    await eventBus.subscribe('market.basis.updated', async (update: any) => {
      try {
        // Convert basis update to market snapshot format for strategy
        const snapshot = {
          ts: update.ts,
          symbol: update.symbol,
          instrument: `${update.symbol}-PERPETUAL`,
          mid: update.futurePrice,
          dte: update.dte
        };
        
        await basisStrategy.onMarket(snapshot, strategyCtx);
      } catch (error) {
        logger('Error in strategy onMarket:', error);
      }
    });

    // Start services
    await mdCollector.start();
    await mdAnalytics.start();
    await basisStrategy.onInit(strategyCtx);

    logger('All services started successfully');

    // Setup periodic tasks
    setInterval(async () => {
      try {
        await orderRouter.compensatePartialFills();
      } catch (error) {
        logger('Error in compensation task:', error);
      }
    }, 30000); // Every 30 seconds

    setInterval(async () => {
      try {
        await basisStrategy.onTimer(Date.now(), strategyCtx);
      } catch (error) {
        logger('Error in strategy timer:', error);
      }
    }, 60000); // Every minute

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      logger('Received SIGINT, shutting down gracefully...');
      
      try {
        await mdCollector.stop();
        logger('Worker shutdown complete');
        process.exit(0);
      } catch (error) {
        logger('Error during shutdown:', error);
        process.exit(1);
      }
    });

    logger('Worker is running. Press Ctrl+C to stop.');

  } catch (error) {
    logger('Failed to start worker:', error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger('Unhandled error in main:', error);
  process.exit(1);
});

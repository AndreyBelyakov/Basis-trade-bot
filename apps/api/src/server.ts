import Fastify from 'fastify';

const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info'
  }
});

// Health check endpoint
fastify.get('/health', async (request, reply) => {
  return { ok: true, timestamp: new Date().toISOString() };
});

// Positions endpoint (stub)
fastify.get('/positions', async (request, reply) => {
  return {
    positions: [
      { instrument: 'BTC-PERPETUAL', qty: 0, avgPx: 0 },
      { instrument: 'ETH-PERPETUAL', qty: 0, avgPx: 0 }
    ]
  };
});

// Trade intents endpoint (stub)
fastify.get('/intents', async (request, reply) => {
  return { intents: [] };
});

fastify.post('/intents', async (request, reply) => {
  const intent = request.body;
  fastify.log.info('Received trade intent:', intent);
  
  return { 
    id: `intent-${Date.now()}`, 
    status: 'received',
    intent 
  };
});

// Orders endpoint (stub)
fastify.get('/orders', async (request, reply) => {
  return { orders: [] };
});

// Risk endpoint (stub)
fastify.get('/risk', async (request, reply) => {
  return {
    limits: {
      maxPositionUsd: 50000,
      maxDrawdownPct: 0.15,
      stressBuffer: 0.1
    },
    current: {
      positionUsd: 0,
      drawdownPct: 0,
      breached: false
    }
  };
});

// Kill switch endpoint (stub)
fastify.post('/kill-switch', async (request, reply) => {
  fastify.log.warn('KILL SWITCH ACTIVATED');
  
  return { 
    status: 'activated', 
    timestamp: new Date().toISOString() 
  };
});

fastify.get('/kill-switch', async (request, reply) => {
  return { 
    active: false,
    timestamp: null
  };
});

const start = async () => {
  try {
    const port = parseInt(process.env.API_PORT || '3000');
    await fastify.listen({ port, host: '0.0.0.0' });
    fastify.log.info(`API server listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();

import { pgTable, text, timestamp, decimal, boolean, integer, uuid } from 'drizzle-orm/pg-core';

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  clientId: text('client_id').notNull().unique(),
  symbol: text('symbol').notNull(),
  instrument: text('instrument').notNull(),
  side: text('side').notNull(),
  qty: decimal('qty').notNull(),
  price: decimal('price'),
  status: text('status').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const fills = pgTable('fills', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').notNull(),
  qty: decimal('qty').notNull(),
  price: decimal('price').notNull(),
  ts: timestamp('ts').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const positions = pgTable('positions', {
  id: uuid('id').primaryKey().defaultRandom(),
  instrument: text('instrument').notNull().unique(),
  qty: decimal('qty').notNull(),
  avgPx: decimal('avg_px'),
  meta: text('meta'), // JSON
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const tradeIntents = pgTable('trade_intents', {
  id: uuid('id').primaryKey().defaultRandom(),
  strategy: text('strategy').notNull(),
  symbol: text('symbol').notNull(),
  expiry: text('expiry'),
  s0: decimal('s0'),
  f0: decimal('f0'),
  capitalUsd: decimal('capital_usd'),
  q: decimal('q'),
  n: decimal('n'),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const outboxEvents = pgTable('outbox_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  topic: text('topic').notNull(),
  payload: text('payload').notNull(), // JSON
  processed: boolean('processed').default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const marketSnapshots = pgTable('market_snapshots', {
  id: uuid('id').primaryKey().defaultRandom(),
  ts: timestamp('ts').notNull(),
  symbol: text('symbol').notNull(),
  instrument: text('instrument').notNull(),
  mid: decimal('mid'),
  bid: decimal('bid'),
  ask: decimal('ask'),
  dte: decimal('dte'),
});

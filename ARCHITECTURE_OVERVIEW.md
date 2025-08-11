# Архитектурный обзор Basis Trading Platform

## 🎯 Цель проекта

Автоматизированная торговая платформа для арбитража базиса между спотовыми и фьючерсными контрактами на криптовалютных биржах с возможностью добавления новых стратегий и бирж.

## 🏗️ Архитектурные слои

```
┌─────────────────────────────────────────────────────────────┐
│                        API Layer                            │
│                   (apps/api - REST API)                     │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                    Application Layer                        │
│                 (apps/worker - Main Process)                │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                     Strategy Layer                          │
│           (packages/strategies/* - Trading Logic)           │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                    Business Layer                           │
│  (packages/order-router, portfolio, md-analytics - Logic)   │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                  Infrastructure Layer                       │
│    (packages/platform, eventbus, datastore - Core Ports)   │
└─────────────────────────────────────────────────────────────┘
                                │
┌─────────────────────────────────────────────────────────────┐
│                    Integration Layer                        │
│            (packages/adapters/* - External APIs)            │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Поток данных

### 1. Market Data Flow
```
Exchange (Deribit) 
    ↓ WebSocket
MarketDataAdapter 
    ↓ EventBus
MD-Collector 
    ↓ EventBus  
MD-Analytics 
    ↓ EventBus
Strategy (Basis-CNC)
```

### 2. Trading Flow  
```
Strategy
    ↓ TradeIntent
Order Router
    ↓ ComboPlan
State Machine
    ↓ OrderRequest
Exchange Adapter
    ↓ REST API
Exchange (Deribit)
```

### 3. Data Persistence Flow
```
Any Service
    ↓ EventBus
Outbox Pattern
    ↓ Transaction
PostgreSQL
    ↓ Trigger
Event Publishing
```

## 🧩 Модули и их взаимодействие

### Core Modules (Ядро)

#### `packages/platform/` 
- **Роль**: Фундаментальные абстракции
- **Интерфейсы**: ExchangePort, MarketDataPort, EventBus, Storage
- **Паттерны**: Ports & Adapters, Repository
- **Зависимости**: Только TypeScript

#### `packages/eventbus/`
- **Роль**: Асинхронная коммуникация
- **Реализации**: InprocBus (dev), RedisBus (prod)  
- **Паттерны**: Publisher-Subscriber, Message Queue
- **Зависимости**: ioredis

#### `packages/datastore/`
- **Роль**: Управление данными
- **Схема**: Orders, Fills, Positions, Intents, Outbox
- **Паттерны**: Repository, Unit of Work, Migration
- **Зависимости**: drizzle-orm, postgres

### Business Logic Modules (Бизнес-логика)

#### `packages/md-collector/`
- **Роль**: Сбор market data
- **Входы**: MarketDataPort subscriptions
- **Выходы**: EventBus (market.snapshot.raw)
- **Паттерны**: Producer, Observer

#### `packages/md-analytics/`  
- **Роль**: Анализ market data
- **Входы**: EventBus (market.snapshot.raw)
- **Выходы**: EventBus (market.basis.updated)
- **Алгоритмы**: Basis calculation, Yield calculation, Rolling statistics

#### `packages/order-router/`
- **Роль**: Управление сложными ордерами
- **Входы**: TradeIntent от стратегий
- **Выходы**: OrderRequest к биржам
- **Паттерны**: State Machine, Saga, Compensation

#### `packages/portfolio/`
- **Роль**: Агрегация портфеля
- **Источники**: ExchangePort (positions, balances)
- **Функции**: P&L calculation, Risk metrics
- **Паттерны**: Aggregate, CQRS

### Strategy Modules (Стратегии)

#### `packages/strategy-sdk/`
- **Роль**: Базовые классы для стратегий
- **Интерфейсы**: Strategy, StrategyCtx, TradeIntent
- **Хуки**: onInit, onMarket, onTimer, onFill, onRisk
- **Паттерны**: Template Method, Strategy

#### `packages/strategies/basis-cnc/`
- **Роль**: Конкретная стратегия арбитража
- **Алгоритм**: Z-score mean reversion на базисе
- **Входы**: market.basis.updated события
- **Выходы**: TradeIntent для входа/выхода

### Integration Modules (Интеграции)

#### `packages/adapters/deribit/`
- **Роль**: Интеграция с биржей Deribit
- **Протоколы**: WebSocket (market data), REST (trading)
- **Реализует**: ExchangePort, MarketDataPort
- **Особенности**: Rate limiting, Authentication, Error handling

## 🔧 Технические паттерны

### 1. Ports & Adapters (Hexagonal Architecture)
```typescript
// Порт - интерфейс
interface ExchangePort {
  place(order: OrderRequest): Promise<OrderAck>;
}

// Адаптер - реализация  
class DeribitExchangeAdapter implements ExchangePort {
  async place(order: OrderRequest): Promise<OrderAck> {
    // HTTP вызов к Deribit API
  }
}
```

### 2. Event Sourcing
```typescript
// Все изменения состояния через события
await eventBus.publish('order.placed', { orderId, timestamp });
await eventBus.publish('position.updated', { instrument, qty });
```

### 3. Outbox Pattern  
```typescript
// Атомарная запись события и данных
await db.transaction(async (tx) => {
  await tx.insert(orders).values(order);
  await tx.insert(outbox).values({ topic: 'order.placed', payload: order });
});
```

### 4. State Machine
```typescript
enum ComboState {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL', 
  FILLED = 'FILLED',
  CANCELLED = 'CANCELLED'
}
```

### 5. CQRS (Command Query Responsibility Segregation)
```typescript
// Commands - изменение состояния
interface PlaceOrderCommand {
  execute(): Promise<OrderAck>;
}

// Queries - чтение данных
interface GetPositionsQuery {
  execute(): Promise<Position[]>;
}
```

## 🚀 Deployment Flow

### Development
```bash
pnpm dev          # Все сервисы с hot reload
docker compose up # PostgreSQL + Redis локально
```

### Testing  
```bash
CONFIG_ENV=testnet  # Deribit testnet
pnpm build         # Компиляция всех пакетов
pnpm test          # Unit + integration тесты
```

### Production
```bash
CONFIG_ENV=prod    # Deribit production
pnpm build         # Optimized build
pnpm start         # PM2 или Docker
```

## 🔒 Security & Reliability

### API Security
- Environment variables для всех секретов
- TypeScript типизация входных данных
- Rate limiting на endpoints

### Trading Safety
- Kill switch для аварийной остановки
- Position limits и drawdown controls  
- Idempotency для критических операций
- State recovery после перезапуска

### Data Integrity
- ACID транзакции в PostgreSQL
- Outbox pattern для надежности событий
- Immutable event log

## 📊 Monitoring & Observability

### Metrics
- Trading performance (P&L, Sharpe ratio)
- System health (latency, throughput)
- Error rates и success rates

### Logging
- Structured JSON logging
- Correlation IDs для трейсинга
- Different levels по окружениям

### Alerting
- Portfolio drawdown превышение
- Exchange connectivity loss
- Strategy anomaly detection

Эта архитектура обеспечивает высокую надежность, производительность и возможность масштабирования для профессиональной торговой деятельности.

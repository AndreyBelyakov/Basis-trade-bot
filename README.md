# Basis Trading Platform

Многостратегийная платформа для торговли базисом и календарными спредами на базе Node.js/TypeScript.

## Архитектура

- **Монорепозиторий**: pnpm + Turborepo
- **Портовый слой**: ExchangePort, MarketDataPort, EventBus, Storage
- **OMS**: OrderStore, FillStore, Outbox, IdempotencyKeys, Rehydrate
- **EventBus**: in-proc и Redis Streams реализации
- **Market Data**: md-collector (сырые фиды), md-analytics (basis/yield, DTE, TWAP/VWAP)
- **Strategy SDK**: хуки onMarket/onFill/onTimer/onRisk, публикация TradeIntent
- **Order Router**: стейт-машина много-ногих сделок, компенсации, TWAP/post-only
- **Portfolio/Risk**: позы/маржа/M2M, лимиты, стресс-буфер, kill-switch

## Быстрый старт

### Требования

- Node.js 20+
- pnpm 8+
- Docker и Docker Compose

### Установка

```bash
# Клонировать репозиторий
git clone <repo-url>
cd basis-platform

# Включить pnpm
corepack enable

# Установить зависимости
pnpm install

# Запустить инфраструктуру
docker compose up -d

# Настроить окружение
cp .env.example .env

# Применить миграции БД
export PG_URL=postgres://postgres:postgres@localhost:5432/basis
pnpm migrate

# Запустить в режиме разработки
pnpm dev
```

### Структура проекта

```
basis-platform/
├── apps/
│   ├── api/          # REST API (Fastify)
│   └── worker/       # Основной воркер
├── packages/
│   ├── platform/     # Ядро: порты, OMS, risk, allocator
│   ├── eventbus/     # EventBus реализации
│   ├── datastore/    # PostgreSQL + Drizzle ORM
│   ├── adapters/     # Адаптеры бирж
│   ├── md-collector/ # Сбор market data
│   ├── md-analytics/ # Анализ market data
│   ├── strategy-sdk/ # SDK для стратегий
│   ├── strategies/   # Реализации стратегий
│   ├── order-router/ # Роутинг ордеров
│   ├── portfolio/    # Управление портфелем
│   └── config/       # Конфигурация
└── configs/          # YAML конфиги
```

## API Эндпоинты

- `GET /health` - Проверка состояния
- `GET /positions` - Текущие позиции
- `GET /intents` - История торговых намерений
- `POST /intents` - Создать торговое намерение
- `GET /orders` - История ордеров
- `GET /risk` - Риск-метрики
- `POST /kill-switch` - Аварийная остановка

## Стратегии

### basis-cnc

Календарная торговля базисом с использованием z-score:

- **Вход**: z-score >= zIn И net_yield > 0
- **Выход**: |z-score| <= zOut
- **Параметры**: zIn, zOut, costs, premium, capitalUsd

## Конфигурация

Конфиги находятся в `configs/`:

- `default.yaml` - Базовая конфигурация
- `testnet.yaml` - Тестовая сеть
- `prod.yaml` - Продакшен

Установить окружение через `CONFIG_ENV`:

```bash
export CONFIG_ENV=testnet
```

## Разработка

### Скрипты

```bash
pnpm dev          # Запуск в режиме разработки
pnpm build        # Сборка всех пакетов
pnpm lint         # Линтинг
pnpm migrate      # Миграции БД
```

### Добавление новой стратегии

1. Создать пакет в `packages/strategies/my-strategy/`
2. Реализовать интерфейс `Strategy` из `@basis/strategy-sdk`
3. Зарегистрировать в `apps/worker/src/main.ts`

### Добавление нового адаптера биржи

1. Создать пакет в `packages/adapters/my-exchange/`
2. Реализовать `ExchangePort` и `MarketDataPort`
3. Подключить в воркере

## Инфраструктура

### PostgreSQL

База данных для:
- Ордера и сделки
- Торговые намерения
- Market data snapshots
- Outbox events

### Redis

EventBus для:
- Market data потоки
- Обновления базиса
- Торговые сигналы
- Уведомления о рисках

## Мониторинг

- Логи через Pino
- Метрики через OpenTelemetry (опционально)
- Health checks на `/health`

## Лицензия

MIT

## Контакты

[Ваши контакты]

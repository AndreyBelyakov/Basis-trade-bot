# Basis Trading Platform - Описание проекта

## Обзор

Basis Trading Platform — это многостратегийная торговая платформа для автоматизированной торговли базисом и календарными спредами на криптовалютных биржах. Платформа построена на базе Node.js/TypeScript с использованием монорепозитория (pnpm + Turborepo) и реализует портовую архитектуру для максимальной расширяемости.

## Архитектурные принципы

- **Event-Driven Architecture**: Асинхронная обработка через EventBus
- **Ports & Adapters**: Изоляция внешних интеграций через интерфейсы
- **CQRS**: Разделение команд и запросов
- **Outbox Pattern**: Надежная доставка событий
- **State Machine**: Управление многоэтапными сделками

## Структура модулей

### 🏗️ Core Infrastructure (Основная инфраструктура)

#### `packages/platform/` - Ядро платформы
**Назначение**: Основные абстракции, интерфейсы и бизнес-логика
**Содержимое**:
- `src/ports/` - Интерфейсы для внешних систем
  - `exchange.ts` - Абстракция биржи (ордера, позиции, балансы)
  - `marketdata.ts` - Абстракция market data (подписки на снапшоты)
  - `eventbus.ts` - Абстракция событийной шины
  - `storage.ts` - Абстракция хранилища данных
- `src/oms/` - Order Management System
  - `orderStore.ts` - Хранение ордеров и подтверждений
  - `fillStore.ts` - Хранение исполнений (fills)
  - `outbox.ts` - Надежная доставка событий
  - `idempotency.ts` - Проверка дублирования операций
  - `rehydrate.ts` - Восстановление состояния при перезапуске
- `src/risk/` - Риск-менеджмент
  - `riskEngine.ts` - Основной движок управления рисками
  - `limits.ts` - Лимиты позиций и просадки
- `src/alloc/` - Управление капиталом
  - `allocator.ts` - Распределение капитала между стратегиями
- `src/pricing/` - Ценообразование
  - `inverseFut.ts` - Расчет базиса для inverse futures

#### `packages/eventbus/` - Событийная шина
**Назначение**: Обеспечение асинхронной коммуникации между компонентами
**Зависимости**: `ioredis ^5.3.2`
**Содержимое**:
- `inprocBus.ts` - In-memory реализация для разработки/тестов
- `redisBus.ts` - Продакшн реализация через Redis Streams

#### `packages/datastore/` - Слой данных
**Назначение**: Управление базой данных и схемой
**Зависимости**: 
- `drizzle-orm ^0.29.0` - Современный TypeScript ORM
- `drizzle-kit ^0.20.0` - CLI для миграций
- `postgres ^3.4.0` - PostgreSQL клиент
**Содержимое**:
- `src/db.ts` - Подключение к базе данных
- `src/schema.ts` - Схема таблиц (ордера, сделки, позиции, события)
- `drizzle.config.ts` - Конфигурация ORM

#### `packages/config/` - Управление конфигурацией
**Назначение**: Централизованное управление настройками
**Зависимости**: `js-yaml ^4.1.0` - парсинг YAML конфигов
**Содержимое**:
- Загрузка конфигов по окружениям (dev/testnet/prod)
- Валидация и типизация настроек

### 📊 Market Data Processing (Обработка рыночных данных)

#### `packages/md-collector/` - Сборщик market data
**Назначение**: Получение сырых рыночных данных с бирж
**Зависимости**: `@basis/eventbus` (workspace)
**Функционал**:
- Подписка на real-time снапшоты цен
- Публикация сырых данных в EventBus
- Управление подключениями к биржам

#### `packages/md-analytics/` - Аналитика market data
**Назначение**: Обработка и анализ рыночных данных
**Зависимости**: `@basis/eventbus` (workspace)
**Функционал**:
- Расчет базиса (future - spot) / spot
- Расчет годовой доходности (basis * 365 / DTE)
- Расчет чистой доходности (с учетом комиссий)
- Публикация аналитических событий

### 🎯 Trading Strategies (Торговые стратегии)

#### `packages/strategy-sdk/` - SDK для стратегий
**Назначение**: Базовые классы и интерфейсы для создания стратегий
**Содержимое**:
- `Strategy` интерфейс с хуками: `onInit`, `onMarket`, `onTimer`, `onFill`, `onRisk`
- `BaseStrategy` абстрактный класс
- `TradeIntent` - структура торгового намерения
- `StrategyCtx` - контекст выполнения стратегии

#### `packages/strategies/basis-cnc/` - Календарная стратегия базиса
**Назначение**: Конкретная реализация стратегии торговли базисом
**Зависимости**: `@basis/strategy-sdk` (workspace)
**Алгоритм**:
1. Слушает обновления базиса
2. Вычисляет z-score (статистическое отклонение)
3. Входит в позицию при z-score >= threshold И net_yield > 0
4. Выходит при z-score <= exit_threshold

### 🔄 Order Management (Управление ордерами)

#### `packages/order-router/` - Роутер ордеров
**Назначение**: Управление многоэтапными сделками (combo orders)
**Зависимости**: `@basis/strategy-sdk` (workspace)
**Функционал**:
- Прием `TradeIntent` от стратегий
- Создание планов исполнения (spot + future legs)
- State machine для отслеживания состояния
- Компенсация частичных исполнений
- Таймауты и retry логика

### 🏦 Exchange Integration (Интеграция с биржами)

#### `packages/adapters/deribit/` - Адаптер Deribit
**Назначение**: Интеграция с биржей Deribit
**Зависимости**:
- `ws ^8.14.0` - WebSocket клиент для real-time данных
- `undici ^5.28.0` - HTTP клиент для REST API
**Реализует**:
- `ExchangePort` - размещение/отмена ордеров, получение позиций
- `MarketDataPort` - подписка на рыночные данные

### 💼 Portfolio & Risk (Портфель и риски)

#### `packages/portfolio/` - Управление портфелем
**Назначение**: Агрегация и анализ портфеля
**Функционал**:
- Расчет общей стоимости портфеля
- P&L (realized/unrealized)
- Агрегация позиций по инструментам
- Risk metrics

### 🖥️ Applications (Приложения)

#### `apps/api/` - REST API сервер
**Назначение**: HTTP интерфейс для мониторинга и управления
**Зависимости**:
- `fastify ^4.24.0` - Быстрый веб-фреймворк
- `dotenv ^16.0.0` - Управление переменными окружения
**Endpoints**:
- `GET /health` - Проверка состояния
- `GET /positions` - Текущие позиции
- `GET /intents` - История торговых намерений
- `POST /intents` - Создание намерения
- `GET /orders` - История ордеров
- `GET /risk` - Риск-метрики
- `POST /kill-switch` - Аварийная остановка

#### `apps/worker/` - Основной воркер
**Назначение**: Главный процесс, координирующий всю систему
**Зависимости**:
- `dotenv ^16.0.0` - Переменные окружения
- Все внутренние пакеты через workspace:*
**Функционал**:
- Инициализация всех компонентов
- Регистрация стратегий
- Запуск сборщиков данных
- Обработка graceful shutdown

## Технологический стек и зависимости

### Core Technologies
- **Node.js 20+** - Runtime окружение
- **TypeScript ^5.0.0** - Статическая типизация
- **pnpm ^8.15.0** - Менеджер пакетов
- **Turborepo ^2.0.6** - Оркестрация монорепо

### Database & Storage
- **PostgreSQL 15** - Основная база данных
- **Redis 7** - Кеширование и EventBus
- **Drizzle ORM** - Type-safe доступ к БД

### Development Tools
- **tsx ^4.0.0** - TypeScript execution для разработки
- **@types/node ^20.0.0** - TypeScript типы для Node.js

### Networking & APIs
- **Fastify ^4.24.0** - HTTP сервер (вместо Express для производительности)
- **WebSocket (ws)** - Real-time соединения с биржами
- **Undici** - Современный HTTP клиент

## Выбор зависимостей - обоснование

### Почему Fastify вместо Express?
- **Производительность**: до 20% быстрее
- **TypeScript support** из коробки
- **JSON Schema validation** встроена
- **Async/await** нативная поддержка

### Почему Drizzle ORM?
- **Type-safety**: полная типизация на уровне компиляции
- **Performance**: генерит оптимальные SQL запросы
- **Migrations**: декларативные схемы с версионированием
- **Tree-shaking**: включает только используемый код

### Почему pnpm + Turborepo?
- **Disk efficiency**: символические ссылки экономят место
- **Monorepo support**: нативная поддержка workspace
- **Caching**: инкрементальные сборки
- **Task orchestration**: параллельное выполнение задач

### Почему Redis Streams для EventBus?
- **Persistence**: события не теряются при рестарте
- **Consumer groups**: масштабирование обработчиков
- **At-least-once delivery**: гарантированная доставка
- **Ordering**: сохранение порядка событий

## Конфигурация окружений

### Development (configs/default.yaml)
- In-memory EventBus для быстрой разработки
- Консервативные торговые параметры
- Verbose логирование

### Testnet (configs/testnet.yaml)
- Redis EventBus для реалистичного тестирования
- Deribit Testnet URLs
- Уменьшенные лимиты капитала

### Production (configs/prod.yaml)
- Redis EventBus с persistence
- Deribit Production URLs
- Строгие риск-лимиты
- Minimal logging

## Паттерны безопасности

### Secrets Management
- Все ключи API в переменных окружения
- .env.example с шаблонами
- Никаких секретов в коде

### Input Validation
- TypeScript типы на уровне компиляции
- Runtime валидация через Zod (планируется)
- Параметризованные SQL запросы

### Error Handling
- Graceful degradation при потере соединения
- Circuit breaker для внешних API
- Idempotency для критических операций

## Мониторинг и наблюдаемость

### Logging
- Structured logging через Pino (планируется)
- Correlation IDs для трейсинга
- Разные уровни по окружениям

### Metrics
- OpenTelemetry интеграция (опционально)
- Custom metrics для торговых операций
- Health checks для всех сервисов

### Alerting
- Kill-switch для аварийной остановки
- Risk limits с автоматическим отключением
- Portfolio drawdown monitoring

Этот проект представляет собой полнофункциональную торговую платформу enterprise-уровня с акцентом на надежность, производительность и расширяемость.

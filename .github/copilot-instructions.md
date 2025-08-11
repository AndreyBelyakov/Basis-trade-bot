<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Basis Trading Platform - Copilot Instructions

This is a TypeScript monorepo for a multi-strategy trading platform built with Node.js, pnpm, and Turborepo.

## Project Architecture

- **Monorepo structure**: apps/ for applications, packages/ for libraries
- **Event-driven architecture**: EventBus with in-memory and Redis implementations
- **Port-based design**: ExchangePort, MarketDataPort for adapter pattern
- **Strategy SDK**: Base classes and interfaces for trading strategies
- **Order Management System (OMS)**: State tracking, idempotency, outbox pattern
- **Risk Management**: Position limits, drawdown controls, kill switch

## Key Design Patterns

1. **Ports & Adapters**: All external integrations go through port interfaces
2. **Event Sourcing**: Use EventBus for decoupled communication
3. **Command Query Responsibility Segregation**: Separate read/write operations
4. **Outbox Pattern**: Ensure reliable event publishing
5. **State Machine**: Multi-leg order execution with compensation

## Technology Stack

- **Runtime**: Node.js 20+ with ESM modules
- **Language**: TypeScript with strict mode
- **Package Manager**: pnpm with workspaces
- **Build Tool**: Turborepo for task orchestration
- **Database**: PostgreSQL with Drizzle ORM
- **Caching/Events**: Redis with Redis Streams
- **API Framework**: Fastify for REST endpoints
- **Environment**: Docker Compose for local development

## Code Style Guidelines

- Use ES modules (`import`/`export`) exclusively
- Prefer composition over inheritance
- Use dependency injection for testability
- Implement proper error boundaries
- Add comprehensive TypeScript types
- Follow async/await patterns
- Use structured logging

## Package Dependencies

When adding imports, prefer workspace packages using `workspace:*` in package.json.

Common internal packages:
- `@basis/platform` - Core ports and OMS
- `@basis/eventbus` - Event bus implementations
- `@basis/strategy-sdk` - Base classes for strategies
- `@basis/datastore` - Database and schema
- `@basis/order-router` - Multi-leg order execution

## File Organization

```
packages/[package-name]/
├── src/
│   ├── index.ts          # Main exports
│   └── [feature].ts      # Feature implementations
├── package.json          # Package manifest
└── tsconfig.json         # TypeScript config
```

## Testing Strategy

- Unit tests for business logic
- Integration tests for database operations
- Mock external dependencies (exchanges, market data)
- Use test doubles for EventBus in tests

## Performance Considerations

- Minimize object allocations in hot paths
- Use connection pooling for database
- Implement proper backpressure handling
- Consider memory usage in market data processing
- Use efficient data structures for real-time operations

## Security Guidelines

- Never commit API keys or secrets
- Use environment variables for configuration
- Validate all external inputs
- Implement proper authentication for API endpoints
- Use secure defaults for all configurations

When implementing new features, follow these established patterns and maintain consistency with the existing codebase.

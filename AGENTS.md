# AGENTS.md: project memory for AI assistants

Read this first; it replaces re-exploring the repo. Keep it updated when you change structure, ports, events or conventions.

## What this is
A **learning project**: NestJS microservices + API gateway + RabbitMQ + PostgreSQL. The owner is a beginner learning
microservices, so keep code **minimal, commented and beginner friendly**, and explain concepts when you add things.
Human docs: `README.md` (overview, ports, events, API), `LEARNING.md` (concepts, patterns covered, experiments),
`docs/architecture.html` (diagrams; open in a browser).

## Hard rules (from the owner)
- **One GitHub repo** (single root `.git`; nested repos were removed). Every `beeraz-*` folder is still an **independent
  service** (own package.json, .env, Dockerfile, tsconfig); the root is only a pnpm-workspace *runner*. **No shared package**: DTOs, pattern names and event shapes are duplicated per service
  on purpose (keep spellings identical).
- **Never `git init` inside a service folder** (single root repo only), and do not commit/push unless asked. (Root repo has no commits yet.)
- **No unit tests / spec files** unless explicitly asked (`.agents/rules/no-unit-tests.md`).
- Ask before outward-facing/destructive actions. `.env` files are gitignored; `.env.example` is the template.

## Layout
| Folder | Role | TCP port | DB (local port) |
|---|---|---|---|
| `beeraz-api-gateway` | REST entry `/api/v1`, JWT verify, validation, Swagger at `/docs` | HTTP **4080** | none |
| `beeraz-product-service` | **Full reference** layout (controllers/services/repositories/entities/events, migrations, Joi) | 4001 | product_db 5433 |
| `beeraz-auth-service` | register/login, signs JWT, scrypt password hash | 4002 | auth_db 5434 |
| `beeraz-user-service` | profiles; consumes `user.registered` | 4003 | user_db 5435 |
| `beeraz-order-service` | orders; calls product-service (TCP); publishes `order.created`; consumes `payment.completed` | 4004 | order_db 5436 |
| `beeraz-payment-service` | fake payments; consumes `order.created`; publishes `payment.completed` | 4005 | payment_db 5437 |
| `beeraz-notification-service` | RabbitMQ consumer only, logs "emails"; no DB, no TCP | none | none |

RabbitMQ 5672 (UI 15672, guest/guest). Postgres user/pwd/db pattern: `<name>_user` / `<name>_pwd` / `<name>_db`.

## Communication model
- **Sync**: gateway to service over **TCP** `ClientProxy.send(pattern, payload)` (`@MessagePattern`). Errors travel back
  as `{ statusCode, message }`; gateway maps to HTTP (`rpc-error.mapper.ts`, helper `common/utils/call-service.ts`).
  order-service also calls `product.find_one` over TCP.
- **Async**: RabbitMQ events via Nest RMQ transport (`emit` / `@EventPattern`). **Rule: a queue is the mailbox of the
  service that reads it** (`<consumer>_queue`). To notify two services, publish a copy to both queues. All queues `durable: true`.
- Events: `user.registered` (auth to `user_queue` + `notification_queue`), `order.created` (order to `payment_queue` +
  `notification_queue`), `payment.completed` (payment to `order_queue` + `notification_queue`), `product.created`
  (product to `product_events_queue`, read by notification). Flow is **choreography**, happy path only.
- Gateway never touches a DB, and takes `userId` from the JWT (`sub`), never from the client. JWT signed by auth-service,
  verified by gateway, same `JWT_SECRET` (min 16 chars).
- Env naming: `<NAME>_SERVICE_HOST/PORT` (e.g. `ORDER_SERVICE_PORT`), `DB_*`, `RABBITMQ_URL`, gateway `GATEWAY_PORT`.

## Conventions of the new minimal services (auth/user/order/payment/notification)
Flat `src/`: `main.ts`, `app.module.ts`, `<x>.controller.ts`, `<x>.service.ts`, `<x>.entity.ts`, `<x>.patterns.ts`,
`events.ts`, `dto/`, `common/` (`rpc-exception.filter.ts`, and `rabbitmq.ts` + `password.ts` where needed).
- **Hybrid app**: `NestFactory.create` (never `listen()`), then `connectMicroservice(TCP)` and `(RMQ)` with
  `{ inheritAppConfig: true }`, then `startAllMicroservices()`. Needs `@nestjs/platform-express`.
- Services throw normal Nest `HttpException`s; `RpcExceptionFilter` converts to `{statusCode,message}`.
- TypeORM `Repository` used directly; `synchronize: true` (learning shortcut; product-service uses migrations).
- Config via `ConfigModule.forRoot({isGlobal:true})` + `config.get(KEY, default)`; no Joi (gateway and product still use Joi).
- Event payload types are `interface`s (so ValidationPipe skips them); TCP payloads are DTO classes.
- Publish helper: `publish(client, pattern, data)` in `common/rabbitmq.ts` (awaits `firstValueFrom(emit)`, logs, never throws).
- Gateway modules: `modules/{auth,products,users,orders}`; clients in `clients/` (`tcpClient()` helper in `clients.module.ts`,
  tokens in `client.tokens.ts`, patterns copies in `clients/*.patterns.ts`). Payments are exposed via `GET /orders/:id/payment`.
- Swagger: `@nestjs/swagger` + CLI plugin in gateway `nest-cli.json`; `@ApiTags`/`@ApiBearerAuth` on controllers. **Only the
  gateway has Swagger** (services have no HTTP).

## Tooling facts
- Windows 11, Git Bash/PowerShell, Node 24, pnpm 12 (`allowBuilds` in pnpm-workspace.yaml), Nest 12, TypeORM 1.x, TypeScript ~5.9.
- All 7 tsconfigs: `module` + `moduleResolution` = **NodeNext** (editor uses TS 6 and rejects `node`/node10). Output is still
  CommonJS (no `"type":"module"`), so imports need no `.js` extension. Keep all services consistent.
- Prettier: single quotes, trailing commas, width 110. ESLint flat config copied from product-service.
- Root scripts: `pnpm dev` (all, watch), `pnpm build|lint|format`, `pnpm infra:deps` (RabbitMQ + 5 DBs only),
  `pnpm infra:up|infra:down` (everything in Docker). Docker Desktop must be running.

## Status (update this)
- Done: all 5 planned services, gateway routes (auth, users/me, orders, orders/:id/payment), compose with per-service DBs,
  Swagger, docs, NodeNext migration. `pnpm build` and `pnpm lint` pass; `docker compose config` valid.
- **NOT verified at runtime**: Docker was not running, so no end-to-end run (RabbitMQ hybrid startup, event flow) has been
  tested. First thing to do if the user reports a runtime issue: run `pnpm infra:deps` + `pnpm dev` and try the walkthrough in `LEARNING.md`.
- Known loose end: a test gateway process started on port **4081** may still be running (kill by hand).
- Not covered / ideas: saga compensation (`payment.failed`), stock reduction on `order.paid`, migrations for new services,
  outbox/retries/DLQ, topic exchanges, CQRS, roles, health checks.

## Gotchas learned
- When writing files via shell heredocs, nested quotes can silently eat characters (a `'RabbitMQ'` string once broke). Rebuild after generating.
- `client.emit()` is cold: it only sends when subscribed/awaited.
- Product-service queue `product_events_queue` is `durable: true`; any consumer must declare the same options or RabbitMQ errors.
- Right after registering, `GET /users/me` may 404 briefly (eventual consistency); an order is PENDING before PAID.

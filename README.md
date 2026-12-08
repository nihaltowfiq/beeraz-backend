# Beeraz Backend (independent services, one Git repo)

All code lives in **one GitHub repository** (a single `.git` at this root, no nested repos). Every `beeraz-*` folder is an **independent service** (own `package.json`, deps, `.env`, Dockerfile, `tsconfig`). This parent folder is only a *runner*: pnpm workspaces install, run, build, lint and format all repos at once. There is no shared/contracts package, DTOs and message patterns are defined locally in each repo.

## Repositories

| Service | Status | Role |
|---|---|---|
| `beeraz-api-gateway` | ✅ implemented | REST entry point, JWT verification, validation, routing |
| `beeraz-product-service` | ✅ implemented (reference) | Products CRUD, owns `product_db`, publishes events |
| `beeraz-auth-service` | ✅ minimal | register / login, signs JWT, owns `auth_db`, publishes `user.registered` |
| `beeraz-user-service` | ✅ minimal | user profiles, owns `user_db`, consumes `user.registered` |
| `beeraz-order-service` | ✅ minimal | orders, owns `order_db`, calls product-service (TCP), publishes `order.created` |
| `beeraz-payment-service` | ✅ minimal | fake payments, owns `payment_db`, consumes `order.created`, publishes `payment.completed` |
| `beeraz-notification-service` | ✅ minimal | RabbitMQ consumer only (logs "emails"), no database |

The product-service is the full reference. The other services are deliberately **minimal** (flat `src/`, no repository layer, `synchronize: true` instead of migrations) so they are easy to read.

📚 **Learning path:** read [`LEARNING.md`](LEARNING.md) and open [`docs/architecture.html`](docs/architecture.html) for the diagrams.

## Architecture and design covered

Microservices (independent services in one repo) · database-per-service · API Gateway · synchronous TCP + asynchronous event-driven messaging (RabbitMQ) · choreography (order, payment, order flow) · eventual consistency · idempotent consumers · stateless JWT auth · layered services · DDD *bounded contexts* only (no aggregates/value objects).
Not covered yet: saga orchestrator/compensation, CQRS, event sourcing, outbox, retries/dead-letter queues. Full table in [`LEARNING.md`](LEARNING.md#1b-architecture-and-design-patterns-this-project-covers).

## Folder structures

```text
beeraz-product-service/                 beeraz-api-gateway/
├── src/                                   ├── src/
│   ├── controllers/  (TCP handlers)       │   ├── modules/
│   ├── services/     (business logic)     │   │   ├── auth/      (JWT verification)
│   ├── repositories/ (TypeORM queries)    │   │   ├── users/     (planned)
│   ├── entities/     (DB models)          │   │   ├── products/  (controller+service)
│   ├── dto/          (validation)         │   │   └── orders/    (planned)
│   ├── interfaces/   (patterns, types)    │   ├── clients/  (ClientProxy TCP config)
│   ├── events/       (RabbitMQ events)    │   ├── dto/
│   ├── common/       (filters, exceptions)│   ├── common/   (guards, filters, interceptors)
│   ├── config/       (env + validation)   │   ├── config/
│   ├── database/     (module, migrations) │   ├── app.module.ts
│   ├── app.module.ts, main.ts             │   └── main.ts
├── test/  Dockerfile  .env.example        ├── test/  Dockerfile  .env.example
└── package.json                           └── package.json
```

Flow: `Controller → Service → Repository → PostgreSQL`.

## How the gateway talks to a microservice

```text
React/Next.js ──HTTP──► ProductsController ─► ProductsService ─► ClientProxy (TCP)
                                                                      │  { pattern: 'product.create', data }
                                                                      ▼
                         PostgreSQL ◄─ ProductRepository ◄─ ProductService ◄─ ProductController (@MessagePattern)
                                                                      │
                                                          EventPublisher ──RabbitMQ──► product_events_queue
```

1. `clients/clients.module.ts` builds one TCP `ClientProxy` per service; host/port come from env (`PRODUCT_SERVICE_HOST/PORT`, `localhost` locally, the compose service name in Docker).
2. `ProductsService.send()` calls `client.send(pattern, payload)` with a timeout.
3. The service answers via `@MessagePattern` (`product.create|find_all|find_one|update|delete`). Patterns are duplicated as constants in both repos.
4. Errors travel back as `{ statusCode, message }` (`AllRpcExceptionsFilter`); the gateway maps them to HTTP (`rpc-error.mapper.ts`, plus 503 when the service is down, 504 on timeout).
5. After create/update/delete, the product-service emits `product.created|updated|deleted` to RabbitMQ (`product_events_queue`) for async consumers.

The gateway never touches a database; the product-service owns `product_db`.

## Run

```bash
pnpm install
# copy .env.example to .env inside each beeraz-* service folder
pnpm dev                 # all repos in watch mode (needs local RabbitMQ + PostgreSQL)
pnpm build | pnpm lint | pnpm format
pnpm infra:deps          # RabbitMQ + 5 PostgreSQL only (then run services with pnpm dev)
pnpm infra:up            # OR everything via Docker Compose (RabbitMQ, 5 Postgres, all services, gateway)
```

Docker: `docker compose up -d --build`, gateway on `http://localhost:4080/api/v1`.

## Ports

| What | Local port |
|---|---|
| api-gateway (HTTP) | 4080 |
| product / auth / user / order / payment (TCP) | 4001 / 4002 / 4003 / 4004 / 4005 |
| product_db / auth_db / user_db / order_db / payment_db | 5433 / 5434 / 5435 / 5436 / 5437 |
| RabbitMQ / management UI | 5672 / 15672 |

## Events (RabbitMQ)

A queue is the mailbox of the service that reads it.

| Event | Published by | Queues | Consumed by |
|---|---|---|---|
| `user.registered` | auth | `user_queue`, `notification_queue` | user (create profile), notification |
| `order.created` | order | `payment_queue`, `notification_queue` | payment (create payment), notification |
| `payment.completed` | payment | `order_queue`, `notification_queue` | order (mark PAID), notification |
| `product.created` | product | `product_events_queue` | notification |

Swagger UI (gateway only): `http://localhost:4080/docs`.

## Auth / User / Order API (via gateway)

| Method | Path | Auth |
|---|---|---|
| POST | `/auth/register` `{email,password,name}` | public |
| POST | `/auth/login` `{email,password}` → `{accessToken}` | public |
| GET / PATCH | `/users/me` | Bearer JWT |
| POST | `/orders` `{productId,quantity}` | Bearer JWT |
| GET | `/orders`, `/orders/:id`, `/orders/:id/payment` | Bearer JWT |

## Product API (via gateway, base `/api/v1`)

| Method | Path | Auth |
|---|---|---|
| GET | `/products?page=&limit=&search=` | public |
| GET | `/products/:id` | public |
| POST | `/products` | Bearer JWT |
| PATCH | `/products/:id` | Bearer JWT |
| DELETE | `/products/:id` | Bearer JWT |

Responses: `{ "success": true, "data": ... }` or `{ "success": false, "statusCode", "message", "path", "timestamp" }`.
JWTs are issued by the auth-service and verified by the gateway with the same `JWT_SECRET`.

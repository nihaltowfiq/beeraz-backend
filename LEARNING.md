# Learning microservices with Beeraz

Open `docs/architecture.html` in a browser first: it draws everything described here.

## 1. Why microservices?

One big app (a *monolith*) = one codebase, one database. Microservices split it by business area:
**auth, user, product, order, payment, notification**. Each service

- has its **own code folder, own dependencies, own database** (database-per-service),
- can be changed, deployed and scaled on its own,
- talks to the others **only through messages**, never by reading their tables.

The price: more moving parts (networks fail, data is spread out). The rest of this file is how Beeraz handles that.

## 1b. Architecture and design patterns this project covers

| Concept | Covered? | Where you see it |
|---|---|---|
| **Microservices (independent services)** | Yes | Independent `beeraz-*` folders in one Git repo; pnpm workspace is only a local runner |
| **Database-per-service** | Yes | `auth_db`, `user_db`, `order_db`, `payment_db`, `product_db`; no service reads another's tables |
| **API Gateway pattern** | Yes | `beeraz-api-gateway`: single entry, JWT check, validation, HTTP-to-TCP translation, error mapping |
| **Synchronous communication (request/response)** | Yes | Gateway to services, and order-service to product-service over TCP |
| **Event-driven architecture** | Yes | RabbitMQ events: `user.registered`, `order.created`, `payment.completed`, `product.created` |
| **Choreography** | Yes | Order, payment and order again react to each other's events; no central coordinator decides the flow |
| **Orchestration** | Small examples only | The gateway coordinates two calls in `GET /orders/:id/payment`; order-service coordinates "ask product, save, publish". There is no saga orchestrator |
| **Saga (distributed transaction)** | Happy path only | order, payment, PAID is a choreographed saga, but there is no failure/compensation step (no `payment.failed`, no cancel) |
| **Eventual consistency** | Yes | Order is `PENDING` then `PAID`; profile appears shortly after register |
| **Idempotent consumer** | Yes | payment-service ignores a repeated `order.created` |
| **Data snapshot / denormalisation** | Yes | An order copies product name and price |
| **Stateless auth (JWT)** | Yes | auth-service signs, gateway verifies with a shared secret |
| **Layered architecture inside a service** | Yes | controller, service, database (product-service adds a repository layer) |
| **Hybrid microservice app** | Yes | One Nest process serves TCP and a RabbitMQ queue |
| **Domain-Driven Design** | **Only the strategic basics** | Each service is a *bounded context* with its own model and language (a "user" in auth is credentials, in user-service a profile). Not covered: aggregates, value objects, domain events as rich classes, anti-corruption layers |
| **CQRS / Event sourcing** | No | Reads and writes use the same model; state is stored, not rebuilt from events |
| **Outbox, retries, dead-letter queues, circuit breaker, service discovery** | No | Listed as next steps in section 9 |

**Choreography vs orchestration in one line:** in choreography each service reacts to events and nobody is in charge
(this repo's order flow); in orchestration one coordinator tells each service what to do next (a saga orchestrator,
not built here, a good next exercise).

### API documentation: Swagger only on the gateway

Swagger (OpenAPI) documents **HTTP endpoints**. Only the gateway has HTTP, so **only the gateway has Swagger**:
<http://localhost:4080/docs> (raw JSON: `/docs-json`). Log in via `POST /auth/login`, copy the token, click **Authorize**.

The internal services have no URLs: they speak TCP and RabbitMQ. Their "documentation" is the list of **message patterns**
(`*.patterns.ts`) and **event shapes** (`events.ts`), plus the tables in README. (The event-world equivalent of OpenAPI is
AsyncAPI; not used here.) Documenting each service with its own Swagger would also expose internal routes that clients must never call.
How it is wired: `@nestjs/swagger`, the CLI plugin in `nest-cli.json` (reads DTO validators automatically), `SwaggerModule.setup`
in `main.ts`, and `@ApiTags` / `@ApiBearerAuth` on controllers.

## 2. The five building blocks

| Block | Role | Analogy |
|---|---|---|
| **API Gateway** | The only thing the outside world talks to. Checks the JWT, validates input, forwards. | Hotel reception |
| **Service** | Owns one business area + its database. | A department |
| **TCP messages** | Request/response: "give me product 5", wait for the answer. | A phone call |
| **RabbitMQ events** | "Something happened": publish and move on. | A note in someone's mailbox |
| **PostgreSQL (one per service)** | Private storage. | The department's own filing cabinet |

## 3. Two ways services talk (the key idea)

### a) Synchronous: TCP request/response (`@MessagePattern`)

The caller **waits** for an answer. Use it when you need the answer *now*.

```ts
// order-service asks product-service for the price (order.service.ts)
this.productService.send('product.find_one', { id }).pipe(timeout(5000))

// product-service answers (product.controller.ts)
@MessagePattern('product.find_one')
findOne(@Payload() { id }) { ... }
```

- `'product.find_one'` is just a **name** (the "pattern"). Sender and receiver must spell it the same.
- Downside: if product-service is down, the order fails (the caller depends on it).

### b) Asynchronous: RabbitMQ events (`@EventPattern`)

The sender **does not wait** and does not know who listens.

```ts
// auth-service, after saving the user (auth.service.ts)
await publish(this.userQueue, 'user.registered', { userId, email, name });

// user-service, in its own time (user.controller.ts)
@EventPattern('user.registered')
onUserRegistered(@Payload() event) { ... }
```

- A **queue** is a mailbox inside RabbitMQ. Messages wait there until the owner reads them.
  If user-service is offline for an hour, the messages are still there when it returns (`durable: true`).
- **Rule in this repo: a queue belongs to the service that reads it** (`user_queue` is read by user-service).
  To tell two services, drop a copy in both queues (auth does this for user and notification).
- The sender does not fail if a consumer is slow. The trade-off is **eventual consistency**: right after
  `POST /orders` the order is `PENDING`; a moment later it becomes `PAID`. Try it.

**When to choose which?** Need the result to answer the user → TCP. Something follow-up should happen, and the user
need not wait → event.

## 4. What happens when you register and order

Read the numbered steps in `docs/architecture.html` section 3. In short:

```text
POST /auth/register ─► gateway ─TCP─► auth-service ─► auth_db
                                          └─ event user.registered ─► user_queue ─► user-service ─► user_db
                                                                  └─► notification_queue ─► notification-service

POST /orders ─► gateway ─TCP─► order-service ─TCP─► product-service (price)
                                   ├─► order_db (PENDING)
                                   └─ event order.created ─► payment_queue ─► payment-service ─► payment_db
                                                                                  └─ event payment.completed ─► order_queue ─► order-service (PAID)
```

## 5. Authentication in one minute

1. `POST /auth/login` → auth-service checks the password and **signs** a JWT with `JWT_SECRET`.
2. The client sends `Authorization: Bearer <jwt>` on later calls.
3. The gateway **verifies** the JWT with the same secret (no network call to auth) and reads `sub` = user id.
4. The gateway puts that id into the message (`{ userId, ... }`). **Services trust the gateway**; the client can never
   choose its own `userId`.

Passwords are never stored: auth-service stores a salted `scrypt` hash (`beeraz-auth-service/src/common/password.ts`).
Services are not reachable from the internet in Docker, only the gateway has a published port.

## 6. Anatomy of a small service

Compare `beeraz-user-service` (minimal) with `beeraz-product-service` (full reference).

```text
beeraz-user-service/src/
├── main.ts              start: connect TCP + RabbitMQ listeners
├── app.module.ts        wires config, database, controller, service
├── user.controller.ts   entry points: @MessagePattern (TCP) and @EventPattern (RabbitMQ)
├── user.service.ts      business logic (uses the TypeORM repository directly)
├── user.entity.ts       the table
├── user.patterns.ts     the message names
├── events.ts            queue + event names, event shapes
├── dto/                 input validation (class-validator)
└── common/rpc-exception.filter.ts   errors -> { statusCode, message }
```

Flow: **controller → service → database**. The product-service adds a repository layer, migrations, Joi
env validation and event classes. Those are good habits for bigger projects; the new services skip them on purpose.

### Details worth knowing

- **Hybrid app** (`main.ts`): one process listens on TCP *and* on a RabbitMQ queue. We never call `listen()` for HTTP.
- **Errors over TCP**: inside a service just `throw new NotFoundException(...)`. The filter turns it into
  `{ statusCode: 404, message }`, and the gateway turns that back into an HTTP 404.
- **DTO** = a class describing allowed input; `ValidationPipe` rejects anything else.
- **Duplicated constants**: pattern names and event shapes are copied in every service. That is the cost of having no shared
  package; keep the spelling identical.
- **Snapshot data**: an order copies the product name and price. Later price changes must not rewrite history.
- **Idempotency**: payment-service ignores a second `order.created` for the same order. Brokers can deliver twice.

## 7. Run it

```bash
pnpm install
# each beeraz-*/ has .env.example → copy to .env (already done for you locally)
pnpm infra:deps   # RabbitMQ + 5 PostgreSQL containers (needs Docker Desktop running)
pnpm dev          # all services in watch mode
```

Or everything in Docker: `pnpm infra:up` (gateway on `http://localhost:4080/api/v1`).
RabbitMQ UI: <http://localhost:15672> (guest / guest). Open the **Queues** tab and watch messages move.

Try the whole flow (PowerShell shown; in bash use `curl` the same way):

```powershell
$api = 'http://localhost:4080/api/v1'
$j = 'application/json'
Invoke-RestMethod "$api/auth/register" -Method Post -ContentType $j -Body '{"email":"a@b.com","password":"secret123","name":"Ann"}'
$t = (Invoke-RestMethod "$api/auth/login" -Method Post -ContentType $j -Body '{"email":"a@b.com","password":"secret123"}').data.accessToken
$h = @{ Authorization = "Bearer $t" }
Invoke-RestMethod "$api/users/me" -Headers $h                      # profile created by the event
$p = Invoke-RestMethod "$api/products" -Method Post -Headers $h -ContentType $j -Body '{"name":"Tea","sku":"TEA-1","price":4.5,"stock":10}'
$o = Invoke-RestMethod "$api/orders" -Method Post -Headers $h -ContentType $j -Body (@{productId=$p.data.id;quantity=2}|ConvertTo-Json)
$o.data.status                                                     # PENDING
Invoke-RestMethod "$api/orders/$($o.data.id)" -Headers $h          # PAID a moment later
Invoke-RestMethod "$api/orders/$($o.data.id)/payment" -Headers $h
```

### Looking inside the databases (pgAdmin installed on your PC)

Each database is published on `localhost`, so your own pgAdmin can connect (Register, then Server):
Host `localhost`, Port / Database / User / Password from the table in `README.md` (e.g. `5436`, `order_db`, `order_user`, `order_pwd`).
Quick way: pgAdmin, then **Object, then Import/Export Servers**, import `docs/pgadmin-servers.json`, then enter each password once.
Tables appear after each service has started once. Tip: register a user and an order, then refresh `credentials`, `users`, `orders`
and `payments` to see database-per-service live.

Watch the **notification-service** terminal: it prints every event it receives.

## 8. Experiments (best way to learn)

1. Stop `beeraz-user-service`, register a user, start it again → the profile appears (the queue kept the message).
2. Stop `beeraz-payment-service`, place an order → it stays `PENDING`; start payment → it becomes `PAID`.
3. Stop `beeraz-product-service`, `POST /orders` → `503`. Compare with 1 and 2: TCP depends on the callee, events do not.
4. Open the RabbitMQ UI and see messages sit in `payment_queue` while payment-service is down.
5. Call `GET /users/me` immediately after registering a few times: sometimes `404`. Why? (Eventual consistency.)

## 9. What these services do NOT do yet (next steps)

- **Migrations** instead of `synchronize: true` (see product-service for the pattern).
- **Stock reduction** when an order is paid (another event: `order.paid` → product-service).
- **Failed payments** (`payment.failed` → order `CANCELLED`).
- **Outbox pattern / acks / retries / dead-letter queues**: today, if the service crashes between "saved in DB" and
  "published event", the event is lost. Real systems guard against this.
- **Topic exchanges**: RabbitMQ can route one published message to many queues itself, so publishers would not need to
  know the consumers. We used plain queues because they are the simplest thing that works with NestJS.
- Roles/permissions, refresh tokens, rate limiting, health checks, centralized logging, tracing.

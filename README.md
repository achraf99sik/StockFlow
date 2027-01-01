# StockFlow

**Offline-First Inventory Management Platform**

StockFlow is an inventory management platform designed for businesses that need to manage products, warehouses, stock movements, and inventory counts, including when an internet connection is unavailable.

It uses an offline-first architecture to let warehouse operators continue working without connectivity and synchronize their operations when the connection returns.

## Project Status

**In development.** The project foundation, monorepo structure, database schema, and initial migrations are being prepared. Features described below represent the planned product scope, not necessarily implemented functionality.

## Core Features

- **Organization management:** Multi-tenant workspaces with organization-specific settings.
- **Authentication and authorization:** User accounts, organization memberships, roles, and permissions.
- **Product catalog:** Products, categories, SKUs, units, and barcodes.
- **Warehouse management:** Multiple warehouses within an organization.
- **Stock management:** Receipts, issues, transfers, adjustments, and movement history.
- **Inventory counting:** Physical stock counts, quantity comparisons, and approved adjustments.
- **Offline operations:** Local persistence and operation queuing through IndexedDB.
- **Synchronization:** Idempotent operation processing, retries, and explicit conflict handling.
- **Dashboard and reporting:** Stock levels, recent movements, and low-stock monitoring.
- **Audit history:** Traceability of important business operations.

## Architecture

StockFlow uses a modular monolith backend and a React frontend within a pnpm monorepo.

```text
stockflow/
├── apps/
│   ├── web/                  # React frontend
│   └── api/                  # NestJS backend
│
├── packages/
│   └── contracts/            # Shared API contracts and Zod schemas
│
├── docs/                     # Product and technical documentation
│
├── infrastructure/           # Infrastructure configuration
│
├── docker-compose.yml
├── mise.toml
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── turbo.json
```

### Frontend

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Static typing |
| Vite | Development server and build tooling |
| React Router | Application routing |
| TanStack Query | Server-state management |
| Zustand | Client-state management |
| Dexie | IndexedDB abstraction |
| React Hook Form | Form management |
| Zod | Schema validation |
| Tailwind CSS | Styling |
| Vitest | Unit testing |
| React Testing Library | Component testing |
| Playwright | End-to-end testing |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| NestJS | Backend framework |
| TypeScript | Static typing |
| PostgreSQL | Relational database |
| Redis | Caching and performance |
| Prisma | Database access and migrations |
| Zod | Request and contract validation |
| OpenAPI | API documentation |
| Vitest | Testing |

### Infrastructure and tooling

- pnpm workspaces
- Turborepo
- Mise
- Docker Compose
- Git

## Offline-First Architecture

Offline functionality is a core system requirement.

The frontend maintains local application data in IndexedDB and stores pending operations in a durable queue.

When connectivity returns, the synchronization engine submits pending operations to the backend.

```text
                    React Application
                           |
                 +---------+---------+
                 |                   |
            Online Mode         Offline Mode
                 |                   |
              API Client         IndexedDB
                 |                   |
             NestJS API         Operation Queue
                 |                   |
             PostgreSQL       Synchronization
                                     |
                                  NestJS API
                                     |
                                 PostgreSQL
```

### Synchronization principles

1. Operations receive unique identifiers on the client.
2. Pending operations survive browser restarts.
3. Operations are processed in order per device.
4. The backend validates permissions and business rules.
5. Duplicate requests are handled idempotently.
6. Conflicts are detected and exposed for resolution.
7. The server remains authoritative for stock quantities.

### Inventory integrity

StockFlow uses an immutable stock ledger to record inventory changes.

- Receipts increase stock.
- Issues decrease stock.
- Transfers create corresponding outgoing and incoming entries.
- Adjustments record the reason for a quantity change.
- Reversals create compensating movements.
- Stock updates and their ledger entries are committed transactionally.
- Negative stock is prohibited.

## User Roles

| Role | Responsibilities |
|---|---|
| Admin | Organization settings, members, roles, and permissions |
| Manager | Products, warehouses, inventory, approvals, and reports |
| Operator | Stock operations and inventory counting |
| Viewer | Read-only access to inventory information |

Permissions are enforced within each organization.

## Getting Started

### Prerequisites

- Node.js 22
- pnpm 10
- Mise
- Docker and Docker Compose
- Git

### 1. Clone the repository

```bash
git clone <repository-url>
cd stockflow
```

### 2. Install the toolchain

```bash
mise install
```

### 3. Install dependencies

```bash
pnpm install
```

### 4. Configure environment variables

Create a root `.env` file:

```env
POSTGRES_USER=stockflow
POSTGRES_PASSWORD=your_local_password
POSTGRES_DB=stockflow

DATABASE_URL=postgresql://stockflow:your_local_password@localhost:5434/stockflow

REDIS_URL=redis://localhost:6380
```

Use the same database credentials in both `POSTGRES_PASSWORD` and `DATABASE_URL`.
Caching is enabled when `REDIS_URL` is set; set `CACHE_ENABLED=false` to bypass Redis.

Do not commit `.env` files or production secrets.

### 5. Start PostgreSQL and Redis

```bash
docker compose up -d
```

Check the database:

```bash
docker compose ps
```

### 6. Apply database migrations and seed permissions

```bash
pnpm --filter api exec prisma migrate dev
```

Generate the Prisma Client:

```bash
pnpm --filter api exec prisma generate
```

Seed the global RBAC permissions (required before creating an organization):

```bash
pnpm --filter api db:seed
```

### 7. Start development

```bash
pnpm dev
```

Run the frontend and backend separately if needed:

```bash
pnpm --filter web dev
pnpm --filter api dev
```

## Development Commands

From the monorepo root:

| Command | Description |
|---|---|
| `pnpm dev` | Start development applications |
| `pnpm build` | Build workspace packages |
| `pnpm lint` | Run linting |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm test` | Run tests |

Database commands:

```bash
pnpm --filter api exec prisma format
pnpm --filter api exec prisma validate
pnpm --filter api exec prisma generate
pnpm --filter api exec prisma migrate dev
pnpm --filter api db:seed
```

## Deployment

The repository includes a production `Dockerfile` that builds the web app and
serves it from the NestJS API on a single origin, along with Railway
Infrastructure as Code in `.railway/railway.ts`.

See [`docs/deployment/railway.md`](docs/deployment/railway.md) for Railway
setup, environment variables, migrations, and health checks.

## Documentation

Project documentation is maintained in the `docs/` directory.

Planned documentation includes:

- Product requirements and user stories
- UML use case diagram
- UML class diagram
- UML component diagram
- UML sequence diagrams
- Database schema
- API specification
- Offline synchronization protocol
- Architecture decisions

## Project Roadmap

| Phase | Scope |
|---|---|
| 1 | Project foundation and organization management |
| 2 | Authentication, memberships, and RBAC |
| 3 | Products, categories, and warehouses |
| 4 | Stock movements and ledger |
| 5 | Inventory counting |
| 6 | Offline persistence and synchronization |
| 7 | Dashboard and reporting |
| 8 | Testing, security review, and deployment |

## Engineering Principles

- Modular monolith architecture
- Clear separation of responsibilities
- Tenant isolation at the database and application levels
- Transactional inventory operations
- Idempotent synchronization
- Explicit conflict resolution
- Immutable inventory history
- Shared transport contracts
- Automated testing

## License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for more information.

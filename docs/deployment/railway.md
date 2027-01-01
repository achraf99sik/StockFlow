# Deploying to Railway

StockFlow is packaged as a single production container:

- The NestJS API serves `/api/v1/*`.
- The built React SPA is served by the same NestJS process for all other routes.
- PostgreSQL stores application data and migrations.
- Redis is optional but recommended for tenant-scoped caching.

Serving the SPA and API from one service keeps deployment simple and avoids CORS
configuration. [`Dockerfile`](../../Dockerfile) builds the pnpm workspace in
stages, deploys only production API dependencies, and runs as the non-root
`node` user.

## Infrastructure as Code (recommended)

Railway config-as-code files (`railway.json` / `railway.toml`) are deprecated;
this repository uses Railway Infrastructure as Code in
[`.railway/railway.ts`](../../.railway/railway.ts).

The file declares:

- an `app` service built from the root `Dockerfile`,
- a managed `postgres` database with daily backups,
- a managed `redis` cache,
- database and Redis reference variables,
- generated, sealed JWT secrets,
- the pre-deploy release command `npm run release`,
- the health check at `/api/v1/health`.

Apply it to a linked Railway project:

The Railway CLI is installed as a root dev dependency, so use `pnpm exec railway`:

```bash
pnpm exec railway login
pnpm exec railway link
pnpm exec railway config plan
pnpm exec railway config apply
```

`plan` previews all changes and `apply` asks for confirmation. After applying,
connect the GitHub repository to the `app` service in the Railway dashboard (the
source is intentionally not hard-coded so you can choose the deployment branch).
The `.railway/railway.ts` file is evaluated by the Railway CLI and is not read
during deploys.

If you prefer to declare the GitHub source in code, add it to `service('app', ...)`
before applying:

```ts
source: github('achraf99sik/StockFlow', { branch: 'main' }),
```

## Manual Railway setup

If you configure the service in the Railway dashboard instead:

1. Create a project, add a service from this repository, and add the PostgreSQL
   and Redis resources.
2. Railway detects the root `Dockerfile` and builds it automatically.
3. Add the variables listed below. Reference `DATABASE_URL` and `REDIS_URL` from
   the database and Redis services instead of copying them.
4. Set the pre-deploy command to `npm run release`.
5. Set the health check path to `/api/v1/health` with a timeout of at least 120
   seconds.
6. Generate a public domain. Railway detects port `3000`; set the target port to
   `3000` if it does not.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. Reference the Railway PostgreSQL service. |
| `REDIS_URL` | Recommended | Redis connection string. Reference the Railway Redis service. |
| `JWT_ACCESS_SECRET` | Yes | Long random secret for access tokens. |
| `JWT_REFRESH_SECRET` | Yes | Long random secret for refresh tokens. |
| `JWT_ISSUER` | No | Defaults to `stockflow`. |
| `JWT_AUDIENCE` | No | Defaults to `stockflow-api`. |
| `JWT_ACCESS_TTL_SECONDS` | No | Defaults to `900`. |
| `JWT_REFRESH_TTL_SECONDS` | No | Defaults to `2592000`. |
| `CACHE_ENABLED` | No | Defaults to enabled when `REDIS_URL` is set. Set to `false` to bypass Redis. |
| `CACHE_AUTHZ_TTL_SECONDS` | No | Defaults to `60`. |
| `CACHE_CATALOG_TTL_SECONDS` | No | Defaults to `120`. |
| `CACHE_WAREHOUSE_STOCK_TTL_SECONDS` | No | Defaults to `30`. |
| `CACHE_INVENTORY_TTL_SECONDS` | No | Defaults to `30`. |
| `CACHE_REPORTING_TTL_SECONDS` | No | Defaults to `30`. |
| `CORS_ORIGINS` | No | Comma-separated origins allowed to call the API from another origin. Not needed when the SPA is served by this same service. |
| `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` | No | Enable NestJS Observe telemetry. |
| `PORT` | No | Injected by Railway. Defaults to `3000`. |

`VITE_API_BASE_URL` is a build-time variable for the web app. Leave it unset so
the SPA calls the same-origin `/api/v1` endpoint. If you ever host the web build
on a separate origin, pass `--build-arg VITE_API_BASE_URL=https://api.example.com`
and set `CORS_ORIGINS` to the web origin.

Generate secrets locally with:

```bash
openssl rand -hex 32
```

## Migrations and RBAC seed

The pre-deploy command runs two idempotent steps inside the production image:

```bash
prisma migrate deploy
node dist/prisma/seed-rbac.js
```

`prisma migrate deploy` applies pending migrations from
`apps/api/prisma/migrations`. The seed upserts the global RBAC permission
catalog required before creating an organization. A failing pre-deploy step
stops the deployment.

You can run the same release command locally with `pnpm --filter api release`
after building the API.

## Health check and shutdown

- `GET /api/v1/health` verifies PostgreSQL connectivity and returns `503` when the
  database is unavailable.
- `GET /` and client-side routes such as `/catalog` return the built SPA with
  `Cache-Control: no-cache`.
- Hashed Vite assets under `/assets/*` are served with a one-year immutable
  cache header.
- The API listens on `0.0.0.0:$PORT`, enables shutdown hooks, and handles
  `SIGTERM` for graceful Railway redeploys.

## Local container verification

Build and run the production image with a reachable PostgreSQL and Redis:

```bash
docker build -t stockflow .

docker run --rm -p 3000:3000 \
  -e DATABASE_URL="postgresql://stockflow:password@host.docker.internal:5434/stockflow" \
  -e REDIS_URL="redis://host.docker.internal:6380" \
  -e JWT_ACCESS_SECRET="local-access-secret" \
  -e JWT_REFRESH_SECRET="local-refresh-secret" \
  stockflow
```

Apply migrations and seed inside the container (or rely on the Railway pre-deploy
command):

```bash
docker run --rm --entrypoint ./node_modules/.bin/prisma stockflow migrate deploy
docker run --rm --entrypoint node stockflow dist/prisma/seed-rbac.js
```

Then open `http://localhost:3000` and check `http://localhost:3000/api/v1/health`.

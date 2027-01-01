# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/* \
 && corepack enable \
 && corepack prepare pnpm@10.34.9 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
RUN --mount=type=cache,id=s/12499b4c-d2ef-47f1-99de-a261164d8afb-/pnpm/store,target=/pnpm/store \
    pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN pnpm --filter @stockflow/contracts build \
 && DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres \
    pnpm --filter api exec prisma generate \
 && pnpm --filter api build \
 && pnpm --filter web build

FROM build AS prod-deps
RUN pnpm --filter api deploy --prod --legacy /prod/api

FROM node:22-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app/apps/api
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*
COPY --from=prod-deps --chown=node:node /prod/api/node_modules ./node_modules
COPY --from=prod-deps --chown=node:node /prod/api/dist ./dist
COPY --from=prod-deps --chown=node:node /prod/api/prisma ./prisma
COPY --from=prod-deps --chown=node:node /prod/api/prisma.config.ts ./prisma.config.ts
COPY --from=prod-deps --chown=node:node /prod/api/package.json ./package.json
COPY --from=build --chown=node:node /app/apps/web/dist /app/apps/web/dist
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
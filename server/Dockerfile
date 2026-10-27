# syntax=docker/dockerfile:1
FROM node:22-slim AS builder
WORKDIR /app

# openssl - Prisma query engine на Debian slim иначе не находит libssl и
# гадает версию (рабочий, но шумный warning в логах на каждый старт).
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

FROM node:22-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# Копируем node_modules целиком (а не npm ci --omit=dev в этом слое) -
# так гарантированно переносится уже сгенерированный Prisma Client и CLI
# prisma, нужный в рантайме для `prisma migrate deploy` на старте.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

EXPOSE 8080
# Миграции и seed выполняются автоматически на старте (как и было в
# Rust-версии через sqlx::migrate!): миграция идемпотентна, сид
# пропускает себя, если данные уже есть (prisma/seed.ts).
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/prisma/seed.js && node dist/main.js"]

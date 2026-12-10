# syntax=docker/dockerfile:1

FROM oven/bun:1 AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

# VITE_* é inlinado pelo Vite na hora do BUILD, não em runtime — sem o ARG
# aqui, a variável fica undefined no bundle e toda chamada à marketplace.api
# falha, mesmo com a API saudável (ver docker-compose.yml da stack, que
# passa isso como build arg).
ARG VITE_MARKETPLACE_API_URL
ENV VITE_MARKETPLACE_API_URL=$VITE_MARKETPLACE_API_URL

RUN bun run build

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

COPY --from=build /app/.output ./.output

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]

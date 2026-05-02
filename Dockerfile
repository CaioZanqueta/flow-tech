# syntax=docker/dockerfile:1.6

# ---------- Stage 1: build ----------
FROM node:20-bookworm-slim AS builder

WORKDIR /app

# Install all deps (including dev) for the build.
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the source and build client + server bundles.
COPY . .
RUN npm run build

# Drop dev deps so we can copy a slim node_modules to the runtime stage.
RUN npm prune --omit=dev

# ---------- Stage 2: runtime ----------
FROM node:20-bookworm-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app

# Copy the production-only node_modules and built artifacts.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./package.json

EXPOSE 5000

CMD ["node", "dist/index.cjs"]

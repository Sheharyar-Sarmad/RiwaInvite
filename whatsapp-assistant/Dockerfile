
# ================================
# Stage 1: Build
# ================================
FROM node:22-bookworm-slim AS builder

RUN corepack enable

WORKDIR /app

RUN corepack prepare pnpm@12.5.1 --activate

# Copy dependency manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy application source
COPY . .

# Compile TypeScript
RUN pnpm build

# Keep production dependencies only
RUN pnpm prune --prod


# ================================
# Stage 2: Production Runtime
# ================================
FROM node:22-bookworm-slim AS runner

ENV NODE_ENV=production
ENV TRANSFORMERS_CACHE_DIR=/app/.cache/transformers

WORKDIR /app

# Create persistent model-cache mount point
RUN mkdir -p /app/.cache/transformers

# Copy production package metadata
COPY --from=builder /app/package.json ./package.json

# Copy production dependencies
COPY --from=builder /app/node_modules ./node_modules

# Copy compiled application
COPY --from=builder /app/dist ./dist

EXPOSE 7000

CMD ["node", "dist/server.js"]

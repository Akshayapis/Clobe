# Multi-stage production build for GuruPay Gateway full-stack monorepo
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN npm install --no-audit --no-fund

COPY apps ./apps
COPY workers ./workers
COPY scripts ./scripts
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV API_PORT=4000
ENV DATA_FILE_PATH=/app/storage/data/app_data.json

COPY package.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN npm install --omit=dev --no-audit --no-fund

COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/web/dist ./apps/web/dist
COPY --from=builder /app/scripts ./scripts
RUN mkdir -p /app/storage/data

EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]

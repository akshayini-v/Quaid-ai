# Builds the website and runs the API on one port (7860, the Hugging Face default).
FROM node:24-slim AS frontend
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:24-slim
ENV NODE_ENV=production \
    PORT=7860 \
    SERVE_FRONTEND_DIR=/app/frontend/dist \
    AUTH_DB_PATH=/app/data/app.db \
    COOKIE_SECURE=true
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=frontend /build/frontend/dist /app/frontend/dist
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 7860
CMD ["node", "src/server.js"]

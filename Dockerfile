# Nixpacks only offers Node 24.10, but Angular 22 needs 24.15 or newer.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2-alpine
WORKDIR /app
COPY Caddyfile ./
COPY --from=build /app/dist/my-app ./dist
ENV ANGULAR_OUTPUT_PATH=/app/dist
CMD ["caddy", "run", "--config", "Caddyfile", "--adapter", "caddyfile"]

FROM node:22-alpine AS build
WORKDIR /site
COPY build.mjs site.css site.js statistics.js logo.svg ./
COPY data/ ./data/
RUN node build.mjs
FROM nginx:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site/dist/ /usr/share/nginx/html/
HEALTHCHECK --interval=15s --timeout=3s --retries=4 CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1

FROM node:22.22.3-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run typecheck && npm run build && npm prune --omit=dev
# Keep the large, immutable source archive in a separate image layer from
# versioned editorial derivatives, which are added in reviewed batches.
RUN mkdir -p /app/editorial-assets && if [ -d /app/public/editorial ]; then mv /app/public/editorial/. /app/editorial-assets/ && rmdir /app/public/editorial; fi
FROM node:22.22.3-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node views ./views
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/editorial-assets ./public/editorial
COPY --chown=node:node package.json ./package.json
USER node
EXPOSE 3000
CMD ["node", "dist/src/main.js"]

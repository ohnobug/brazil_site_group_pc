FROM node:22-alpine
WORKDIR /app
COPY docker/package.json ./package.json
COPY server.mjs ./
COPY profiles ./profiles
COPY media ./media
RUN mkdir -p /app/cache /app/live-covers && chown -R node:node /app
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
USER node
CMD ["node","server.mjs"]

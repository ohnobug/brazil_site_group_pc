FROM mcr.microsoft.com/playwright:v1.55.1-noble
WORKDIR /app
COPY package.json ./package.json
RUN npm install --no-fund --no-audit
COPY capture.mjs ./capture.mjs
CMD ["node", "capture.mjs"]

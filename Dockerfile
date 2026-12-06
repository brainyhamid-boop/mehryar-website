FROM node:22.14.0-slim

ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
RUN npm install --include=dev --no-audit --no-fund
COPY . .
RUN for file in assistant.js booking.js home.js luxe.js optimize-assets.js server.js; do node --check "$file"; done \
  && npm run build:assets && rm -rf node_modules
EXPOSE 8080
CMD ["node", "server.js"]

FROM node:22.14.0-slim

ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
RUN npm install --include=dev --no-audit --no-fund
COPY . .
RUN find . -type f -name '*.js' -not -path './node_modules/*' -not -path './.git/*' -print0 | xargs -0 -n1 node --check \
  && npm run build:assets \
  && npm test \
  && rm -rf node_modules
EXPOSE 8080
CMD ["node", "server.js"]

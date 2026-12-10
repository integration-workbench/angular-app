FROM node:24-bookworm-slim
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY . .

CMD ["npm", "start", "--", "--host", "0.0.0.0", "--proxy-config", "proxy.compose.conf.json"]

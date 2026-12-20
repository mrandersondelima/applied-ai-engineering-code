# Dockerfile
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm i tsx
COPY src ./src
ENV NODE_ENV=production
EXPOSE 3000
USER node
CMD ["npx", "tsx", "src/http.ts"]

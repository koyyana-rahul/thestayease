FROM node:20-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --only=production
COPY server/ ./
ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "server/server.js"]

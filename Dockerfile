FROM node:20-alpine

RUN apk add --no-cache openssl dumb-init

ENV NODE_ENV=production
WORKDIR /app

# Copy package files and install deps as root
COPY package*.json ./
RUN npm ci --omit=dev

# Copy Prisma schema and generate client
COPY prisma ./prisma
RUN npx prisma generate

# Copy rest of source
COPY . .

# Add non-root user and set ownership AFTER node_modules exists
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

USER nodejs

ENV PORT=8080
EXPOSE 8080

ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
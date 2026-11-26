FROM node:20-bookworm-slim

WORKDIR /app

# openssl is required by Prisma's query engine.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma
# postinstall runs `prisma generate`.
RUN npm install

COPY . .

ENV HOST=0.0.0.0
ENV PORT=4000
EXPOSE 4000

# Push schema + seed, then run the API.
CMD ["sh", "-c", "npm run setup && npx tsx src/index.ts"]

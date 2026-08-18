FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --omit=dev \
    && chmod +x /app/node_modules/@ffprobe-installer/linux-x64/ffprobe

COPY src ./src
COPY public ./public

USER node

EXPOSE 8000

CMD ["node", "src/index.js"]
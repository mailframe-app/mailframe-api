# Этап 1: Сборка приложения (Development)
FROM ghcr.io/puppeteer/puppeteer:latest AS development

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
WORKDIR /usr/src/app

COPY --chown=pptruser:pptruser package*.json ./

USER pptruser
RUN npm install --include=dev

COPY --chown=pptruser:pptruser . .

RUN npm run build

# Этап 2: Финальный образ для запуска (Production)
FROM ghcr.io/puppeteer/puppeteer:latest AS production

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

WORKDIR /usr/src/app

COPY --chown=pptruser:pptruser package*.json ./

USER pptruser
RUN npm install --omit=dev

COPY --from=development --chown=pptruser:pptruser /usr/src/app/dist ./dist

CMD ["node", "dist/main"]

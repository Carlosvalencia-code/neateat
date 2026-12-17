FROM node:24-alpine

WORKDIR /app
COPY package.json ./
COPY packages/nutrition-core ./packages/nutrition-core
COPY apps/neateat-peru ./apps/neateat-peru

ENV HOST=0.0.0.0
ENV PORT=3010
ENV NEATEAT_DB_PATH=/app/data/neateat_peru.sqlite

RUN mkdir -p /app/data
EXPOSE 3010

CMD ["node", "--experimental-strip-types", "apps/neateat-peru/src/server.ts"]

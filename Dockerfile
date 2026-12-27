# معمل — one container, no build step, no npm install.
FROM node:22-alpine

WORKDIR /app
COPY . .

# the database lives here; mount a volume on this path to keep data
ENV MAMAL_DB=/data/mamal.db
ENV PORT=3100
RUN mkdir -p /data
VOLUME ["/data"]

EXPOSE 3100
CMD ["node", "server.mjs"]

FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0 PORT=8080
COPY package.json server.js ./
COPY public/ ./public/

USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || '8080') + '/healthz', { signal: AbortSignal.timeout(2000) }).then(r => { if (!r.ok) process.exitCode = 1 }, () => { process.exitCode = 1 })"]
CMD ["node", "server.js"]

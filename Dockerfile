FROM node:24-bookworm-slim AS verified
WORKDIR /build
COPY package.json server.cjs model.js main.js club.js lobby.js offline.cjs ./
COPY index.html site.css night.css ./
COPY media/ media/
COPY vendor/ vendor/
COPY tests/ tests/
RUN node --check main.js && node --check club.js && node --check lobby.js \
    && npm test && npm run build:offline && test -s ShowTime.html

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production SHOWTIME_BIND=0.0.0.0 PORT=8766
COPY --from=verified /build/server.cjs /build/*.js /build/index.html /build/*.css ./
COPY --from=verified /build/media/ media/
COPY --from=verified /build/vendor/ vendor/
RUN mkdir .local && chown node:node .local
USER node
EXPOSE 8766
HEALTHCHECK --interval=20s --timeout=4s --start-period=5s --retries=3 \
  CMD ["node","-e","fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.cjs"]

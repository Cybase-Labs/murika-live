FROM node:22.21.1-slim AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

ARG NEXT_PUBLIC_API_BASE_URL=https://api.murika.rw/api
ARG NEXT_PUBLIC_API_FILE_URL=https://files.murika.rw/api
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_API_APP_URL=https://murika.rw
ARG NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER
ARG NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL
ARG NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_FILE_URL=$NEXT_PUBLIC_API_FILE_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_API_APP_URL=$NEXT_PUBLIC_API_APP_URL
ENV NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER=$NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER
ENV NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL=$NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL
ENV NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY=$NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .
RUN npm run build

FROM node:22.21.1-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]

CMD ["node", "server.js"]

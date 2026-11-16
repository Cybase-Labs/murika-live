
FROM node:22.21.1-slim AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1


# Production build variables
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_API_FILE_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_API_APP_URL
ARG NEXT_PUBLIC_ACCOUNTS_URL
ARG NEXT_PUBLIC_ACCOUNTS_SESSION_URL
ARG NEXT_PUBLIC_AUTH_REDIRECT_ORIGINS
ARG NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER
ARG NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL
ARG NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_API_FILE_URL=$NEXT_PUBLIC_API_FILE_URL \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_API_APP_URL=$NEXT_PUBLIC_API_APP_URL \
    NEXT_PUBLIC_ACCOUNTS_URL=$NEXT_PUBLIC_ACCOUNTS_URL \
    NEXT_PUBLIC_ACCOUNTS_SESSION_URL=$NEXT_PUBLIC_ACCOUNTS_SESSION_URL \
    NEXT_PUBLIC_AUTH_REDIRECT_ORIGINS=$NEXT_PUBLIC_AUTH_REDIRECT_ORIGINS \
    NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER=$NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER \
    NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL=$NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL \
    NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY=$NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY




# Copy source, including patches used by installation scripts
COPY . .

RUN node scripts/security/check-source-integrity.cjs
RUN npm ci

# Prevent accidental builds with missing production API URLs
RUN test -n "$NEXT_PUBLIC_API_BASE_URL" && \
    test -n "$NEXT_PUBLIC_API_FILE_URL"

RUN npm run build

# Production image
FROM node:22.21.1-slim AS runner

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN mkdir -p public

COPY --from=builder --chown=node:node \
    /app/public ./public

COPY --from=builder --chown=node:node \
    /app/.next/standalone ./

COPY --from=builder --chown=node:node \
    /app/.next/static ./.next/static

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s \
    --start-period=30s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]

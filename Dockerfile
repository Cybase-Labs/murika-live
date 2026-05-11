FROM node:22.21.1-slim AS builder
WORKDIR /app

# Declare build arguments (they become available during build)
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_API_FILE_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_PREVIEW_PIN
ARG NEXT_PUBLIC_GA_ID
ARG NEXT_PUBLIC_API_APP_URL

# Make them available as ENV during build (Next.js needs this for client-side bundling)
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_FILE_URL=$NEXT_PUBLIC_API_FILE_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_PREVIEW_PIN=$NEXT_PUBLIC_PREVIEW_PIN
ENV NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID
ENV NEXT_PUBLIC_API_APP_URL=$NEXT_PUBLIC_API_APP_URL
# Install dependencies
COPY patches ./patches
COPY package*.json ./
RUN npm i

# Copy source and build
COPY . .
RUN npm run build


FROM node:22.21.1-slim AS runner
WORKDIR /app

ENV NODE_ENV=production

# These are the variables we usually want available at runtime too
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_API_FILE_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_PREVIEW_PIN
ARG NEXT_PUBLIC_GA_ID
ARG NEXT_PUBLIC_API_APP_URL


ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_FILE_URL=$NEXT_PUBLIC_API_FILE_URL
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_PREVIEW_PIN=$NEXT_PUBLIC_PREVIEW_PIN
ENV NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID
ENV NEXT_PUBLIC_API_APP_URL=$NEXT_PUBLIC_API_APP_URL


# Copy necessary files from builder
COPY --from=builder /app/patches ./patches
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.mjs ./

EXPOSE 3000

# Start the Next.js production server
CMD ["npm", "start"]

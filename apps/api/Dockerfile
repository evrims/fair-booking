# Production image of the API.
# Build from the repository root, because the API needs packages/shared:
#   docker build -f apps/api/Dockerfile -t fair-booking-api .

# Pinned by digest: the same bytes on every build, even if the tag moves.
ARG NODE_IMAGE=node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f

# --- base: Node + pnpm (version from package.json via Corepack) ---
FROM ${NODE_IMAGE} AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

# --- deps: download all packages from the lockfile only ---
# This layer is cached until pnpm-lock.yaml changes, so code changes
# don't download dependencies again.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch

# --- build: compile TypeScript, then collect what production needs ---
FROM deps AS build
COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm --filter @fair-booking/api... build
# Copies the API with its production dependencies (incl. the built
# shared package) into /out. No dev tools, no source of other packages.
RUN pnpm deploy --filter @fair-booking/api --prod /out

# --- prod: the image that runs ---
FROM ${NODE_IMAGE} AS prod
ENV NODE_ENV=production
WORKDIR /app
# Files stay owned by root: the app can read its code but not change it.
COPY --from=build /out ./
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]

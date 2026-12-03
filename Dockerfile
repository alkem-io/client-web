# workspace#033-client-runtime-hardening — Phase 1 (client-web#10081).
#
# Both stages are digest-pinned (previously floating tags): a floating base means
# every rebuild can silently pick up different content. Resolve a new digest with
#   docker buildx imagetools inspect <image>:<tag> --format '{{.Manifest.Digest}}'
# and update the pin together with the tag it corresponds to.
FROM --platform=$BUILDPLATFORM node:26.13.1-alpine3.24@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 as builder

# Create app directory
WORKDIR /app

# add `/app/node_modules/.bin` to $PATH
ENV PATH /app/node_modules/.bin:$PATH

# set build version, date and revision
ARG ARG_BUILD_ENVIRONMENT=development
ARG ARG_BUILD_VERSION=dev
ARG ARG_BUILD_DATE
ARG ARG_BUILD_REVISION
ARG ARG_SENTRY_AUTH_TOKEN
ENV VITE_BUILD_VERSION=${ARG_BUILD_VERSION}
ENV VITE_BUILD_DATE=${ARG_BUILD_DATE}
ENV VITE_BUILD_REVISION=${ARG_BUILD_REVISION}
ENV SENTRY_AUTH_TOKEN=${ARG_SENTRY_AUTH_TOKEN}

# Install app dependencies
# A wildcard is used to ensure both package.json AND pnpm-lock.yaml are copied
# where available (pnpm)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install pnpm globally
RUN npm i -g pnpm@12.23.0
RUN pnpm install --frozen-lockfile

# Everything for now
COPY . .

# Conditionally run pnpm run build based on ARG_BUILD_ENVIRONMENT
RUN if [ "$ARG_BUILD_ENVIRONMENT" = "development" ]; then \
  pnpm run-script build:dev; \
  else \
  pnpm run-script build:sentry; \
  fi

# Source maps only (client-web#10549): the release workflow exports this stage
# with `--target sourcemaps --output type=local` and uploads the maps to Elastic
# APM, so APM can de-minify stack traces. Built from the SAME builder stage as
# the image (shared cache), so the bundle hashes match what production serves.
# Never the default target; the production image still drops every *.map below.
FROM scratch AS sourcemaps
COPY --from=builder /app/build/assets/*.map /

# The site as shipped. Production maps are deleted HERE, before anything is
# copied into the runtime image: deleting them in a runtime layer (as before)
# only hid them, every map stayed readable in the COPY layer underneath. This
# covers element-call/ too, not just assets/.
FROM builder AS web
ARG ARG_BUILD_ENVIRONMENT=development
RUN if [ "$ARG_BUILD_ENVIRONMENT" = "production" ]; then \
  find /app/build -name "*.map" -type f -delete; \
  fi

# Generate encoded copies once so nginx can serve them without runtime compression.
RUN find /app/build/assets -type f \( -name '*.js' -o -name '*.css' \) \
  -size +1024c -exec gzip -k -3 {} +

# Runtime: ghcr.io/nginx/nginx-unprivileged (the upstream nginx project's GHCR copy of nginxinc/nginx-unprivileged) — the official non-root nginx image.
# It runs as UID 101 and listens on 8080 (a non-root process cannot bind ports
# below 1024), and relocates the pid/temp paths to writable locations. The
# Service's external port stays 80; only its targetPort follows to 8080
# (dev-orchestration, same feature — the manifest and image MUST ship together).
FROM ghcr.io/nginx/nginx-unprivileged:1.30.8-alpine3.24@sha256:00dd7b9d89a7683b2681184cbaa9535aa98d93d3a138ddd9ad323a16f000e35c as production-build

# Root is needed only to lay down files and hand ownership to UID 101; the
# container itself runs unprivileged (USER 101 below, inherited from the base
# but declared explicitly so it survives future edits to this stage).
USER root

COPY ./.build/.nginx/nginx.conf /etc/nginx/nginx.conf

## Remove default nginx index page
RUN rm -rf /usr/share/nginx/html/*

# Owned by UID 101 as copied: a `chown -R` afterwards would rewrite every file
# into a second layer of the same size.
COPY --from=web --chown=101:101 /app/build /usr/share/nginx/html
WORKDIR /usr/share/nginx/html

COPY --from=builder --chown=101:101 --chmod=755 /app/.build/docker/env.sh .
COPY --from=builder --chown=101:101 /app/.build/docker/.env.base .

# env.sh runs at container start and WRITES env-config.js + robots.txt into this
# directory, so UID 101 must own it — otherwise the unprivileged container dies
# on startup. This is the one substantive difference from the root-era image.
RUN chown 101:101 /usr/share/nginx/html

USER 101

EXPOSE 8080
CMD ["/bin/sh", "-c", "/usr/share/nginx/html/env.sh && nginx -g \"daemon off;\""]

<!-- Implements constitution & agents.md. Does not introduce new governance. -->

# Alkemio Client Web – Agent Guide

## Overview

- React + TypeScript single-page app served by Vite; GraphQL data layer via Apollo Client. The design system is **CRD** (shadcn/ui + Tailwind CSS, `src/crd/`) — the only layer for new client-facing features. MUI + Emotion (`src/core/ui/`) are **legacy and frozen**: only removed as pages migrate, never extended; no new MUI view components.
- Repository is large (≈18k modules built); main work happens under `src/core`, `src/domain`, and `src/main`. GraphQL documents live alongside features and generate strongly-typed hooks: the Phoenix operations (`*.v2.graphql`) in `src/core/apollo/generated-v2`, the legacy documents in `src/core/apollo/generated`.
- Requires Node ≥22.0.0 and pnpm ≥10.17.1 (workspace is pinned to Node 26.13.1 via Volta). Always use pnpm; the lockfile is authoritative.

## Governance & Workflow

- Specification-Driven Development is mandatory for feature work. Read `[.specify/memory/constitution.md](../.specify/memory/constitution.md)` first; it defines quality gates, module boundaries, and testing expectations.
- Artifacts live under `specs/<NNN-slug>/` (plan, spec, checklist, tasks). Follow the canonical progression: `/spec` → `/clarify` → `/plan` → `/checklist` → `/tasks` → `/implement` → `/stabilize` → `/done`.
- Classify work per [`agents.md`](../agents.md): default to the Agentic path for scoped changes (≤ ~400 LOC with known outcomes) and escalate to Full SDD when contracts, migrations, or high ambiguity enter the picture.

## Environment & Tooling

- Bootstrap with `pnpm install` (clean run in ~5s);
- Project expects `.env` (checked in) to exist; override locally in `.env.local`. `buildConfiguration.js` reads `VITE_APP_*` variables, writes `.build/docker/.env.base`, and regenerates `public/env-config.js` before dev/build commands.
- Dev server: `pnpm start` (Vite on `localhost:3001`) assumes a Traefik reverse proxy exposing backend services on `http://localhost:3000`. Without the backend, the configuration query fails and the client shows the maintenance page, re-checking every 30 seconds.
- Path alias `@` resolves to `src`. ESLint + TypeScript enforce single quotes, semicolons, and React function components.

## Build & Validation Workflow

- **Bootstrap**: `pnpm install`
  - Prereqs: Node 20+, pnpm 10+. No extra services needed. Warns about skipped build scripts; safe to ignore for CI parity.
- **Development server**: `pnpm start`
  - Prereqs: Phoenix reachable at `VITE_APP_ALKEMIO_DOMAIN` (default `http://localhost:3000`), which serves GraphQL on `/api/private/graphql`. Regenerates `public/env-config.js` each run.
- **Production build**: `pnpm build`
  - Prereqs: .env values set. Takes ~20s, outputs to `build/`. Rewrites `.build/docker/.env.base` and `public/env-config.js`—avoid committing those artifacts.
  - Optional: `pnpm analyze` (source-map-explorer) after `pnpm build` for bundle insights.
- **Production build lint**: `pnpm lint:prod`
  - Runs `tsc --noEmit` + `cross-env NODE_ENV=production` in order for lint command to run with production-specific settings.
- **Lint**: `pnpm lint`
  - Runs `tsc --noEmit`, then Biome, then ESLint. Succeeds cleanly on current HEAD; expect failures if types break.
- **Unit tests**: `pnpm vitest run --reporter=basic`
  - Vitest default is interactive watch; append `--watch=false` to exit automatically. Execution (~1.2s) passes 19 files / 247 tests; one UI spec is explicitly skipped. Use `--coverage.enabled` flags only when needed (`pnpm test:coverage`).
- **GraphQL codegen (Phoenix)**: `pnpm codegen:v2`
  - Generates `src/core/apollo/generated-v2/` from the `src/**/*.v2.graphql` documents against `CODEGEN_V2_SCHEMA`, which defaults to Phoenix's private endpoint `http://localhost:8080/api/private/graphql`.
- **GraphQL codegen (legacy documents)**: `pnpm codegen`
  - Requires the Alkemio GraphQL API at `http://localhost:3000/graphql` (`CODEGEN_SCHEMA` in the committed `.env`, loaded via dotenv-flow; override in `.env.local` only). Runs Biome on generated files via hooks. **Never commit a `schema.graphql` snapshot** — it is gitignored; the schema always comes from a running server.
- **Formatting**: `pnpm format` (Prettier over `src/**/*.ts{,x}`) and `pnpm lint:fix` for autofixes.
- **Serve built assets**: `pnpm serve:dev` (serves `build/` on port 3001).

_Observed behavior (Oct 2025): all commands above complete without manual tweaks; production build warns about large chunks (known, non-blocking)._

## Project Layout & Architecture

- `src/index.tsx` boots the app and registers the service worker through `src/serviceWorker.ts`. The worker checks the deployed version, answers a failed navigation with the stored maintenance page, and handles push notifications.
- `src/root.tsx` wires global providers: Sentry, Elastic APM, Apollo (`V2ApolloProvider` on `privateGraphQLEndpoint` from `src/main/constants/endpoints.ts`), authentication, global state, theming, routing (`TopLevelRoutes`). Inter-app notifications, pending membership dialogs, and version handling live here.
- `src/core`: reusable infrastructure (analytics, Apollo client setup, auth, routing utilities, global state (`GlobalStateProvider`), UI building blocks, common utils). Generated GraphQL schema/hooks under `src/core/apollo/generated/`—they are large; search for specific types instead of opening the files wholesale.
- `src/domain`: domain-driven slices (e.g., `space`, `innovationHub`, `community`). Each slice typically contains GraphQL documents, hooks, pages/views, and supporting logic grouped by business concepts.
- `src/main`: app-specific shells (routing, layouts, in-app notifications, admin surfaces) and environment helpers (`env.ts`, `versionHandling.tsx`).
- `public/`: static assets, service worker, generated `meta.json` (via `build-utils.mjs`) used for version comparison.
- `docs/`: developer guides (code guidelines, service worker handling, setup expectations) worth skimming when changing architecture-sensitive areas.
- Tooling/config roots:
  - `vite.config.mjs`, `vite.sentry.config.mjs` – build config (Sentry variant enables release uploads via `pnpm build:sentry`).
  - `eslint.config.mjs`, `.prettierrc.yml`, `.lintstagedrc.json` – lint/format rules (git pre-commit via Husky runs lint-staged).
  - `.scripts/fix-dev-vite.sh` – bumps inotify limits if dev server file watching becomes unstable on Linux.
  - `codegen.yml` – GraphQL codegen mapping and scalars.
  - `tsconfig.json` – strict TS config with JSX transform.

## Continuous Integration & Quality Gates

- GitHub Actions workflows (`.github/workflows/`):
  - `build-deploy-k8s-*-hetzner.yml` build Docker images on push or dispatch and deploy to Hetzner clusters (dev automatically on `develop`, sandbox/test on manual trigger). They assume Docker registry credentials and kubectl setup.
  - `build-release-docker-hub.yml` publishes images to DockerHub on tagged releases.
- CI effectively enforces: successful Docker build, passing TypeScript + ESLint, and working Vite build. Matching local steps (lint, vitest, build) before PR keeps pipelines green. The Husky pre-commit hook runs lint-staged, `tsc --noEmit`, `eslint .` and `vitest run`, and stops the commit at the first failure.

## Prototype Design Reference

- The prototype (Jeroen's design prototype) now lives in its own repository, **https://github.com/alkem-io/client-web-prototype** — it is no longer part of this repo. Consult it there when building `src/crd/` components.

## Practical Tips & Gotchas

- Always prefer **MCP server tools** when possible.
  - Fall back to direct terminal or console commands only if no MCP capability exists or is insufficient.
  - Use the most specific MCP server before any generic one.
    - Priority order:
      1. Domain-specific MCP servers (`github`, `context7`, `fetch`)
      2. Generic web search MCP servers (`tavily`, `brave`)
    - Selection rules:
      - Requests involving `https://github.com/alkem-io/` → use **GitHub MCP**.
      - Use **Context7 MCP** for factually correct or verified information before falling back to search MCPs.
      - Use **Tavily** or **Brave** only when developer documentation is unavailable elsewhere.
    - Examples:
      - “List open PRs in alkem-io/server” → **GitHub MCP**
      - "How do I use the useTransition hook with TypeScript in a React 19 application, specifically for data fetching with client-side pending states and revalidation, according to the latest v19 documentation?" → Context7 MCP, fallback to Tavily
- Feedback Loops:
  - Prefer MCP servers supporting **feedback and validation** (e.g., GitHub comments, Context7 evaluation).
  - Use them to cross-check and refine responses before completion.
- For Git operations, **all commits must be signed**.
- Always regenerate types after editing `.v2.graphql` files with `pnpm codegen:v2` (legacy `.graphql` files with `pnpm codegen`); commit generated outputs. Codegen fetches the schema from a running server (`CODEGEN_SCHEMA` in `.env`); a `schema.graphql` snapshot must never be added to the repo — it is gitignored and a local copy is only ever a personal `.env.local` override.
- **Internationalization (i18n)**: New user-facing strings go to the CRD per-feature namespaces under `src/crd/i18n/<feature>/`, with all six supported languages (en, nl, es, bg, de, fr) edited in the same PR (key parity required; managed manually, not Crowdin). The default namespace is `crd-common` (`src/crd/i18n/common/`); `src/core/i18n/` holds no locale files. The project uses `react-i18next` with custom formatters (lowercase, capitalize, uppercase) configured in `src/core/i18n/config.ts`.
- New env vars must be prefixed with `VITE_` to be exposed. For runtime injection, ensure they flow through `.env` and `buildConfiguration.js` so they end up in `public/env-config.js` and `window._env_`.
- React components should remain function-based; hooks live close to their domain. Follow `docs/code-guidelines.md` for naming (PascalCase components, `camelCase` hooks) and folder placement (`src/domain/<entity>`).
- **Browser Compatibility**: Only use JavaScript/CSS features with **>90% global browser support** per [caniuse.com](https://caniuse.com). Avoid `Array.prototype.at()`, `Object.hasOwn()`, CSS `@container` queries, and `structuredClone()`. Use traditional alternatives (e.g., `arr[arr.length - 1]` instead of `arr.at(-1)`). When in doubt, check caniuse before introducing a newer API.
- Large build output can consume memory; Vite already raises `max-old-space-size`. If builds fail on low-memory runners, reuse the same command but consider pruning node_modules (`pnpm prune` shortcut).
- If Vite dev server stops responding due to file watch limits on Linux, run `.scripts/fix-dev-vite.sh` (requires sudo) to raise inotify limits; restart the terminal afterward.
- Do not edit generated artifacts in `build/` or `public/env-config.js` manually—run the appropriate scripts instead.

## Search Guidance

- Treat this document as the source of truth for setup, build, and layout. Only fall back to searching the repo when information here is insufficient or demonstrably outdated.

<p align="center">
  <a href="https://alkemio.foundation/" target="blank"><img src="https://alkem.io/logo.png" width="400" alt="Alkemio Logo" /></a>
</p>
<p align="center"><i>Empowering society. The platform to succeed in working on challenges, together.</i></p>

[![Build & Deploy to Dev](https://github.com/alkem-io/client-web/actions/workflows/build-deploy-k8s-dev-hetzner.yml/badge.svg)](https://github.com/alkem-io/client-web/actions/workflows/build-deploy-k8s-dev-hetzner.yml)
[![Coverage Status](https://coveralls.io/repos/github/alkem-io/client-web/badge.svg?branch=develop)](https://coveralls.io/github/alkem-io/client-web?branch=develop)
[![Nightly Playwright](https://github.com/alkem-io/test-suites/actions/workflows/nightly-client-tests.yml/badge.svg?branch=develop)](https://github.com/alkem-io/test-suites/actions/workflows/nightly-client-tests.yml?query=branch%3Adevelop)

# Alkemio Web Client

Welcome to the Alkemio web client - allowing you to browse the contents of the Alkemio Platform. Please see the [Alkemio repository](https://github.com/alkem-io/alkemio) for more details on the Alkemio platform.

This client is based on React. It sends its GraphQL traffic to the [Phoenix](https://github.com/alkem-io/phoenix) backend at `${VITE_APP_ALKEMIO_DOMAIN}/api/private/graphql`.

## Configuration

The runtime `VITE_APP_*` variables point the client at its backend (`VITE_APP_ALKEMIO_DOMAIN`) and set the few build-time options. All further configuration is read from Phoenix's `config` query by `NativeConfigProvider`.

## Public Routes

### Guest Whiteboard Access (`/public/whiteboard/:whiteboardId`)

The client includes a public guest access route for whiteboards, allowing anonymous and authenticated users to view and **edit** whiteboards collaboratively without full platform authentication.

**Route**: `/public/whiteboard/:whiteboardId`

**Features**:

- **Anonymous Access**: Guests prompted to enter a display name via dialog
- **Authenticated Derivation**: Signed-in users automatically get an anonymized guest name (e.g., "Alice S.") derived from their profile
- **Real-Time Collaboration**: Guest edits sync immediately with other users via WebSocket connections
- **Full Editing Capabilities**: Guests can draw, add shapes, text, images, and export to disk
- **Session Persistence**: Guest names persist across page refreshes using session storage (`alkemio_guest_name` key)
- **Offer Exchange**: The page exchanges the `#offer=` token from the guest link, or the bare whiteboard id, at `POST /api/auth/offers/exchange` before it reads the whiteboard
- **Privacy-Safe Anonymization**: 4-tier algorithm (FirstName L. → FirstName → L. → manual prompt)
- **Visibility Warning**: In-whiteboard indicator that content is publicly accessible and editable
- **Stripped Layout**: No navigation/sidebars; focused whiteboard-only view

**Implementation Details**:

- **Page**: `CrdPublicWhiteboardPage` reads the whiteboard with `PublicWhiteboardDocument` and lets the guest edit only when the whiteboard's `can.edit` is true
- **Custom Hooks**: `useWhiteboardGuestAccess` (issues guest offers with `createOffer` and revokes them with `revokeOffer`)
- **Storage**: Session storage (cleared on browser close, not persistent across sessions)
- **Accessibility**: WCAG 2.1 AA compliant (keyboard navigation, screen reader support, ARIA labels)

**Example Usage**:

```text
https://alkem.io/public/whiteboard/f47ac10b-58cc-4372-a567-0e02b2c3d479
```

**Documentation**:

- Full specification: [`specs/005-guest-whiteboard-access/spec.md`](specs/005-guest-whiteboard-access/spec.md)
- Developer quickstart: [`specs/005-guest-whiteboard-access/quickstart.md`](specs/005-guest-whiteboard-access/quickstart.md)
- Implementation plan: [`specs/005-guest-whiteboard-access/plan.md`](specs/005-guest-whiteboard-access/plan.md)

## Launching the client

To develop with the client, you need a working instance of [Phoenix](https://github.com/alkem-io/phoenix), the backend that serves the client's GraphQL, file and collaboration traffic.

Once you can confirm that you have a running Phoenix instance, you can launch the Alkemio client.

In the project directory, you can run:

- `pnpm install`
- `pnpm start`

This runs the app in the development mode.<br />
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

**NB**: The alkemio web client runs on the port specified by the **PORT** env variable (3001 by default). All the alkemio dependencies run behind a traefik reverse proxy running on port 3000. Manually navigate to http://localhost:3000 to open the app.

The page will reload if you make edits.<br />
By default, eslint will cause compilation errors and be prominently visible.
Setting `ESLINT_NO_DEV_ERRORS=true` in `.env.local` reduces eslint errors to warnings in the console.

## Environment variables

Environment variables are used as usual in React applications.

Vite does not acknowledge variables at runtime, so `node buildConfiguration` runs before `pnpm start`, `pnpm build`, `pnpm build:dev` and `pnpm build:sentry`.
For it to work properly, you need to have a `.env` file in the root of the project. Yes - it is commited to the code base. Locally you can use .env.local.

`buildConfiguration.js` loads the `.env` files with `dotenv-flow` and copies every variable whose name starts with `VITE_APP` into the configuration.
It writes the result to `./.build/docker/.env.base` and to `public/env-config.js`, which attaches the variables to the `window` object of the browser, via the `_env_` field.
In the Docker image, `./.build/docker/env.sh` runs at container start and rewrites `env-config.js` from `.env.base`, taking each value from the container environment when it is set and non-empty.

## Development stack

The client development stack includes:

- [React documentation](https://reactjs.org/).
- Typescript
- Apollo Client
- React Compiler (automatic performance optimization)

For Typescript, the Javascript generated is ES2016.

### React Compiler

The project uses the React Compiler (babel-plugin-react-compiler) to automatically optimize React components. The compiler adds automatic memoization to components and hooks, reducing the need for manual `useMemo`, `useCallback`, and `React.memo` calls.

Benefits:

- Automatic performance optimization
- Cleaner code with less boilerplate
- Works seamlessly with React 19

For more details, see [specs/023-react-compiler-adoption/react-compiler.md](specs/023-react-compiler-adoption/react-compiler.md).

### Bundle Analysis

Analyze your bundle size and composition:

```bash
pnpm analyze        # Production build with analysis
pnpm analyze:dev    # Development build with analysis
pnpm analyze:sentry # Production build with Sentry + analysis
```

This generates an interactive visualization at `build/stats.html` showing module sizes, dependencies, and optimization opportunities. For more details, see [docs/bundle-analysis.md](docs/bundle-analysis.md).

## Supported web browsers

The Javascript generated is ES2016, which is widely supported.

In addition the client looks to support the primary web browsers active in the market i.e. Edge, Chrome, Mozilla etc. Details of what versions are supported are in the package.json file.

## Docker

The repo is also set up to generate a Docker image.

- To create the docker image: `docker build -t alkemio/client-web:[tag]` where [tag] can be any value
- To add build arguments - docker build --build-arg [argument]=[value]
  - Argument can be the following: ARG_BUILD_ENVIRONMENT
- To run a container based on the image: `docker container run -p 8080:8080 alkemio/client-web:[tag]` and then navigate with a browser to `http://localhost:8080`
  - The image runs unprivileged (UID 101, `nginx-unprivileged`) and therefore listens on **8080**, not 80 — a non-root process cannot bind a privileged port. In Kubernetes the Service still exposes port 80 and forwards to the container's 8080.

## Pushing code the dockerspace

We have automated the creation and deployment of containers to docker space via a github action. To automaticly trigger the build up to dockerspace the following steps should be taken:

- Ensure that the code that you would like to create the container from is pushed / merged into the `develop` branch.
- Create a github release and tag it with the appropriate version number ie. `v0.1.3`
- Go to github actions and view the `push to docker` action to see if everything ran correctly.

## Testing

### Tools

- [VS Code](https://code.visualstudio.com/) - development environment
- [Vitest](https://vitest.dev/) - component testing

### Test levels

- Component tests - testing each component in isolation
  - Run tests with coverage `pnpm run-script test:coverage`
- UI E2E tests - test are part of [this repository](https://github.com/alkem-io/test-suites/tree/develop/test/functional/e2e)

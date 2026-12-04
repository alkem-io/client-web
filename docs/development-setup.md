# Development setup

## Getting Started

### Prerequisites

- Node.js >= 24.0.0
- pnpm >= 10.17.1 (recommended package manager)

### Installation

1. Clone the repository
2. Install dependencies: `pnpm install`
3. Start the development server: `pnpm start`

The application will run on http://localhost:3000 (through traefik reverse proxy).

### Available Scripts

- `pnpm start` - Start development server
- `pnpm build` - Build for production
- `pnpm test` - Run tests
- `pnpm lint` - Run linting
- `pnpm format` - Format code with Prettier

## Folder structure

```javascript
.
|__ /codegen        //  inputs for the native vocabulary codegen
|__ /public         //  static assets, service worker, maintenance page
|__ /scripts        //  benchmark, parity and codegen scripts
|__ /src
    |__ /core       //  reusable infrastructure: Apollo, auth, foundation, i18n config, routing, global state
    |__ /crd        //  CRD design system: primitives, components, forms, layouts, i18n namespaces
    |__ /domain     //  domain slices: GraphQL documents, hooks and data mappers per business concept
    |__ /main       //  app shell: routing, CRD page integration (crdPages), in-app notifications, env helpers
    |__ root.tsx    //  global providers
    |__ index.tsx   //  entry point
```

### Components folders

[Presentational and Container Components](https://medium.com/@dan_abramov/smart-and-dumb-components-7ca2f9a7c7d0)

:exclamation: **If there is a component that doesn't fit any of the roles below to be discussed with the rest of the team.**

- **containers** - how things work
  - may contain both presentationl and contaner compnents. Don't have any markup of their own
  - provide data and behaviour to presentational or other container component
  - call actions
  - stateful
  - can work with context
  - context can be injected
  - logic should be represented as a hook (querie, mutations and custom hooks)
  - follows the entitites-actions paradigm as the rest of the components
  - possible to keep

```javascript
interface Props<TEntities, TActions> {
  entities: TEntities;
  actions: TActions;
}

interface Entities {
  users: UserModel[];
}

interface Actions {
  onDelete?: () => void;
}

interface UserProps extends Props<Entities, Actions> {}

interface CompositeEntities extends Entities {}
```

- **core**
  - atomic components.
  - Contextual independant.
  - stateless, except internal UI satate.
  - receive data and callbacks exclusibely from props.

- **pages**
  - standalone - always rendered as single component. Almost always used as route render component.

- **layout**
  - frame components
  - responsive

- **forms**
  - forms definitions
  - forms related components - core form components aware of the form state.

- **lists, grids, tables, charts** - composite components

- **views** - combination of containers and presentational components

## Providers/Context

TBD

## Global state

`GlobalStateProvider` (`src/core/state/`) holds the notification queue in a reducer. A push appends a notification with a new UUID and severity `info` by default, and a clear removes it by id.

#### Dispatching notifications

`useNotification` dispatches a push into that queue, and `CrdNotificationHandler` shows each queued notification once as a toast of its severity and clears it from the queue when the toast closes or is dismissed.

## Routing

TBD

## State Managment

TBD

## Themes

TBD

## Translation (i18n)

Translation should happen in the container components. The presentational components shouldn't know about translation.

- All user-facing copy must live in the CRD namespaces under `src/crd/i18n/<feature>/`; the default namespace is `crd-common` (`src/crd/i18n/common/`). Never pass a string literal as the fallback (second argument) to `t(...)`; doing so skips our localization pipeline. If a key is missing, add it to all six language files of its namespace (en, nl, es, bg, de, fr) instead of hardcoding the text.

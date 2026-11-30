import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import { CookiesProvider } from 'react-cookie';
import { MemoryRouter } from 'react-router-dom';
import { beforeAll, expect, test, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { GlobalStateProvider } from '@/core/state/GlobalStateProvider';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { PendingMembershipsDialogProvider } from '@/domain/community/pendingMembership/PendingMembershipsDialogContext';

// root.tsx mounts the foundation observation above TopLevelRoutes; a signed-in member stands in here.
vi.mock('@/core/foundation/NativeFoundationProvider', async () => {
  const { memberFoundationTestData } = await import('@/core/foundation/foundationTestData');
  return {
    useNativeFoundation: () => ({
      data: memberFoundationTestData(),
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    }),
  };
});

import { TopLevelRoutes } from '@/main/routing/TopLevelRoutes';

// The restored header's own read (useCrdUser's admin entry, upstream's useAdminAccessGuard), not the page's.
const SHELL_REQUESTS = new Set(['PlatformLevelAuthorization']);
const pageRequests = (names: string[]) => names.filter(name => !SHELL_REQUESTS.has(name));

const root = {
  __typename: 'Space',
  entityType: 'space',
  id: 'root',
  depth: 0,
  kind: 'SPACE',
  url: '/root',
  settings: {},
  stages: [],
  currentStage: null,
};
const can = Object.fromEntries(
  [
    'read',
    'update',
    'delete',
    'archive',
    'createPost',
    'createSubspace',
    'createDocument',
    'invite',
    'manageMembers',
    'manageTemplates',
    'upload',
    'readActivity',
    'saveAsTemplate',
    'join',
    'apply',
  ].map(flag => [flag, flag !== 'join' && flag !== 'apply'])
);

type SettingsAnswer = (
  operationName: string,
  observer: { next: (result: object) => void; complete: () => void }
) => boolean;

// The top-level space 'root' resolved with the given settings remainder; `answer` serves any further read.
const settingsClient = (requests: string[], remainder: string[], answer?: SettingsAnswer) => {
  return new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          requests.push(operation.operationName);
          if (operation.operationName === 'NativeRouteResolution') {
            observer.next({
              data: {
                resolve: {
                  __typename: 'ResolveResult',
                  state: 'OK',
                  matchedPrefix: '/root',
                  remainder,
                  node: root,
                  ancestors: [],
                  closestReadable: null,
                  homepage: null,
                  space: root,
                },
              },
            });
          } else if (operation.operationName === 'SpacePage') {
            observer.next({
              data: {
                node: {
                  ...root,
                  handle: 'root',
                  status: 'ACTIVE',
                  createdAt: '2026-01-01T00:00:00Z',
                  isContentPublic: true,
                  tags: [],
                  videoCallUrl: null,
                  memberCount: 1,
                  about: {
                    __typename: 'About',
                    displayName: 'Root',
                    tagline: null,
                    description: null,
                    location: null,
                    ...aboutFacetFixture(),
                  },
                  links: [],
                  classifications: [],
                  guidelines: null,
                  applicationForm: null,
                  host: null,
                  leads: [],
                  membership: { __typename: 'Membership', roles: ['admin'], status: 'MEMBER', request: null },
                  parent: null,
                  entitlements: [],
                  can: { __typename: 'SpaceCan', ...can },
                },
              },
            });
          } else if (answer?.(operation.operationName, observer)) {
            return;
          } else {
            observer.error(new Error(`not answered in this test: ${operation.operationName}`));
            return;
          }
          observer.complete();
        })
    ),
  });
};

const renderTopLevelRoutes = (client: ApolloClient<unknown>, path: string) =>
  render(
    <CookiesProvider>
      <ApolloProvider client={client}>
        <GlobalStateProvider>
          <MemoryRouter initialEntries={[path]}>
            <PendingMembershipsDialogProvider>
              <TopLevelRoutes />
            </PendingMembershipsDialogProvider>
          </MemoryRouter>
        </GlobalStateProvider>
      </ApolloProvider>
    </CookiesProvider>
  );

test("a top-level space's settings mount in the space layout with the shell providers it needs", async () => {
  const requests: string[] = [];
  const client = settingsClient(requests, ['settings', 'community']);
  renderTopLevelRoutes(client, '/root/settings/community');

  // Without the Breadcrumbs/BannerOverlay/LayoutWidth providers the layout threw before any space read (Pi, 2026-11-25).
  expect(await screen.findByRole('tablist', {}, { timeout: 8000 })).toBeInTheDocument();
  await waitFor(() => expect(requests).toContain('SpacePage'));
  expect(pageRequests(requests).slice(0, 2)).toEqual(['NativeRouteResolution', 'SpacePage']);
  // The settings header title, and the space's breadcrumb in the shell header: the page publishes into the shell's one
  // BreadcrumbsProvider (round-3 finding 7), so the header shows it.
  expect(screen.getAllByRole('link', { name: 'Root' }).map(link => link.getAttribute('href'))).toEqual([
    '/root',
    '/root',
  ]);
  expect(document.querySelector('header [data-slot="breadcrumb-link"][href="/root"]')).not.toBeNull();
}, 20000);

// Round-3 finding 2: the restored reference upload reads the storage context the space layout mounts again
// (16f797efe CrdSpacePageLayout.tsx:240); its space storage read is sent and the server's refusal does not crash the page.
test("a top-level space's About settings render under the space storage provider and send its storage read", async () => {
  const requests: string[] = [];
  const client = settingsClient(requests, ['settings', 'about'], (operationName, observer) => {
    if (operationName !== 'SpaceStorageConfig') return false;
    // The native server's schema refusal of a read it does not serve yet (422, no field path).
    observer.next({
      errors: [
        {
          message: 'Cannot query field "lookup"',
          locations: [{ line: 1, column: 1 }],
          extensions: { code: 'VALIDATION' },
        },
      ],
    });
    observer.complete();
    return true;
  });
  renderTopLevelRoutes(client, '/root/settings/about');

  expect(await screen.findByRole('tablist', {}, { timeout: 8000 })).toBeInTheDocument();
  await waitFor(() => expect(requests).toContain('SpaceStorageConfig'));
  expect(screen.queryByText(/No StorageConfigContext provided/)).not.toBeInTheDocument();
}, 20000);

// Warm the lazy route modules before timing the requests. The L1 post URL's request starts in the lazy subspace layout.
beforeAll(async () => {
  await Promise.all([
    import('@/main/crdPages/subspace/routing/CrdSubspaceRoutes'),
    import('@/main/crdPages/subspace/CrdSubspaceCalloutPage'),
    import('@/main/crdPages/space/CrdSpaceCalloutPage'),
  ]);
}, 120_000);

// QA E1: the page's first request went out before the layout saw the URL's post (its D1 read was a cache watcher one
// render behind the provider), and was then cancelled and re-sent as SpacePageWithPost. A post URL's cold load sends the
// route resolution and one SpacePageWithPost, and no request is cancelled while in flight (the page's reads stay
// pending here, so a switch of the page's request would cancel the first one).
// On a subspace page the level-zero space's privileges come from SpaceAboutBase as well.
test.each([
  ['/root/collaboration/p', 'root', ['NativeRouteResolution', 'SpacePageWithPost']],
  ['/root/challenges/l1/collaboration/p', 'l1', ['NativeRouteResolution', 'SpaceAboutBase', 'SpacePageWithPost']],
])(
  'a cold post URL %s sends one SpacePageWithPost and cancels nothing',
  async (path, space, expected) => {
    const sent: string[] = [];
    const cancelled: string[] = [];
    const l1 = { ...root, id: 'l1', depth: 1, url: '/root/challenges/l1' };
    const post = { __typename: 'Post', entityType: 'post', id: 'p', url: path, contentKind: 'TEXT', parentPost: null };
    const rootFace = {
      ...root,
      about: { ...aboutFacetFixture(), __typename: 'About', displayName: 'Root', tagline: null },
    };
    const client = new ApolloClient({
      cache: createV2Cache(),
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            sent.push(operation.operationName);
            if (operation.operationName !== 'NativeRouteResolution') {
              return () => cancelled.push(operation.operationName);
            }
            const timer = setTimeout(() => {
              observer.next({
                data: {
                  resolve: {
                    __typename: 'ResolveResult',
                    state: 'OK',
                    matchedPrefix: path,
                    remainder: [],
                    node: post,
                    ancestors: space === 'l1' ? [rootFace] : [],
                    closestReadable: null,
                    homepage: null,
                    space: space === 'l1' ? l1 : root,
                  },
                },
              });
              observer.complete();
            }, 50);
            return () => clearTimeout(timer);
          })
      ),
    });
    render(
      <CookiesProvider>
        <ApolloProvider client={client}>
          <GlobalStateProvider>
            <MemoryRouter initialEntries={[path]}>
              <PendingMembershipsDialogProvider>
                <TopLevelRoutes />
              </PendingMembershipsDialogProvider>
            </MemoryRouter>
          </GlobalStateProvider>
        </ApolloProvider>
      </CookiesProvider>
    );

    await waitFor(() => expect(sent).toContain('SpacePageWithPost'), { timeout: 8000 });
    await new Promise(resolve => setTimeout(resolve, 300));
    expect(pageRequests(sent)).toEqual(expected);
    // No request of any kind is cancelled in flight, the restored header's read included.
    expect(cancelled).toEqual([]);
  },
  20000
);

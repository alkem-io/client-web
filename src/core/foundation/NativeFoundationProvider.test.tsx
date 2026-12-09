import { ApolloProvider } from '@apollo/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { parse } from 'graphql';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createV2ApolloLifetime } from '@/core/apollo/v2/createV2ApolloClient';
import { RouteWorkProviders } from '@/core/routing/RouteWorkProviders';
import { routeResolutionQuery, routeResolutionVariables } from '@/core/routing/routeResolutionQuery';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { NativeConfigProvider } from '@/domain/platform/config/native/NativeConfigProvider';
import { useConfig } from '@/domain/platform/config/useConfig';
import { spacePageQuery, spacePageVariables } from '@/domain/space/hooks/spacePageQueries';
import { spaceRoute } from '@/domain/space/routing/spaceRouteDefinitions';
import { anonymousContext, foundationTestData, memberContext, memberFoundationTestData } from './foundationTestData';
import { NativeFoundationProvider, useNativeFoundation } from './NativeFoundationProvider';

afterEach(() => vi.unstubAllGlobals());

function Consumer() {
  const { data, error, loading } = useNativeFoundation();
  const config = useConfig();
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <span>{location.pathname}</span>
      <span>{loading ? 'pending' : error ? error.message : data?.viewer.id}</span>
      <span>{config.language?.default}</span>
      <span>{data?.resolve ? (data.resolve.homepage?.id ?? 'supported no homepage') : 'not requested'}</span>
      <button type="button" onClick={() => navigate('/home?language=nl#cards')}>
        Home
      </button>
      <button type="button" onClick={() => navigate('/spaces')}>
        Spaces
      </button>
    </>
  );
}

describe('one foundation observation', () => {
  it('loads the own identity and designed Actor settings with the Viewer session, language and home', async () => {
    const data = memberFoundationTestData();
    const fetch = vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
      const body = JSON.parse(String(options?.body));
      expect(body.operationName).toBe('V2Foundation');
      expect(body.query).toMatch(/actor\s*\{[\s\S]*actorType/);
      expect(body.query).toMatch(/session\s*\{[\s\S]*authMethods/);
      const operation = parse(body.query).definitions.find(
        definition => definition.kind === 'FragmentDefinition' && definition.name.value === 'NativeViewerStartup'
      );
      if (operation?.kind !== 'FragmentDefinition') throw new Error('The startup fragment is missing');
      const viewer = operation.selectionSet.selections.find(
        selection => selection.kind === 'Field' && selection.name.value === 'viewer'
      );
      if (viewer?.kind !== 'Field') throw new Error('Viewer selection is missing');
      const fields = viewer.selectionSet?.selections.filter(selection => selection.kind === 'Field');
      expect(fields?.map(field => field.name.value)).not.toContain('settings');
      const matrix = fields?.find(field => field.name.value === 'matrix');
      expect(
        matrix?.selectionSet?.selections.flatMap(selection =>
          selection.kind === 'Field' ? [selection.name.value] : []
        )
      ).toEqual(['userId', 'sessionBaseUrl', 'expiresAt', '__typename']);
      const actor = fields?.find(field => field.name.value === 'actor');
      const actorFields = actor?.selectionSet?.selections
        .filter(selection => selection.kind === 'Field')
        .map(field => field.name.value);
      expect(actorFields).toEqual(expect.arrayContaining(['settings', 'notificationPrefs']));
      expect(body.query).toMatch(/\blanguage\b/);
      expect(body.query).toMatch(/homeSpace\s*\{[\s\S]*url/);
      expect(options?.credentials).toBe('include');
      return new Response(JSON.stringify({ data, extensions: { requestContext: memberContext } }), {
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetch);
    function OwnViewer() {
      const foundation = useNativeFoundation();
      return <output>{JSON.stringify(foundation.data?.viewer)}</output>;
    }
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/spaces']}>
          <NativeFoundationProvider>
            <OwnViewer />
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    // The complete own identity is read back from the cache: the Viewer as the document selects it.
    const about = data.viewer.actor?.about as {
      displayName?: string | null;
      tagline?: string | null;
      avatar?: unknown;
    };
    const selectedViewer = {
      ...data.viewer,
      actor: {
        ...data.viewer.actor,
        about: { __typename: 'About', displayName: about.displayName, tagline: about.tagline, avatar: about.avatar },
      },
    };
    await waitFor(() => expect(JSON.parse(String(screen.getByRole('status').textContent))).toEqual(selectedViewer));
    expect(fetch).toHaveBeenCalledTimes(1);
    view.unmount();
    client.stop();
  });

  it('preserves the admitted viewer when a shell status read fails', async () => {
    const data = memberFoundationTestData();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              data: { ...data, viewer: { ...data.viewer, pageStatus: { ...data.viewer.pageStatus, unread: null } } },
              errors: [{ message: 'Unread unavailable', path: ['viewer', 'pageStatus', 'unread'] }],
              extensions: { requestContext: memberContext },
            }),
            { headers: { 'Content-Type': 'application/json' } }
          )
      )
    );
    function Viewer() {
      const foundation = useNativeFoundation();
      return <output>{foundation.error?.message ?? foundation.data?.viewer.id}</output>;
    }
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/spaces']}>
          <NativeFoundationProvider>
            <Viewer />
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    expect(await screen.findByText(data.viewer.id)).toBeInTheDocument();
    view.unmount();
    client.stop();
  });

  it('shares the cold Space route document with the viewer preparation', async () => {
    const path = '/example-space';
    const input = {
      __typename: 'Space',
      id: 'example-space',
      entityType: 'space',
      kind: 'SPACE',
      depth: 0,
      url: path,
      settings: {},
      stages: [],
    };
    const space = {
      ...input,
      handle: 'example-space',
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00Z',
      tags: [],
      isContentPublic: true,
      videoCallUrl: null,
      memberCount: null,
      storage: null,
      about: {
        ...aboutFacetFixture(),
        __typename: 'About',
        displayName: 'Example Space',
        tagline: null,
        description: null,
        location: null,
      },
      guidelines: null,
      applicationForm: null,
      host: null,
      leads: [],
      currentStage: null,
      membership: null,
      parent: null,
      entitlements: [],
      can: {
        __typename: 'SpaceCan',
        read: true,
        createEvent: false,
        update: false,
        delete: false,
        archive: false,
        createPost: false,
        createSubspace: false,
        createDocument: false,
        invite: false,
        manageMembers: false,
        manageTemplates: false,
        upload: false,
        readActivity: false,
        saveAsTemplate: false,
        join: false,
        apply: false,
      },
    };
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const { operationName } = JSON.parse(String(options?.body));
        calls.push(operationName);
        return new Response(
          JSON.stringify({
            data: {
              ...foundationTestData(),
              resolve: {
                __typename: 'ResolveResult',
                state: 'OK',
                matchedPrefix: path,
                remainder: [],
                ancestors: [],
                shellAncestors: [],
                node: input,
                closestReadable: null,
                space: input,
                spacePage: space,
                homepage: null,
              },
            },
            extensions: { requestContext: anonymousContext },
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      })
    );
    function Prepared() {
      const prepared = routeResolutionQuery.useResult(routeResolutionVariables(path));
      const page = spacePageQuery.useResult(spacePageVariables(input.id, ['space']));
      return (
        <output>
          {prepared?.data?.resolve.state} {page?.data?.node?.id}
        </output>
      );
    }
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={[path]}>
          <NativeFoundationProvider coldSpacePath={path}>
            <RouteWorkProviders routes={[{ path: '*', handle: { preparation: spaceRoute } }]}>
              <NativeConfigProvider>
                <Consumer />
                <Prepared />
              </NativeConfigProvider>
            </RouteWorkProviders>
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    await screen.findByText('OK example-space');
    expect(calls).toEqual(['V2SpaceStartup']);
    view.unmount();
    client.stop();
  });

  // The server refuses a document with a field it does not declare yet (422), and that answer is not retried.
  it.each([
    { routeRead: 'answers', shown: 'OK' },
    { routeRead: 'is refused too', shown: 'Response not successful: Received status code 422' },
  ])(
    'reads the cold Space route on its own after a refused startup, when that read $routeRead',
    async ({ routeRead, shown }) => {
      const path = '/example-space';
      const space = {
        __typename: 'Space',
        id: 'example-space',
        entityType: 'space',
        kind: 'SPACE',
        depth: 0,
        url: path,
        settings: {},
        stages: [],
      };
      const refused = () =>
        new Response(JSON.stringify({ errors: [{ message: 'invalid', extensions: { code: 'VALIDATION' } }] }), {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        });
      const calls: string[] = [];
      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
          const { operationName } = JSON.parse(String(options?.body));
          calls.push(operationName);
          if (operationName === 'V2SpaceStartup') return refused();
          if (operationName === 'NativeRouteResolution' && routeRead !== 'answers') return refused();
          const data =
            operationName === 'NativeRouteResolution'
              ? {
                  resolve: {
                    __typename: 'ResolveResult',
                    state: 'OK',
                    matchedPrefix: path,
                    remainder: [],
                    ancestors: [],
                    shellAncestors: [],
                    node: space,
                    closestReadable: null,
                    space,
                    spacePage: null,
                    homepage: null,
                  },
                }
              : foundationTestData();
          return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
            headers: { 'Content-Type': 'application/json' },
          });
        })
      );
      function Route() {
        const route = routeResolutionQuery.useResult(routeResolutionVariables(path));
        return <output>{route?.error?.message ?? route?.data?.resolve.state}</output>;
      }
      const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
      const view = render(
        <ApolloProvider client={client}>
          <MemoryRouter initialEntries={[path]}>
            <NativeFoundationProvider coldSpacePath={path}>
              {/* The route read alone: the page's own reads follow a resolved route. */}
              <RouteWorkProviders routes={[{ path: '*', handle: { preparation: { ...spaceRoute, children: [] } } }]}>
                <Route />
              </RouteWorkProviders>
            </NativeFoundationProvider>
          </MemoryRouter>
        </ApolloProvider>
      );
      // Without its own read the route keeps neither data nor an error, and the page keeps its loader.
      expect(await screen.findByText(shown)).toBeInTheDocument();
      expect(calls).toEqual(['V2SpaceStartup', 'V2Foundation', 'NativeRouteResolution']);
      view.unmount();
      client.stop();
    }
  );

  it('loads configuration with the viewer and reuses both on revisit', async () => {
    const requests: Array<{
      operationName: string;
      variables: { origin: string; resolveHomepage: boolean };
      query: string;
    }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const body = JSON.parse(String(options?.body));
        requests.push(body);
        const data = foundationTestData();
        if (!body.variables.resolveHomepage) delete data.resolve;
        return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/spaces']}>
          <NativeFoundationProvider>
            <NativeConfigProvider>
              <Consumer />
            </NativeConfigProvider>
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    await screen.findByText('not requested');
    expect(requests).toHaveLength(1);
    const initial = requests.find(request => request.operationName === 'V2Foundation');
    expect(initial?.variables).toEqual({
      origin: new URL('/', window.location.origin).href,
      resolveHomepage: false,
    });
    expect(initial?.query).not.toMatch(/\bspaces\b/);
    expect(initial?.query).toMatch(/config\s*\{\s*\.\.\.NativeStartupConfig/);
    fireEvent.click(screen.getByText('Home'));
    await screen.findByText('supported no homepage');
    expect(requests).toHaveLength(2);
    expect(requests.filter(request => request.operationName === 'V2Foundation')[1].variables.resolveHomepage).toBe(
      true
    );
    fireEvent.click(screen.getByText('Spaces'));
    await screen.findByText('not requested');
    fireEvent.click(screen.getByText('Home'));
    await screen.findByText('supported no homepage');
    await waitFor(() => expect(requests).toHaveLength(2));
    view.unmount();
    client.stop();
  });

  it('retries public configuration without credentials when the viewer admission is unavailable', async () => {
    const calls: [string, RequestCredentials | undefined][] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const { operationName } = JSON.parse(String(options?.body));
        calls.push([operationName, options?.credentials]);
        if (operationName === 'V2Foundation') {
          return new Response(
            JSON.stringify({
              errors: [{ message: 'Session store unavailable', extensions: { code: 'SESSION_STORE_UNAVAILABLE' } }],
            }),
            {
              status: 503,
              headers: { 'Content-Type': 'application/json', 'Retry-After': '5' },
            }
          );
        }
        return new Response(
          JSON.stringify({
            data: { config: foundationTestData().config },
            extensions: { requestContext: anonymousContext },
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      })
    );
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/spaces']}>
          <NativeFoundationProvider>
            <NativeConfigProvider>
              <Consumer />
            </NativeConfigProvider>
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    expect(await screen.findByText('en')).toBeInTheDocument();
    expect(calls).toEqual([
      ['V2Foundation', 'include'],
      ['NativeConfiguration', 'omit'],
    ]);
    view.unmount();
    client.stop();
  });

  // A failed refetch whose body still carries data (errorPolicy 'all') can leave the viewer out; no reader may get it.
  // The session store's own 503 carries no data, so the earlier result stays.
  it.each([
    { failure: 'a server error', status: 500, code: 'INTERNAL', partial: true, shown: 'no data' },
    {
      failure: 'a session-store outage',
      status: 503,
      code: 'SESSION_STORE_UNAVAILABLE',
      partial: false,
      shown: '00000000-0000-0000-0000-000000000051',
    },
  ])('never hands out data without a viewer after $failure', async ({ status, code, partial, shown }) => {
    const data = memberFoundationTestData();
    let failing = false;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        failing
          ? new Response(
              JSON.stringify({
                data: partial ? { config: data.config, viewer: null } : undefined,
                errors: [{ message: 'Failed', extensions: { code } }],
                extensions: { requestContext: memberContext },
              }),
              { status, headers: { 'Content-Type': 'application/json' } }
            )
          : new Response(JSON.stringify({ data, extensions: { requestContext: memberContext } }), {
              headers: { 'Content-Type': 'application/json' },
            })
      )
    );
    function Viewer() {
      const foundation = useNativeFoundation();
      return (
        <>
          <output>
            {foundation.loading ? 'pending' : `${foundation.data?.viewer.id ?? 'no data'} ${foundation.error?.message}`}
          </output>
          <button type="button" onClick={() => void foundation.refetch().catch(() => undefined)}>
            Retry
          </button>
        </>
      );
    }
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/spaces']}>
          <NativeFoundationProvider>
            <Viewer />
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    expect(await screen.findByText(`${data.viewer.id} undefined`)).toBeInTheDocument();
    failing = true;
    fireEvent.click(screen.getByText('Retry'));
    expect(
      await screen.findByText(`${shown} Response not successful: Received status code ${status}`)
    ).toBeInTheDocument();
    view.unmount();
    client.stop();
  });

  it('keeps unsupported homepage authorization as an error rather than a null homepage', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            errors: [{ message: 'Homepage authorization is not implemented', extensions: { code: 'UNAVAILABLE' } }],
            extensions: { requestContext: anonymousContext },
          }),
          { headers: { 'Content-Type': 'application/json' } }
        )
    );
    vi.stubGlobal('fetch', fetch);
    const { client } = createV2ApolloLifetime('/graphql').getSnapshot();
    const view = render(
      <ApolloProvider client={client}>
        <MemoryRouter initialEntries={['/home']}>
          <NativeFoundationProvider>
            <Consumer />
          </NativeFoundationProvider>
        </MemoryRouter>
      </ApolloProvider>
    );
    await screen.findByText('Homepage authorization is not implemented');
    expect(screen.queryByText('supported no homepage')).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
    view.unmount();
    client.stop();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  anonymousContext,
  foundationTestData,
  memberContext,
  memberFoundationTestData,
} from '@/core/foundation/foundationTestData';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';

// The default instance is read by the restored language resolution (App's LanguageOfferProvider, upstream #10682 ff.).
vi.mock('@/core/i18n/config', () => ({
  supportedLngs: ['en', 'nl'],
  default: { language: 'en', changeLanguage: vi.fn(async () => undefined) },
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en', changeLanguage: vi.fn() } }),
  Trans: ({ i18nKey }: { i18nKey: string }) => i18nKey,
}));

vi.mock('@/main/userMessaging/ConversationEventsSubscriber', () => ({
  ConversationEventsSubscriber: () => {
    const { refetch } = useNativeFoundation();
    return (
      <button type="button" onClick={() => void refetch().catch(() => undefined)}>
        Refresh foundation from chat subscriber
      </button>
    );
  },
}));

const requests: { operationName: string; variables: unknown; credentials: RequestCredentials | undefined }[] = [];
const refused: string[] = [];
const NATIVE_OPERATIONS = new Set([
  'NativeConfiguration',
  'V2Foundation',
  'ExplorerRootSpaces',
  'V2Inbox',
  'V2SecondFactorRequirement',
  'PublicWhiteboardDocument',
]);
/**
 * The restored upstream providers and gates (user 2026-11-30) send their own requests: the identity session status (a
 * GET, which a visitor without a session gets 401 for) and documents the native server refuses by schema validation
 * (422, not retried). Each test below keeps asserting its native requests exactly.
 */
// The identity gateway's session status: active for a signed-in member, 401 for a visitor without a session.
let sessionActive = false;
const refuseRestored = (options?: RequestInit): Response | undefined => {
  if (!options?.body)
    return sessionActive
      ? new Response('{}', { headers: { 'Content-Type': 'application/json' } })
      : new Response(null, { status: 401 });
  const { operationName } = JSON.parse(String(options.body)) as { operationName: string };
  if (NATIVE_OPERATIONS.has(operationName)) return undefined;
  // The pending list also feeds the invitation badge and language offer.
  if (operationName === 'V2PendingMemberships') {
    requests.push({ operationName, variables: {}, credentials: options.credentials });
    return new Response(
      JSON.stringify({
        data: {
          viewer: {
            __typename: 'Viewer',
            id: memberFoundationTestData().viewer.id,
            pendingInvitations: [],
            pendingApplications: [],
          },
        },
        extensions: { requestContext: memberContext },
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }
  refused.push(operationName);
  return new Response(
    JSON.stringify({ errors: [{ message: 'Unserved operation', extensions: { code: 'VALIDATION' } }] }),
    { status: 422, headers: { 'Content-Type': 'application/json' } }
  );
};
const payload = {
  data: {
    spaces: {
      __typename: 'SpaceConnection',
      edges: [
        {
          __typename: 'SpaceEdge',
          node: {
            __typename: 'Space',
            id: '019a0000-0000-7000-8000-000000000001',
            depth: 0,
            parent: null,
            status: 'ACTIVE',
            url: '/spaces/example',
            isContentPublic: false,
            audience: 'RESTRICTED',
            pinned: false,
            tags: [],
            about: { ...aboutFacetFixture(), __typename: 'About', displayName: 'Example root', tagline: 'Text card' },
            membership: null,
            can: { __typename: 'SpaceCan', read: false },
            leads: null,
          },
        },
      ],
      pageInfo: { __typename: 'PageInfo', hasNextPage: false, endCursor: null },
    },
  },
};
// Excalidraw does not load under vitest (its dist imports roughjs/bin/rough, which does not resolve here). Unstubbed, the
// editor's lazy chunk rejected late and, through the module-level global error setter, opened the "chunkLoad" dialog in
// the next case's root under load. The editor shell around the canvas is what the whiteboard case asserts.
vi.mock('@excalidraw-yjs/excalidraw', () => ({ Excalidraw: () => null }));
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});
afterEach(() => {
  window.sessionStorage.removeItem('alkemio_guest_name');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  requests.length = 0;
  refused.length = 0;
  sessionActive = false;
  // A modal (the whiteboard editor's Radix dialog) leaves pointer-events on the shared jsdom body; each case starts clean.
  document.body.removeAttribute('style');
});

import Root from './root';

describe('foundation root composition', () => {
  it("redeems the bare public-whiteboard alias through the offer exchange and shows the server's refusal", async () => {
    window.history.replaceState({}, '', '/public/whiteboard/example');
    const exchanges: { body: unknown; credentials: RequestCredentials | undefined }[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: RequestInfo | URL, options?: RequestInit) => {
        if (String(url) === '/api/auth/offers/exchange') {
          exchanges.push({ body: JSON.parse(String(options?.body)), credentials: options?.credentials });
          return new Response(JSON.stringify({ error: 'offer_unavailable' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const body = JSON.parse(String(options?.body));
        requests.push({
          operationName: body.operationName,
          variables: body.variables,
          credentials: options?.credentials,
        });
        const foundation = foundationTestData();
        const data =
          body.operationName === 'NativeConfiguration'
            ? { config: foundation.config }
            : body.operationName === 'V2Foundation'
              ? foundation
              : body.operationName === 'PublicWhiteboardDocument'
                ? { node: null }
                : undefined;
        if (!data) throw new Error(`Unexpected operation: ${body.operationName}`);
        return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    render(<Root />);
    expect(await screen.findByText('error.notFound.title', undefined, { timeout: 20_000 })).toBeVisible();
    expect(screen.getByText('error.notFound.message')).toBeVisible();
    expect(exchanges).toEqual([{ body: { whiteboard: 'example' }, credentials: 'same-origin' }]);
    expect(requests.map(request => request.operationName).sort()).toEqual(['PublicWhiteboardDocument', 'V2Foundation']);
  }, 30_000);

  it('opens a redeemed public whiteboard in the editor under the root providers (AssistantProvider for every editor)', async () => {
    const board = '019a0000-0000-7000-8000-0000000000b1';
    window.history.replaceState({}, '', `/public/whiteboard/${board}`);
    // A visitor who already entered a name in this tab: the name prompt is covered by publicWhiteboardRedeem.spec.tsx.
    window.sessionStorage.setItem('alkemio_guest_name', 'Earlier Visitor');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: RequestInfo | URL, options?: RequestInit) => {
        if (String(url) === '/api/auth/offers/exchange') {
          return new Response(JSON.stringify({ actorId: '019a0000-0000-7000-8000-0000000000a1', targetId: board }), {
            headers: { 'Content-Type': 'application/json' },
          });
        }
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const body = JSON.parse(String(options?.body ?? '{}'));
        requests.push({
          operationName: body.operationName,
          variables: body.variables,
          credentials: options?.credentials,
        });
        const foundation = foundationTestData();
        const data =
          body.operationName === 'NativeConfiguration'
            ? { config: foundation.config }
            : body.operationName === 'V2Foundation'
              ? foundation
              : body.operationName === 'PublicWhiteboardDocument'
                ? {
                    node: {
                      __typename: 'Document',
                      id: board,
                      url: '/space/board',
                      preview: null,
                      about: { __typename: 'About', displayName: 'Board' },
                      can: { __typename: 'DocumentCan', edit: true, share: false },
                    },
                  }
                : null;
        return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    render(<Root />);
    expect(await screen.findByRole('button', { name: 'editor.closeWhiteboard' }, { timeout: 20_000 })).toBeVisible();
    expect(screen.queryByText(/useAssistantContext must be used within an AssistantProvider/)).toBeNull();
  }, 30_000);

  it('renders the admitted own Viewer in the real layout and links its profile without a second identity lookup', async () => {
    sessionActive = true;
    window.history.replaceState({}, '', '/spaces');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const body = JSON.parse(String(options?.body));
        requests.push({
          operationName: body.operationName,
          variables: body.variables,
          credentials: options?.credentials,
        });
        const foundation = memberFoundationTestData();
        if (foundation.viewer.pageStatus?.unread) foundation.viewer.pageStatus.unread.notifications = 2;
        const data =
          body.operationName === 'NativeConfiguration'
            ? { config: foundation.config }
            : body.operationName === 'V2Foundation'
              ? foundation
              : body.operationName === 'ExplorerRootSpaces'
                ? payload.data
                : body.operationName === 'V2Inbox'
                  ? {
                      viewer: {
                        __typename: 'Viewer',
                        id: foundation.viewer.id,
                        unread: { __typename: 'UnreadCounts', notifications: 2, byCategory: [] },
                      },
                    }
                  : body.operationName === 'V2SecondFactorRequirement'
                    ? {
                        viewer: {
                          __typename: 'Viewer',
                          id: foundation.viewer.id,
                          secondFactorRequirement: {
                            covered: false,
                            deadline: null,
                            satisfied: false,
                            secondWayNeeded: false,
                          },
                        },
                      }
                    : undefined;
        if (!data) throw new Error(`Unserved operation: ${body.operationName}`);
        const requestContext = body.operationName === 'NativeConfiguration' ? anonymousContext : memberContext;
        return new Response(JSON.stringify({ data, extensions: { requestContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    render(<Root />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'CM' }));
    expect(await screen.findByText('Current member')).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'header.profile' })).toHaveAttribute('href', '/member');
    expect(screen.getByRole('menuitem', { name: 'header.logout' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'header.login' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await screen.findByText('header.unreadNotifications');
    expect(requests.map(request => request.operationName).sort()).toEqual(['ExplorerRootSpaces', 'V2Foundation']);
    expect(refused).toEqual([]);
    expect(requests.every(request => request.credentials === 'include')).toBe(true);
  });

  it('keeps the chat subscriber mounted when an authenticated foundation refresh fails', async () => {
    sessionActive = true;
    window.history.replaceState({}, '', '/spaces');
    const foundation = memberFoundationTestData();
    const dataByOperation: Record<string, unknown> = {
      NativeConfiguration: { config: foundation.config },
      V2Foundation: foundation,
      ExplorerRootSpaces: payload.data,
    };
    let refreshFails = false;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const { operationName } = JSON.parse(String(options?.body)) as { operationName: string };
        const data = dataByOperation[operationName];
        if (!data) throw new Error(`Unexpected operation: ${operationName}`);
        const body =
          refreshFails && operationName === 'V2Foundation'
            ? {
                data: { ...foundation, viewer: { ...foundation.viewer, language: null } },
                errors: [{ message: 'Viewer refresh failed', path: ['viewer', 'language'] }],
              }
            : { data };
        return new Response(JSON.stringify({ ...body, extensions: { requestContext: memberContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    render(<Root />);
    const subscriber = await screen.findByRole('button', { name: 'Refresh foundation from chat subscriber' });
    refreshFails = true;
    await userEvent.click(subscriber);
    expect(await screen.findByRole('alert')).toHaveTextContent('Viewer refresh failed');
    expect(screen.getByRole('button', { name: 'Refresh foundation from chat subscriber' })).toBe(subscriber);
  });

  it('loads shared configuration and foundation with the actual layout and cached explorer', async () => {
    window.history.replaceState({}, '', '/spaces');
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const isGrid = this.tagName === 'OUTPUT' || this.tagName === 'UL';
      const width = isGrid ? 1200 : 280;
      const height = isGrid ? 2000 : 300;
      return { width, height, top: 0, left: 0, right: width, bottom: height, x: 0, y: 0, toJSON() {} };
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const body = JSON.parse(String(options?.body));
        requests.push({
          operationName: body.operationName,
          variables: body.variables,
          credentials: options?.credentials,
        });
        if (!['NativeConfiguration', 'V2Foundation', 'ExplorerRootSpaces'].includes(body.operationName))
          throw new Error(`Unserved operation: ${body.operationName}`);
        const data =
          body.operationName === 'NativeConfiguration'
            ? { config: foundationTestData().config }
            : body.operationName === 'V2Foundation'
              ? foundationTestData()
              : payload.data;
        return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    render(<Root />);
    await screen.findByRole('link', { name: /Example root/ });
    expect(requests).toHaveLength(2);
    expect(requests.find(request => request.operationName === 'V2Foundation')?.variables).toEqual({
      origin: new URL('/', window.location.origin).href,
      resolveHomepage: false,
    });
    expect(requests.find(request => request.operationName === 'ExplorerRootSpaces')).toEqual({
      operationName: 'ExplorerRootSpaces',
      variables: { first: 24 },
      credentials: 'include',
    });
    expect(screen.getByRole('banner')).toBeVisible();
    expect(screen.getByRole('contentinfo')).toBeVisible();
    expect(screen.getByRole('link', { name: 'header.login' })).toHaveAttribute(
      'href',
      '/api/auth/oidc/login?returnTo=%2Fspaces'
    );
    for (const name of [
      'header.notifications',
      'header.messages',
      'header.profile',
      'header.myAccount',
      'header.logout',
    ]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
    // Upstream's header search is restored (user 2026-11-30); its results show the server's refusal.
    expect(screen.getByRole('button', { name: 'header.search' })).toBeEnabled();
    expect(screen.queryByText('spaces.locked')).not.toBeInTheDocument();
    expect(screen.queryByText('crd-common:public')).not.toBeInTheDocument();
    expect(screen.getByText('crd-common:private')).toBeVisible();
    await waitFor(() => expect(requests).toHaveLength(2));
  });

  it('renders signed-in spaces while the requested Viewer failure stays visible', async () => {
    window.history.replaceState({}, '', '/spaces');
    const memberContext = {
      requester: '00000000-0000-0000-0000-000000000051',
      effective: '00000000-0000-0000-0000-000000000051',
      anonymous: false,
    };
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const body = JSON.parse(String(options?.body));
        requests.push({
          operationName: body.operationName,
          variables: body.variables,
          credentials: options?.credentials,
        });
        if (body.operationName === 'V2Foundation') {
          expect(body.query).toMatch(/viewer\s*\{/);
          expect(body.query).toMatch(/\bsettings\b/);
          expect(body.query).toMatch(/\bconfig\s*\{/);
          return new Response(
            JSON.stringify({
              data: null,
              errors: [{ message: 'Viewer is unavailable', path: ['viewer'], extensions: { code: 'UNAVAILABLE' } }],
              extensions: { requestContext: memberContext },
            }),
            { headers: { 'Content-Type': 'application/json' } }
          );
        }
        const data =
          body.operationName === 'NativeConfiguration'
            ? { config: foundationTestData().config }
            : body.operationName === 'ExplorerRootSpaces'
              ? payload.data
              : undefined;
        if (!data) throw new Error(`Unserved operation: ${body.operationName}`);
        const requestContext = body.operationName === 'NativeConfiguration' ? anonymousContext : memberContext;
        return new Response(JSON.stringify({ data, extensions: { requestContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    render(<Root />);
    await waitFor(() =>
      expect(requests.filter(request => request.operationName === 'ExplorerRootSpaces')).toHaveLength(1)
    );
    expect(requests.find(request => request.operationName === 'ExplorerRootSpaces')).toEqual({
      operationName: 'ExplorerRootSpaces',
      variables: { first: 24 },
      credentials: 'include',
    });
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Example root/ })).toBeVisible();
      expect(screen.getByRole('alert')).toHaveTextContent('Viewer is unavailable');
    });
    expect(requests.map(request => request.operationName).sort()).toEqual([
      'ExplorerRootSpaces',
      'NativeConfiguration',
      'V2Foundation',
      'V2Foundation',
    ]);
    expect(requests.find(request => request.operationName === 'NativeConfiguration')?.credentials).toBe('omit');
  });

  it.each(['/', '/home'])('keeps %s explicit when deployed homepage resolution is unsupported', async path => {
    const native: string[] = [];
    window.history.replaceState({}, '', path + '?returnTo=work#cards');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetch = vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
      const refusal = refuseRestored(options);
      if (refusal) return refusal;
      const body = JSON.parse(String(options?.body));
      native.push(body.operationName);
      if (body.operationName === 'NativeConfiguration')
        return new Response(
          JSON.stringify({
            data: { config: foundationTestData().config },
            extensions: { requestContext: anonymousContext },
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      expect(body.operationName).toBe('V2Foundation');
      expect(body.variables.resolveHomepage).toBe(true);
      return new Response(
        JSON.stringify({
          errors: [{ message: 'Homepage resolution is not implemented', extensions: { code: 'UNAVAILABLE' } }],
          extensions: { requestContext: anonymousContext },
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    });
    vi.stubGlobal('fetch', fetch);
    render(<Root />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Homepage resolution is not implemented');
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      path + '?returnTo=work#cards'
    );
    // The fallback fills the public fields in the cache. The watching Foundation query then retries its missing fields.
    expect(native).toEqual(['V2Foundation', 'NativeConfiguration', 'V2Foundation']);
    expect(screen.queryByRole('link', { name: /Example root/ })).not.toBeInTheDocument();
  });

  it('shows an anonymous visitor the home dashboard behind the restored NonIdentity gate, never an endless spinner', async () => {
    window.history.replaceState({}, '', '/home');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
        const refusal = refuseRestored(options);
        if (refusal) return refusal;
        const body = JSON.parse(String(options?.body));
        const foundation = foundationTestData();
        const data =
          body.operationName === 'NativeConfiguration'
            ? { config: foundation.config }
            : body.operationName === 'V2Foundation'
              ? foundation
              : body.operationName === 'ExplorerRootSpaces'
                ? payload.data
                : undefined;
        if (!data) throw new Error(`Unexpected operation: ${body.operationName}`);
        return new Response(JSON.stringify({ data, extensions: { requestContext: anonymousContext } }), {
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    render(<Root />);
    // The authentication context (Kratos whoami, OIDC status) settles under the native configuration, so NonIdentity
    // lets the dispatcher show the guest dashboard.
    expect(await screen.findByText('unauthenticated.signUp', undefined, { timeout: 20_000 })).toBeVisible();
    expect(screen.getByRole('link', { name: 'header.login' })).toBeVisible();
  }, 30_000);

  it('refuses an unimplemented route without mounting its old data connector', async () => {
    let native = 0;
    window.history.replaceState({}, '', '/contributors');
    const fetch = vi.fn(async (_url: RequestInfo | URL, options?: RequestInit) => {
      const refusal = refuseRestored(options);
      if (refusal) return refusal;
      native += 1;
      const body = JSON.parse(String(options?.body));
      expect(['NativeConfiguration', 'V2Foundation']).toContain(body.operationName);
      return new Response(
        JSON.stringify({ data: foundationTestData(), extensions: { requestContext: anonymousContext } }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    });
    vi.stubGlobal('fetch', fetch);
    render(<Root />);
    expect(await screen.findByText('notFound.title')).toBeVisible();
    expect(native).toBe(1);
  });
});

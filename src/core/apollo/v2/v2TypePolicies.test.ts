import { ApolloClient, ApolloLink, gql, Observable } from '@apollo/client';
import { describe, expect, test } from 'vitest';
import {
  ForumPointersDocument,
  NativeConfigurationDocument,
  NativeGuidancePointerDocument,
  NativeLicensingPointerDocument,
  NativePlatformStorageDocument,
  V2FoundationDocument,
  V2InboxDocument,
  V2PendingMembershipsDocument,
  V2SecondFactorRequirementDocument,
  V2VapidPublicKeyDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { foundationTestData, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { createV2Cache } from './createV2ApolloClient';

describe('v2TypePolicies', () => {
  test('the foundation supplies the three signed-in shell observers through their existing documents', () => {
    const cache = createV2Cache();
    const data = memberFoundationTestData();
    const variables = { origin: 'https://platform.example.test/', resolveHomepage: false };
    cache.writeQuery({ query: V2FoundationDocument, variables, data });
    const status = data.viewer.pageStatus;
    expect(cache.readQuery({ query: V2InboxDocument, variables: { showInbox: false } })).toMatchObject({
      viewer: { id: data.viewer.id, unread: status?.unread },
    });
    expect(cache.readQuery({ query: V2PendingMembershipsDocument })).toMatchObject({
      viewer: { id: data.viewer.id, pendingInvitations: [], pendingApplications: [] },
    });
    expect(cache.readQuery({ query: V2SecondFactorRequirementDocument })).toMatchObject({
      viewer: { id: data.viewer.id, secondFactorRequirement: status?.secondFactorRequirement },
    });
    cache.writeQuery({
      query: V2FoundationDocument,
      variables,
      data: {
        ...data,
        viewer: { ...data.viewer, pageStatus: { ...status, unread: null } },
      },
    });
    expect(cache.readQuery({ query: V2InboxDocument, variables: { showInbox: false } })).toBeNull();
    expect(cache.readQuery({ query: V2PendingMembershipsDocument })).toBeTruthy();
  });

  test('a fresh status write supersedes the older source, while a refusal is retried by the standalone query', () => {
    const cache = createV2Cache();
    const data = memberFoundationTestData();
    const viewer = { __typename: 'Viewer' as const, id: data.viewer.id };
    const variables = { origin: 'https://platform.example.test/', resolveHomepage: false };
    const inboxVariables = { showInbox: false };
    const unread = (notifications: number) => ({ __typename: 'UnreadCounts' as const, notifications, byCategory: [] });
    const foundation = (value: ReturnType<typeof unread> | null) =>
      cache.writeQuery({
        query: V2FoundationDocument,
        variables,
        data: { ...data, viewer: { ...data.viewer, pageStatus: { ...data.viewer.pageStatus, unread: value } } },
      });
    const direct = (count: number) =>
      cache.writeQuery({
        query: V2InboxDocument,
        variables: inboxVariables,
        data: { viewer: { ...viewer, unread: unread(count) } },
      });
    const readUnread = () => cache.readQuery({ query: V2InboxDocument, variables: inboxVariables });

    direct(4);
    foundation(unread(5));
    expect(readUnread()).toMatchObject({ viewer: { unread: { notifications: 5 } } });
    direct(6);
    expect(readUnread()).toMatchObject({ viewer: { unread: { notifications: 6 } } });
    foundation(null);
    expect(readUnread()).toBeNull();
    expect(cache.readQuery({ query: V2PendingMembershipsDocument })).toBeTruthy();
    direct(7);
    expect(readUnread()).toMatchObject({ viewer: { unread: { notifications: 7 } } });
  });

  test('the same actor keeps its own membership roles and date in each resource', () => {
    const cache = createV2Cache();
    const query = gql`
      query Roster($resource: UUID!) {
        members(resource: $resource, first: 20) {
          edges { cursor node { id roles joinedAt actor { id about { displayName } } } }
          pageInfo { endCursor hasNextPage }
        }
      }
    `;
    const write = (resource: string, role: string, joinedAt: string, displayName: string) =>
      cache.writeQuery({
        query,
        variables: { resource },
        data: {
          members: {
            __typename: 'MemberConnection',
            edges: [
              {
                __typename: 'MemberEdge',
                cursor: 'member',
                node: {
                  __typename: 'Member',
                  id: 'actor',
                  roles: [role],
                  joinedAt,
                  actor: { __typename: 'User', id: 'actor', about: { __typename: 'About', displayName } },
                },
              },
            ],
            pageInfo: { __typename: 'PageInfo', endCursor: 'member', hasNextPage: false },
          },
        },
      });
    write('space-a', 'admin', '2026-02-01', 'Original name');
    write('space-b', 'member', '2026-03-01', 'Updated name');
    expect(cache.readQuery({ query, variables: { resource: 'space-a' } })).toMatchObject({
      members: {
        edges: [
          { node: { roles: ['admin'], joinedAt: '2026-02-01', actor: { about: { displayName: 'Updated name' } } } },
        ],
      },
    });
    expect(cache.readQuery({ query, variables: { resource: 'space-b' } })).toMatchObject({
      members: { edges: [{ node: { roles: ['member'], joinedAt: '2026-03-01' } }] },
    });
    expect(cache.extract()).not.toHaveProperty('Member:actor');
  });

  test('space ordering has separate windows and continuations stay in their order', () => {
    const cache = createV2Cache();
    const query = gql`
      query Lists($order: SpaceOrder, $after: String) {
        spaces(filter: { depths: [0] }, order: $order, first: 1, after: $after) {
          edges { cursor node { id } }
          pageInfo { endCursor hasNextPage }
        }
      }
    `;
    const write = (order: string, id: string, after?: string) =>
      cache.writeQuery({
        query,
        variables: { order, after },
        data: {
          spaces: {
            __typename: 'SpaceConnection',
            edges: [{ __typename: 'SpaceEdge', cursor: id, node: { __typename: 'Space', id } }],
            pageInfo: { __typename: 'PageInfo', endCursor: id, hasNextPage: !after },
          },
        },
      });
    write('NEWEST', 'recent');
    expect(cache.readQuery({ query, variables: { order: 'PROMOTED_OLDEST' } })).toBeNull();
    write('PROMOTED_OLDEST', 'promoted');
    write('NEWEST', 'older', 'recent');
    type Window = { spaces: { edges: { node: { id: string } }[] } };
    const ids = (order: string) =>
      cache.readQuery<Window>({ query, variables: { order } })?.spaces.edges.map(({ node }) => node.id);
    expect(ids('NEWEST')).toEqual(['recent', 'older']);
    expect(ids('PROMOTED_OLDEST')).toEqual(['promoted']);
  });

  test('merges compatible selections by URL and discards results after a target or visibility change', () => {
    const cache = createV2Cache();
    const rich = gql`query Rich($url: String!) { resolve(url: $url) { state node { id } space { id } } }`;
    const narrow = gql`query Narrow($url: String!) { resolve(url: $url) { state node { id } } }`;
    const ribbon = gql`query Ribbon($url: String!) { resolve(url: $url) { homepage { id } } }`;
    const variables = { url: '/space' };
    const space = { __typename: 'Space', id: 'first' };
    const route = { __typename: 'ResolveResult', state: 'OK', node: space };
    cache.writeQuery({ query: rich, variables, data: { resolve: { ...route, space } } });
    cache.writeQuery({ query: ribbon, variables, data: { resolve: { __typename: 'ResolveResult', homepage: null } } });
    cache.writeQuery({ query: narrow, variables, data: { resolve: route } });
    expect(cache.readQuery({ query: rich, variables })).toMatchObject({ resolve: { space } });
    expect(cache.readQuery({ query: ribbon, variables })).toMatchObject({ resolve: { homepage: null } });

    const other = { url: '/other' };
    cache.writeQuery({
      query: narrow,
      variables: other,
      data: { resolve: { ...route, node: { ...space, id: 'other' } } },
    });
    expect(cache.readQuery({ query: rich, variables })).toMatchObject({ resolve: { space } });

    const moved = { ...route, node: { ...space, id: 'moved' } };
    cache.writeQuery({ query: narrow, variables, data: { resolve: moved } });
    expect(cache.readQuery({ query: rich, variables })).toBeNull();
    cache.writeQuery({ query: rich, variables, data: { resolve: { ...moved, space: moved.node } } });
    cache.writeQuery({ query: narrow, variables, data: { resolve: { ...moved, state: 'FORBIDDEN', node: null } } });
    expect(cache.readQuery({ query: rich, variables })).toBeNull();
    expect(cache.readQuery({ query: narrow, variables })).toMatchObject({
      resolve: { state: 'FORBIDDEN', node: null },
    });
  });

  test('the space route fills direct node observers in the same Apollo lifecycle', () => {
    const cache = createV2Cache();
    const route = gql`query Route { resolve(url: "/home-space") {
      spacePage: space { id about { displayName } can { read } }
    } }`;
    const node = gql`query Node { node(id: "space-1") { id ... on Space { about { displayName } } } }`;
    cache.writeQuery({
      query: route,
      data: {
        resolve: {
          __typename: 'ResolveResult',
          spacePage: {
            __typename: 'Space',
            id: 'space-1',
            about: { __typename: 'About', displayName: 'Home space' },
            can: { __typename: 'SpaceCan', read: true },
          },
        },
      },
    });
    expect(cache.readQuery({ query: node })).toMatchObject({ node: { about: { displayName: 'Home space' } } });
    cache.writeQuery({ query: node, data: { node: null } });
    expect(cache.readQuery({ query: node })).toEqual({ node: null });
  });

  test('the web-push observer can read the key from the startup configuration', () => {
    const cache = createV2Cache();
    cache.writeQuery({
      query: NativeConfigurationDocument,
      data: { config: { ...foundationTestData().config, vapidPublicKey: 'fixture-public-key' } },
    });

    expect(cache.readQuery({ query: V2VapidPublicKeyDocument })).toEqual({
      config: { __typename: 'Config', vapidPublicKey: 'fixture-public-key' },
    });
  });

  test('the forum, licensing and platform upload observers share the startup configuration', () => {
    const cache = createV2Cache();
    const config = foundationTestData().config;
    const pointers = { __typename: 'ConfigPointers' as const, forumSpace: 'forum', releasesCategory: 'releases' };
    cache.writeQuery({
      query: NativeConfigurationDocument,
      data: { config: { ...config, pointers: { ...pointers, licensing: 'licensing' } } },
    });
    cache.writeQuery({
      query: NativeGuidancePointerDocument,
      data: {
        config: {
          __typename: 'Config',
          pointers: { __typename: 'ConfigPointers', guidanceVirtualContributor: 'guide' },
        },
      },
    });

    expect(cache.readQuery({ query: ForumPointersDocument })).toEqual({ config: { __typename: 'Config', pointers } });
    expect(cache.readQuery({ query: NativeLicensingPointerDocument })).toEqual({
      config: { __typename: 'Config', pointers: { __typename: 'ConfigPointers', licensing: 'licensing' } },
    });
    expect(cache.readQuery({ query: NativePlatformStorageDocument })).toEqual({
      config: { __typename: 'Config', platformId: config.platformId, storage: config.storage },
    });
  });

  test('keeps fields from separate Room capability selections', () => {
    const cache = createV2Cache();
    const room = { __typename: 'Room', id: 'comments-room', entityType: 'room' };
    cache.writeQuery({
      query: gql`query A { node(id: "comments-room") { id ... on Room { can { createMessage } } } }`,
      data: { node: { ...room, can: { __typename: 'RoomCan', createMessage: true } } },
    });
    cache.writeQuery({
      query: gql`query B { node(id: "comments-room") { id ... on Room { can { react } } } }`,
      data: { node: { ...room, can: { __typename: 'RoomCan', react: false } } },
    });
    expect(cache.extract()['Room:comments-room']?.can).toEqual({
      __typename: 'RoomCan',
      createMessage: true,
      react: false,
    });
  });

  test("keeps the page's Document verdicts when the memo dialog reads its own", () => {
    const cache = createV2Cache();
    const memo = { __typename: 'Document', id: 'memo-1', entityType: 'document' };
    cache.writeQuery({
      query: gql`query Page { node(id: "memo-1") { id ... on Document { can { read edit } } } }`,
      data: { node: { ...memo, can: { __typename: 'DocumentCan', read: true, edit: true } } },
    });
    cache.writeQuery({
      query: gql`query Dialog { node(id: "memo-1") { id ... on Document { can { edit rename delete sign } } } }`,
      data: {
        node: { ...memo, can: { __typename: 'DocumentCan', edit: true, rename: false, delete: false, sign: false } },
      },
    });
    expect(cache.extract()['Document:memo-1']?.can).toEqual({
      __typename: 'DocumentCan',
      read: true,
      edit: true,
      rename: false,
      delete: false,
      sign: false,
    });
  });

  test('keeps URL-specific route state separate while sharing the normalized Space', async () => {
    const query = gql`
      query CachedRoute($url: String!) {
        resolve(url: $url) {
          state matchedPrefix remainder
          node { id entityType ... on Space { about { displayName } } }
        }
      }
    `;
    const requests: string[] = [];
    const cache = createV2Cache();
    const client = new ApolloClient({
      cache,
      link: new ApolloLink(
        operation =>
          new Observable(observer => {
            requests.push(operation.variables.url);
            observer.next({
              data: {
                resolve: {
                  __typename: 'ResolveResult',
                  state: 'OK',
                  matchedPrefix: '/root',
                  remainder: operation.variables.url === '/root' ? [] : ['about'],
                  node: {
                    __typename: 'Space',
                    id: 'root',
                    entityType: 'space',
                    about: { __typename: 'About', displayName: 'Actual root' },
                  },
                },
              },
            });
            observer.complete();
          })
      ),
    });
    await client.query({ query, variables: { url: '/root' } });
    await client.query({ query, variables: { url: '/root/about' } });
    const original = await client.query({ query, variables: { url: '/root' } });
    expect(original.data.resolve.remainder).toEqual([]);
    expect(requests).toEqual(['/root', '/root/about']);
    expect(Object.keys(cache.extract()).filter(key => key.startsWith('Space:'))).toEqual(['Space:root']);
    client.stop();
  });

  test('two queries selecting different fields of one Space about keep both', () => {
    const cache = createV2Cache();
    const space = { __typename: 'Space', id: 'space-1' };
    cache.writeQuery({
      query: gql`query A { node(id: "space-1") { id ... on Space { about { displayName } } } }`,
      data: { node: { ...space, about: { __typename: 'About', displayName: 'Space One' } } },
    });
    cache.writeQuery({
      query: gql`query B { node(id: "space-1") { id ... on Space { about { tagline } } } }`,
      data: { node: { ...space, about: { __typename: 'About', tagline: 'Tagline' } } },
    });

    expect(cache.extract()['Space:space-1']?.about).toEqual({
      __typename: 'About',
      displayName: 'Space One',
      tagline: 'Tagline',
    });
  });

  test('a role-scoped upload refreshes the same profile slot without replacing its peers', () => {
    const cache = createV2Cache();
    const space = { __typename: 'Space', id: 'space-1' };
    const image = (name: string, id: string) => ({
      __typename: 'AboutFacet',
      namespace: 'profile',
      name,
      value: { file_id: id },
    });
    const card = [image('card', 'card-id')];
    const before = gql`query Before { node(id: "space-1") { id ... on Space { about {
      avatar: facets(namespace: "profile", names: ["avatar"]) { namespace name value }
      card: facets(namespace: "profile", names: ["card"]) { namespace name value }
    } } } }`;
    cache.writeQuery({ query: before, data: { node: { ...space, about: { __typename: 'About', avatar: [], card } } } });
    const avatar = [image('avatar', 'new-avatar')];
    cache.writeQuery({
      query: gql`query After($role: String!) { node(id: "space-1") { id ... on Space { about {
        uploadedImage: facets(namespace: "profile", names: [$role]) { namespace name value }
      } } } }`,
      variables: { role: 'avatar' },
      data: { node: { ...space, about: { __typename: 'About', uploadedImage: avatar } } },
    });
    expect(cache.readQuery({ query: before })).toMatchObject({ node: { about: { avatar, card } } });
  });

  test('spaces pages are kept per filter and page size, and appended per cursor', () => {
    const cache = createV2Cache();
    const query = gql`
      query Spaces($filter: SpaceFilter, $first: Int, $after: String) {
        spaces(filter: $filter, first: $first, after: $after) {
          edges { cursor node { id } }
          pageInfo { hasNextPage endCursor }
          totalCount
        }
      }
    `;
    const page = (ids: string[], hasNextPage: boolean) => ({
      spaces: {
        __typename: 'SpaceConnection',
        edges: ids.map(id => ({ __typename: 'SpaceEdge', cursor: `c-${id}`, node: { __typename: 'Space', id } })),
        pageInfo: { __typename: 'PageInfo', hasNextPage, endCursor: `c-${ids[ids.length - 1]}` },
        totalCount: null,
      },
    });
    const mine = { membership: true };
    cache.writeQuery({ query, variables: { filter: mine, first: 1 }, data: page(['a'], true) });
    cache.writeQuery({ query, variables: { filter: mine, first: 1, after: 'c-a' }, data: page(['b'], false) });
    cache.writeQuery({ query, variables: { filter: mine, first: 2 }, data: page(['x', 'y'], true) });
    cache.writeQuery({ query, variables: { filter: { kind: 'PACK' }, first: 1 }, data: page(['p'], false) });

    const read = (filter: object, first: number) =>
      cache.readQuery<ReturnType<typeof page>>({ query, variables: { filter, first } })?.spaces;
    expect(read(mine, 1)?.edges.map(edge => edge.node.id)).toEqual(['a', 'b']);
    expect(read(mine, 1)?.totalCount).toBeNull();
    expect(read(mine, 2)?.edges.map(edge => edge.node.id)).toEqual(['x', 'y']);
    expect(read({ kind: 'PACK' }, 1)?.edges.map(edge => edge.node.id)).toEqual(['p']);
  });

  test('space posts are kept per stage, order and page size, and appended per cursor (021 FR-018)', () => {
    const cache = createV2Cache();
    const query = gql`
      query Posts($space: UUID!, $stage: UUID, $order: PostOrder, $first: Int, $after: String) {
        spacePosts(space: $space, stage: $stage, order: $order, first: $first, after: $after) {
          edges { cursor node { id } }
          pageInfo { hasNextPage endCursor }
        }
      }
    `;
    const page = (ids: string[], hasNextPage: boolean) => ({
      spacePosts: {
        __typename: 'PostConnection',
        edges: ids.map(id => ({ __typename: 'PostEdge', cursor: `c-${id}`, node: { __typename: 'Post', id } })),
        pageInfo: { __typename: 'PageInfo', hasNextPage, endCursor: `c-${ids[ids.length - 1]}` },
      },
    });
    const at = (stage: string, order = 'MANUAL', first = 1) => ({ space: 's', stage, order, first });
    cache.writeQuery({ query, variables: at('one'), data: page(['a'], true) });
    cache.writeQuery({ query, variables: { ...at('one'), after: 'c-a' }, data: page(['b'], false) });
    cache.writeQuery({ query, variables: at('two'), data: page(['x'], false) });
    cache.writeQuery({ query, variables: at('one', 'NEWEST'), data: page(['n'], false) });
    cache.writeQuery({ query, variables: at('one', 'MANUAL', 2), data: page(['p', 'q'], false) });

    const read = (variables: object) =>
      cache.readQuery<ReturnType<typeof page>>({ query, variables })?.spacePosts.edges.map(edge => edge.node.id);
    expect(read(at('one'))).toEqual(['a', 'b']);
    expect(read(at('two'))).toEqual(['x']);
    expect(read(at('one', 'NEWEST'))).toEqual(['n']);
    expect(read(at('one', 'MANUAL', 2))).toEqual(['p', 'q']);
  });
});

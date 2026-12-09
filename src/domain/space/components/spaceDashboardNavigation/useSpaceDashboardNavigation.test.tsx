import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { SpaceNavigationDocument, SpacePageDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { spaceTreeLink } from '@/core/apollo/v2/spaceTreeLink';
import { SubspacesSection } from '@/crd/components/space/sidebar/SubspacesSection';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { spacePageVariables, spaceTreeVariables } from '@/domain/space/hooks/useSpacePage';
import { nativePost } from '@/main/crdPages/space/dataMappers/nativePostFixtures.test-utils';
import useSpaceDashboardNavigation from './useSpaceDashboardNavigation';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

// A child space's face row in the space tree (NativeSubspaceCard).
const card = (index: number, pinned = index === 1, sortOrder = index, name = `Child ${index}`) => ({
  __typename: 'Space',
  id: `child-${index}`,
  entityType: 'space',
  url: `/space/challenges/child-${index}`,
  pinned,
  subspaceSortOrder: sortOrder,
  isContentPublic: index !== 2,
  audience: 'PUBLIC',
  status: 'ACTIVE',
  tags: [],
  about: { ...aboutFacetFixture(), __typename: 'About', displayName: name, tagline: null },
  membership: null,
  can: { __typename: 'SpaceCan', read: true },
  leads: [],
});
const treeEdges = (nodes: object[]) =>
  nodes.map((node, index) => ({ __typename: 'NodeEdge', cursor: `c${index}`, node }));
const page = (nodes: object[], next = false) => ({
  __typename: 'NodeConnection',
  edges: treeEdges(nodes),
  pageInfo: { __typename: 'PageInfo', hasNextPage: next, endCursor: next ? 'after-first-page' : null },
  totalCount: null,
});
const NOT_SERVED = {
  errors: [
    { message: 'Unknown argument "stopAt"', extensions: { code: 'VALIDATION' }, locations: [{ line: 1, column: 1 }] },
  ],
};
const space = (sortMode: string) => ({
  __typename: 'Space',
  id: 'space',
  entityType: 'space',
  handle: 'space',
  url: '/space',
  depth: 0,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  tags: [],
  isContentPublic: true,
  settings: { sort_mode: sortMode },
  videoCallUrl: null,
  memberCount: null,
  storage: null,
  about: {
    __typename: 'About',
    displayName: 'Space',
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
  stages: [],
  currentStage: null,
  membership: null,
  parent: null,
  entitlements: [],
  can: {
    __typename: 'SpaceCan',
    ...Object.fromEntries(
      [
        'read',
        'update',
        'delete',
        'archive',
        'createPost',
        'createEvent',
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
      ].map(flag => [flag, false])
    ),
  },
});

/** The Space document cached by the page, and the space tree: served with `count` child spaces among posts, or refused. */
function setup(
  sortMode: string,
  children: ReturnType<typeof card>[] | 'not served',
  spaceId = 'space',
  remaining: ReturnType<typeof card>[] = []
) {
  const sent: string[] = [];
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: ApolloLink.from([
      spaceTreeLink,
      new ApolloLink(
        operation =>
          new Observable(observer => {
            sent.push(operation.operationName);
            if (operation.operationName === 'SpaceNavigation' && children === 'not served') {
              observer.next(NOT_SERVED);
              observer.complete();
            } else if (operation.operationName === 'SpaceNavigation' && children !== 'not served' && remaining.length) {
              // The tree's first page names a next page: the one read continues it with `after`.
              observer.next({
                data: {
                  tree: operation.variables.after
                    ? page(remaining)
                    : page([{ ...nativePost('post-1'), entityType: 'post' }, ...children], true),
                },
              });
              observer.complete();
            } else observer.error(new Error('unexpected'));
          })
      ),
    ]),
  });
  client.writeQuery({
    query: SpacePageDocument,
    variables: spacePageVariables(spaceId, ['space']),
    data: { node: { ...space(sortMode), id: spaceId } },
  });
  if (children !== 'not served' && !remaining.length) {
    // The tree lists the space's posts beside its child spaces; only the child spaces are links.
    client.writeQuery({
      query: SpaceNavigationDocument,
      variables: spaceTreeVariables(spaceId),
      data: {
        tree: page([{ ...nativePost('post-1'), entityType: 'post' }, ...children]),
      },
    });
  }
  const wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  const { result } = renderHook(() => useSpaceDashboardNavigation({ spaceId }), { wrapper });
  return { sent, result };
}

const renderSection = (children: { displayName: string; url: string }[] = [], unavailableMessage?: string) =>
  render(
    <SubspacesSection
      subspaces={children.map(child => ({ name: child.displayName, initials: 'C', href: child.url }))}
      onShowAllClick={vi.fn()}
      unavailableMessage={unavailableMessage}
    />
  );

describe('useSpaceDashboardNavigation (021 T011, F040)', () => {
  test('the 7-view: six rows and Show all, the lock and the pin of an alphabetical parent, no request', () => {
    const childrenInOrder = Array.from({ length: 12 }, (_, index) =>
      card(index + 1, index === 0, index, `Child ${String(index + 1).padStart(2, '0')}`)
    );
    const { sent, result } = setup('alphabetical', childrenInOrder);
    const children = result.current.dashboardNavigation?.children ?? [];
    expect(children.map(child => child.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map(index => `child-${index}`));
    expect(children[0].pinned).toBe(true);
    expect(children[1].private).toBe(true);
    renderSection(children);
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'sidebar.showAll' })).toBeInTheDocument();
    expect(sent).toEqual([]);
  });

  test.each([
    ['custom', [8, 5, 4, 6, 7, 1, 2], []],
    ['alphabetical', [5, 6, 1, 2, 4, 7, 3], [5, 6, 1]],
  ] as const)('takes the first seven in %s order after every cursor page', async (mode, expected, pinned) => {
    const first = [
      card(1, true, 30, 'Alpha'),
      card(2, false, 30, 'Ägir'),
      card(3, false, 40, 'Zulu'),
      card(4, false, 20, 'Éclair'),
      card(5, true, 10, 'Zulu'),
      card(6, true, 20, 'Beta'),
      card(7, false, 20, 'Éclair'),
    ];
    const { sent, result } = setup(mode, first, `space-${mode}`, [card(8, false, 0, 'Zzz')]);
    expect(result.current.dashboardNavigation).toBeUndefined();
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    const children = result.current.dashboardNavigation?.children ?? [];
    expect(children.map(child => child.id)).toEqual(expected.map(id => `child-${id}`));
    expect(children.filter(child => child.pinned).map(child => child.id)).toEqual(pinned.map(id => `child-${id}`));
    expect(sent).toEqual(['SpaceNavigation', 'SpaceNavigation']);
  });

  test('agrees with the D8 prefix for accents, case and Unicode-equivalent names', () => {
    const rows = [
      card(1, false, 1, 'Ábaco'),
      card(2, false, 2, 'Ägir'),
      card(3, false, 3, 'Alpha'),
      card(4, false, 4, 'A\u0301baco'),
      card(5, false, 5, 'alpha'),
      card(6, false, 6, 'alpha'),
      card(7, false, 7, 'Banana'),
      card(8, false, 8, 'Zebra'),
    ];
    const { result } = setup('alphabetical', rows);
    expect(result.current.dashboardNavigation?.children.map(child => child.id)).toEqual(
      [4, 1, 2, 5, 6, 3, 7].map(id => `child-${id}`)
    );
  });

  test('skipped (no subspaceLinks widget): nothing read, not loading', () => {
    const { result } = renderHook(() => useSpaceDashboardNavigation({ spaceId: 'space', skip: true }), {
      wrapper: ({ children }: PropsWithChildren) => (
        <ApolloProvider client={new ApolloClient({ cache: createV2Cache(), link: ApolloLink.empty() })}>
          {children}
        </ApolloProvider>
      ),
    });
    expect(result.current).toEqual({ dashboardNavigation: undefined, loading: false, unavailable: false });
  });

  test('a space tree the server does not serve yet: the links widget says so, asked once', async () => {
    const { sent, result } = setup('alphabetical', 'not served', 'space-tree-not-served');
    await waitFor(() => expect(result.current.unavailable).toBe(true));
    expect(result.current).toMatchObject({ dashboardNavigation: undefined, loading: false });
    renderSection([], 'tabs.unavailable');
    expect(screen.getByText('tabs.unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(sent).toEqual(['SpaceNavigation']);
  });
});

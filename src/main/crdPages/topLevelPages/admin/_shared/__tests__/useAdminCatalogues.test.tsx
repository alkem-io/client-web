import { gql, InMemoryCache } from '@apollo/client';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { LibraryItemType, SearchVisibility } from '@/core/apollo/generated-v2/graphql-schema';
import { v2TypePolicies } from '@/core/apollo/v2/v2TypePolicies';
import { useAdminCatalogues } from '../useAdminCatalogues';

const { config, query, fetchMore, deletion } = vi.hoisted(() => ({
  config: vi.fn(),
  query: vi.fn(),
  fetchMore: vi.fn(),
  deletion: vi.fn(),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeConfigurationQuery: config,
  useNativeAdminCataloguesQuery: query,
  useV2DeleteHostedCatalogueMutation: deletion,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: () => 'Unavailable' }) }));

const platformId = '00000000-0000-0000-0000-000000000001';
const pack = {
  __typename: 'InnovationPack',
  id: '00000000-0000-0000-0000-000000000002',
  about: { displayName: 'Hidden pack' },
  url: '/innovation-packs/hidden-pack',
  listed: false,
  searchVisibility: SearchVisibility.Hidden,
  host: { about: { displayName: 'Host' } },
  can: { delete: false },
  promote: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  deletion.mockReturnValue([vi.fn()]);
  config.mockReturnValue({ data: { config: { platformId } }, loading: false });
});

it('requests the platform-scoped list and preserves the masked row capabilities', async () => {
  query.mockReturnValue({
    data: { library: { edges: [{ node: pack }], pageInfo: { hasNextPage: true, endCursor: 'next' } } },
    fetchMore,
  });
  fetchMore.mockResolvedValue({ data: { library: { pageInfo: { hasNextPage: false } } } });

  const { result } = renderHook(() => useAdminCatalogues(LibraryItemType.InnovationPack));
  expect(query).toHaveBeenCalledWith(
    expect.objectContaining({
      variables: { filter: { itemType: LibraryItemType.InnovationPack, scope: platformId }, first: 100 },
      skip: false,
    })
  );
  expect(result.current.rows).toEqual([
    {
      id: pack.id,
      name: pack.about.displayName,
      url: '/innovation-packs/hidden-pack/settings',
      listedInStore: false,
      searchVisibility: 'internal',
      accountOwner: 'Host',
      canDelete: false,
      promote: null,
    },
  ]);
  await waitFor(() => expect(fetchMore).toHaveBeenCalledWith({ variables: { after: 'next' } }));
});

it('never runs the public list when configuration is unavailable', () => {
  config.mockReturnValue({ loading: false });
  query.mockReturnValue({ fetchMore });
  const { result } = renderHook(() => useAdminCatalogues(LibraryItemType.InnovationHub));
  expect(query).toHaveBeenCalledWith(expect.objectContaining({ skip: true }));
  expect(fetchMore).not.toHaveBeenCalled();
  expect(result.current).toMatchObject({ rows: [], error: 'Unavailable' });
});

it('refuses a repeated continuation instead of showing an incomplete list', async () => {
  const pageInfo = { hasNextPage: true, endCursor: 'next' };
  query.mockReturnValue({ data: { library: { edges: [{ node: pack }], pageInfo } }, fetchMore });
  fetchMore.mockResolvedValue({ data: { library: { pageInfo } } });
  const { result } = renderHook(() => useAdminCatalogues(LibraryItemType.InnovationPack));
  await waitFor(() => expect(result.current.error).toBe('Unavailable'));
  expect(result.current.rows).toEqual([]);
  expect(fetchMore).toHaveBeenCalledTimes(1);
});

it('evicts the deleted pack and keeps the loaded continuation and other rows', () => {
  query.mockReturnValue({ fetchMore });
  renderHook(() => useAdminCatalogues(LibraryItemType.InnovationPack));
  const options = deletion.mock.calls[0][0];
  const cache = new InMemoryCache({ typePolicies: v2TypePolicies });
  const document = gql`
    query ScopedCatalogue($filter: LibraryFilter!, $first: Int!, $after: String) {
      library(filter: $filter, first: $first, after: $after) {
        edges { cursor node { __typename id } }
        pageInfo { endCursor hasNextPage }
      }
    }
  `;
  const filter = { itemType: LibraryItemType.InnovationPack, scope: platformId };
  const page = (node: { __typename: string; id: string }, cursor: string, hasNextPage: boolean) => ({
    library: {
      edges: [{ cursor, node }],
      pageInfo: { endCursor: cursor, hasNextPage },
    },
  });
  const other = { __typename: 'InnovationPack', id: 'another-pack' };
  const variables = { filter, first: 100 };
  cache.writeQuery({
    query: document,
    data: page({ __typename: 'InnovationPack', id: pack.id }, 'first', true),
    variables,
  });
  cache.writeQuery({
    query: document,
    data: page(other, 'second', false),
    variables: { ...variables, after: 'first' },
  });
  options.update(cache, { data: { deleteCatalogue: { deletedId: pack.id } } });
  expect(cache.readQuery({ query: document, variables })).toMatchObject(page(other, 'second', false));
});

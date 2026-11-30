import { MockedProvider } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DeleteSpaceStorageFileDocument, SpaceStorageFilesDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { aboutFacetFixture } from '@/domain/common/visual/v2/aboutFacetFixture';
import { useStorageTabData } from './useStorageTabData';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/domain/space/hooks/useNativeSubspaces', () => ({
  useNativeSubspaces: () => ({
    subspaces: [{ id: 'child-space', about: { displayName: 'Child space' } }],
    loading: false,
    hasMore: false,
  }),
}));

const file = (id: string, canDelete: boolean, name: string | null = `${id}.png`) => ({
  __typename: 'File',
  id,
  name,
  size: 100,
  createdAt: null,
  uploadedBy: null,
  folder: {
    __typename: 'Space',
    id: 'space-id',
    about: { ...aboutFacetFixture(), __typename: 'About', displayName: 'Space' },
  },
  can: { __typename: 'FileCan', delete: canDelete },
});

const filesPage = (files: ReturnType<typeof file>[], after?: string, next?: string) => ({
  request: { query: SpaceStorageFilesDocument, variables: { space: 'space-id', ...(after && { after }) } },
  result: {
    data: {
      files: {
        __typename: 'FileConnection',
        edges: files.map(node => ({ __typename: 'FileEdge', node })),
        pageInfo: { __typename: 'PageInfo', endCursor: next ?? null, hasNextPage: Boolean(next) },
      },
    },
  },
});

describe('Storage tab', () => {
  it('loads all pages in their owning folder, keeps child folders, and refetches after deletion', async () => {
    const kept = file('kept', false, null);
    const deletedName = 'delete-me.png';
    const deleted = file('delete-me', true, deletedName);
    const deleteResult = vi.fn(() => ({ data: { deleteFile: { __typename: 'DeleteResult', deletedId: deleted.id } } }));
    const mocks = [
      filesPage([kept], undefined, 'next-page'),
      filesPage([deleted], 'next-page'),
      {
        request: { query: DeleteSpaceStorageFileDocument, variables: { id: deleted.id } },
        result: deleteResult,
      },
      filesPage([kept]),
    ];
    const cache = createV2Cache();
    const wrapper = ({ children }: PropsWithChildren) => (
      <MockedProvider mocks={mocks} cache={cache}>
        {children}
      </MockedProvider>
    );
    const { result } = renderHook(() => useStorageTabData('space-id'), { wrapper });
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.tree).toMatchObject([
        {
          id: 'space-id',
          name: 'Space',
          children: [
            { id: kept.id, name: 'Space', openHref: '/api/files/kept', canDelete: false },
            { id: deleted.id, openHref: '/api/files/delete-me', canDelete: true },
          ],
        },
        { id: 'child-space', name: 'Child space', children: [] },
      ]);
    });
    act(() => result.current.onDelete(deleted.id, deletedName));
    act(() => result.current.confirmDelete());
    await waitFor(() => {
      expect(deleteResult).toHaveBeenCalledOnce();
      expect(result.current.tree).toMatchObject([{ children: [{ id: kept.id }] }, { id: 'child-space' }]);
      const folder = result.current.tree[0];
      expect(folder.kind === 'folder' && folder.children).toHaveLength(1);
    });
  });
});

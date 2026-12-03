import { gql, InMemoryCache } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const deleteDocumentMock = vi.fn();
const renameDocumentMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useWhiteboardDeleteDocumentMutation: () => [deleteDocumentMock, { loading: false }],
  useWhiteboardRenameDocumentMutation: () => [renameDocumentMock, { loading: false }],
}));

import useWhiteboardActions from './useWhiteboardActions';

const BOARD = '5b1f0c2e-7a3d-4e8f-9b6c-1d2e3f4a5b6c';

describe('useWhiteboardActions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('offers no preview upload: the collaboration service renders whiteboard previews', () => {
    const { result } = renderHook(() => useWhiteboardActions());

    expect(result.current.actions).not.toHaveProperty('onUpdate');
  });

  it('deletes the whiteboard as its native Document and evicts that Document from the cache', async () => {
    const { result } = renderHook(() => useWhiteboardActions());

    await act(async () => {
      await result.current.actions.onDelete({ id: BOARD });
    });

    expect(deleteDocumentMock).toHaveBeenCalledWith(expect.objectContaining({ variables: { id: BOARD } }));
    const cache = new InMemoryCache();
    cache.writeFragment({
      id: `Document:${BOARD}`,
      fragment: gql`
        fragment EvictedDocument on Document {
          id
        }
      `,
      data: { __typename: 'Document', id: BOARD },
    });
    const [{ update }] = deleteDocumentMock.mock.calls[0] as [
      { update: (c: InMemoryCache, r: { data: { deleteDocument: { deletedId: string } } }) => void },
    ];
    update(cache, { data: { deleteDocument: { deletedId: BOARD } } });
    expect(cache.extract()[`Document:${BOARD}`]).toBeUndefined();
  });

  it('renames the whiteboard through its Document About', async () => {
    const { result } = renderHook(() => useWhiteboardActions());

    await act(async () => {
      await result.current.actions.onChangeDisplayName(BOARD, 'Renamed board');
    });

    expect(renameDocumentMock).toHaveBeenCalledWith({ variables: { id: BOARD, displayName: 'Renamed board' } });
  });

  it('does not rename without a whiteboard id', async () => {
    const { result } = renderHook(() => useWhiteboardActions());

    await act(async () => {
      await result.current.actions.onChangeDisplayName(undefined, 'Renamed board');
    });

    expect(renameDocumentMock).not.toHaveBeenCalled();
  });
});

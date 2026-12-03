import { ApolloLink } from '@apollo/client';
import { MockedProvider, type MockedResponse, MockLink } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { SpaceTagsDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { useSidebarFlowStateSearch } from './useSidebarFlowStateSearch';

const notify = vi.fn();
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

const request = { query: SpaceTagsDocument, variables: { space: 'space-1', stage: 'flow-1' } };
const params = {
  enabled: true,
  tagsSpaceId: 'space-1',
  flowStateId: 'flow-1',
};
const wrapper = (mocks: MockedResponse[], operations: string[] = []) => {
  const link = new ApolloLink((operation, forward) => {
    operations.push(operation.operationName);
    return forward(operation);
  }).concat(new MockLink(mocks, false));

  return ({ children }: { children: ReactNode }) => (
    <MockedProvider link={link} addTypename={false}>
      {children}
    </MockedProvider>
  );
};

describe('useSidebarFlowStateSearch tags (WP-SRCH1 spaceTags)', () => {
  test('served tags fill the chip row, most frequent first, and no error toast is raised', async () => {
    const mocks = [
      {
        request,
        result: {
          data: {
            spaceTags: [
              { tag: 'energy', count: 2 },
              { tag: 'climate', count: 5 },
              { tag: 'budget', count: 2 },
            ],
          },
        },
      },
    ];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks) });
    expect(result.current.section.tagsLoading).toBe(true);
    await waitFor(() => expect(result.current.section.allTags).toEqual(['climate', 'budget', 'energy']));
    expect(result.current.section.tagsUnavailable).toBe(false);
    expect(notify).not.toHaveBeenCalled();
  });

  test('a refused tag read shows the in-place notice and keeps the text control visible', async () => {
    const mocks = [{ request, error: new Error('FORBIDDEN') }];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks) });
    await waitFor(() => expect(result.current.section.tagsUnavailable).toBe(true));
    expect(result.current.section.allTags).toEqual([]);
    expect(typeof result.current.section.onTextChange).toBe('function');
    expect(notify).not.toHaveBeenCalled();
  });

  test('a disabled search widget reads no tags', () => {
    const { result } = renderHook(() => useSidebarFlowStateSearch({ ...params, enabled: false }), {
      wrapper: wrapper([]),
    });
    expect(result.current.section.tagsLoading).toBe(false);
    expect(result.current.section.allTags).toEqual([]);
  });

  test('typing and selecting a tag activate the search state without sending a search operation', async () => {
    const operations: string[] = [];
    const mocks = [{ request, result: { data: { spaceTags: [{ tag: 'climate', count: 1 }] } } }];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks, operations) });
    await waitFor(() => expect(result.current.section.allTags).toEqual(['climate']));
    expect(result.current.isSearching).toBe(false);

    act(() => result.current.section.onTextChange('climate'));
    expect(result.current.isSearching).toBe(true);
    expect(result.current.section.matchCount).toBeUndefined();
    act(() => result.current.section.onClear());
    expect(result.current.isSearching).toBe(false);

    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.section.selectedTags).toEqual(['climate']);
    expect(result.current.isSearching).toBe(true);
    expect(notify).not.toHaveBeenCalled();

    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.isSearching).toBe(false);
    expect(operations).toEqual(['SpaceTags']);
  });
});

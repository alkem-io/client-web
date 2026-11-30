import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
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
  spaceId: 'l0-space',
  tagsSpaceId: 'space-1',
  flowStateId: 'flow-1',
  calloutsSetId: undefined,
  classificationTagsets: undefined,
};
const wrapper =
  (mocks: MockedResponse[]) =>
  ({ children }: { children: ReactNode }) => (
    <MockedProvider mocks={mocks} addTypename={false}>
      {children}
    </MockedProvider>
  );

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

  test('a refused read shows the in-place notice instead of a toast, and the text search stays available', async () => {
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

  test('a clicked chip searches the flow state by that tag, as upstream', async () => {
    const mocks = [{ request, result: { data: { spaceTags: [{ tag: 'climate', count: 1 }] } } }];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks) });
    await waitFor(() => expect(result.current.section.allTags).toEqual(['climate']));
    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.section.selectedTags).toEqual(['climate']);
    expect(result.current.isSearching).toBe(true);
    expect(notify).not.toHaveBeenCalled();

    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.isSearching).toBe(false);
  });
});

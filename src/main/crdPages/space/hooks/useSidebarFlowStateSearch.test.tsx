import { ApolloLink } from '@apollo/client';
import { MockedProvider, type MockedResponse, MockLink } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import type { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { FlowStateSearchDocument, SpaceTagsDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { buildFlowStateSearchTerms, useSidebarFlowStateSearch } from './useSidebarFlowStateSearch';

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
  }).concat(new MockLink(mocks));

  return ({ children }: { children: ReactNode }) => <MockedProvider link={link}>{children}</MockedProvider>;
};

const tags = (...names: string[]) => ({
  request,
  result: { data: { spaceTags: names.map(tag => ({ __typename: 'TagCount', tag, count: 1 })) } },
});
const searchFor = (term: string, result: MockedResponse['result']): MockedResponse => ({
  request: { query: FlowStateSearchDocument },
  variableMatcher: variables => {
    const input = variables.input as { terms: string[]; stage: string };
    return input.stage === 'flow-1' && input.terms.length === 1 && input.terms[0] === term;
  },
  result,
});
const calloutBucket = (...ids: string[]) => ({
  __typename: 'SearchBucket',
  category: 'COLLABORATION_TOOLS',
  cursor: null,
  hits: ids.map(id => ({ __typename: 'SearchHit', node: { __typename: 'Post', id }, parentPost: null })),
});

describe('buildFlowStateSearchTerms', () => {
  test('the text and every selected tag are exactly one term, never split into words', () => {
    expect(buildFlowStateSearchTerms(' solar panels ', ['energy', 'climate action'])).toEqual([
      'solar panels energy climate action',
    ]);
    expect(buildFlowStateSearchTerms('', ['energy'])).toEqual(['energy']);
    expect(buildFlowStateSearchTerms('  ', [])).toEqual([]);
  });

  test('the term is cut to the 128 characters the server accepts', () => {
    expect(buildFlowStateSearchTerms('a'.repeat(100), ['b'.repeat(100)])[0]).toHaveLength(128);
  });
});

describe('useSidebarFlowStateSearch tags (WP-SRCH1 spaceTags)', () => {
  test('served tags fill the chip row, most frequent first, and no error toast is raised', async () => {
    const mocks = [
      {
        request,
        result: {
          data: {
            spaceTags: [
              { __typename: 'TagCount', tag: 'energy', count: 2 },
              { __typename: 'TagCount', tag: 'climate', count: 5 },
              { __typename: 'TagCount', tag: 'budget', count: 2 },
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

  test('a disabled search widget reads no tags and searches nothing', () => {
    const operations: string[] = [];
    const { result } = renderHook(() => useSidebarFlowStateSearch({ ...params, enabled: false }), {
      wrapper: wrapper([], operations),
    });
    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.section.tagsLoading).toBe(false);
    expect(result.current.isSearching).toBe(false);
    expect(operations).toEqual([]);
  });
});

describe('useSidebarFlowStateSearch search', () => {
  test('typed text searches the flow state and shows the matched callouts and their count', async () => {
    const operations: string[] = [];
    const mocks = [
      tags('climate'),
      searchFor('climate', { data: { search: [calloutBucket('callout-a', 'callout-b')] } }),
    ];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks, operations) });
    await waitFor(() => expect(result.current.section.allTags).toEqual(['climate']));

    act(() => result.current.section.onTextChange('climate'));
    expect(result.current.isSearching).toBe(false);
    await waitFor(() => expect(result.current.status).toBe('results'));
    expect(result.current.isSearching).toBe(true);
    expect(result.current.calloutIds).toEqual(['callout-a', 'callout-b']);
    expect(result.current.section.matchCount).toBe(2);
    expect(operations).toEqual(['SpaceTags', 'FlowStateSearch']);

    act(() => result.current.section.onClear());
    expect(result.current.isSearching).toBe(false);
    expect(notify).not.toHaveBeenCalled();
  });

  test('a selected tag searches at once, as one term with the text', async () => {
    const mocks = [tags('climate'), searchFor('climate', { data: { search: [calloutBucket('callout-a')] } })];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks) });
    await waitFor(() => expect(result.current.section.allTags).toEqual(['climate']));
    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.section.selectedTags).toEqual(['climate']);
    expect(result.current.isSearching).toBe(true);
    await waitFor(() => expect(result.current.calloutIds).toEqual(['callout-a']));

    act(() => result.current.section.onToggleTag('climate'));
    expect(result.current.section.selectedTags).toEqual([]);
    expect(result.current.isSearching).toBe(false);
  });

  test('changing stage clears a selected tag before Apollo can search the new stage', async () => {
    const operations: string[] = [];
    const { result, rerender } = renderHook(
      (props: typeof params) =>
        useSidebarFlowStateSearch({ ...props, feedTags: { loading: false, unavailable: false } }),
      {
        initialProps: params,
        wrapper: wrapper([searchFor('climate', { data: { search: [calloutBucket('callout-a')] } })], operations),
      }
    );
    act(() => result.current.section.onToggleTag('climate'));
    await waitFor(() => expect(result.current.calloutIds).toEqual(['callout-a']));

    rerender({ ...params, flowStateId: 'flow-2' });
    expect(result.current.section.selectedTags).toEqual([]);
    expect(result.current.isSearching).toBe(false);
    expect(operations).toEqual(['FlowStateSearch']);
  });

  test('a refused search shows the not-available state, without a toast and without a count', async () => {
    const refusal = new GraphQLError('unavailable', { path: ['search'], extensions: { code: 'UNAVAILABLE' } });
    const mocks = [tags('climate'), searchFor('climate', { errors: [refusal] })];
    const { result } = renderHook(() => useSidebarFlowStateSearch(params), { wrapper: wrapper(mocks) });
    act(() => result.current.section.onToggleTag('climate'));
    await waitFor(() => expect(result.current.status).toBe('notAvailable'));
    expect(result.current.section.matchCount).toBeUndefined();
    expect(notify).not.toHaveBeenCalled();
  });
});

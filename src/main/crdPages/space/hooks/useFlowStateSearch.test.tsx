import { ApolloLink } from '@apollo/client';
import { MockedProvider, type MockedResponse, MockLink } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { FlowStateSearchDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type { FlowStateSearchQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { foldToCalloutIds, type UseFlowStateSearchParams, useFlowStateSearch } from './useFlowStateSearch';

let inView = false;
vi.mock('react-intersection-observer', () => ({ useInView: () => ({ ref: () => {}, inView }) }));

type Bucket = FlowStateSearchQuery['search'][number];
type Input = { terms: string[]; stage: string; categories: string[]; size: number; cursors?: Record<string, string> };

const calloutHit = (id: string) => ({ node: { __typename: 'Post' as const, id }, parentPost: null });
const childHit = (id: string, callout: string | null) => ({
  node: { __typename: 'Document' as const, id },
  parentPost: callout ? { __typename: 'Post' as const, id: callout } : null,
});
const bucket = (category: string, hits: Bucket['hits'], cursor: string | null = null): Bucket => ({
  __typename: 'SearchBucket',
  category,
  cursor,
  hits: hits.map(hit => ({ __typename: 'SearchHit', ...hit })),
});

const answer = (input: (input: Input) => boolean, search: Bucket[] | Error, delay = 0): MockedResponse => ({
  request: { query: FlowStateSearchDocument },
  variableMatcher: variables => input(variables.input as Input),
  ...(search instanceof Error ? { result: { errors: [search as GraphQLError] } } : { result: { data: { search } } }),
  delay,
});

const firstPage = (terms: string[]) => (input: Input) =>
  !input.cursors && input.stage === 'flow-1' && JSON.stringify(input.terms) === JSON.stringify(terms);

const setup = (mocks: MockedResponse[], params: UseFlowStateSearchParams) => {
  const requests: Input[] = [];
  const link = new ApolloLink((operation, forward) => {
    requests.push(operation.variables.input as Input);
    return forward(operation);
  }).concat(new MockLink(mocks));
  const wrapper = ({ children }: { children: ReactNode }) => <MockedProvider link={link}>{children}</MockedProvider>;
  const hook = renderHook((props: UseFlowStateSearchParams) => useFlowStateSearch(props), {
    wrapper,
    initialProps: params,
  });
  return { ...hook, requests };
};

const params: UseFlowStateSearchParams = { flowStateId: 'flow-1', terms: ['climate'] };

beforeEach(() => {
  inView = false;
});

describe('foldToCalloutIds', () => {
  test('a response hit and its callout hit give one callout, in bucket order, first place kept', () => {
    expect(
      foldToCalloutIds([
        bucket('COLLABORATION_TOOLS', [calloutHit('callout-a')]),
        bucket('FRAMINGS', [childHit('framing-b', 'callout-b'), childHit('orphan', null)]),
        bucket('CONTRIBUTIONS', [childHit('response-a', 'callout-a'), childHit('response-c', 'callout-c')]),
      ])
    ).toEqual(['callout-a', 'callout-b', 'callout-c']);
  });
});

describe('useFlowStateSearch', () => {
  test('asks the three content buckets of the stage, ten each, and folds the answer', async () => {
    const { result, requests } = setup(
      [
        answer(firstPage(['climate']), [
          bucket('COLLABORATION_TOOLS', [calloutHit('callout-a')]),
          bucket('FRAMINGS', []),
          bucket('CONTRIBUTIONS', [childHit('response-a', 'callout-a')]),
        ]),
      ],
      params
    );
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('results'));
    expect(result.current.calloutIds).toEqual(['callout-a']);
    expect(result.current.hasMore).toBe(false);
    expect(requests).toEqual([
      {
        terms: ['climate'],
        stage: 'flow-1',
        categories: ['COLLABORATION_TOOLS', 'FRAMINGS', 'CONTRIBUTIONS'],
        size: 10,
      },
    ]);
  });

  test('asks nothing without a stage or without terms', () => {
    const { result, requests, rerender } = setup([], { flowStateId: undefined, terms: ['climate'] });
    rerender({ flowStateId: 'flow-1', terms: [] });
    expect(requests).toEqual([]);
    expect(result.current.status).toBe('empty');
  });

  test('the next page continues only the buckets that have a cursor, and appends', async () => {
    const { result, requests, rerender } = setup(
      [
        answer(firstPage(['climate']), [
          bucket('COLLABORATION_TOOLS', [calloutHit('callout-a')], 'c-tools'),
          bucket('FRAMINGS', [childHit('framing-b', 'callout-b')]),
          bucket('CONTRIBUTIONS', [childHit('response-c', 'callout-c')], 'c-responses'),
        ]),
        answer(
          input => input.cursors?.COLLABORATION_TOOLS === 'c-tools',
          [
            bucket('COLLABORATION_TOOLS', [calloutHit('callout-d')]),
            bucket('CONTRIBUTIONS', [childHit('response-a2', 'callout-a'), childHit('response-e', 'callout-e')]),
          ]
        ),
      ],
      params
    );
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    expect(result.current.calloutIds).toEqual(['callout-a', 'callout-b', 'callout-c']);

    inView = true;
    rerender({ ...params });
    await waitFor(() => expect(result.current.calloutIds).toHaveLength(5));
    expect(requests[1]).toEqual({
      terms: ['climate'],
      stage: 'flow-1',
      categories: ['COLLABORATION_TOOLS', 'CONTRIBUTIONS'],
      size: 10,
      cursors: { COLLABORATION_TOOLS: 'c-tools', CONTRIBUTIONS: 'c-responses' },
    });
    expect(result.current.calloutIds).toEqual(['callout-a', 'callout-b', 'callout-c', 'callout-d', 'callout-e']);
    await waitFor(() => expect(result.current.appending).toBe(false));
    expect(result.current.hasMore).toBe(false);
    expect(requests).toHaveLength(2);
  });

  test('a cursor-only page keeps the sentinel available until a callout is found', async () => {
    const { result, requests, rerender } = setup(
      [
        answer(firstPage(['climate']), [bucket('FRAMINGS', [childHit('orphan', null)], 'c-framings')]),
        answer(input => input.cursors?.FRAMINGS === 'c-framings', [bucket('FRAMINGS', [childHit('framing', 'hit')])]),
      ],
      params
    );
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    expect(result.current.status).toBe('results');
    expect(result.current.calloutIds).toEqual([]);
    inView = true;
    rerender({ ...params });
    await waitFor(() => expect(result.current.calloutIds).toEqual(['hit']));
    expect(requests).toHaveLength(2);
  });

  test('a refused search is not available and is not asked again', async () => {
    inView = true;
    const refusal = new GraphQLError('unavailable', { path: ['search'], extensions: { code: 'UNAVAILABLE' } });
    const { result, requests } = setup([answer(firstPage(['climate']), refusal)], params);
    await waitFor(() => expect(result.current.status).toBe('notAvailable'));
    expect(requests).toHaveLength(1);
  });

  test('a failure is the error state, and retry asks again', async () => {
    const failure = new GraphQLError('internal', { path: ['search'], extensions: { code: 'INTERNAL' } });
    const { result, requests } = setup(
      [
        answer(firstPage(['climate']), failure),
        answer(firstPage(['climate']), [bucket('COLLABORATION_TOOLS', [calloutHit('callout-a')])]),
      ],
      params
    );
    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('results'));
    expect(requests).toHaveLength(2);
  });

  test('a page that fails is not asked again for the same terms', async () => {
    const failure = new GraphQLError('internal', { path: ['search'], extensions: { code: 'INTERNAL' } });
    const { result, requests, rerender } = setup(
      [
        answer(firstPage(['climate']), [bucket('COLLABORATION_TOOLS', [calloutHit('callout-a')], 'c-tools')]),
        answer(input => !!input.cursors, failure),
      ],
      params
    );
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    inView = true;
    rerender({ ...params });
    await waitFor(() => expect(requests).toHaveLength(2));
    await waitFor(() => expect(result.current.appending).toBe(false));
    rerender({ ...params });
    expect(requests).toHaveLength(2);
    expect(result.current.calloutIds).toEqual(['callout-a']);
    expect(result.current.status).toBe('results');
    expect(result.current.hasMore).toBe(true);
  });

  test('returning to the same terms rejects the old page and lets the new search use the same cursor', async () => {
    const { result, requests, rerender } = setup(
      [
        answer(firstPage(['climate']), [bucket('COLLABORATION_TOOLS', [calloutHit('callout-a')], 'c-tools')]),
        answer(input => !!input.cursors, [bucket('COLLABORATION_TOOLS', [calloutHit('stale')])], 200),
        answer(firstPage(['energy']), [bucket('COLLABORATION_TOOLS', [calloutHit('callout-energy')])]),
        answer(firstPage(['climate']), [bucket('COLLABORATION_TOOLS', [calloutHit('fresh')], 'c-tools')]),
        answer(input => !!input.cursors, [bucket('COLLABORATION_TOOLS', [calloutHit('fresh-next')])]),
      ],
      params
    );
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    inView = true;
    rerender({ ...params });
    await waitFor(() => expect(requests).toHaveLength(2));
    inView = false;
    rerender({ flowStateId: 'flow-1', terms: ['energy'] });
    await waitFor(() => expect(result.current.calloutIds).toEqual(['callout-energy']));
    rerender({ ...params });
    await waitFor(() => expect(result.current.calloutIds).toEqual(['fresh']));
    await act(async () => new Promise(resolve => setTimeout(resolve, 210)));
    expect(result.current.calloutIds).toEqual(['fresh']);
    inView = true;
    rerender({ ...params });
    await waitFor(() => expect(result.current.calloutIds).toEqual(['fresh', 'fresh-next']));
    expect(requests.filter(request => request.cursors?.COLLABORATION_TOOLS === 'c-tools')).toHaveLength(2);
  });
});

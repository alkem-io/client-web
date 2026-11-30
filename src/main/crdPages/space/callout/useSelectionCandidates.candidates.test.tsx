import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, test } from 'vitest';
import { SelectionMembersDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import type { ContributorTypeId } from '@/crd/forms/callout/types';
import { useSelectionCandidates } from './useSelectionCandidates';

const member = (id: string, actorType: string, __typename: string, displayName: string, avatarId?: string) => ({
  node: {
    __typename: 'Member',
    roles: ['member'],
    actor: {
      __typename,
      id,
      actorType,
      about: {
        __typename: 'About',
        displayName,
        avatar: avatarId
          ? [{ namespace: 'profile', name: 'avatar', value: { file_id: avatarId }, __typename: 'AboutFacet' }]
          : [],
      },
    },
  },
});

const organization = member('org-1', 'organization', 'Organization', 'Acme Org', 'avatar-1');
const user = member('user-1', 'user', 'User', 'Alice Adams');
const agent = member('vc-1', 'virtual_contributor', 'Agent', 'Helper Bot');
const nonMember = member('support-1', 'user', 'User', 'Other User');
nonMember.node.roles = ['unrelated-role'];

const page = (rows: (typeof user)[], endCursor: string, next = false) => ({
  data: { members: { edges: rows, pageInfo: { hasNextPage: next, endCursor } } },
});
const request = (after?: string) => ({
  query: SelectionMembersDocument,
  variables: { space: 'space', first: 500, after },
});

function render(contributorTypes: ContributorTypeId[], mocks: MockedResponse[]) {
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MockedProvider mocks={mocks} cache={createV2Cache()}>
        {children}
      </MockedProvider>
    );
  }
  return renderHook(() => useSelectionCandidates({ spaceId: 'space', contributorTypes }), { wrapper: Wrapper });
}

const allTypes: ContributorTypeId[] = ['organization', 'user', 'virtualContributor'];

describe('useSelectionCandidates', () => {
  test('waits for cursor continuation and shows users then organizations, excluding other roles and agents', async () => {
    const { result } = render(allTypes, [
      { request: request(), result: page([organization], 'next', true) },
      { request: request('next'), result: page([user, agent, nonMember], 'end') },
    ]);
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeUndefined();
    expect(result.current.candidates.map(candidate => candidate.id)).toEqual(['user-1', 'org-1']);
  });

  test('checks stored chips against all types regardless of their availability in the picker', async () => {
    const { result } = render(['user'], [{ request: request(), result: page([organization, user, agent], 'end') }]);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.candidates.map(candidate => candidate.id)).toEqual(['user-1']);
    expect(result.current.resolveChips(['org-1', 'vc-1', 'missing-1'])).toEqual([
      {
        kind: 'organization',
        id: 'org-1',
        displayName: 'Acme Org',
        avatarUrl: '/api/files/avatar-1',
        eligible: true,
      },
      { kind: 'virtualContributor', id: 'vc-1', displayName: 'Helper Bot', avatarUrl: undefined, eligible: true },
      { kind: 'virtualContributor', id: 'missing-1', displayName: 'missing-1', eligible: false },
    ]);
  });

  test('surfaces a refused continuation instead of accepting an incomplete roster', async () => {
    const { result } = render(allTypes, [
      { request: request(), result: page([organization], 'next', true) },
      { request: request('next'), error: new Error('continued roster refused') },
    ]);
    await waitFor(() => expect(result.current.error?.message).toContain('continued roster refused'));
    expect(result.current.loading).toBe(false);
  });

  test('restarts the roster after a save rejection and drops an actor no longer on it', async () => {
    const { result } = render(allTypes, [
      { request: request(), result: page([organization], 'next', true) },
      { request: request('next'), result: page([user], 'end') },
      { request: request(), result: page([user], 'end') },
    ]);
    await waitFor(() => expect(result.current.candidates).toHaveLength(2));
    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.candidates.map(candidate => candidate.id)).toEqual(['user-1']));
    expect(result.current.resolveChips(['org-1'])).toMatchObject([{ eligible: false }]);
    expect(result.current.error).toBeUndefined();
  });
});

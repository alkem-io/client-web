import { InMemoryCache } from '@apollo/client';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AdminUserEmailHistoryDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  AdminUserEmailHistoryQuery,
  AdminUserEmailHistoryQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import useUserEmailChangeHistory from './useUserEmailChangeHistory';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

type AuditMock = MockedResponse<AdminUserEmailHistoryQuery, AdminUserEmailHistoryQueryVariables>;
type Node = AdminUserEmailHistoryQuery['auditEntries']['edges'][number]['node'];
const userId = '01800000-0000-7000-8000-000000000001';
const variables = { userId, first: 10 };
const audit = (id: string, outcome: string, payload: unknown): Node => ({
  __typename: 'AuditEntry',
  id,
  action: 'email_change',
  createdAt: '2026-11-30T12:00:00Z',
  outcome,
  payload,
  initiator: null,
});
const page = (node: Node, after: string | null): AuditMock['result'] => ({
  data: {
    auditEntries: {
      __typename: 'AuditEntryConnection',
      edges: [{ __typename: 'AuditEntryEdge', node }],
      totalCount: 2,
      pageInfo: { __typename: 'PageInfo', hasNextPage: after !== null, endCursor: after },
    },
  },
});
const withApollo = (mocks: AuditMock[]) =>
  function Wrapper({ children }: PropsWithChildren) {
    return (
      <MockedProvider mocks={mocks} cache={new InMemoryCache()}>
        {children}
      </MockedProvider>
    );
  };

describe('native admin email history', () => {
  it('keeps masked values hidden and appends the next cursor page', async () => {
    const mocks = [
      {
        request: { query: AdminUserEmailHistoryDocument, variables },
        result: page(audit('first', 'pending', { old_email: null, new_email: null }), 'next'),
      },
      {
        request: { query: AdminUserEmailHistoryDocument, variables: { ...variables, after: 'next' } },
        result: page(
          audit('second', 'completed', {
            old_email: 'before@example.test',
            new_email: 'after@example.test',
            reason: 'fixture reason',
            approver: { name: 'Fixture Admin', role: 'Operator' },
          }),
          null
        ),
      },
    ];
    const { result } = renderHook(() => useUserEmailChangeHistory(userId), { wrapper: withApollo(mocks) });
    await waitFor(() => expect(result.current.entries).toHaveLength(1));
    expect(result.current.entries[0]).toMatchObject({
      id: 'first',
      oldEmail: undefined,
      newEmail: undefined,
      outcome: { raw: 'PENDING', labelKey: 'pages.admin.users.emailChange.outcomes.pending' },
    });
    expect(result.current.total).toBe(2);
    expect(result.current.hasMore).toBe(true);
    act(() => result.current.onLoadMore());
    await waitFor(() => expect(result.current.entries).toHaveLength(2));
    expect(result.current.entries[1]).toMatchObject({
      id: 'second',
      oldEmail: 'before@example.test',
      newEmail: 'after@example.test',
      approver: 'Fixture Admin (Operator)',
      outcome: { class: 'success' },
    });
    expect(result.current.hasMore).toBe(false);
  });

  it('retains a refusal for the dialog', async () => {
    const mocks = [{ request: { query: AdminUserEmailHistoryDocument, variables }, error: new Error('Access denied') }];
    const { result } = renderHook(() => useUserEmailChangeHistory(userId), { wrapper: withApollo(mocks) });
    await waitFor(() => expect(result.current.error).toMatchObject({ message: 'Access denied' }));
    expect(result.current.entries).toEqual([]);
  });
});

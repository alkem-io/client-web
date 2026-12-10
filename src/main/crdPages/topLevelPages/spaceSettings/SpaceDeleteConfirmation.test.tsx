import { ApolloClient, ApolloLink, ApolloProvider, gql, InMemoryCache, Observable } from '@apollo/client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { expect, test, vi } from 'vitest';
import spaceMessages from '@/crd/i18n/space/space.en.json';
import { SpaceDeleteConfirmation } from './SpaceDeleteConfirmation';

const handleError = vi.hoisted(() => vi.fn());
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => (key === 'spaceDeletion.knowledgeUsers' ? spaceMessages.spaceDeletion.knowledgeUsers : key),
  }),
}));

const permitted = { data: { deletePreflight: { __typename: 'DeletePreflight', allowed: true, blockers: [] } } };
const blocked = {
  data: {
    deletePreflight: {
      __typename: 'DeletePreflight',
      allowed: false,
      blockers: [{ __typename: 'DeleteBlocker', kind: 'CHILD_SPACES', resourceKind: 'space', count: 2, samples: [] }],
    },
  },
};
const success = { data: { deleteSpace: { __typename: 'DeleteResult', deletedId: 'space-1' } } };
const conflict = { errors: [{ message: 'conflict', extensions: { code: 'CONFLICT' } }] };

function renderDialog(
  replies: Array<typeof permitted | typeof blocked | typeof success | typeof conflict>,
  refetchQueries?: ComponentProps<typeof SpaceDeleteConfirmation>['refetchQueries']
) {
  const operations: Array<{ name: string; id: string }> = [];
  const onClose = vi.fn();
  const onDeleted = vi.fn();
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          operations.push({ name: operation.operationName, id: operation.variables.id });
          const reply = replies.shift();
          if (reply) observer.next(reply);
          observer.complete();
        })
    ),
  });
  const user = userEvent.setup();
  render(
    <ApolloProvider client={client}>
      <SpaceDeleteConfirmation
        spaceId="space-1"
        title="Delete this space?"
        description="This retires its contents."
        confirmLabel="Delete space"
        refetchQueries={refetchQueries}
        onClose={onClose}
        onDeleted={onDeleted}
      />
    </ApolloProvider>
  );
  return { operations, onClose, onDeleted, user };
}

test('shows retained contributor data before confirming one native delete', async () => {
  const { operations, onClose, onDeleted, user } = renderDialog([
    {
      data: {
        deletePreflight: {
          ...permitted.data.deletePreflight,
          blockers: [
            {
              __typename: 'DeleteBlocker',
              kind: 'KNOWLEDGE_USERS',
              resourceKind: 'virtual_contributor',
              count: 2,
              samples: [],
            },
          ],
        },
      },
    },
    success,
  ]);
  const confirm = screen.getByRole('button', { name: 'Delete space' });
  await waitFor(() => expect(confirm).toBeEnabled());
  expect(screen.getByText('Virtual contributors who will be deactivated with their data retained (2)')).toBeVisible();
  expect(operations).toEqual([{ name: 'SpaceDeletePreflight', id: 'space-1' }]);
  await user.click(confirm);
  await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
  expect(onClose).toHaveBeenCalledOnce();
  expect(operations.at(-1)).toEqual({ name: 'V2DeleteHostedSpace', id: 'space-1' });
  expect(operations).toHaveLength(2);
});

test('refreshes a stale preview after refusal and keeps the new blockers visible', async () => {
  handleError.mockClear();
  const { operations, onClose, onDeleted, user } = renderDialog([permitted, conflict, blocked]);
  const confirm = screen.getByRole('button', { name: 'Delete space' });
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  expect(await screen.findByText('spaceDeletion.children (2)')).toBeVisible();
  expect(operations.map(({ name }) => name)).toEqual([
    'SpaceDeletePreflight',
    'V2DeleteHostedSpace',
    'SpaceDeletePreflight',
  ]);
  expect(confirm).toBeDisabled();
  expect(onClose).not.toHaveBeenCalled();
  expect(onDeleted).not.toHaveBeenCalled();
  expect(handleError).toHaveBeenCalledOnce();
});

test('completes an acknowledged delete when the following list refetch fails', async () => {
  handleError.mockClear();
  const list = gql`
    query DeletionList {
      viewer {
        id
      }
    }
  `;
  const { operations, onClose, onDeleted, user } = renderDialog([permitted, success, conflict], [{ query: list }]);
  const confirm = screen.getByRole('button', { name: 'Delete space' });
  await waitFor(() => expect(confirm).toBeEnabled());
  await user.click(confirm);
  await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
  expect(onClose).toHaveBeenCalledOnce();
  expect(operations.map(({ name }) => name)).toEqual(['SpaceDeletePreflight', 'V2DeleteHostedSpace', 'DeletionList']);
  // The list query reports its own failure through the global link; the dialog adds no second message.
  expect(handleError).not.toHaveBeenCalled();
});

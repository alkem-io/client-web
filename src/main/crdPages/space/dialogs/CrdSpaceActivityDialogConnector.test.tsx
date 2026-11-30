import { ApolloClient, ApolloLink, ApolloProvider, Observable, type Operation } from '@apollo/client';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { NativeConfigurationDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import { foundationTestData } from '@/core/foundation/foundationTestData';
import type { ActivityItemData } from '@/crd/components/dashboard/ActivityFeed';
import { CrdSpaceActivityDialogConnector } from './CrdSpaceActivityDialogConnector';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/crd/components/dashboard/ActivityDialog', () => ({
  ActivityDialog: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? children : null),
}));
vi.mock('@/crd/components/dashboard/ActivityFeed', () => ({
  ActivityFeed: ({
    items,
    hasMore,
    onLoadMore,
  }: {
    items: ActivityItemData[];
    hasMore?: boolean;
    onLoadMore?: () => void;
  }) => (
    <>
      <output aria-label="feed">{items.length}</output>
      {hasMore && (
        <button type="button" onClick={onLoadMore}>
          Load next
        </button>
      )}
    </>
  ),
}));

function setup() {
  const sent: Operation[] = [];
  const cache = createV2Cache();
  cache.writeQuery({
    query: NativeConfigurationDocument,
    data: {
      config: {
        ...foundationTestData().config,
        activityKinds: [
          { __typename: 'ActivityKindInfo', type: 'callout-published' },
          { __typename: 'ActivityKindInfo', type: 'whiteboard-content-modified' },
        ],
      },
    },
  });
  const client = new ApolloClient({
    cache,
    link: new ApolloLink(operation => {
      sent.push(operation);
      const continuation = Boolean(operation.variables.after);
      return new Observable(observer => {
        observer.next({
          data: {
            spaceActivity: {
              __typename: 'ActivityConnection',
              edges: continuation
                ? [
                    {
                      __typename: 'ActivityEdge',
                      cursor: 'later',
                      node: {
                        __typename: 'Activity',
                        id: 'event',
                        type: 'callout-published',
                        createdAt: '2026-11-27T12:00:00Z',
                        actor: null,
                        space: null,
                        subject: null,
                      },
                    },
                  ]
                : [],
              pageInfo: {
                __typename: 'PageInfo',
                hasNextPage: !continuation,
                endCursor: continuation ? 'later' : 'opaque',
              },
            },
          },
        });
        observer.complete();
      });
    }),
  });
  const view = (open: boolean) => (
    <ApolloProvider client={client}>
      <CrdSpaceActivityDialogConnector open={open} onOpenChange={vi.fn()} spaceId="space" />
    </ApolloProvider>
  );
  const { rerender } = render(view(false));
  return { sent, setOpen: (open: boolean) => rerender(view(open)) };
}

describe('CrdSpaceActivityDialogConnector (021 T016, D7)', () => {
  test('reads the model activity on open, filters configured types, and follows a masked page', async () => {
    const { sent, setOpen } = setup();
    expect(sent).toEqual([]);
    setOpen(true);

    const more = await screen.findByRole('button', { name: 'Load next' });
    expect(sent.map(operation => [operation.operationName, operation.variables])).toEqual([
      ['SpaceRecentActivity', { space: 'space', types: ['callout-published'] }],
    ]);
    expect(screen.getByLabelText('feed')).toHaveTextContent('0');

    fireEvent.click(more);

    await waitFor(() => expect(screen.getByLabelText('feed')).toHaveTextContent('1'));
    expect(sent[1]?.variables).toEqual({ space: 'space', types: ['callout-published'], after: 'opaque' });
    expect(screen.queryByRole('button', { name: 'Load next' })).toBeNull();
  });
});

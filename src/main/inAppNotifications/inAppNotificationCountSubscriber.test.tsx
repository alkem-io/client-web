import { ApolloClient, ApolloLink, ApolloProvider, InMemoryCache, Observable, type Observer } from '@apollo/client';
import { act, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { InAppNotificationCountSubscriber } from './inAppNotificationCountSubscriber';

const state = vi.hoisted(() => ({ subscriptions: true, refresh: vi.fn(), playSound: vi.fn() }));
vi.mock('@/main/inAppNotifications/native/NativeInboxProvider', () => ({
  useNativeInbox: () => ({ unread: 0, open: () => undefined, refresh: state.refresh }),
}));
vi.mock('@/domain/platform/config/useConfig', () => ({
  useConfig: () => ({ isFeatureEnabled: (name: string) => name === 'SUBSCRIPTIONS' && state.subscriptions }),
}));
vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ userModel: { settings: { notification: { sound: { inAppNotification: true } } } } }),
}));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/core/sound/soundPlayer', () => ({ playSound: state.playSound }));

const mount = () => {
  const operations: string[] = [];
  let push: Observer<{ data: { notificationsUnreadCount: number } }> | undefined;
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          operations.push(operation.operationName);
          push = observer;
        })
    ),
  });
  const mounted = render(
    <ApolloProvider client={client}>
      <InAppNotificationCountSubscriber />
    </ApolloProvider>
  );
  const send = (count: number) => act(() => push?.next?.({ data: { notificationsUnreadCount: count } }));
  const unmount = () => {
    mounted.unmount();
    client.stop();
  };
  return { operations, send, unmount };
};

it('refreshes the native inbox on every pushed count and sounds on a strict increase only', async () => {
  state.subscriptions = true;
  const { operations, send, unmount } = mount();
  try {
    await vi.waitFor(() => expect(operations).toEqual(['NotificationsUnreadCount']));
    await send(3);
    await send(4);
    await send(4);
    expect(state.refresh).toHaveBeenCalledTimes(3);
    expect(state.playSound).toHaveBeenCalledExactlyOnceWith('notification');
  } finally {
    unmount();
  }
});

it('does not subscribe while the platform Subscriptions flag is off', async () => {
  state.subscriptions = false;
  const { operations, unmount } = mount();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(operations).toEqual([]);
  unmount();
});

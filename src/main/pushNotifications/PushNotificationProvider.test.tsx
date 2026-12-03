import { render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ isAuthenticated: true, secondFactorRequired: false }));
const usePushNotifications = vi.hoisted(() => vi.fn());
const useV2SubscribePushMutation = vi.hoisted(() => vi.fn((_options?: unknown) => [vi.fn()]));
const useV2PushSubscriptionsLazyQuery = vi.hoisted(() =>
  vi.fn((_options?: unknown) => [vi.fn().mockResolvedValue({})])
);

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ isAuthenticated: auth.isAuthenticated }),
}));
vi.mock('@/core/auth/authentication/hooks/useAuthenticationContext', () => ({
  useAuthenticationContext: () => ({ secondFactorRequired: auth.secondFactorRequired }),
}));
vi.mock('@/main/pushNotifications/usePushNotifications', () => ({ usePushNotifications }));
vi.mock('@/main/pushNotifications/useNativePushRegistration', () => ({ useNativePushRegistration: vi.fn() }));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
// Native push registrations (NativePush.v2.graphql); the legacy push operations are never used.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2PushSubscriptionsLazyQuery,
  useV2SubscribePushMutation,
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useMyPushSubscriptionsLazyQuery: () => {
    throw new Error('Unserved query');
  },
  useSubscribeToPushNotificationsMutation: () => {
    throw new Error('Unserved mutation');
  },
}));

import { PushNotificationProvider, usePushNotificationContext } from './PushNotificationProvider';

describe('PushNotificationProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePushNotifications.mockReturnValue({ isSupported: false });
    auth.isAuthenticated = true;
    auth.secondFactorRequired = false;
  });

  it('reads the push state for a signed-in session', () => {
    render(<PushNotificationProvider />);

    expect(usePushNotifications).toHaveBeenCalled();
  });

  it('re-registers the subscription unasked through the native operations, reading the server list fresh', () => {
    render(<PushNotificationProvider />);

    expect(useV2SubscribePushMutation).toHaveBeenCalled();
    expect(useV2PushSubscriptionsLazyQuery).toHaveBeenCalledWith({ fetchPolicy: 'network-only' });
  });

  it('keeps its children mounted when the session resolves and hands them the session push state (spec 027 T034)', () => {
    auth.isAuthenticated = false;
    usePushNotifications.mockReturnValue({ isSupported: false, isSubscribed: true });
    const mounted = vi.fn();
    function Child() {
      useEffect(() => {
        mounted();
      }, []);
      return <output data-testid="subscribed">{String(usePushNotificationContext().isSubscribed)}</output>;
    }
    const view = render(
      <PushNotificationProvider>
        <Child />
      </PushNotificationProvider>
    );
    expect(screen.getByTestId('subscribed')).toHaveTextContent('false');

    auth.isAuthenticated = true;
    view.rerender(
      <PushNotificationProvider>
        <Child />
      </PushNotificationProvider>
    );

    expect(mounted).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('subscribed')).toHaveTextContent('true');
  });

  it('asks the server nothing for a session refused for a missing second factor', () => {
    auth.secondFactorRequired = true;

    render(<PushNotificationProvider />);

    expect(usePushNotifications).not.toHaveBeenCalled();
  });
});

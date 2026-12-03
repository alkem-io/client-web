import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * SC-004 / P4 — in app mode the page raises **no** web-push subscription, so a
 * single server-side event cannot arrive twice (once natively, once through the
 * service worker).
 *
 * The Push API is deliberately mounted as **present** on the mocked window.
 * Asserting "a WebView has no Push API" would be vacuous (unverified assumption
 * A-2) and is also false in practice — sandbox web push is configured and live.
 * The only thing standing between this window and a browser subscription is the
 * `!isAppMode()` term in `usePushNotifications`; delete it and case 2 goes red.
 */

const isAppMode = vi.hoisted(() => vi.fn<() => boolean>());
const subscribeMutation = vi.hoisted(() => vi.fn());
const enableMutation = vi.hoisted(() => vi.fn());
const unsubscribeMutation = vi.hoisted(() => vi.fn());

vi.mock('@/core/appMode/isAppMode', () => ({ isAppMode }));

// The native registrations and the VAPID key (NativePush.v2.graphql); the legacy push operations are never used. A
// real key (Config.vapidPublicKey): the hook feeds it through `urlBase64ToUint8Array`, so a bogus one would throw before
// `pushManager.subscribe` and make case 2 pass for the wrong reason.
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VapidPublicKeyQuery: () => ({
    data: { config: { __typename: 'Config', vapidPublicKey: 'QUJDREVG' } },
    loading: false,
  }),
  useV2SubscribePushMutation: () => [subscribeMutation],
  useV2EnablePushMutation: () => [enableMutation],
  useV2UnsubscribePushMutation: () => [unsubscribeMutation],
}));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useVapidPublicKeyQuery: () => {
    throw new Error('Unserved query');
  },
}));

import { usePushNotifications } from './usePushNotifications';

const pushManagerSubscribe = vi.fn();

describe('usePushNotifications — app mode (SC-004)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    subscribeMutation.mockResolvedValue({ data: { subscribePush: { id: 'sub-1', status: 'active' } } });
    enableMutation.mockResolvedValue({ data: { enablePush: true } });
    unsubscribeMutation.mockResolvedValue({ data: { unsubscribePush: true } });
    localStorage.clear();
    pushManagerSubscribe.mockResolvedValue({
      toJSON: () => ({ endpoint: 'https://push.example/endpoint', keys: { p256dh: 'p', auth: 'a' } }),
      unsubscribe: vi.fn(),
    });

    // The full browser push capability set, present.
    Object.defineProperty(window, 'PushManager', { value: class {}, configurable: true });
    Object.defineProperty(window, 'Notification', {
      value: { permission: 'granted', requestPermission: vi.fn().mockResolvedValue('granted') },
      configurable: true,
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {
        ready: Promise.resolve({
          pushManager: { subscribe: pushManagerSubscribe, getSubscription: vi.fn().mockResolvedValue(null) },
        }),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
      configurable: true,
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'PushManager');
    Reflect.deleteProperty(window, 'Notification');
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('reports push as unsupported even though the browser Push API is fully present', () => {
    isAppMode.mockReturnValue(true);

    const { result } = renderHook(() => usePushNotifications());

    expect(result.current.isSupported).toBe(false);
  });

  it('subscribe() raises neither a browser subscription nor the server mutation', async () => {
    isAppMode.mockReturnValue(true);

    const { result } = renderHook(() => usePushNotifications());
    await act(async () => {
      await result.current.subscribe();
    });

    expect(pushManagerSubscribe).not.toHaveBeenCalled();
    expect(subscribeMutation).not.toHaveBeenCalled();
  });

  it('still reports push as supported on the same window outside app mode (the mirror case)', () => {
    isAppMode.mockReturnValue(false);

    const { result } = renderHook(() => usePushNotifications());

    expect(result.current.isSupported).toBe(true);
  });

  it('subscribe registers this browser natively as webpush with its keys and keeps the returned id', async () => {
    isAppMode.mockReturnValue(false);
    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await result.current.subscribe();
    });

    expect(subscribeMutation).toHaveBeenCalledExactlyOnceWith({
      variables: {
        transport: 'webpush',
        endpoint: 'https://push.example/endpoint',
        keys: { p256dh: 'p', auth: 'a' },
        userAgent: navigator.userAgent,
      },
    });
    expect(enableMutation).not.toHaveBeenCalled();
    expect(result.current.currentSubscriptionId).toBe('sub-1');
    expect(result.current.isSubscribed).toBe(true);
  });

  it('turning push back on re-enables a registration the user had disabled (the upsert keeps it disabled)', async () => {
    isAppMode.mockReturnValue(false);
    subscribeMutation.mockResolvedValueOnce({ data: { subscribePush: { id: 'sub-1', status: 'disabled' } } });
    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await result.current.subscribe();
    });

    expect(enableMutation).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'sub-1' } });
  });

  it('unsubscribe disables this browser registration by id', async () => {
    isAppMode.mockReturnValue(false);
    localStorage.setItem('alkemio_push_subscription_id', 'sub-1');
    const { result } = renderHook(() => usePushNotifications());

    await act(async () => {
      await result.current.unsubscribe();
    });

    expect(unsubscribeMutation).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'sub-1' } });
    expect(result.current.isSubscribed).toBe(false);
  });
});

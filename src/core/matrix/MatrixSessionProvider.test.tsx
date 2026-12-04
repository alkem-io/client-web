import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Navigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { V2FoundationQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { foundationTestData, memberFoundationTestData } from '@/core/foundation/foundationTestData';
import { NativeFoundationContext } from '@/core/foundation/NativeFoundationProvider';
import { MatrixSession } from './MatrixSessionProvider';
import { establishSession } from './sessionController';

vi.mock('./sessionController', async importOriginal => ({
  ...(await importOriginal<typeof import('./sessionController')>()),
  establishSession: vi.fn(),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const endpoint = '/';
const bootstrap = vi.mocked(establishSession);
const viewer = memberFoundationTestData().viewer;
const matrix = {
  userId: `@${viewer.id}:platform.example.test`,
  sessionBaseUrl: endpoint,
  expiresAt: '2099-01-01T00:00:00Z',
};

const mount = (
  data: V2FoundationQuery,
  pathname = '/spaces',
  refetch = vi.fn().mockResolvedValue(undefined),
  to?: string
) => (
  <MemoryRouter initialEntries={[pathname]}>
    <NativeFoundationContext value={{ data, loading: false, error: undefined, refetch }}>
      {to && <Navigate to={to} />}
      <MatrixSession sessionBaseUrl={endpoint} />
    </NativeFoundationContext>
  </MemoryRouter>
);

afterEach(() => {
  bootstrap.mockReset();
  vi.useRealTimers();
});

it('starts a platform-session client only for the admitted viewer and aborts its lifetime when signed out', async () => {
  bootstrap.mockImplementation(async (_, __, signal) => {
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
  });
  const signedOut = foundationTestData();
  const { rerender } = render(mount(signedOut));
  expect(bootstrap).not.toHaveBeenCalled();
  rerender(mount({ viewer: { ...viewer, matrix } }));
  await waitFor(() => expect(bootstrap).toHaveBeenCalledTimes(1));

  const [base, access, signal] = bootstrap.mock.calls[0];
  expect(base).toBe(endpoint);
  expect(access).toEqual({ userId: matrix.userId, sessionBaseUrl: endpoint });
  expect(signal.aborted).toBe(false);
  rerender(mount(signedOut));
  expect(signal.aborted).toBe(true);
});

it('keeps the running session when the platform session is renewed and its expiry moves', async () => {
  bootstrap.mockImplementation(async (_, __, signal) => {
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
  });
  const { rerender } = render(mount({ viewer: { ...viewer, matrix } }));
  await waitFor(() => expect(bootstrap).toHaveBeenCalledTimes(1));
  rerender(mount({ viewer: { ...viewer, matrix: { ...matrix, expiresAt: '2099-01-08T00:00:00Z' } } }));
  expect(bootstrap).toHaveBeenCalledTimes(1);
  expect(bootstrap.mock.calls[0][2].aborted).toBe(false);
});

it('does not start a session again when the authenticated browser is already on the logout route', () => {
  render(mount({ viewer: { ...viewer, matrix } }, '/logout'));
  expect(bootstrap).not.toHaveBeenCalled();
});

it('aborts the session on pagehide and restarts it only on a history-cache restore', () => {
  bootstrap.mockImplementation(async (_, __, signal) => {
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
  });
  const { unmount } = render(mount({ viewer: { ...viewer, matrix } }));
  expect(bootstrap).toHaveBeenCalledOnce();
  const first = bootstrap.mock.calls[0][2];
  expect(first.aborted).toBe(false);

  act(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  expect(first.aborted).toBe(true);
  act(() => window.dispatchEvent(new PageTransitionEvent('pageshow')));
  expect(bootstrap).toHaveBeenCalledOnce();

  const restore = () => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  act(restore);
  act(restore);
  expect(bootstrap).toHaveBeenCalledTimes(2);
  const second = bootstrap.mock.calls[1][2];
  expect(second.aborted).toBe(false);

  unmount();
  expect(second.aborted).toBe(true);
  act(restore);
  expect(bootstrap).toHaveBeenCalledTimes(2);
});

describe('restarting an ended or failed session', () => {
  const admitted = { viewer: { ...viewer, matrix } };
  const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  // 0.5 makes the spread factor exactly 1, so the delays below are the nominal ones.
  beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.5));
  afterEach(() => void vi.restoreAllMocks());

  it('restarts with a doubling back-off capped at 60 s, stops after six attempts and resumes on a wake signal', async () => {
    vi.useFakeTimers();
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    render(mount(admitted));
    await advance(0);
    expect(bootstrap).toHaveBeenCalledTimes(1);

    for (const [index, delay] of [2000, 4000, 8000, 16_000, 32_000, 60_000].entries()) {
      await advance(delay - 1);
      expect(bootstrap).toHaveBeenCalledTimes(index + 1);
      // The alert marks restarts that ran out, not a restart that is on its way.
      expect(screen.queryByRole('alert')).toBeNull();
      await advance(1);
      expect(bootstrap).toHaveBeenCalledTimes(index + 2);
    }
    await advance(600_000);
    expect(bootstrap).toHaveBeenCalledTimes(7);
    expect(screen.getByRole('alert')).toBeTruthy();

    await act(async () => void window.dispatchEvent(new Event('online')));
    expect(bootstrap).toHaveBeenCalledTimes(8);
    await advance(2000);
    expect(bootstrap).toHaveBeenCalledTimes(9);
  });

  it('starts the back-off over once a session lasted a minute, and not after a shorter one', async () => {
    vi.useFakeTimers();
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    render(mount(admitted));
    await advance(2000);
    // The third session ends after 59 s: the back-off carries on at 8 s.
    bootstrap.mockImplementationOnce(() => new Promise<void>(resolve => setTimeout(resolve, 59_000)));
    await advance(4000 + 59_000);
    expect(bootstrap).toHaveBeenCalledTimes(3);
    await advance(7999);
    expect(bootstrap).toHaveBeenCalledTimes(3);
    // The fourth lasts 60 s: the next restart comes after 2 s again.
    bootstrap.mockImplementationOnce(() => new Promise<void>(resolve => setTimeout(resolve, 60_000)));
    await advance(1 + 60_000);
    expect(bootstrap).toHaveBeenCalledTimes(4);
    await advance(2000);
    expect(bootstrap).toHaveBeenCalledTimes(5);
  });

  it('refetches the foundation when the session ends, and restarts it', async () => {
    vi.useFakeTimers();
    const refetch = vi.fn().mockRejectedValue(new Error('offline'));
    bootstrap.mockResolvedValueOnce(undefined).mockImplementation(async (_, __, signal) => {
      await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }));
    });
    render(mount(admitted, '/spaces', refetch));
    await advance(0);
    expect(refetch).toHaveBeenCalledOnce();
    await advance(2000);
    expect(bootstrap).toHaveBeenCalledTimes(2);
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('asks the foundation when the chat server refuses the platform session, and not for any other failed start', async () => {
    vi.useFakeTimers();
    const refetch = vi.fn().mockRejectedValue(new Error('offline'));
    bootstrap.mockRejectedValueOnce(Object.assign(new Error('unknown token'), { errcode: 'M_UNKNOWN_TOKEN' }));
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    render(mount(admitted, '/spaces', refetch));
    await advance(0);
    expect(refetch).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).toBeNull();
    await advance(2000);
    expect(bootstrap).toHaveBeenCalledTimes(2);
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('does not start the back-off over for a start that failed slowly', async () => {
    vi.useFakeTimers();
    bootstrap.mockImplementation(
      () => new Promise<void>((_resolve, reject) => setTimeout(() => reject(new Error('gateway hung')), 61_000))
    );
    render(mount(admitted));
    await advance(61_000 + 2000);
    expect(bootstrap).toHaveBeenCalledTimes(2);
    // The second failure waits 4 s, not 2 s again.
    await advance(61_000 + 3999);
    expect(bootstrap).toHaveBeenCalledTimes(2);
    await advance(1);
    expect(bootstrap).toHaveBeenCalledTimes(3);
  });

  it('spreads the restart delay between half and one and a half times the nominal wait', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    render(mount(admitted));
    await advance(999);
    expect(bootstrap).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(bootstrap).toHaveBeenCalledTimes(2);
  });

  it('gives a page restored from the history cache a fresh round of restarts', async () => {
    vi.useFakeTimers();
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    render(mount(admitted));
    await advance(600_000);
    expect(bootstrap).toHaveBeenCalledTimes(7);
    act(() => void window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    act(() => void window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await advance(0);
    expect(bootstrap).toHaveBeenCalledTimes(8);
    await advance(2000);
    expect(bootstrap).toHaveBeenCalledTimes(9);
  });

  it.each(['pagehide', 'the logout route'])('never restarts after %s', async leave => {
    vi.useFakeTimers();
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    const { rerender } = render(mount(admitted));
    await advance(0);
    if (leave === 'pagehide') act(() => void window.dispatchEvent(new PageTransitionEvent('pagehide')));
    else rerender(mount(admitted, '/spaces', vi.fn(), '/logout'));
    await advance(600_000);
    await act(async () => void window.dispatchEvent(new Event('online')));
    expect(bootstrap).toHaveBeenCalledTimes(1);
  });

  it('never restarts once the viewer is signed out', async () => {
    vi.useFakeTimers();
    bootstrap.mockRejectedValue(new Error('gateway unavailable'));
    const { rerender } = render(mount(admitted));
    await advance(0);
    rerender(mount(foundationTestData()));
    await advance(600_000);
    expect(bootstrap).toHaveBeenCalledTimes(1);
  });
});

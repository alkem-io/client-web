import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerActiveSession, stopActiveSession } from './activeSession';
import { runMatrixLogoutCleanup } from './logoutCleanup';

describe('logoutCleanup', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    stopActiveSession();
  });

  it("stops this tab's session on sign-out", async () => {
    const stop = vi.fn();
    registerActiveSession(stop);

    await runMatrixLogoutCleanup();

    expect(stop).toHaveBeenCalledTimes(1);
  });

  it('asks no homeserver anything: the native session holds no Matrix credential to log out', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await runMatrixLogoutCleanup();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

import { afterEach, expect, it, vi } from 'vitest';
import { establishSession } from './sessionController';

const { quietSdkLogging, createClient } = vi.hoisted(() => ({
  quietSdkLogging: vi.fn(),
  createClient: vi.fn(),
}));
vi.mock('matrix-js-sdk', () => ({ ClientEvent: {}, HttpApiEvent: {}, SyncState: {}, createClient }));
vi.mock('./sdkLogging', () => ({ quietSdkLogging }));

afterEach(() => {
  window.dispatchEvent(new Event('pagehide'));
  vi.unstubAllGlobals();
});

it('quiets SDK diagnostics before a session can issue its identity request', async () => {
  const expected = new Error('identity service unavailable');
  quietSdkLogging.mockResolvedValueOnce(undefined);
  createClient.mockReturnValueOnce({ whoami: vi.fn().mockRejectedValueOnce(expected) });
  vi.stubGlobal('navigator', {
    locks: {
      request: (_key: string, _options: object, use: (lock: object) => Promise<void>) => use({}),
    },
  });
  const running = establishSession(
    '/',
    {
      userId: '@actor:platform.example.test',
      sessionBaseUrl: '/',
    },
    new AbortController().signal
  );
  await expect(running).rejects.toBe(expected);
  expect(quietSdkLogging).toHaveBeenCalledBefore(createClient);
});

import { EventEmitter } from 'node:events';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => ({ client: null as unknown, establishing: false }));

vi.mock('@/core/matrix/activeClient', () => ({
  useMatrixClient: () => harness.client,
  useMatrixSessionEstablishing: () => harness.establishing,
}));

import { useMatrixCatchingUp } from './useMatrixCatchingUp';

class FakeClient extends EventEmitter {
  constructor(private syncState: string | null) {
    super();
  }
  getSyncState = () => this.syncState;
  sync(state: string) {
    this.syncState = state;
    act(() => {
      this.emit('sync', state);
    });
  }
}

describe('useMatrixCatchingUp', () => {
  afterEach(() => {
    harness.client = null;
    harness.establishing = false;
  });

  it('is false without a Matrix client', () => {
    const { result } = renderHook(() => useMatrixCatchingUp());
    expect(result.current).toBe(false);
  });

  it('is true while the session is being established, before there is a client', () => {
    harness.establishing = true;
    const { result } = renderHook(() => useMatrixCatchingUp());
    expect(result.current).toBe(true);
  });

  it('is true before the first sync and false once prepared', () => {
    const client = new FakeClient(null);
    harness.client = client;
    const { result } = renderHook(() => useMatrixCatchingUp());
    expect(result.current).toBe(true);

    client.sync('PREPARED');
    expect(result.current).toBe(false);
  });

  it.each(['CATCHUP', 'RECONNECTING'])('is true while the sync state is %s, until it syncs', state => {
    const client = new FakeClient('SYNCING');
    harness.client = client;
    const { result } = renderHook(() => useMatrixCatchingUp());
    expect(result.current).toBe(false);

    client.sync(state);
    expect(result.current).toBe(true);

    client.sync('SYNCING');
    expect(result.current).toBe(false);
  });

  it('is false during an outage, which has no bound', () => {
    const client = new FakeClient('SYNCING');
    harness.client = client;
    const { result } = renderHook(() => useMatrixCatchingUp());

    client.sync('ERROR');
    expect(result.current).toBe(false);
  });
});

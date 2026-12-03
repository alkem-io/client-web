import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const parseUrlMock = vi.fn();
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeHubResourceUrlLazyQuery: () => [parseUrlMock],
}));

import useResolveHubResourceUrl from './useResolveHubResourceUrl';

const resource = (id: string, entityType: string, depth?: number) => ({
  data: { resolve: { state: 'OK', remainder: [], node: { id, entityType, depth } } },
});

const spaceResponse = resource('space-xyz', 'space', 0);
const packResponse = resource('pack-xyz', 'innovation_pack');
const virtualContributorResponse = resource('vc-xyz', 'virtual_contributor');

describe('useResolveHubResourceUrl', () => {
  beforeEach(() => {
    parseUrlMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test('returns ok with the space id on a fully-valid resolved L0 Space', async () => {
    parseUrlMock.mockResolvedValue(spaceResponse);

    const { result } = renderHook(() => useResolveHubResourceUrl());
    const outcome = await result.current.resolve('https://alkem.io/welcome-space', 'space');

    expect(outcome).toEqual({ kind: 'ok', id: 'space-xyz' });
  });

  test('returns ok with the pack id on a resolved Innovation Pack URL', async () => {
    parseUrlMock.mockResolvedValue(packResponse);

    const { result } = renderHook(() => useResolveHubResourceUrl());
    const outcome = await result.current.resolve('https://alkem.io/innovation-packs/some-pack', 'pack');

    expect(outcome).toEqual({ kind: 'ok', id: 'pack-xyz' });
  });

  test('returns ok with the VC id on a resolved Virtual Contributor URL', async () => {
    parseUrlMock.mockResolvedValue(virtualContributorResponse);

    const { result } = renderHook(() => useResolveHubResourceUrl());
    const outcome = await result.current.resolve('https://alkem.io/vc/some-vc', 'virtualContributor');

    expect(outcome).toEqual({ kind: 'ok', id: 'vc-xyz' });
  });

  test('trims the URL before passing to the resolver', async () => {
    parseUrlMock.mockResolvedValue(spaceResponse);

    const { result } = renderHook(() => useResolveHubResourceUrl());
    await result.current.resolve('   https://alkem.io/welcome-space   ', 'space');

    expect(parseUrlMock).toHaveBeenCalledWith({
      variables: { url: 'https://alkem.io/welcome-space' },
    });
  });

  test('returns invalid when Apollo returns an error', async () => {
    parseUrlMock.mockResolvedValue({ data: undefined, error: new Error('network') });

    const { result } = renderHook(() => useResolveHubResourceUrl());
    const outcome = await result.current.resolve('https://alkem.io/foo', 'space');

    expect(outcome).toEqual({ kind: 'invalid' });
  });

  test('returns invalid when the lazy query throws', async () => {
    parseUrlMock.mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useResolveHubResourceUrl());
    const outcome = await result.current.resolve('https://alkem.io/foo', 'pack');

    expect(outcome).toEqual({ kind: 'invalid' });
  });

  test('returns invalid on state=NotFound', async () => {
    parseUrlMock.mockResolvedValue({ data: { resolve: { state: 'NOT_FOUND', remainder: [], node: null } } });

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/missing', 'space')).toEqual({ kind: 'invalid' });
  });

  test('returns invalid on state=Forbidden', async () => {
    parseUrlMock.mockResolvedValue({ data: { resolve: { ...spaceResponse.data.resolve, state: 'FORBIDDEN' } } });

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/private-space', 'space')).toEqual({ kind: 'invalid' });
  });

  test('returns invalid when the URL resolves to a different resource type (wrong-type URL)', async () => {
    parseUrlMock.mockResolvedValue(packResponse);

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/innovation-packs/some-pack', 'space')).toEqual({
      kind: 'invalid',
    });
    expect(await result.current.resolve('https://alkem.io/innovation-packs/some-pack', 'virtualContributor')).toEqual({
      kind: 'invalid',
    });
  });

  test('returns invalid when a space URL is pasted into the pack form', async () => {
    parseUrlMock.mockResolvedValue(spaceResponse);

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/welcome-space', 'pack')).toEqual({ kind: 'invalid' });
  });

  test('returns invalid when space.level is not 0 (subspace)', async () => {
    parseUrlMock.mockResolvedValue(resource('subspace-1', 'space', 1));

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/parent/child', 'space')).toEqual({ kind: 'invalid' });
  });

  test('returns invalid when the resolved entity id is missing', async () => {
    parseUrlMock.mockResolvedValue(resource('', 'innovation_pack'));

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/innovation-packs/foo', 'pack')).toEqual({
      kind: 'invalid',
    });
  });

  test('returns invalid when only a route prefix matches', async () => {
    parseUrlMock.mockResolvedValue({
      data: { resolve: { ...spaceResponse.data.resolve, remainder: ['no-such-child'] } },
    });
    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/welcome-space/no-such-child', 'space')).toEqual({
      kind: 'invalid',
    });
  });

  test('returns invalid when data is undefined', async () => {
    parseUrlMock.mockResolvedValue({ data: undefined });

    const { result } = renderHook(() => useResolveHubResourceUrl());
    expect(await result.current.resolve('https://alkem.io/foo', 'virtualContributor')).toEqual({ kind: 'invalid' });
  });
});

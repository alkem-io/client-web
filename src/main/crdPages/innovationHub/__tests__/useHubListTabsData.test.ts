import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';

const { hookOptions, updateInnovationHub, toastError } = vi.hoisted(() => ({
  hookOptions: [] as unknown[],
  updateInnovationHub: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: toastError } }));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useNativeHubSetCuratedMutation: (options: unknown) => {
    hookOptions.push(options);
    return [updateInnovationHub, { loading: false }];
  },
}));

import { useHubPacksTabData } from '../hooks/useHubPacksTabData';
import { useHubSpacesTabData } from '../hooks/useHubSpacesTabData';
import { useHubVirtualContributorsTabData } from '../hooks/useHubVirtualContributorsTabData';

const hub = {
  id: 'hub-1',
  curated: [],
} as unknown as NativeHubDetailsFragment;

describe('Innovation Hub Spaces / Virtual Contributors / Packs tabs', () => {
  beforeEach(() => {
    hookOptions.length = 0;
    vi.clearAllMocks();
  });

  it.each([
    ['Spaces', useHubSpacesTabData],
    ['Virtual Contributors', useHubVirtualContributorsTabData],
    ['Packs', useHubPacksTabData],
  ])(
    "the %s tab leaves a failed update to the global error handler, so the server's reason is the one message",
    async (_tab, useTabData) => {
      updateInnovationHub.mockRejectedValueOnce(
        new ApolloError({ graphQLErrors: [{ message: 'Refused', extensions: { code: 'OPERATION_NOT_ALLOWED' } }] })
      );
      const { result } = renderHook(() => useTabData(hub, () => Promise.resolve()));

      await act(async () => {
        await result.current.add('item-1');
      });

      expect(hookOptions[hookOptions.length - 1]).toBeUndefined();
      expect(toastError).not.toHaveBeenCalled();
    }
  );
  it('updates the visible group in order and retains the other groups', async () => {
    const item = (id: string, type: string, sortOrder: number) => ({
      role: 'item',
      sortOrder,
      node: { __typename: type, id, about: {} },
    });
    const mixed = {
      ...hub,
      curated: [
        item('pack-a', 'InnovationPack', 0),
        item('space-a', 'Space', 1),
        item('pack-b', 'InnovationPack', 2),
        item('vc-a', 'Agent', 3),
      ],
    } as NativeHubDetailsFragment;
    const { result } = renderHook(() => useHubPacksTabData(mixed, () => Promise.resolve()));
    await act(async () => {
      await result.current.reorder(['pack-b', 'pack-a']);
    });
    expect(updateInnovationHub).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { owner: 'hub-1', targets: ['pack-b', 'space-a', 'pack-a', 'vc-a'] } })
    );
  });
});

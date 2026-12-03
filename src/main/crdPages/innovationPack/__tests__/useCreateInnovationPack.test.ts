import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { hookOptions, mutate } = vi.hoisted(() => ({ hookOptions: { current: undefined as unknown }, mutate: vi.fn() }));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2CreateHostedCatalogueMutation: (options: unknown) => {
    hookOptions.current = options;
    return [mutate, { loading: false }];
  },
}));

import { useCreateInnovationPack } from '../useCreateInnovationPack';

describe('useCreateInnovationPack', () => {
  it("leaves a failed create to the global error handler, so the server's reason is the one message", () => {
    renderHook(() => useCreateInnovationPack({ accountId: 'acc-1' }));
    expect(hookOptions.current).not.toHaveProperty('context');
  });

  it('returns the native pack URL from the one command', async () => {
    const onCreated = vi.fn();
    mutate.mockResolvedValue({
      data: { createCatalogue: { __typename: 'InnovationPack', id: 'pack-1', url: '/innovation-packs/my-pack' } },
    });
    const { result } = renderHook(() => useCreateInnovationPack({ accountId: 'acc-1', onCreated }));
    const pack = await result.current.create({ name: 'My Pack', description: 'Body' });
    expect(mutate).toHaveBeenCalledExactlyOnceWith({
      variables: {
        input: {
          account: 'acc-1',
          type: 'INNOVATION_PACK',
          blueprint: {
            v: 1,
            root: 'catalogue',
            nodes: [
              { key: 'catalogue', type: 'innovation_pack', profile: { display_name: 'My Pack', description: 'Body' } },
            ],
          },
        },
      },
    });
    expect(onCreated).toHaveBeenCalledWith(pack);
    expect(pack).toEqual({ id: 'pack-1', url: '/innovation-packs/my-pack' });
  });
});

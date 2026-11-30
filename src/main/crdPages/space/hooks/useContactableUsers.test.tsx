import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContributorPreviewData } from '@/crd/components/contributor/ContributorHoverCard';

const query = vi.hoisted(() => ({ result: {} as { data?: unknown; error?: unknown } }));
vi.mock('@/core/apollo/generated/apollo-hooks', () => ({
  useUsersContactabilityQuery: () => query.result,
}));

import { useContactableUsers } from './useContactableUsers';

const preview = (id: string): ContributorPreviewData => ({ id, type: 'user', name: id, canMessage: true });
const ada = preview('ada');
const bob = preview('bob');

const withContactability = () => renderHook(() => useContactableUsers([ada, bob], false)).result.current;

describe('useContactableUsers', () => {
  beforeEach(() => {
    query.result = {};
  });

  it('keeps Message for a positively confirmed user only', () => {
    query.result = {
      data: {
        users: [
          { id: 'ada', isContactable: true },
          { id: 'bob', isContactable: false },
        ],
      },
    };
    const apply = withContactability();
    expect(apply(ada)).toEqual(ada);
    expect(apply(bob)).toEqual({ ...bob, canMessage: false });
  });

  it('turns Message off while the answer is pending, without an unavailable reason', () => {
    const apply = withContactability();
    expect(apply(ada)).toEqual({ ...ada, canMessage: false });
  });

  it('keeps Message off on a refused lookup and marks the answer as not available yet', () => {
    query.result = { error: new Error('not available') };
    const apply = withContactability();
    expect(apply(ada)).toEqual({ ...ada, canMessage: false, messageUnavailable: true });
    expect(apply(bob)).toEqual({ ...bob, canMessage: false, messageUnavailable: true });
  });

  it('leaves a preview that never offered Message as it is', () => {
    query.result = { error: new Error('not available') };
    const apply = withContactability();
    const quiet = { ...ada, canMessage: false };
    expect(apply(quiet)).toBe(quiet);
  });
});

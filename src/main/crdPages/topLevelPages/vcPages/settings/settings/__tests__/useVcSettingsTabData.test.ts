import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { kb, mutationOptions, recordMutation, setKnowledgeVisibility, updateAgent, notify } = vi.hoisted(() => {
  const mutationOptions: Record<string, unknown> = {};
  const updateAgent = vi.fn((): Promise<unknown> => Promise.resolve({}));
  const setKnowledgeVisibility = vi.fn((): Promise<unknown> => Promise.resolve({}));
  const notify = vi.fn();
  const recordMutation = (name: string, run?: () => Promise<unknown>) => (options: unknown) => {
    mutationOptions[name] = options;
    return [run ?? (() => Promise.resolve({})), { loading: false }];
  };
  const kb = { visible: true as boolean | null };
  return { kb, mutationOptions, recordMutation, setKnowledgeVisibility, updateAgent, notify };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { exists: (key: string) => key.startsWith('apollo.errors.userMessages.') },
  }),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2VcUpdateAgentMutation: recordMutation('updateAgent', updateAgent),
  useV2VcSetKnowledgeVisibilityMutation: () => [setKnowledgeVisibility],
  useV2VcKnowledgeVisibilityQuery: ({ variables }: { variables: { id: string } }) => ({
    data: { node: { id: variables.id, knowledgeContentsVisible: kb.visible } },
  }),
  useV2VcSavePromptGraphPolicyMutation: recordMutation('updatePlatformSettings'),
  useV2VcDiscoverySettingsQuery: () => ({
    data: {
      node: {
        entityType: 'virtual_contributor',
        listed: true,
        searchVisibility: 'HIDDEN',
        knowledgeKind: 'knowledge_base',
        engine: { name: 'generic' },
        config: { prompts: ['old'] },
      },
    },
    refetch: () => Promise.resolve({}),
  }),
}));

// The native client has no global error link: a failed immediate commit is reported through the Apollo handler's toast.
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));

vi.mock('@/domain/community/userCurrent/useCurrentUserContext', () => ({
  useCurrentUserContext: () => ({ platformPrivilegeWrapper: undefined }),
}));

import { useVcSettingsTabData } from '../useVcSettingsTabData';

describe('useVcSettingsTabData', () => {
  it('uses the native discovery settings for the current contributor', () => {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.visibility.listedInStore).toBe(true);
    expect(result.current.visibility.searchVisibility).toBe('hidden');
  });

  it('leaves a failed immediate commit to the global error handler; a section save shows its own failure', () => {
    renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(mutationOptions).toEqual({
      updateAgent: undefined,
      updatePlatformSettings: undefined,
    });
  });

  it("reports a failed immediate commit as upstream's global handler does (its wording and the server's reason), and reverts the switch", async () => {
    notify.mockClear();
    updateAgent.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [
          {
            message: 'Not allowed',
            extensions: { code: 'OPERATION_NOT_ALLOWED', userMessage: 'userMessages.operations.operationNotAllowed' },
          } as never,
        ],
      })
    );
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    const before = result.current.visibility.listedInStore;

    await act(async () => {
      await result.current.visibility.onToggleListedInStore(!before);
    });

    expect(notify.mock.calls).toEqual([
      ['apollo.errors.userMessages.operations.operationNotAllowed', 'error', undefined],
      ['Not allowed', 'error', undefined],
    ]);
    expect(result.current.visibility.listedInStore).toBe(before);
  });

  it("shows the server's reason in the section when a prompt save is refused", async () => {
    updateAgent.mockRejectedValueOnce(
      new ApolloError({
        graphQLErrors: [
          {
            message: 'Prompt is too long',
            extensions: { code: 'OPERATION_NOT_ALLOWED', userMessage: 'userMessages.operations.operationNotAllowed' },
          } as never,
        ],
      })
    );
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));

    act(() => result.current.prompt?.onChange('new'));
    await act(async () => {
      await result.current.prompt?.onSave();
    });

    expect(result.current.prompt?.status).toEqual({
      kind: 'error',
      message: 'apollo.errors.userMessages.operations.operationNotAllowed Prompt is too long',
    });
  });
});

it('loads the stored knowledge visibility and sends only that setting when changed', async () => {
  setKnowledgeVisibility.mockClear();
  const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
  expect(result.current.bodyOfKnowledge?.contentVisible).toBe(true);
  await act(async () => {
    await result.current.bodyOfKnowledge?.onToggleContentVisible(false);
  });
  expect(setKnowledgeVisibility).toHaveBeenCalledExactlyOnceWith({
    variables: { id: 'vc-1', visible: false },
  });
});

it('cannot change knowledge visibility when the field is unavailable', async () => {
  setKnowledgeVisibility.mockClear();
  kb.visible = null;
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.bodyOfKnowledge?.contentVisible).toBeUndefined();
    await act(async () => {
      await result.current.bodyOfKnowledge?.onToggleContentVisible(true);
    });
    expect(setKnowledgeVisibility).not.toHaveBeenCalled();
  } finally {
    kb.visible = true;
  }
});

it('keeps an in-flight visibility change on the contributor being edited', async () => {
  let finishSave = () => {};
  setKnowledgeVisibility.mockImplementationOnce(
    () =>
      new Promise<void>(resolve => {
        finishSave = resolve;
      })
  );
  const { result, rerender } = renderHook(({ vcId }) => useVcSettingsTabData({ vcId }), {
    initialProps: { vcId: 'vc-1' },
  });
  act(() => {
    result.current.bodyOfKnowledge?.onToggleContentVisible(false);
  });
  expect(result.current.bodyOfKnowledge?.contentVisible).toBe(false);
  expect(result.current.bodyOfKnowledge?.contentVisibleSaving).toBe(true);

  rerender({ vcId: 'vc-2' });
  expect(result.current.bodyOfKnowledge?.contentVisible).toBe(true);
  expect(result.current.bodyOfKnowledge?.contentVisibleSaving).toBe(false);

  await act(async () => {
    finishSave();
  });
  expect(result.current.bodyOfKnowledge?.contentVisible).toBe(true);
});

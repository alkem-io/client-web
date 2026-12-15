import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import workshop from './fixtures/workshop-design.json';

const refresh = vi.hoisted(() => vi.fn(async () => ({})));

const persona = vi.hoisted(() => ({
  privileges: ['UPDATE'],
  engine: 'generic',
  config: { prompts: ['old'] } as Record<string, unknown>,
}));

const { kb, mutationOptions, recordMutation, setKnowledgeVisibility, updateAgent, notify } = vi.hoisted(() => {
  const mutationOptions: Record<string, unknown> = {};
  const updateAgent = vi.fn(
    (_input: { variables: { config: Record<string, unknown> } }): Promise<unknown> => Promise.resolve({})
  );
  const setKnowledgeVisibility = vi.fn((): Promise<unknown> => Promise.resolve({}));
  const notify = vi.fn();
  const recordMutation = (name: string, run?: typeof updateAgent | (() => Promise<unknown>)) => (options: unknown) => {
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
  useV2RefreshAgentKnowledgeMutation: recordMutation('refresh', refresh),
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
        can: { privileges: persona.privileges },
        searchVisibility: 'HIDDEN',
        knowledgeKind: 'knowledge_base',
        engine: { name: persona.engine },
        config: persona.config,
        settings: { prompt_graph_editing_enabled: true },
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
      refresh: undefined,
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

describe('provider configuration', () => {
  it('keeps the provider default when saving a new key', async () => {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.externalConfig?.modelValue).toBe('provider-default');
    act(() => result.current.externalConfig?.onChangeApiKey('new-key'));
    await act(async () => {
      await result.current.externalConfig?.onSave();
    });
    expect(updateAgent).toHaveBeenLastCalledWith({
      variables: { id: 'vc-1', config: { external: { api_key: 'new-key' }, model: null } },
    });
  });
  it('preserves a stored custom model and omits the existing key when saving', async () => {
    persona.config = { model: 'gpt-custom-deployment', prompts: ['old'] };
    try {
      const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
      expect(result.current.externalConfig?.modelOptions).toContainEqual({
        value: 'gpt-custom-deployment',
        label: 'gpt-custom-deployment',
      });
      act(() => result.current.externalConfig?.onChangeModel('provider-default'));
      await act(async () => {
        await result.current.externalConfig?.onSave();
      });
      expect(updateAgent).toHaveBeenLastCalledWith({
        variables: { id: 'vc-1', config: { external: {}, model: null } },
      });
    } finally {
      persona.config = { prompts: ['old'] };
    }
  });
  it('keeps a retired assistant ID until the owner explicitly migrates it', async () => {
    persona.engine = 'openai-assistant';
    persona.config = { external: { assistant_id: 'asst_retired' }, prompts: ['Persona instructions'] };
    try {
      const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
      expect(result.current.prompt?.value).toBe('Persona instructions');
      expect(result.current.externalConfig?.retiredAssistantId).toBe('asst_retired');
      act(() => result.current.externalConfig?.onChangeApiKey('replacement'));
      await act(async () => {
        await result.current.externalConfig?.onSave();
      });
      expect(updateAgent).toHaveBeenLastCalledWith({
        variables: {
          id: 'vc-1',
          config: { external: { api_key: 'replacement', assistant_id: 'asst_retired' }, model: null },
        },
      });
      act(() => result.current.externalConfig?.onMigrateAssistant?.());
      await act(async () => {
        await result.current.externalConfig?.onSave();
      });
      expect(updateAgent).toHaveBeenLastCalledWith({
        variables: { id: 'vc-1', config: { external: { assistant_id: null }, model: null } },
      });
    } finally {
      persona.engine = 'generic';
      persona.config = { prompts: ['old'] };
    }
  });
});

it('refreshes knowledge from settings only for a manager', async () => {
  refresh.mockClear();
  const { result, rerender } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
  expect(result.current.bodyOfKnowledge?.canRefresh).toBe(true);
  await act(async () => {
    await result.current.bodyOfKnowledge?.onRefresh();
  });
  expect(refresh).toHaveBeenCalledExactlyOnceWith({ variables: { id: 'vc-1' } });
  persona.privileges = ['READ'];
  try {
    rerender();
    expect(result.current.bodyOfKnowledge?.canRefresh).toBe(false);
    await act(async () => {
      await result.current.bodyOfKnowledge?.onRefresh();
    });
    expect(refresh).toHaveBeenCalledTimes(1);
  } finally {
    persona.privileges = ['UPDATE'];
  }
});

it('saves a recognized stored legacy model as its provider API identifier', async () => {
  persona.config = { model: 'GPT_5_4_MINI' };
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.externalConfig?.modelValue).toBe('gpt-5.4-mini');
    expect(result.current.externalConfig?.modelOptions).not.toContainEqual({
      value: 'GPT_5_4_MINI',
      label: 'GPT_5_4_MINI',
    });
    expect(result.current.externalConfig?.dirty).toBe(true);
    await act(async () => {
      await result.current.externalConfig?.onSave();
    });
    expect(updateAgent).toHaveBeenLastCalledWith({
      variables: { id: 'vc-1', config: { external: {}, model: 'gpt-5.4-mini' } },
    });
  } finally {
    persona.config = { prompts: ['old'] };
  }
});

it('offers only current models for a contributor using the provider default', () => {
  const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
  expect(result.current.externalConfig?.modelValue).toBe('provider-default');
  expect(result.current.externalConfig?.modelOptions.map(option => option.value)).toEqual([
    'gpt-5.4-mini',
    'gpt-5.4',
    'gpt-5.4-nano',
  ]);
});

it.each([
  ['GPT_5_4_MINI', 'gpt-5.4-mini'],
  ['GPT_5_MINI', 'gpt-5-mini'],
  ['O3_MINI', 'o3-mini'],
  ['gpt-custom-deployment', 'gpt-custom-deployment'],
  ['gpt-4o', 'gpt-4o'],
])('preserves or normalizes saved model %s when changing only a key', async (stored, expected) => {
  persona.config = { model: stored, prompts: ['Persona instructions'], external: { api_key: 'stored-key' } };
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.externalConfig?.modelValue).toBe(expected);
    expect(result.current.externalConfig?.modelOptions).toContainEqual({ value: expected, label: expected });
    act(() => result.current.externalConfig?.onChangeApiKey('replacement'));
    await act(async () => {
      await result.current.externalConfig?.onSave();
    });
    expect(updateAgent).toHaveBeenLastCalledWith({
      variables: { id: 'vc-1', config: { external: { api_key: 'replacement' }, model: expected } },
    });
    expect(persona.config.prompts).toEqual(['Persona instructions']);
  } finally {
    persona.config = { prompts: ['old'] };
  }
});

it('keeps the saved workshop graph and persona through unrelated key, model and prompt saves', async () => {
  persona.engine = 'libra-flow';
  const saved = {
    prompt_graph: workshop,
    model: 'gpt-custom-deployment',
    prompts: ['Saved persona'],
    external: { api_key: 'stored-key' },
  };
  persona.config = JSON.parse(JSON.stringify(saved));
  updateAgent.mockImplementationOnce(async ({ variables }: { variables: { config: Record<string, unknown> } }) => {
    persona.config = {
      ...persona.config,
      ...variables.config,
      external: { ...(persona.config.external as object), ...(variables.config.external as object) },
    };
    return {};
  });
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    act(() => result.current.externalConfig?.onChangeApiKey('replacement'));
    await act(async () => {
      await result.current.externalConfig?.onSave();
    });
    expect(persona.config).toEqual({ ...saved, external: { api_key: 'replacement' } });

    updateAgent.mockImplementationOnce(async ({ variables }: { variables: { config: Record<string, unknown> } }) => {
      persona.config = {
        ...persona.config,
        ...variables.config,
        external: { ...(persona.config.external as object), ...(variables.config.external as object) },
      };
      return {};
    });
    act(() => result.current.externalConfig?.onChangeModel('gpt-5.4'));
    await act(async () => {
      await result.current.externalConfig?.onSave();
    });
    expect(persona.config).toEqual({ ...saved, model: 'gpt-5.4', external: { api_key: 'replacement' } });

    updateAgent.mockImplementationOnce(async ({ variables }: { variables: { config: Record<string, unknown> } }) => {
      persona.config = { ...persona.config, ...variables.config };
      return {};
    });
    act(() => result.current.prompt?.onChange('Updated persona'));
    await act(async () => {
      await result.current.prompt?.onSave();
    });
    expect(persona.config).toEqual({
      ...saved,
      model: 'gpt-5.4',
      prompts: ['Updated persona'],
      external: { api_key: 'replacement' },
    });
    expect(persona.config.prompt_graph).toEqual(workshop);

    act(() => result.current.promptGraph?.onChangeNodePrompt('check_input', 'Updated graph prompt'));
    await act(async () => {
      await result.current.promptGraph?.onSave();
    });
    const expectedGraph = JSON.parse(JSON.stringify(workshop));
    expectedGraph.nodes[0].prompt = 'Updated graph prompt';
    expect(updateAgent).toHaveBeenLastCalledWith({
      variables: { id: 'vc-1', config: { prompt_graph: expectedGraph } },
    });
  } finally {
    persona.engine = 'generic';
    persona.config = { prompts: ['old'] };
  }
});

import { ApolloError } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OpenAiModel } from '@/core/apollo/generated/graphql-schema';
import { OPENAI_MODEL_OPTIONS } from '../vcSettingsMapper';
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

vi.mock('@/domain/community/virtualContributor/knowledgeBase/useAgentKnowledgeRefreshStatus', () => ({
  useAgentKnowledgeRefreshStatus: () => ({
    lastUpdatedUnavailable: false,
    refreshInProgress: false,
    checkingStatus: false,
    checkStatus: vi.fn(),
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
        id: 'vc-1',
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

  it('leaves a failed immediate commit to the global error handler; a save shows its own failure', () => {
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

  it("shows the server's reason on the unsaved-changes bar when a prompt save is refused", async () => {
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
      await result.current.unsaved.saveAll();
    });

    expect(result.current.unsaved).toMatchObject({
      count: 1,
      error: 'apollo.errors.userMessages.operations.operationNotAllowed Prompt is too long',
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
    expect(result.current.externalConfig?.modelChoice).toBe('provider-default');
    act(() => result.current.externalConfig?.onChangeApiKey('new-key'));
    await act(async () => {
      await result.current.unsaved.saveAll();
    });
    expect(updateAgent).toHaveBeenLastCalledWith({
      variables: { id: 'vc-1', config: { external: { api_key: 'new-key' }, model: null } },
    });
  });
  it('preserves a stored custom model and omits the existing key when saving', async () => {
    persona.config = { model: 'gpt-custom-deployment', prompts: ['old'] };
    try {
      const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
      expect(result.current.externalConfig).toMatchObject({
        modelChoice: 'other',
        customModel: 'gpt-custom-deployment',
      });
      act(() => result.current.externalConfig?.onChangeModelChoice('provider-default'));
      await act(async () => {
        await result.current.unsaved.saveAll();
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
        await result.current.unsaved.saveAll();
      });
      expect(updateAgent).toHaveBeenLastCalledWith({
        variables: {
          id: 'vc-1',
          config: { external: { api_key: 'replacement', assistant_id: 'asst_retired' }, model: null },
        },
      });
      act(() => result.current.externalConfig?.onMigrateAssistant?.());
      await act(async () => {
        await result.current.unsaved.saveAll();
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
    expect(result.current.externalConfig?.modelChoice).toBe('other');
    expect(result.current.externalConfig?.customModel).toBe('gpt-5.4-mini');
    expect(result.current.externalConfig?.modelOptions).not.toContain('GPT_5_4_MINI');
    expect(result.current.unsaved.count).toBe(1);
    await act(async () => {
      await result.current.unsaved.saveAll();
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
  expect(result.current.externalConfig?.modelChoice).toBe('provider-default');
  expect(result.current.externalConfig?.modelOptions).toEqual(OPENAI_MODEL_OPTIONS);
  expect(result.current.unsaved.count).toBe(0);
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
    const shown = result.current.externalConfig;
    expect(shown?.modelChoice === 'other' ? shown.customModel : shown?.modelChoice).toBe(expected);
    act(() => result.current.externalConfig?.onChangeApiKey('replacement'));
    await act(async () => {
      await result.current.unsaved.saveAll();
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
      await result.current.unsaved.saveAll();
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
    act(() => result.current.externalConfig?.onChangeModelChoice('gpt-6.2-sol'));
    await act(async () => {
      await result.current.unsaved.saveAll();
    });
    expect(persona.config).toEqual({ ...saved, model: 'gpt-6.2-sol', external: { api_key: 'replacement' } });

    updateAgent.mockImplementationOnce(async ({ variables }: { variables: { config: Record<string, unknown> } }) => {
      persona.config = { ...persona.config, ...variables.config };
      return {};
    });
    act(() => result.current.prompt?.onChange('Updated persona'));
    await act(async () => {
      await result.current.unsaved.saveAll();
    });
    expect(persona.config).toEqual({
      ...saved,
      model: 'gpt-6.2-sol',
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

const historicalModels = [
  ['GPT_5', 'gpt-5'],
  ['GPT_5_1', 'gpt-5.1'],
  ['GPT_5_1_MINI', 'gpt-5.1-mini'],
  ['GPT_5_2', 'gpt-5.2'],
  ['GPT_5_2_PRO', 'gpt-5.2-pro'],
  ['GPT_5_4', 'gpt-5.4'],
  ['GPT_5_4_MINI', 'gpt-5.4-mini'],
  ['GPT_5_4_NANO', 'gpt-5.4-nano'],
  ['GPT_5_4_PRO', 'gpt-5.4-pro'],
  ['GPT_5_5', 'gpt-5.5'],
  ['GPT_5_5_PRO', 'gpt-5.5-pro'],
  ['GPT_5_MINI', 'gpt-5-mini'],
  ['GPT_5_NANO', 'gpt-5-nano'],
  ['GPT_5_PRO', 'gpt-5-pro'],
  ['O3', 'o3'],
  ['O3_MINI', 'o3-mini'],
  ['O3_PRO', 'o3-pro'],
  ['O4_MINI', 'o4-mini'],
];

it('covers every model the legacy settings dropdown offered', () => {
  expect(historicalModels.map(([stored]) => stored).sort()).toEqual(Object.values(OpenAiModel).sort());
});

describe.each(['generic', 'openai-assistant'])('%s legacy model conversion', engine => {
  it.each(historicalModels)(
    'normalizes %s on key rotation or explicit assistant migration',
    async (stored, expected) => {
      persona.engine = engine;
      persona.config = { model: stored, external: { assistant_id: 'asst_retired' } };
      try {
        const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
        if (engine === 'openai-assistant') {
          act(() => result.current.externalConfig?.onMigrateAssistant?.());
        } else {
          act(() => result.current.externalConfig?.onChangeApiKey('replacement'));
        }
        await act(async () => {
          await result.current.unsaved.saveAll();
        });
        expect(updateAgent).toHaveBeenLastCalledWith({
          variables: {
            id: 'vc-1',
            config: {
              external: engine === 'openai-assistant' ? { assistant_id: null } : { api_key: 'replacement' },
              model: expected,
            },
          },
        });
      } finally {
        persona.engine = 'generic';
        persona.config = { prompts: ['old'] };
      }
    }
  );
});

it('preserves an uppercase custom provider identifier on key rotation', async () => {
  persona.config = { model: 'CUSTOM_PROVIDER_ID' };
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    act(() => result.current.externalConfig?.onChangeApiKey('replacement'));
    await act(async () => {
      await result.current.unsaved.saveAll();
    });
    expect(updateAgent).toHaveBeenLastCalledWith({
      variables: { id: 'vc-1', config: { external: { api_key: 'replacement' }, model: 'CUSTOM_PROVIDER_ID' } },
    });
  } finally {
    persona.config = { prompts: ['old'] };
  }
});

it('offers prompt editing while keeping unified graph output contracts read-only', () => {
  persona.config = { prompt_graph: workshop };
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.promptGraph?.onChangeNodePrompt).toBeTypeOf('function');
    expect(result.current.promptGraph?.onChangeNodeProperties).toBeUndefined();
  } finally {
    persona.config = { prompts: ['old'] };
  }
});

it.each(['generic', 'openai-assistant', 'libra-flow'])(
  'preserves trailing %s instructions when editing the first prompt',
  async engine => {
    persona.engine = engine;
    const prompts = ['Persona instructions', 'Answer in Dutch', 'Keep answers brief'];
    persona.config = { prompts };
    try {
      const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
      expect(result.current.prompt?.value).toBe('Persona instructions');
      act(() => result.current.prompt?.onChange('Updated persona'));
      await act(async () => {
        await result.current.unsaved.saveAll();
      });
      expect(updateAgent).toHaveBeenLastCalledWith({
        variables: {
          id: 'vc-1',
          config: { prompts: ['Updated persona', 'Answer in Dutch', 'Keep answers brief'] },
        },
      });
      expect(prompts).toEqual(['Persona instructions', 'Answer in Dutch', 'Keep answers brief']);
    } finally {
      persona.engine = 'generic';
      persona.config = { prompts: ['old'] };
    }
  }
);

it('reports no unsaved change for an engine without provider configuration', () => {
  persona.engine = 'expert';
  persona.config = { model: 'GPT_5_4_MINI' };
  try {
    const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
    expect(result.current.externalConfig).toBeUndefined();
    expect(result.current.unsaved.count).toBe(0);
  } finally {
    persona.engine = 'generic';
    persona.config = { prompts: ['old'] };
  }
});

it('keeps a refused typed model out of the save', async () => {
  const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
  act(() => result.current.externalConfig?.onChangeModelChoice('other'));
  act(() => result.current.externalConfig?.onChangeCustomModel('not a model'));
  expect(result.current.externalConfig?.customModelError).toBe('vc.externalConfig.customModelInvalid');
  expect(result.current.unsaved).toMatchObject({ count: 1, canSave: false });
  updateAgent.mockClear();
  expect(await result.current.unsaved.saveAll()).toBe(false);
  expect(updateAgent).not.toHaveBeenCalled();
});

it('removes only the trailing line breaks from edited instructions', async () => {
  const { result } = renderHook(() => useVcSettingsTabData({ vcId: 'vc-1' }));
  act(() => result.current.prompt?.onChange('\n  First\n\nSecond  \n\n'));
  await act(async () => {
    await result.current.unsaved.saveAll();
  });
  expect(updateAgent).toHaveBeenLastCalledWith({
    variables: { id: 'vc-1', config: { prompts: ['\n  First\n\nSecond  '] } },
  });
});

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { createAgent, mutationOptions, recordMutation } = vi.hoisted(() => {
  const mutationOptions: Record<string, unknown> = {};
  const createAgent = vi.fn(async (_input: unknown) => ({
    data: { createAgent: { node: { id: 'vc-1', entityType: 'virtual_contributor', url: '/vc/existing' } } },
  }));
  const recordMutation = (name: string, run?: typeof createAgent) => (options: unknown) => {
    mutationOptions[name] = options;
    return [run ?? (() => Promise.resolve({})), { loading: false }];
  };
  return { createAgent, mutationOptions, recordMutation };
});

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => vi.fn() }));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({ data: { viewer: { account: { id: 'my-account' } } } }),
}));
const refresh = vi.hoisted(() => vi.fn(async (_options: unknown) => ({})));
const spaceQuery = vi.hoisted(() => vi.fn(() => ({ loading: false })));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useV2RefreshAgentKnowledgeMutation: () => [refresh, { loading: false }],
  useSetSpaceCommunityRolesMutation: recordMutation('assignRole'),
  useRequestVisualUploadMutation: recordMutation('requestUpload'),
  useV2VcCreateAgentMutation: recordMutation('createAgent', createAgent),
  useV2VcWizardSpacesQuery: spaceQuery,
}));

import { useVcCreationWizard } from '../useVcCreationWizard';

describe('useVcCreationWizard', () => {
  it('uses the native viewer account for the dashboard wizard', () => {
    renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    expect(mutationOptions.createAgent).not.toHaveProperty('context');
    expect(spaceQuery).toHaveBeenCalledWith({ variables: { account: 'my-account' }, skip: false });
    expect(mutationOptions).toHaveProperty('assignRole', undefined);
  });
  it('sends the existing-space selection through the native creation blueprint', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() => result.current.onChangeIdentity({ name: 'Guide' }));
    await act(() => result.current.onSubmitExistingSpace('space-1'));
    expect(createAgent).toHaveBeenLastCalledWith({
      variables: {
        account: 'my-account',
        blueprint: {
          v: 1,
          root: 'agent',
          nodes: [
            {
              key: 'agent',
              type: 'virtual_contributor',
              parent: null,
              attributes: [],
              profile: { display_name: 'Guide', tagline: '', description: '' },
              data: { engine: 'expert', knowledge_source: 'space', knowledge: 'space-1' },
            },
          ],
        },
      },
    });
    expect(result.current.createdVc?.id).toBe('vc-1');
    expect(refresh).toHaveBeenCalledWith({ variables: { id: 'vc-1' } });
  });
  it('uses the provided organization account instead of the viewer account', () => {
    renderHook(() => useVcCreationWizard({ onExit: vi.fn(), accountId: 'org-account' }));
    expect(spaceQuery).toHaveBeenCalledWith({ variables: { account: 'org-account' }, skip: false });
  });
});

describe('provider setup', () => {
  it('creates a keyless generic contributor with the platform model', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    expect(result.current.externalValid).toBe(true);
    await act(() => result.current.onSubmitExternal());
    expect(createAgent.mock.calls[createAgent.mock.calls.length - 1][0]).toMatchObject({
      variables: {
        blueprint: { nodes: [{ data: { engine: 'generic', config: { model: null, prompts: [], external: {} } } }] },
      },
    });
  });
  it('creates an assistant with model and instructions without a retired remote ID', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() =>
      result.current.onChangeExternalConfig({
        engine: 'openaiAssistant',
        apiKey: 'key',
        model: 'gpt-5.4-mini',
        instructions: 'Be a workshop guide',
      })
    );
    expect(result.current.externalValid).toBe(true);
    await act(() => result.current.onSubmitExternal());
    expect(createAgent.mock.calls[createAgent.mock.calls.length - 1][0]).toMatchObject({
      variables: {
        blueprint: {
          nodes: [
            {
              data: {
                engine: 'openai-assistant',
                config: { model: 'gpt-5.4-mini', prompts: ['Be a workshop guide'], external: { api_key: 'key' } },
              },
            },
          ],
        },
      },
    });
  });
});

it('offers only the provider default and current models to new contributors', () => {
  const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
  expect(result.current.externalConfig.model).toBe('provider-default');
  expect(result.current.modelOptions.map(option => option.value)).toEqual(['gpt-5.4-mini', 'gpt-5.4', 'gpt-5.4-nano']);
});

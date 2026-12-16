import { ApolloError } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
const { notify, handleError } = vi.hoisted(() => ({ notify: vi.fn(), handleError: vi.fn() }));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/core/apollo/hooks/useApolloErrorHandler', () => ({ useApolloErrorHandler: () => handleError }));
vi.mock('@/core/routing/useNavigate', () => ({ default: () => vi.fn() }));
vi.mock('@/core/foundation/NativeFoundationProvider', () => ({
  useNativeFoundation: () => ({ data: { viewer: { account: { id: 'my-account' } } } }),
}));
const refresh = vi.hoisted(() => vi.fn(async (_options: unknown) => ({})));
const spaceQuery = vi.hoisted(() =>
  vi.fn<
    () => {
      loading: boolean;
      data?: { spaces: { edges: { node: WizardSpace }[]; pageInfo: { hasNextPage: boolean; endCursor?: string } } };
      fetchMore?: ReturnType<typeof vi.fn>;
      error?: ApolloError;
    }
  >(() => ({ loading: false }))
);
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
  expect(result.current.modelOptions).toEqual([
    'gpt-6.3-astra',
    'gpt-6.2-sol',
    'gpt-6.1-terra',
    'gpt-6-luna',
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini',
    'gpt-5.4-nano',
  ]);
});

describe('a model typed under Other', () => {
  const submittedModel = () =>
    (
      createAgent.mock.calls[createAgent.mock.calls.length - 1][0] as {
        variables: { blueprint: { nodes: { data: { config: { model: string | null } } }[] } };
      }
    ).variables.blueprint.nodes[0].data.config.model;

  it('creates the contributor with the typed id, trimmed', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() => result.current.onChangeExternalConfig({ model: 'other', customModel: ' ft:gpt-4o:acme_v2 ' }));
    expect(result.current.externalValid).toBe(true);
    await act(() => result.current.onSubmitExternal());
    expect(submittedModel()).toBe('ft:gpt-4o:acme_v2');
  });

  it('refuses an id it cannot store, with a message', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() => result.current.onChangeExternalConfig({ model: 'other', customModel: 'gpt 5/turbo' }));
    expect(result.current.externalValid).toBe(false);
    expect(result.current.customModelError).toBe('vc.externalConfig.customModelInvalid');
    createAgent.mockClear();
    await act(() => result.current.onSubmitExternal());
    expect(createAgent).not.toHaveBeenCalled();
  });

  it('waits for an id before Other can be used', () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() => result.current.onChangeExternalConfig({ model: 'other' }));
    expect(result.current.externalValid).toBe(false);
    expect(result.current.customModelError).toBeUndefined();
  });
});

type WizardSpace = Parameters<typeof import('../vcCreationWizardMapper').mapNativeWizardSpaces>[0][number];
const space = (id: string, audience?: string | null, read = true, depth = 0, parent?: { id: string }): WizardSpace =>
  ({
    id,
    depth,
    parent,
    audience,
    can: { read },
    about: { displayName: id, avatar: [] },
  }) as WizardSpace;
const setSpaces = (spaces: WizardSpace[]) =>
  spaceQuery.mockReturnValue({
    loading: false,
    data: { spaces: { edges: spaces.map(node => ({ node })), pageInfo: { hasNextPage: false } } },
  });

beforeEach(() => {
  vi.clearAllMocks();
  spaceQuery.mockReturnValue({ loading: false });
});

describe('linked knowledge eligibility', () => {
  it.each(['RESTRICTED', 'REGISTERED', null, undefined, 'FUTURE'])(
    'excludes %s roots without restricting membership or skip',
    async audience => {
      setSpaces([space('public', 'PUBLIC'), space('other', audience), space('unreadable', 'PUBLIC', false)]);
      const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
      expect(result.current.availableSpaces.map(item => item.id)).toEqual(['public']);
      expect(result.current.availableCommunities.map(item => item.id)).toEqual(['public', 'other']);
      await act(() => result.current.onSubmitKnowledge());
      expect(result.current.step).toBe('chooseCommunity');
      await act(() => result.current.onChooseCommunity(undefined));
      expect(result.current.step).toBe('tryVcInfo');
      expect(createAgent).toHaveBeenCalledTimes(1);
    }
  );

  it.each(['RESTRICTED', 'REGISTERED', null, undefined, 'FUTURE'])(
    'excludes %s nested choices without promoting their descendants',
    audience => {
      const root = space('root', 'PUBLIC');
      const publicChild = space('public-child', 'PUBLIC', true, 1, root);
      const excludedChild = space('excluded-child', audience, true, 1, root);
      const hidden = space('hidden', 'PUBLIC', false, 1, root);
      const excludedRoot = space('excluded-root', audience);
      setSpaces([
        root,
        publicChild,
        excludedChild,
        hidden,
        excludedRoot,
        space('deep-public', 'PUBLIC', true, 2, publicChild),
        space('under-excluded', 'PUBLIC', true, 2, excludedChild),
        space('under-hidden', 'PUBLIC', true, 2, hidden),
        space('under-excluded-root', 'PUBLIC', true, 1, excludedRoot),
      ]);
      const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
      expect(result.current.availableSpaces).toMatchObject([
        { id: 'root', subspaces: [{ id: 'public-child', subspaces: [{ id: 'deep-public' }] }] },
      ]);
      expect(result.current.availableSpaces).toHaveLength(1);
      expect(result.current.availableSpaces[0].subspaces).toHaveLength(1);
      expect(result.current.availableCommunities.map(item => item.id)).toEqual(['root', 'excluded-root']);
    }
  );

  it('keeps the community step when the account has only readable restricted spaces', async () => {
    setSpaces([space('restricted', 'RESTRICTED')]);
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    expect(result.current.availableSpaces).toEqual([]);
    expect(result.current.availableCommunities.map(item => item.id)).toEqual(['restricted']);
    await act(() => result.current.onSubmitKnowledge());
    expect(result.current.step).toBe('chooseCommunity');
  });

  it('preserves the try flow when the account has only unreadable roots', async () => {
    setSpaces([space('hidden', 'PUBLIC', false)]);
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    await act(() => result.current.onSubmitKnowledge());
    expect(result.current.availableCommunities).toEqual([]);
    expect(result.current.step).toBe('tryVcInfo');
  });

  it('loads later pages even when the first page has no eligible knowledge', async () => {
    const fetchMore = vi.fn(async () => ({ data: { spaces: { pageInfo: { hasNextPage: false } } } }));
    spaceQuery.mockReturnValue({
      loading: false,
      fetchMore,
      data: {
        spaces: {
          edges: [{ node: space('restricted', 'RESTRICTED') }],
          pageInfo: { hasNextPage: true, endCursor: 'next' },
        },
      },
    });
    const { result, rerender } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    await waitFor(() => expect(fetchMore).toHaveBeenCalledWith({ variables: { after: 'next' } }));
    expect(result.current.subspacesLoading).toBe(true);
    setSpaces([space('restricted', 'RESTRICTED'), space('later-public', 'PUBLIC')]);
    rerender();
    expect(result.current.availableSpaces.map(item => item.id)).toEqual(['later-public']);
    expect(result.current.subspacesLoading).toBe(false);
    expect(result.current.spacesUnavailable).toBe(false);
  });

  it('keeps a paging failure distinct from an empty public list', async () => {
    spaceQuery.mockReturnValue({
      loading: false,
      fetchMore: vi.fn().mockRejectedValue(new Error('page failed')),
      data: { spaces: { edges: [], pageInfo: { hasNextPage: true, endCursor: 'next' } } },
    });
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    await waitFor(() => expect(result.current.spacesUnavailable).toBe(true));
    expect(result.current.subspacesLoading).toBe(false);
  });
});

it('keeps the created contributor when refresh refuses a stale public selection', async () => {
  setSpaces([space('was-public', 'PUBLIC')]);
  const refusal = new ApolloError({
    graphQLErrors: [
      { message: 'source is restricted', extensions: { code: 'KNOWLEDGE_REFRESH_PUBLIC_SPACE_REQUIRED' } },
    ],
  });
  refresh.mockRejectedValueOnce(refusal);
  const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
  await act(() => result.current.onSubmitExistingSpace('was-public'));
  expect(result.current.createdVc?.id).toBe('vc-1');
  expect(result.current.step).toBe('chooseCommunity');
  expect(handleError).toHaveBeenCalledExactlyOnceWith(refusal);
  expect(notify.mock.calls).toEqual([['wizard.createdVirtualContributor.successMessage', 'success']]);
  await act(() => result.current.onChooseCommunity(undefined));
  expect(result.current.step).toBe('tryVcInfo');
  expect(createAgent).toHaveBeenCalledTimes(1);
  expect(refresh).toHaveBeenCalledTimes(1);
});

it('preserves reference-only creation in the submission handler without inventing Post text', async () => {
  const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
  act(() => {
    result.current.onChangePosts([]);
    result.current.onChangeDocuments([
      { id: 'link', name: 'Source link', url: 'https://example.com/source' },
      { id: 'file', name: 'Attached file', url: 'https://example.com/source.pdf' },
    ]);
  });
  await act(() => result.current.onSubmitKnowledge());
  expect(createAgent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      variables: expect.objectContaining({
        blueprint: expect.objectContaining({
          nodes: [
            expect.objectContaining({
              data: {
                engine: 'expert',
                knowledge_source: 'owned',
                posts: [],
                link_collection: {
                  title: 'wizard.addKnowledge.initialDocuments',
                  links: [
                    { title: 'Source link', uri: 'https://example.com/source' },
                    { title: 'Attached file', uri: 'https://example.com/source.pdf' },
                  ],
                },
              },
            }),
          ],
        }),
      }),
    })
  );
  expect(result.current.createdVc?.id).toBe('vc-1');
});

describe('written knowledge', () => {
  const submittedPosts = () => {
    const input = createAgent.mock.calls[createAgent.mock.calls.length - 1][0] as {
      variables: { blueprint: { nodes: { data: { posts: { nodes: { profile: object }[] }[] } }[] } };
    };
    return input.variables.blueprint.nodes[0].data.posts.map(post => post.nodes[0].profile);
  };

  it('starts with an empty Post, so the example is never part of its content', () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    expect(result.current.posts).toEqual([{ title: '', description: '' }]);
  });

  it('creates the Post with only what the user typed', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() => result.current.onChangeIdentity({ name: 'Guide' }));
    // Typing adds to whatever the fields already hold.
    const [first] = result.current.posts;
    act(() =>
      result.current.onChangePosts([
        { title: `${first.title}About us`, description: `${first.description}We build things.` },
      ])
    );
    await act(() => result.current.onSubmitKnowledge());
    expect(submittedPosts()).toEqual([{ display_name: 'About us', description: 'We build things.' }]);
    expect(JSON.stringify(createAgent.mock.calls[createAgent.mock.calls.length - 1][0])).not.toContain('example');
  });

  it('does not submit a Post whose content is empty', async () => {
    const { result } = renderHook(() => useVcCreationWizard({ onExit: vi.fn() }));
    act(() =>
      result.current.onChangePosts([
        { title: 'Governance', description: 'Steward owned.' },
        { title: 'Only a title', description: '  ' },
      ])
    );
    await act(() => result.current.onSubmitKnowledge());
    expect(submittedPosts()).toEqual([{ display_name: 'Governance', description: 'Steward owned.' }]);
  });
});

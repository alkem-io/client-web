import { ApolloError } from '@apollo/client';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { describe, expect, it, vi } from 'vitest';

// Upstream #10654 ("shows its own save failure, so the Save mutations opt out of the global error handler"), on the
// native tab: there is no global error link, so the tab shows its own save failure, with the server's reason, in the
// unsaved-changes bar and nowhere else.

const { upsertStage, reorderStages, notify, mutation } = vi.hoisted(() => ({
  upsertStage: vi.fn().mockResolvedValue({}),
  reorderStages: vi.fn(),
  notify: vi.fn(),
  mutation: () => [vi.fn().mockResolvedValue({})],
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false, language: 'en' } }),
}));
vi.mock('@apollo/client', async importOriginal => ({
  ...(await importOriginal<typeof import('@apollo/client')>()),
  useApolloClient: () => ({}),
}));
vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  SpaceTreeDocument: {},
  useSpaceLayoutSettingsQuery: () => ({ data: { node: { stagePolicy: {} } } }),
  useSpaceUpsertStageMutation: () => [upsertStage],
  useSpaceDeleteStageMutation: mutation,
  useSpaceReorderStagesMutation: () => [reorderStages],
  useSpaceSetCurrentStageMutation: mutation,
  useSpaceMoveLayoutPostMutation: mutation,
  useSpaceReorderLayoutPostsMutation: mutation,
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('@/domain/space/context/spacePageShellMapper', () => ({
  pageSpace: () => ({
    id: 'space-1',
    stages: [{ id: 'stage-a', name: 'Old name', description: 'Old description' }],
  }),
}));
vi.mock('@/domain/space/hooks/useSpacePage', () => ({
  appendPage: vi.fn(),
  orderedStages: () => [],
  spaceTreeVariables: () => ({}),
  treePosts: () => [],
  useSpacePageData: () => ({ node: {} }),
  useSpaceTree: () => ({ tree: { pageInfo: { hasNextPage: false } }, error: undefined, loading: false }),
}));
vi.mock('./layoutMapper', () => ({
  mapSpaceToLayoutColumns: () => [
    { id: 'stage-a', title: 'A', description: '', callouts: [] },
    { id: 'stage-b', title: 'B', description: '', callouts: [] },
  ],
}));

import { useLayoutTabData } from './useLayoutTabData';

describe('useLayoutTabData', () => {
  it("shows its own save failure, with the server's reason", async () => {
    reorderStages.mockRejectedValue(
      new ApolloError({
        graphQLErrors: [new GraphQLError('Something failed', { extensions: { code: 'OPERATION_NOT_ALLOWED' } })],
      })
    );
    const { result } = renderHook(() => useLayoutTabData('space-1'));
    await waitFor(() => expect(result.current.columns).toHaveLength(2));

    act(() => result.current.onReorderColumns(['stage-b', 'stage-a']));
    await waitFor(() => expect(result.current.isDirty).toBe(true));
    let saved: boolean | undefined;
    await act(async () => {
      saved = await result.current.onSave();
    });

    expect(saved).toBe(false);
    expect(reorderStages).toHaveBeenCalledOnce();
    expect(result.current.saveBar).toEqual({
      kind: 'saveError',
      message: 'apollo.errors.generic-with-code Something failed',
    });
    expect(notify).not.toHaveBeenCalled();
  });
});

it('sends only the sidebar settings and stage ID when saving the sidebar', async () => {
  const { result } = renderHook(() => useLayoutTabData('space-1'));
  await act(async () => {
    await result.current.saveStageSettings('stage-a', { sidebar: ['intent'] });
  });

  expect(upsertStage).toHaveBeenCalledExactlyOnceWith({
    variables: { owner: 'space-1', input: { id: 'stage-a', settings: { sidebar: ['intent'] } } },
  });
});

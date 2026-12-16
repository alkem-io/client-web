/**
 * A virtual contributor's knowledge base has no space page: its post form must still open ready to submit for a
 * manager, through the real creation and authorization hooks, while a space still waits for its page.
 */
import { ApolloClient, ApolloProvider, InMemoryCache } from '@apollo/client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CalloutContributionType, CalloutFramingType } from '@/core/apollo/generated/graphql-schema';
import { V2VcOwnedKnowledgeDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import fragmentMatcher from '@/core/apollo/generated-v2/possible-types';
import { v2TypePolicies } from '@/core/apollo/v2/v2TypePolicies';

const mocks = vi.hoisted(() => ({
  spacePage: undefined as object | undefined,
  mutationHookOptions: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params && 'count' in params ? `${key}:${params.count}` : key,
  }),
}));

vi.mock('@/crd/forms/markdown/MarkdownEditor', () => ({
  MarkdownEditor: ({ value, onChange }: { value: string; onChange: (next: string) => void }) => (
    <textarea aria-label="description-editor" value={value} onChange={e => onChange(e.target.value)} />
  ),
}));

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutFormSummaryQuery: () => ({ data: undefined, refetch: vi.fn() }),
  // the callout edit saves through the callout post's native writes
  useSettingsUpdateTemplatePostMutation: (options: unknown) => {
    mocks.mutationHookOptions('updatePost', options);
    return [vi.fn(async () => ({ data: {} })), { loading: false }];
  },
  useSpaceSettingsUpsertLinkMutation: (options: unknown) => {
    mocks.mutationHookOptions('upsertLink', options);
    return [vi.fn(async () => ({ data: {} }))];
  },
  useSpaceSettingsDeleteLinkMutation: (options: unknown) => {
    mocks.mutationHookOptions('deleteLink', options);
    return [vi.fn(async () => ({ data: {} }))];
  },
  useCalloutSetReferencesMutation: () => [vi.fn(async () => ({ data: {} }))],
  // the poll is the callout's post: its close/reopen is the native setPollStatus
  useCalloutSetPollStatusMutation: (options: unknown) => {
    mocks.mutationHookOptions('setPollStatus', options);
    return [vi.fn()];
  },
}));
vi.mock('@/main/crdPages/templates/loadCalloutTemplateFormValues', () => ({
  useLoadCalloutTemplateFormValues: () => async () => null,
}));

vi.mock('@/domain/space/hooks/useSpacePage', async importOriginal => ({
  ...(await importOriginal<typeof import('@/domain/space/hooks/useSpacePage')>()),
  useSpacePageData: (id: string | undefined) => (id && mocks.spacePage ? { node: mocks.spacePage } : undefined),
}));

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({ vcId: 'vc-1' }),
}));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useStorageConfigContext: () => ({ storageBucketId: 'bucket-1' }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({
    onImageUpload: vi.fn(),
    iframeAllowedUrls: [],
    onError: vi.fn(),
  }),
}));

vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({ onUpload: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft', () => ({
  useWhiteboardDraft: () => ({ loading: false, discard: vi.fn(), handle: undefined }),
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/poll/hooks/usePollOptionManagement', () => ({
  usePollOptionManagement: (params: unknown) => {
    mocks.mutationHookOptions('pollOptionManagement', params);
    return {};
  },
}));

vi.mock('@/domain/collaboration/calloutContributions/collaboraDocument/useRenameCollaboraDocument', () => ({
  useRenameCollaboraDocument: () => ({ rename: vi.fn() }),
}));

vi.mock('./useAccountSpaceCandidates', () => ({
  useAccountSpaceCandidates: () => ({ candidates: [], loading: false, error: undefined, refetch: vi.fn() }),
}));

vi.mock('./useSelectionCandidates', async importOriginal => {
  const actual = await importOriginal<typeof import('./useSelectionCandidates')>();
  return {
    ...actual,
    useSelectionCandidates: () => ({
      candidates: [],
      loading: false,
      resolveChips: () => [],
      refetch: vi.fn(),
    }),
  };
});

vi.mock('../hooks/useCrdSpaceContributors', () => ({
  useCrdSpaceContributors: () => ({ defaultType: undefined, getCards: () => [] }),
}));

vi.mock('./FramingEditorConnector', () => ({ FramingEditorConnector: () => null }));
vi.mock('./ResponseDefaultsConnector', () => ({ ResponseDefaultsConnector: () => null }));
vi.mock('./TemplateImportConnector', () => ({ TemplateImportConnector: () => null }));

const { CalloutFormConnector } = await import('./CalloutFormConnector');

const clientWithKnowledgeBase = () => {
  const client = new ApolloClient({
    cache: new InMemoryCache({ possibleTypes: fragmentMatcher.possibleTypes, typePolicies: v2TypePolicies }),
  });
  client.writeQuery({
    query: V2VcOwnedKnowledgeDocument,
    variables: { id: 'vc-1' },
    data: {
      node: { __typename: 'Agent', id: 'vc-1', can: { __typename: 'ActorCan', privileges: ['UPDATE'] } },
      subtree: {
        __typename: 'NodeConnection',
        edges: [
          {
            __typename: 'NodeEdge',
            node: {
              __typename: 'GenericNode',
              id: 'kb-1',
              entityType: 'knowledge_base',
              about: { __typename: 'About', description: null },
              privileges: ['READ', 'CREATE_CALLOUT', 'UPDATE'],
            },
          },
        ],
      },
    },
  });
  return client;
};

const renderForm = (props: { calloutsSetId: string; mode?: 'create' | 'edit'; editCallout?: object }) => {
  const client = clientWithKnowledgeBase();
  return render(
    <CalloutFormConnector
      open={true}
      onOpenChange={vi.fn()}
      mode={props.mode ?? 'create'}
      calloutId={props.mode === 'edit' ? 'callout-1' : undefined}
      calloutsSetId={props.calloutsSetId}
      editCallout={props.editCallout as never}
    />,
    { wrapper: ({ children }: { children: ReactNode }) => <ApolloProvider client={client}>{children}</ApolloProvider> }
  );
};

const editCallout = {
  id: 'callout-1',
  framing: {
    type: CalloutFramingType.None,
    profile: { id: 'profile-1', displayName: 'Written knowledge', description: '', tagsets: [], references: [] },
  },
  settings: {
    framing: { commentsEnabled: false },
    contribution: {
      enabled: false,
      allowedTypes: [CalloutContributionType.Post],
      canAddContributions: [],
      commentsEnabled: false,
    },
  },
  contributionDefaults: { defaultDisplayName: '', postDescription: null, whiteboardContentAvailable: false },
};

describe('CalloutFormConnector — in a knowledge base', () => {
  beforeEach(() => {
    mocks.spacePage = undefined;
  });

  test('a manager can publish a new post once it has a title', async () => {
    renderForm({ calloutsSetId: 'kb-1' });
    await userEvent.type(screen.getByLabelText('forms.titleLabel'), 'Background');
    const publish = screen.getByRole('button', { name: 'forms.publish' });
    expect(publish).toBeEnabled();
    expect(publish).toHaveAttribute('aria-busy', 'false');
  });

  test('a manager can save an edited post', async () => {
    renderForm({ calloutsSetId: 'kb-1', mode: 'edit', editCallout });
    expect(await screen.findByLabelText('forms.titleLabel')).toHaveValue('Written knowledge');
    expect(screen.getByRole('button', { name: 'forms.save' })).toBeEnabled();
  });
});

describe('CalloutFormConnector — in a space', () => {
  test('waits for the space page before it can publish, as before', async () => {
    mocks.spacePage = undefined;
    renderForm({ calloutsSetId: 'space-1' });
    await userEvent.type(screen.getByLabelText('forms.titleLabel'), 'Background');
    expect(screen.getByRole('button', { name: 'forms.publish' })).toBeDisabled();
  });

  test('publishes once the space page grants creation', async () => {
    mocks.spacePage = { can: { read: true, createPost: true, update: true }, stages: [] };
    renderForm({ calloutsSetId: 'space-1' });
    await userEvent.type(screen.getByLabelText('forms.titleLabel'), 'Background');
    expect(screen.getByRole('button', { name: 'forms.publish' })).toBeEnabled();
  });
});

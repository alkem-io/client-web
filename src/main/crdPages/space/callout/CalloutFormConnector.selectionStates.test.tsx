/** @vitest-environment jsdom */
/**
 * The FR-014 guard, and the reason chunk D exists (084 T104).
 *
 * 025's spaces picker stripped every stored id that was not in its candidate set
 * before submitting. With the candidate set widened to the whole account, a space
 * the editor cannot READ is not a candidate — so that strip would delete it from
 * the stored selection on any save, and a still-loading or errored candidate set
 * would delete ALL of them. T103 deletes the strip; these cases are what fails if
 * anyone puts it back, in every state the candidate query can be in.
 *
 * The assertions are on the values handed to `calloutSelectionWrites` /
 * `mapFormToCalloutCreationInput` — the submitted value is computed in the
 * connector, not in the hook and not in the mapper.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  CalloutContributionType,
  CalloutFramingType,
  CalloutSelectionMode,
  SpaceLevel,
} from '@/core/apollo/generated/graphql-schema';
import type { CalloutFormValues } from '@/main/crdPages/space/hooks/useCrdCalloutForm';

/** A space of the account the editor can see, and one that has left it. */
const RESOLVABLE = 'space-resolvable';
const UNRESOLVABLE = 'space-departed';
const STORED = [RESOLVABLE, UNRESOLVABLE];

/** The same pair for the contributors chip: one still a member, one departed. */
const MEMBER = 'user-member';
const DEPARTED = 'user-departed';
const STORED_CONTRIBUTORS = [MEMBER, DEPARTED];

const harness = vi.hoisted(() => ({
  spaceCanUpdate: true,
  subspaceId: '',
  subspaceCanUpdate: true,
  candidateOptions: [] as { hostSpaceId: string | undefined; skip?: boolean }[],
  candidatesLoading: false,
  candidatesError: undefined as Error | undefined,
  candidateRefetch: vi.fn(),
  /** Which callout the edit dialog loads — the Spaces fixture by default. */
  editedCallout: undefined as unknown,
  contributorCandidatesError: undefined as Error | undefined,
  editableSelection: undefined as unknown,
  editableSelectionLoading: false,
  selectionRead: vi.fn(),
  updatePost: vi.fn(),
  setReferences: vi.fn(),
  createCallout: vi.fn(),
  submittedUpdates: [] as Partial<CalloutFormValues>[],
  submittedCreations: [] as Partial<CalloutFormValues>[],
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

/** The callout being edited: a Spaces collection whose CUSTOM selection holds both ids. */
const editedCallout = {
  lookup: {
    callout: {
      id: 'callout-1',
      framing: {
        type: CalloutFramingType.Spaces,
        profile: { id: 'profile-1', displayName: 'Our spaces', description: '', tagsets: [], references: [] },
      },
      settings: {
        framing: {
          commentsEnabled: false,
          selection: { mode: CalloutSelectionMode.Custom, selectedIds: STORED },
        },
        contribution: {
          enabled: false,
          allowedTypes: [CalloutContributionType.Post],
          canAddContributions: [],
          commentsEnabled: false,
        },
      },
      contributionDefaults: {
        defaultDisplayName: '',
        postDescription: null,
        whiteboardContentAvailable: false,
      },
    },
  },
};

/** The same callout as a Contributors collection, whose CUSTOM selection holds both ids. */
const editedContributorsCallout = {
  lookup: {
    callout: {
      ...editedCallout.lookup.callout,
      framing: {
        type: CalloutFramingType.Contributors,
        profile: { id: 'profile-1', displayName: 'Our people', description: '', tagsets: [], references: [] },
      },
      settings: {
        ...editedCallout.lookup.callout.settings,
        framing: {
          commentsEnabled: false,
          selection: { mode: CalloutSelectionMode.Custom, selectedIds: STORED_CONTRIBUTORS },
        },
      },
    },
  },
};

vi.mock('@/core/apollo/generated-v2/apollo-hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('@/core/apollo/generated-v2/apollo-hooks')>()),
  useCalloutEditableSelectionQuery: (options: { skip: boolean }) => {
    harness.selectionRead(options);
    return { data: harness.editableSelection, loading: !options.skip && harness.editableSelectionLoading };
  },
  useCalloutFormSummaryQuery: () => ({ data: undefined, refetch: vi.fn() }),
  // the callout edit saves through the callout post's native writes
  useSettingsUpdateTemplatePostMutation: () => [harness.updatePost, { loading: false }],
  useCalloutSetReferencesMutation: () => [harness.setReferences],
  useSpaceSettingsUpsertLinkMutation: () => [vi.fn(async () => ({ data: {} }))],
  useSpaceSettingsDeleteLinkMutation: () => [vi.fn(async () => ({ data: {} }))],
  // the poll is the callout's post: its close/reopen is the native setPollStatus
  useCalloutSetPollStatusMutation: () => [vi.fn()],
}));

vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({
    space: { id: 'space-host', about: { membership: { roleSetID: 'role-set-1' } }, levelZeroSpaceId: 'space-host' },
    entitlements: [],
    permissions: { canUpdate: harness.spaceCanUpdate },
    loading: false,
  }),
}));

vi.mock('@/domain/space/hooks/useSubSpace', () => ({
  useSubSpace: () => ({
    subspace: { id: harness.subspaceId },
    permissions: { canUpdate: harness.subspaceCanUpdate },
    loading: false,
  }),
}));

vi.mock('@/main/routing/urlResolver/useUrlResolver', () => ({
  default: () => ({
    spaceId: harness.subspaceId || 'space-host',
    parentSpaceId: harness.subspaceId ? 'space-host' : undefined,
  }),
}));

vi.mock('@/domain/storage/StorageBucket/StorageConfigContext', () => ({
  StorageConfigContextProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useStorageConfigContext: () => ({ storageBucketId: 'bucket-1' }),
}));

vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => vi.fn() }));

vi.mock('@/main/crdPages/markdown/useMarkdownEditorIntegration', () => ({
  useMarkdownEditorIntegration: () => ({ onImageUpload: vi.fn(), iframeAllowedUrls: [], onError: vi.fn() }),
}));

vi.mock('@/main/crdPages/utils/useReferenceFileUpload', () => ({
  useReferenceFileUpload: () => ({ onUpload: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/calloutsSet/useCalloutCreation/useCalloutCreation', () => ({
  useCalloutCreation: () => ({ handleCreateCallout: harness.createCallout, loading: false }),
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/useWhiteboardDraft', () => ({
  useWhiteboardDraft: () => ({ loading: false, discard: vi.fn(), consumed: vi.fn(), handle: undefined }),
}));

vi.mock('@/domain/collaboration/mediaGallery/useUploadMediaGalleryVisuals', () => ({
  default: () => ({ uploadMediaGalleryVisuals: vi.fn(), uploading: false }),
}));

vi.mock('@/domain/collaboration/poll/hooks/usePollOptionManagement', () => ({
  usePollOptionManagement: () => ({}),
}));

vi.mock('@/domain/collaboration/calloutContributions/collaboraDocument/useRenameCollaboraDocument', () => ({
  useRenameCollaboraDocument: () => ({ rename: vi.fn() }),
}));

vi.mock('../hooks/useCrdSpaceContributors', () => ({
  useCrdSpaceContributors: () => ({ defaultType: undefined, getCards: () => [] }),
}));

/**
 * Mirrors the real hook's shape where it matters here: a failed query reports
 * `loading: false` with NO data, so its membership map is empty and every stored
 * id resolves ineligible — which is exactly the state in which the save path's
 * strip deletes the whole curated selection.
 */
vi.mock('./useSelectionCandidates', async importOriginal => {
  const actual = await importOriginal<typeof import('./useSelectionCandidates')>();
  return {
    ...actual,
    useSelectionCandidates: ({ spaceId }: { spaceId: string | undefined }) => {
      const members = !harness.contributorCandidatesError && spaceId === 'space-host' ? [MEMBER] : [];
      return {
        candidates: members.map(id => ({ id, displayName: id, kind: 'user' as const })),
        loading: false,
        error: harness.contributorCandidatesError,
        resolveChips: (selectedIds: string[]) =>
          selectedIds.map(id =>
            members.includes(id)
              ? { kind: 'user' as const, userId: id, displayName: id, eligible: true }
              : { kind: 'virtualContributor' as const, id, displayName: id, eligible: false }
          ),
        refetch: vi.fn(),
      };
    },
  };
});

/**
 * The candidate model. Only `RESOLVABLE` is in the account, so `UNRESOLVABLE` is
 * exactly the id 025's strip would have deleted.
 */
vi.mock('./useAccountSpaceCandidates', () => ({
  useAccountSpaceCandidates: (options: { hostSpaceId: string | undefined; skip?: boolean }) => {
    harness.candidateOptions.push(options);
    const resolved =
      options.skip || harness.candidatesLoading || harness.candidatesError
        ? []
        : [
            {
              id: RESOLVABLE,
              displayName: 'Resolvable space',
              level: SpaceLevel.L1,
              ancestorPath: [],
              isHost: false,
              inHostTree: false,
              hasNameClash: false,
            },
          ];
    return {
      candidates: resolved,
      loading: harness.candidatesLoading,
      error: harness.candidatesError,
      refetch: harness.candidateRefetch,
    };
  },
}));

/** Spy on what the connector actually submits, then run the real mapper. */
vi.mock('./calloutFormMapper', async importOriginal => {
  const actual = await importOriginal<typeof import('./calloutFormMapper')>();
  return {
    ...actual,
    mapFormToCalloutCreationInput: (
      values: Parameters<typeof actual.mapFormToCalloutCreationInput>[0],
      options: never
    ) => {
      harness.submittedCreations.push(values);
      return actual.mapFormToCalloutCreationInput(values, options);
    },
  };
});

// The edit save hands the stripped selection to calloutSelectionWrites: the submitted value is recorded there.
vi.mock('./calloutSelectionWrites', async importOriginal => {
  const actual = await importOriginal<typeof import('./calloutSelectionWrites')>();
  return {
    calloutSelectionWrites: (...args: Parameters<typeof actual.calloutSelectionWrites>) => {
      harness.submittedUpdates.push(args[1]);
      return actual.calloutSelectionWrites(...args);
    },
  };
});

// The native callout model serves no stored selection yet (server read gap): the fixture's stands in for it.
vi.mock('./dataMappers/mapCalloutDetailsToFormValues', async importOriginal => {
  const actual = await importOriginal<typeof import('./dataMappers/mapCalloutDetailsToFormValues')>();
  type Fixture = { settings: { framing: { selection?: { mode: CalloutSelectionMode; selectedIds: string[] } } } };
  return {
    ...actual,
    mapCalloutModelToEditFormValues: (callout: Fixture) => ({
      ...actual.mapCalloutModelToEditFormValues(callout as never),
      selectionMode: callout.settings.framing.selection?.mode === CalloutSelectionMode.Custom ? 'custom' : 'auto',
      selectedIds: callout.settings.framing.selection?.selectedIds ?? [],
    }),
  };
});

/** Create mode has no server prefill, so the stored selection arrives from a template. */
vi.mock('@/main/crdPages/templates/loadCalloutTemplateFormValues', () => ({
  useLoadCalloutTemplateFormValues: () => () =>
    Promise.resolve({
      title: 'Our spaces',
      framingChip: 'spaces',
      selectionMode: 'custom',
      selectedIds: STORED,
    } satisfies Partial<CalloutFormValues>),
}));

vi.mock('./ResponseDefaultsConnector', () => ({ ResponseDefaultsConnector: () => null }));
vi.mock('./TemplateImportConnector', () => ({ TemplateImportConnector: () => null }));

const { CalloutFormConnector } = await import('./CalloutFormConnector');
const { CalloutEditConnector } = await import('./CalloutEditConnector');

// The spaces kind carries its own switch label since 084 T106; the
// contributors kind keeps `forms.selection.label` (FR-021).
const MANUAL_SELECTION_SWITCH = 'forms.selection.spaces.switchLabel';

const renderEdit = async (title = 'Our spaces') => {
  const view = render(
    <CalloutFormConnector
      open={true}
      onOpenChange={vi.fn()}
      mode="edit"
      calloutId="callout-1"
      calloutsSetId="set-1"
      editCallout={(harness.editedCallout as typeof editedCallout).lookup.callout as never}
    />
  );
  await waitFor(() => expect(screen.getByLabelText('forms.titleLabel')).toHaveValue(title));
  return view;
};

const renderCreate = async (allowSpaces = false) => {
  render(
    <CalloutFormConnector
      open={true}
      onOpenChange={vi.fn()}
      mode="create"
      calloutsSetId="set-1"
      defaultTemplateId="template-1"
      restrictions={allowSpaces ? { allowedFramingChips: ['spaces'] } : undefined}
    />
  );
  await waitFor(() => expect(screen.getByLabelText('forms.titleLabel')).toHaveValue('Our spaces'));
};

const submit = async (name: RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });

const save = () => submit(/forms\.save/i);
const publish = () => submit(/forms\.publish/i);

beforeEach(() => {
  harness.spaceCanUpdate = true;
  harness.subspaceId = '';
  harness.subspaceCanUpdate = true;
  harness.candidateOptions = [];
  harness.candidatesLoading = false;
  harness.candidatesError = undefined;
  harness.editedCallout = editedCallout;
  harness.contributorCandidatesError = undefined;
  harness.editableSelection = undefined;
  harness.editableSelectionLoading = false;
  harness.selectionRead.mockClear();
  harness.candidateRefetch = vi.fn();
  harness.submittedUpdates = [];
  harness.submittedCreations = [];
  harness.updatePost = vi.fn().mockResolvedValue({ data: {} });
  harness.setReferences = vi.fn().mockResolvedValue({ data: {} });
  harness.createCallout = vi.fn().mockResolvedValue({ id: 'callout-2' });
});

describe('CalloutFormConnector — the spaces selection is submitted unchanged (FR-014)', () => {
  test.each([true, false])('mounts the picker using the host subspace UPDATE verdict (%s)', async canUpdate => {
    harness.subspaceId = 'host-subspace';
    harness.subspaceCanUpdate = canUpdate;
    harness.spaceCanUpdate = !canUpdate;
    await renderEdit();

    expect(harness.candidateOptions.at(-1)).toEqual({ hostSpaceId: 'host-subspace', skip: !canUpdate });
    expect(!!screen.queryByRole('switch', { name: MANUAL_SELECTION_SWITCH })).toBe(canUpdate);
  });

  test('on update, including an id with no candidate entry', async () => {
    await renderEdit();
    await save();

    expect(harness.submittedUpdates).toHaveLength(1);
    expect(harness.submittedUpdates[0].selectedIds).toEqual(STORED);
  });

  test('on create, including an id with no candidate entry', async () => {
    await renderCreate();
    await publish();

    expect(harness.submittedCreations).toHaveLength(1);
    expect(harness.submittedCreations[0].selectedIds).toEqual(STORED);
  });

  test('keeps the Spaces controls visible for a creator without host UPDATE and skips the candidate read', async () => {
    harness.spaceCanUpdate = false;
    await renderCreate(true);

    const selection = screen.getByRole('switch', { name: MANUAL_SELECTION_SWITCH });
    expect(selection).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByLabelText('forms.selection.spacePicker.searchAriaLabel')).toBeInTheDocument();
    expect(screen.getByText('forms.selection.spacePicker.accountEmpty')).toBeInTheDocument();
    expect(screen.queryByText('forms.selection.spacePicker.loadFailed')).not.toBeInTheDocument();
    expect(harness.candidateOptions.at(-1)).toEqual({ hostSpaceId: 'space-host', skip: true });
    expect(harness.candidateOptions.every(options => options.skip)).toBe(true);
  });

  test('while the candidate query is still loading', async () => {
    harness.candidatesLoading = true;
    await renderEdit();
    await save();

    expect(harness.submittedUpdates[0].selectedIds).toEqual(STORED);
  });

  // The regression this file exists for: `loading === false` with `data === undefined`
  // used to be indistinguishable from "resolved, and this account has no spaces",
  // which is the state in which a strip deletes the entire curated selection.
  test('when the candidate query has errored', async () => {
    harness.candidatesError = new Error('Forbidden');
    await renderEdit();
    await save();

    expect(harness.submittedUpdates[0].selectedIds).toEqual(STORED);
  });

  test('when the candidate query was never issued', async () => {
    harness.spaceCanUpdate = false;
    await renderEdit();
    await save();

    expect(harness.candidateOptions.every(o => o.skip)).toBe(true);
    expect(harness.submittedUpdates[0].selectedIds).toEqual(STORED);
  });

  // The admin removes the offending chip explicitly; nothing is dropped for them.
  // RED against the self-healing strip of rejected alternative A24.
  test('and still unchanged on the retry after the server rejects the save', async () => {
    harness.updatePost = vi.fn().mockRejectedValueOnce(new Error('out of account')).mockResolvedValue({ data: {} });

    await renderEdit();
    // an edit, so the save writes the post
    fireEvent.change(screen.getByLabelText('forms.titleLabel'), { target: { value: 'Our renamed spaces' } });
    await save();

    expect(harness.candidateRefetch).toHaveBeenCalled();

    await save();

    expect(harness.submittedUpdates).toHaveLength(2);
    expect(harness.submittedUpdates[1].selectedIds).toEqual(STORED);
  });
});

test.each([
  {
    fixture: editedContributorsCallout,
    type: 'ContributorsContent',
    collection: 'contributors',
    visible: MEMBER,
    stored: STORED_CONTRIBUTORS,
  },
  {
    fixture: editedCallout,
    type: 'SpacesContent',
    collection: 'spaces',
    visible: RESOLVABLE,
    stored: STORED,
  },
])(
  'fills the editor from the stored $type selection and writes only the explicit removal',
  async ({ fixture, type, collection, visible, stored }) => {
    const callout = fixture.lookup.callout;
    const displayRead = {
      ...callout,
      settings: {
        ...callout.settings,
        framing: {
          ...callout.settings.framing,
          selection: { mode: CalloutSelectionMode.Custom, selectedIds: [visible] },
        },
      },
    };
    harness.editableSelection = {
      post: {
        id: callout.id,
        content: {
          __typename: type,
          selectedIds: stored,
          [collection]: [{ id: visible }],
        },
      },
    };
    render(
      <CalloutEditConnector
        open={true}
        onOpenChange={vi.fn()}
        calloutId={callout.id}
        calloutsSetId="set-1"
        editCallout={displayRead as never}
      />
    );
    expect(harness.selectionRead).toHaveBeenLastCalledWith({
      variables: { id: callout.id },
      skip: false,
      fetchPolicy: 'no-cache',
    });

    const unavailable = await screen.findByText('forms.selection.noLongerAvailable');
    fireEvent.click(within(unavailable.closest('li') as HTMLElement).getByRole('button'));
    await save();
    expect(harness.setReferences).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        variables: { owner: callout.id, role: 'item', targets: [visible] },
      })
    );
  }
);

test('keeps the editor draft when the callout refresh switches the selection mode to Custom', async () => {
  const custom = editedCallout.lookup.callout;
  const automatic = {
    ...custom,
    settings: {
      ...custom.settings,
      framing: {
        ...custom.settings.framing,
        selection: { mode: CalloutSelectionMode.Auto, selectedIds: [] },
      },
    },
  };
  const editor = (callout: typeof automatic | typeof custom) => (
    <CalloutEditConnector
      open={true}
      onOpenChange={vi.fn()}
      calloutId={callout.id}
      calloutsSetId="set-1"
      editCallout={callout as never}
    />
  );
  const { rerender } = render(editor(automatic));
  await waitFor(() => expect(screen.getByLabelText('forms.titleLabel')).toHaveValue('Our spaces'));
  fireEvent.change(screen.getByLabelText('forms.titleLabel'), { target: { value: 'Our draft' } });

  harness.editableSelectionLoading = true;
  rerender(editor(custom));

  expect(screen.getByLabelText('forms.titleLabel')).toHaveValue('Our draft');
  expect(screen.queryByText('forms.selection.loading')).not.toBeInTheDocument();
});

describe('CalloutFormConnector — the saved contributor selection', () => {
  test('keeps already-selected contributors when saving unrelated changes', async () => {
    harness.editedCallout = editedContributorsCallout;
    await renderEdit('Our people');
    fireEvent.change(screen.getByLabelText('forms.titleLabel'), { target: { value: 'Our renamed roster' } });
    await save();

    expect(harness.updatePost).toHaveBeenCalledOnce();
    expect(harness.setReferences).not.toHaveBeenCalled();
    expect(harness.submittedUpdates[0].selectedIds).toEqual(STORED_CONTRIBUTORS);
  });

  test('removes only the unavailable contributor the editor removes', async () => {
    harness.subspaceId = 'host-subspace';
    harness.editedCallout = editedContributorsCallout;
    const { unmount } = await renderEdit('Our people');
    const unavailable = screen.getByText('forms.selection.noLongerAvailable');
    fireEvent.click(
      within(unavailable.closest('li') as HTMLElement).getByRole('button', { name: 'forms.selection.removeAriaLabel' })
    );
    await save();

    const { targets } = harness.setReferences.mock.calls[0][0].variables;
    expect(harness.setReferences.mock.calls[0][0].variables).toEqual({ owner: 'callout-1', role: 'item', targets });
    expect(targets).toEqual([MEMBER]);
    const savedSelection = { mode: CalloutSelectionMode.Custom, selectedIds: targets };
    unmount();

    const callout = editedContributorsCallout.lookup.callout;
    harness.editedCallout = {
      lookup: {
        callout: {
          ...callout,
          settings: { ...callout.settings, framing: { ...callout.settings.framing, selection: savedSelection } },
        },
      },
    };
    await renderEdit('Our people');
    expect(screen.getAllByText(MEMBER).length).toBeGreaterThan(0);
    expect(screen.queryByText('forms.selection.noLongerAvailable')).not.toBeInTheDocument();
  });

  test('keeps the selection if the candidate query fails', async () => {
    harness.editedCallout = editedContributorsCallout;
    harness.contributorCandidatesError = new Error('Forbidden');
    await renderEdit('Our people');
    await save();

    expect(harness.setReferences).not.toHaveBeenCalled();
    expect(harness.submittedUpdates[0].selectedIds).toEqual(STORED_CONTRIBUTORS);
  });
});

/**
 * FR-009a: a callout creator who has since been demoted still holds UPDATE on the
 * callout and can open this dialog, but holds no UPDATE on the space — which is
 * what `accountSpaces` is gated on. The remedy is deletion, not a degraded screen:
 * the block is not rendered, so there is nothing to explain and no query to fail.
 */
describe('CalloutFormConnector — a non-admin editor in edit mode', () => {
  test('is not shown the manual-selection block at all', async () => {
    harness.spaceCanUpdate = false;
    await renderEdit();

    expect(screen.queryByRole('switch', { name: MANUAL_SELECTION_SWITCH })).toBeNull();
    // The spaces framing editor still rendered — without this the absence above
    // would also pass for a form that rendered no framing editor whatsoever.
    expect(screen.getByRole('switch', { name: 'forms.cardVariant.label' })).toBeInTheDocument();
  });

  test('is shown it when they are a space admin', async () => {
    await renderEdit();

    expect(screen.getByRole('switch', { name: MANUAL_SELECTION_SWITCH })).toBeInTheDocument();
  });
});

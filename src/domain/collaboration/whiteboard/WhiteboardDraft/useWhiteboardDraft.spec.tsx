import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WhiteboardDraftHandle } from './useWhiteboardDraft';
import { useWhiteboardDraft } from './useWhiteboardDraft';

const createDraft = vi.fn();
const deleteDraft = vi.fn();
const readSourceDefault = vi.fn();
const notify = vi.fn();

vi.mock('@/core/apollo/generated-v2/apollo-hooks', () => ({
  useWhiteboardCreateDraftMutation: () => [createDraft],
  useWhiteboardDeleteDocumentMutation: () => [deleteDraft],
  useWhiteboardDraftSourceDefaultLazyQuery: () => [readSourceDefault],
}));
vi.mock('@/core/ui/notifications/useNotification', () => ({ useNotification: () => notify }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const sourceDocuments = (...nodes: { id: string; role: string; docType: string }[]) => ({
  data: { subtree: { edges: nodes.map(node => ({ node })) } },
});

const persisted: WhiteboardDraftHandle = {
  whiteboardID: '441d908f-b51a-4af5-a24e-414e5c428ecf',
  sourceKey: ':',
};

describe('useWhiteboardDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createDraft.mockResolvedValue({ data: { createDocument: { node: { id: persisted.whiteboardID } } } });
    deleteDraft.mockResolvedValue({ data: { deleteDocument: { deletedId: persisted.whiteboardID } } });
  });

  it('does not create a draft until editing is explicitly requested', () => {
    renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'e578f237-1a63-49ef-ab63-f35254429e64' },
        onHandleChange: vi.fn(),
      })
    );

    expect(createDraft).not.toHaveBeenCalled();
    expect(readSourceDefault).not.toHaveBeenCalled();
  });

  it('materializes by identifiers only and coalesces concurrent requests', async () => {
    const onHandleChange = vi.fn();
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'e578f237-1a63-49ef-ab63-f35254429e64' },
        onHandleChange,
      })
    );

    await act(async () => {
      const [first, second] = await Promise.all([result.current.materialize(), result.current.materialize()]);
      expect(first?.whiteboardID).toBe(persisted.whiteboardID);
      expect(second?.whiteboardID).toBe(persisted.whiteboardID);
    });

    expect(createDraft).toHaveBeenCalledOnce();
    const variables = createDraft.mock.calls[0][0].variables;
    expect(variables).toMatchObject({ parent: 'e578f237-1a63-49ef-ab63-f35254429e64' });
    expect(variables).not.toHaveProperty('content');
    expect(variables).not.toHaveProperty('yjs');
    expect(onHandleChange).toHaveBeenCalledWith(persisted);
  });

  it('creates a callouts set draft as a native draft Document under the callouts set space, named as legacy', async () => {
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'e578f237-1a63-49ef-ab63-f35254429e64' },
        onHandleChange: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.materialize();
    });

    expect(createDraft).toHaveBeenCalledWith({
      variables: {
        parent: 'e578f237-1a63-49ef-ab63-f35254429e64',
        displayName: 'Whiteboard draft',
        draftPurpose: 'CALLOUT_DRAFT',
        sourceDocument: undefined,
      },
    });
    expect(readSourceDefault).not.toHaveBeenCalled();
  });

  it('copies a source whiteboard as the native sourceDocument', async () => {
    const onHandleChange = vi.fn();
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'e578f237-1a63-49ef-ab63-f35254429e64' },
        onHandleChange,
        source: { sourceWhiteboardID: '0f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d' },
      })
    );

    await act(async () => {
      await result.current.materialize();
    });

    expect(createDraft).toHaveBeenCalledWith({
      variables: expect.objectContaining({ sourceDocument: '0f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d' }),
    });
    expect(onHandleChange).toHaveBeenCalledWith({
      whiteboardID: persisted.whiteboardID,
      sourceKey: '0f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d:',
    });
  });

  it.each([
    {
      name: "copies a source callout's whiteboard default, its post's RESPONSE_DEFAULT whiteboard document",
      documents: [
        { id: 'framing-doc', role: 'CONTENT', docType: 'EXCALIDRAW' },
        { id: 'office-default', role: 'RESPONSE_DEFAULT', docType: 'OFFICE_SHEET' },
        { id: 'whiteboard-default', role: 'RESPONSE_DEFAULT', docType: 'EXCALIDRAW' },
      ],
      sourceDocument: 'whiteboard-default',
    },
    {
      name: 'starts blank when the source callout has no whiteboard default',
      documents: [{ id: 'framing-doc', role: 'CONTENT', docType: 'EXCALIDRAW' }],
      sourceDocument: undefined,
    },
  ])('$name', async ({ documents, sourceDocument }) => {
    readSourceDefault.mockResolvedValue(sourceDocuments(...documents));
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'e578f237-1a63-49ef-ab63-f35254429e64' },
        onHandleChange: vi.fn(),
      })
    );

    let materialized: WhiteboardDraftHandle | undefined;
    await act(async () => {
      materialized = await result.current.materialize({ sourceCalloutID: 'callout-1' });
    });

    expect(readSourceDefault).toHaveBeenCalledWith({ variables: { post: 'callout-1' } });
    expect(createDraft).toHaveBeenCalledWith({
      variables: {
        parent: 'e578f237-1a63-49ef-ab63-f35254429e64',
        displayName: 'Whiteboard draft',
        draftPurpose: 'CALLOUT_DRAFT',
        sourceDocument,
      },
    });
    expect(materialized).toEqual({ whiteboardID: persisted.whiteboardID, sourceKey: ':callout-1' });
  });

  it('shows the refusal and creates no draft when the source callout is not readable', async () => {
    readSourceDefault.mockResolvedValue({ data: { subtree: null } });
    const onHandleChange = vi.fn();
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'e578f237-1a63-49ef-ab63-f35254429e64' },
        onHandleChange,
      })
    );

    let materialized: WhiteboardDraftHandle | undefined;
    await act(async () => {
      materialized = await result.current.materialize({ sourceCalloutID: 'callout-1' });
    });

    expect(notify).toHaveBeenCalledWith('apollo.errors.userMessages.authorization.forbiddenPolicy', 'error');
    expect(createDraft).not.toHaveBeenCalled();
    expect(materialized).toBeUndefined();
    expect(onHandleChange).not.toHaveBeenCalled();
  });

  it("creates a template form's draft under its template owner", async () => {
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'templatesSet', id: '3b0c7a1e-2d4f-4b6a-9c8e-1f2a3b4c5d6e' },
        onHandleChange: vi.fn(),
      })
    );

    let materialized: WhiteboardDraftHandle | undefined;
    await act(async () => {
      materialized = await result.current.materialize();
    });

    expect(materialized?.whiteboardID).toBe(persisted.whiteboardID);
    expect(createDraft).toHaveBeenCalledWith({
      variables: {
        parent: '3b0c7a1e-2d4f-4b6a-9c8e-1f2a3b4c5d6e',
        displayName: 'Whiteboard draft',
        draftPurpose: 'TEMPLATE_DRAFT',
        sourceDocument: undefined,
      },
    });
  });

  it('does not create anything without an owning scope id', async () => {
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'templatesSet' },
        onHandleChange: vi.fn(),
      })
    );

    let materialized: WhiteboardDraftHandle | undefined;
    await act(async () => {
      materialized = await result.current.materialize();
    });
    expect(materialized).toBeUndefined();
    expect(createDraft).not.toHaveBeenCalled();
  });

  it('keeps the handle when explicit cleanup fails', async () => {
    deleteDraft.mockRejectedValueOnce(new Error('unavailable'));
    const onHandleChange = vi.fn();
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: '9d49e682-d9c2-4eb6-8f0a-578c8a435b16' },
        handle: persisted,
        onHandleChange,
      })
    );

    let discarded = true;
    await act(async () => {
      discarded = await result.current.discard();
    });
    expect(discarded).toBe(false);
    expect(onHandleChange).not.toHaveBeenCalledWith(undefined);
  });

  it('explicit cleanup deletes the draft Document by its id', async () => {
    const onHandleChange = vi.fn();
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: '6c46a115-86e9-4c7d-a35b-3e9748158466' },
        handle: persisted,
        onHandleChange,
      })
    );

    await act(async () => {
      await result.current.discard();
    });

    expect(deleteDraft).toHaveBeenCalledWith({ variables: { id: persisted.whiteboardID } });
    expect(onHandleChange).toHaveBeenCalledWith(undefined);
  });

  it('never calls delete when there is no draft handle', async () => {
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'bc91c40d-f58d-49af-9618-e482fa77c415' },
        onHandleChange: vi.fn(),
      })
    );

    let discarded = false;
    await act(async () => {
      discarded = await result.current.discard();
    });
    expect(discarded).toBe(true);
    expect(deleteDraft).not.toHaveBeenCalled();
  });

  it('waits for in-flight materialization before explicit discard', async () => {
    let resolveCreate: ((value: unknown) => void) | undefined;
    createDraft.mockReturnValueOnce(
      new Promise(resolve => {
        resolveCreate = resolve;
      })
    );
    const onHandleChange = vi.fn();
    const { result } = renderHook(() =>
      useWhiteboardDraft({
        scope: { type: 'calloutsSet', id: 'bc91c40d-f58d-49af-9618-e482fa77c415' },
        onHandleChange,
      })
    );

    await act(async () => {
      const materializing = result.current.materialize();
      const discarding = result.current.discard();
      resolveCreate?.({
        data: { createDocument: { node: { id: persisted.whiteboardID } } },
      });
      await materializing;
      await discarding;
    });

    expect(deleteDraft).toHaveBeenCalledWith({ variables: { id: persisted.whiteboardID } });
    expect(onHandleChange).toHaveBeenLastCalledWith(undefined);
  });

  it('retains a newly materialized handle until the parent commits it', async () => {
    const onHandleChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ handle }: { handle?: WhiteboardDraftHandle }) =>
        useWhiteboardDraft({
          scope: { type: 'calloutsSet', id: '80c59089-c435-45ae-9862-fda57c0a5a35' },
          handle,
          onHandleChange,
        }),
      { initialProps: { handle: undefined as WhiteboardDraftHandle | undefined } }
    );

    await act(async () => {
      await result.current.materialize();
    });
    rerender({ handle: undefined });
    await act(async () => {
      await result.current.discard();
    });

    expect(deleteDraft).toHaveBeenCalledWith({ variables: { id: persisted.whiteboardID } });
  });
});

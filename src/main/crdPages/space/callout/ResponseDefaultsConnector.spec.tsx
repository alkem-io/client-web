/** @vitest-environment jsdom */
import { ApolloClient, ApolloLink, ApolloProvider, Observable } from '@apollo/client';
import { act, fireEvent, render as renderWithTestingLibrary, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createV2Cache } from '@/core/apollo/v2/createV2ApolloClient';
import type { ContributionDefaults } from '@/crd/forms/callout/types';

const harness = vi.hoisted(() => ({
  applyDraft: vi.fn(),
  onCancel: undefined as (() => Promise<boolean>) | undefined,
  dialogOpenChange: undefined as ((open: boolean) => void) | undefined,
  whiteboardApplyDraft: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/domain/space/context/useSpace', () => ({
  useSpace: () => ({ space: { accountId: 'account-1' } }),
}));

vi.mock('@/main/crdPages/templates/settingsTemplates/useReportTemplateFailure', () => ({
  useReportTemplateFailure: () => vi.fn(),
}));

vi.mock('@/crd/forms/callout/ResponseDefaultsDialog', () => ({
  ResponseDefaultsDialog: ({
    open,
    templateSlot,
    whiteboardSlot,
    onCancel,
    onOpenChange,
    values,
  }: {
    open: boolean;
    templateSlot?: (args: { applyDraft: typeof harness.applyDraft }) => ReactNode;
    whiteboardSlot?: (args: {
      draft: ContributionDefaults;
      applyDraft: typeof harness.whiteboardApplyDraft;
    }) => ReactNode;
    onCancel?: () => Promise<boolean>;
    onOpenChange: (open: boolean) => void;
    values: ContributionDefaults;
  }) => {
    harness.onCancel = onCancel;
    harness.dialogOpenChange = onOpenChange;
    return open ? (
      <>
        <input aria-label="response-defaults-editor" />
        {templateSlot?.({ applyDraft: harness.applyDraft })}
        {whiteboardSlot?.({ draft: values, applyDraft: harness.whiteboardApplyDraft })}
      </>
    ) : null;
  },
}));

vi.mock('@/domain/collaboration/whiteboard/WhiteboardDraft/WhiteboardDraftEditor', () => ({
  WhiteboardDraftEditor: () => <div data-testid="whiteboard-draft-editor" />,
}));

import { ResponseDefaultsConnector } from './ResponseDefaultsConnector';

const values = {
  defaultDisplayName: '',
  postDescription: '',
  whiteboardContentAvailable: false,
};

let operations: { name: string; kind?: string }[];

function render(element: ReactNode) {
  const client = new ApolloClient({
    cache: createV2Cache(),
    link: new ApolloLink(
      operation =>
        new Observable(observer => {
          const {
            operationName: name,
            variables: { kind },
          } = operation;
          operations.push({ name, kind });
          const pageInfo = { __typename: 'PageInfo', hasNextPage: false, endCursor: null };
          const template = {
            __typename: 'Template',
            id: 'template-1',
            kind,
            url: null,
            tags: [],
            about: { __typename: 'About', displayName: 'Saved template', description: null, card: [] },
          };
          if (name === 'SettingsPostTemplates') observer.next({ data: { templates: [template] } });
          if (name === 'SettingsPostTemplateLibrary') {
            observer.next({ data: { library: { __typename: 'NodeConnection', edges: [], pageInfo } } });
          }
          if (name === 'ResponseDefaultTemplateBody') {
            observer.next({
              data: {
                node: {
                  ...template,
                  about: {
                    __typename: 'About',
                    response: [{ __typename: 'AboutFacet', name: 'response_default', value: 'memo template body' }],
                  },
                },
              },
            });
          }
          if (name === 'ResponseDefaultWhiteboardPreview') {
            observer.next({
              data: {
                subtree: {
                  __typename: 'NodeConnection',
                  edges: [
                    {
                      __typename: 'NodeEdge',
                      node: { __typename: 'Document', id: 'board', docType: 'EXCALIDRAW', preview: null },
                    },
                  ],
                },
              },
            });
          }
          observer.complete();
        })
    ),
  });
  const Wrapper = ({ children }: PropsWithChildren) => <ApolloProvider client={client}>{children}</ApolloProvider>;
  return renderWithTestingLibrary(element, { wrapper: Wrapper });
}

describe('ResponseDefaultsConnector template boundaries', () => {
  beforeEach(() => {
    harness.applyDraft.mockReset();
    harness.onCancel = undefined;
    harness.dialogOpenChange = undefined;
    harness.whiteboardApplyDraft.mockReset();
    operations = [];
  });

  it('loads native templates only once the picker opens and applies the response text to the local draft', async () => {
    const props = { onOpenChange: vi.fn(), type: 'memo' as const, values, onSave: vi.fn(), spaceId: 'space-1' };
    const { rerender } = render(<ResponseDefaultsConnector {...props} open={false} />);
    await act(async () => {});
    expect(operations).toEqual([]);
    rerender(<ResponseDefaultsConnector {...props} open={true} />);
    expect(screen.getByRole('textbox', { name: 'response-defaults-editor' })).toBeVisible();
    await act(async () => {});
    expect(operations).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'responseDefaults.templatePlaceholder' }));
    await screen.findByRole('button', { name: 'card.preview: Saved template' });
    expect(operations).toHaveLength(3);
    expect(operations).toContainEqual({ name: 'SettingsPostTemplates', kind: 'RESPONSE_DEFAULT' });
    expect(operations.filter(operation => operation.name === 'SettingsPostTemplateLibrary')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'card.use' }));
    await waitFor(() => expect(harness.applyDraft).toHaveBeenCalledWith({ postDescription: 'memo template body' }));
    expect(operations.filter(operation => operation.name === 'ResponseDefaultTemplateBody')).toHaveLength(1);
    expect(props.onSave).not.toHaveBeenCalled();
  });

  it('applies a whiteboard template by source id without snapshot bytes', async () => {
    const consoleError = vi.spyOn(console, 'error');
    try {
      render(
        <ResponseDefaultsConnector
          open={true}
          onOpenChange={vi.fn()}
          type="whiteboard"
          values={values}
          onSave={vi.fn()}
          spaceId="space-1"
        />
      );
      fireEvent.click(screen.getByRole('button', { name: 'responseDefaults.templatePlaceholder' }));
      await screen.findByRole('button', { name: 'card.preview: Saved template' });
      expect(operations).toHaveLength(3);
      expect(operations).toContainEqual({ name: 'SettingsPostTemplates', kind: 'DOCUMENT' });
      fireEvent.click(screen.getByRole('button', { name: 'card.preview: Saved template' }));
      expect(await screen.findByText('preview.whiteboard.empty')).toBeVisible();
      expect(operations).toHaveLength(4);
      expect(operations[3]?.name).toBe('ResponseDefaultWhiteboardPreview');
      fireEvent.click(screen.getByRole('button', { name: 'card.use' }));
      await waitFor(() =>
        expect(harness.applyDraft).toHaveBeenCalledWith({
          sourceWhiteboardId: 'board',
          sourceCalloutId: undefined,
          whiteboardContentAvailable: true,
          clearWhiteboardContent: false,
        })
      );
      const appliedDraft = harness.applyDraft.mock.calls[0]?.[0];
      expect(appliedDraft).toHaveProperty('sourceCalloutId', undefined);
      // The template supersedes a native whiteboard draft made earlier (the submit prefers a draft).
      expect(appliedDraft).toHaveProperty('whiteboardDraft', undefined);
      expect(appliedDraft).not.toHaveProperty('whiteboardContent');
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it('does not delete an already accepted draft when the dialog is reopened and cancelled', async () => {
    const discard = vi.fn().mockResolvedValue(true);
    const acceptedDraft = {
      whiteboardID: 'whiteboard-draft-1',
      sourceKey: ':',
    };

    render(
      <ResponseDefaultsConnector
        open={true}
        onOpenChange={vi.fn()}
        type="whiteboard"
        values={{
          ...values,
          whiteboardContentAvailable: true,
          whiteboardDraft: acceptedDraft,
        }}
        onSave={vi.fn()}
        whiteboardDraft={{
          handle: acceptedDraft,
          loading: false,
          materialize: vi.fn(),
          discard,
          consumed: vi.fn(),
        }}
      />
    );

    await waitFor(() => expect(harness.onCancel).toBeDefined());
    await expect(harness.onCancel?.()).resolves.toBe(true);
    expect(discard).not.toHaveBeenCalled();
  });

  it('discards a materialized draft when cancellation precedes the parent handle commit', async () => {
    const materialized = {
      whiteboardID: 'whiteboard-draft-uncommitted',
      sourceKey: ':',
    };
    const discard = vi.fn().mockResolvedValue(true);

    render(
      <ResponseDefaultsConnector
        open={true}
        onOpenChange={vi.fn()}
        type="whiteboard"
        values={values}
        onSave={vi.fn()}
        whiteboardDraft={{
          handle: undefined,
          loading: false,
          materialize: vi.fn().mockResolvedValue(materialized),
          discard,
          consumed: vi.fn(),
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'framing.edit' }));
    await waitFor(() =>
      expect(harness.whiteboardApplyDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          whiteboardDraft: materialized,
        })
      )
    );
    await act(async () => {
      await expect(harness.onCancel?.()).resolves.toBe(true);
    });

    expect(discard).toHaveBeenCalledOnce();
  });

  it('seeds the draft from the callout that stores the default being edited', async () => {
    const materialize = vi.fn().mockResolvedValue({ whiteboardID: 'draft-1', sourceKey: ':callout-1' });

    render(
      <ResponseDefaultsConnector
        open={true}
        onOpenChange={vi.fn()}
        type="whiteboard"
        values={{ ...values, whiteboardContentAvailable: true }}
        onSave={vi.fn()}
        existingDefaultSourceCalloutId="callout-1"
        whiteboardDraft={{
          handle: undefined,
          loading: false,
          materialize,
          discard: vi.fn().mockResolvedValue(true),
          consumed: vi.fn(),
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'framing.edit' }));

    // Without the seed the server would materialize a blank board, so saving would
    // silently replace the stored default with an empty one.
    await waitFor(() => expect(materialize).toHaveBeenCalledWith({ sourceCalloutID: 'callout-1' }));
  });

  it('prefers a picked template over the stored default as the draft seed', async () => {
    const materialize = vi.fn().mockResolvedValue({ whiteboardID: 'draft-2', sourceKey: 'template-wb:' });

    render(
      <ResponseDefaultsConnector
        open={true}
        onOpenChange={vi.fn()}
        type="whiteboard"
        values={{ ...values, whiteboardContentAvailable: true, sourceWhiteboardId: 'template-wb' }}
        onSave={vi.fn()}
        existingDefaultSourceCalloutId="callout-1"
        whiteboardDraft={{
          handle: undefined,
          loading: false,
          materialize,
          discard: vi.fn().mockResolvedValue(true),
          consumed: vi.fn(),
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'framing.edit' }));

    await waitFor(() =>
      expect(materialize).toHaveBeenCalledWith({ sourceWhiteboardID: 'template-wb', sourceCalloutID: undefined })
    );
  });

  it('does not reopen the editor when materialization finishes after the dialog closes', async () => {
    let resolveMaterialize: ((value: { whiteboardID: string; sourceKey: string }) => void) | undefined;
    const materialized = {
      whiteboardID: 'whiteboard-draft-2',
      sourceKey: ':',
    };
    const materialize = vi.fn(
      () =>
        new Promise<{ whiteboardID: string; sourceKey: string }>(resolve => {
          resolveMaterialize = resolve;
        })
    );
    const onOpenChange = vi.fn();

    render(
      <ResponseDefaultsConnector
        open={true}
        onOpenChange={onOpenChange}
        type="whiteboard"
        values={values}
        onSave={vi.fn()}
        whiteboardDraft={{
          handle: materialized,
          loading: false,
          materialize,
          discard: vi.fn().mockResolvedValue(true),
          consumed: vi.fn(),
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'framing.edit' }));
    act(() => harness.dialogOpenChange?.(false));
    await act(async () => resolveMaterialize?.(materialized));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(harness.whiteboardApplyDraft).not.toHaveBeenCalled();
    expect(screen.queryByTestId('whiteboard-draft-editor')).not.toBeInTheDocument();
  });
});

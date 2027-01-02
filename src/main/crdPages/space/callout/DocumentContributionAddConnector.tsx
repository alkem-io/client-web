import { ApolloError, useApolloClient } from '@apollo/client';
import { FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCalloutCreateResponseMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler, useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { promiseAllSettledThrottled } from '@/core/utils/promiseAllSettledThrottled';
import { ContributionAddCard } from '@/crd/components/contribution/ContributionAddCard';
import { useDialogCloseGuard } from '@/crd/components/dialogs/useDialogCloseGuard';
import {
  CollaboraDocumentTypePicker,
  type CollaboraDocumentTypeValue,
} from '@/crd/forms/callout/CollaboraDocumentTypePicker';
import type { DocumentImportError } from '@/crd/forms/callout/DocumentImportZone';
import { type StagedDocumentItem, StagedDocumentList } from '@/crd/forms/callout/StagedDocumentList';
import { FileSelectionStatus } from '@/crd/forms/references/FileSelectionStatus';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { type LeftOutFile, type LeftOutReason, MAX_CONCURRENT_UPLOADS, selectFiles } from '@/crd/lib/fileSelection';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/crd/primitives/dialog';
import { Input } from '@/crd/primitives/input';
import {
  COLLABORA_IMPORT_ACCEPT_ATTR,
  COLLABORA_IMPORT_EXTENSIONS_P1,
  COLLABORA_IMPORT_MAX_BYTES,
} from '@/domain/collaboration/calloutContributions/collaboraDocument/collaboraImportFormats';
import { deriveCollaboraImportErrorMessage } from '@/domain/collaboration/calloutContributions/collaboraDocument/deriveCollaboraImportErrorMessage';
import { filenameWithoutExtension } from '@/domain/collaboration/calloutContributions/collaboraDocument/filenameWithoutExtension';
import { validateCollaboraImportFile } from '@/domain/collaboration/calloutContributions/collaboraDocument/validateCollaboraImportFile';
import { documentResponseBlueprint } from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import { COLLABORA_TYPE } from '@/main/crdPages/space/dataMappers/calloutDataMapper';
import { DocumentContributionConnector } from './DocumentContributionConnector';
import { useOfficeDocumentImport } from './useOfficeDocumentImport';

// `open` + `onOpenChange` form a discriminated pair: pass both (controlled) or neither
// (uncontrolled). Passing only one would compile but leave the dialog inert in one direction.
type ControlledOpen = { open: boolean; onOpenChange: (open: boolean) => void };
type UncontrolledOpen = { open?: undefined; onOpenChange?: undefined };

type DocumentContributionAddConnectorProps = {
  calloutId: string;
  /** The space whose tree holds the callout (its calloutsSetId), reloaded after a create. */
  spaceId: string | undefined;
  onCreated?: () => void;
  /** When true, suppresses the in-grid trigger card; a parent renders its own trigger and controls `open`. */
  inlineTrigger?: boolean;
} & (ControlledOpen | UncontrolledOpen);

const DEFAULT_DOCUMENT_TYPE: CollaboraDocumentTypeValue = 'WORDPROCESSING';

// A blank response document's DocType from the picked Collabora type (a PDF is import-only, so the picker offers none).
const docTypeOf = (collaboraType: string | undefined) =>
  (Object.keys(COLLABORA_TYPE) as DocType[]).find(docType => COLLABORA_TYPE[docType] === collaboraType);

/** The status of an import's refused upload, carried as the error's cause. */
const failureCause = (err: unknown) => (err instanceof Error ? err.cause : undefined);

type BatchItem = StagedDocumentItem & { file: File };

let batchKeyCounter = 0;
const toBatchItem = (file: File): BatchItem => {
  batchKeyCounter += 1;
  return { key: `staged-${batchKeyCounter}`, name: file.name, size: file.size, status: 'staged', file };
};

const checkImportFile = (file: File): LeftOutReason | null => {
  const validation = validateCollaboraImportFile([file]);
  if (validation.ok) return null;
  return validation.error.kind === 'size' ? { kind: 'size', maxBytes: validation.error.maxBytes } : { kind: 'type' };
};

/**
 * "Add document" flow with two creation paths, mirroring the callout-framing document editor:
 *   - Blank-create: pick a title + a document type (Text / Spreadsheet / Presentation) and the
 *     server provisions an empty Collabora document via `createContributionOnCallout`.
 *   - Upload: stage an existing file (`importCollaboraDocument`), whose type is derived from the
 *     uploaded file's sniffed MIME server-side.
 * The two are mutually exclusive within the shared `CollaboraDocumentTypePicker`: staging a file
 * dims the type cards, and picking a card clears the staged file.
 *
 * On success either path opens the newly-created contribution's editor immediately — mirroring
 * `WhiteboardContributionAddConnector`'s `editingWhiteboard` pattern (own local state, own
 * rendered overlay, no delete affordance at this ephemeral point).
 *
 * Picking or dropping several files stages a batch instead: one document per file, imported at
 * most `MAX_CONCURRENT_UPLOADS` at a time, the list refreshed once, and no editor opened. Files
 * that fail stay listed with their reason; the dialog closes only when every file was imported.
 */
export function DocumentContributionAddConnector({
  calloutId,
  spaceId,
  onCreated,
  inlineTrigger,
  open: controlledOpen,
  onOpenChange,
}: DocumentContributionAddConnectorProps) {
  const { t } = useTranslation('crd-space');
  const notify = useNotification();
  const fallbackName = t('callout.defaultDocumentName');
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const dialogOpen = isControlled ? controlledOpen : internalOpen;
  const setDialogOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const [documentName, setDocumentName] = useState(fallbackName);
  const [documentType, setDocumentType] = useState<CollaboraDocumentTypeValue>(DEFAULT_DOCUMENT_TYPE);
  const [file, setFile] = useState<File | null>(null);
  const [importError, setImportError] = useState<DocumentImportError | null>(null);
  const [createResponse] = useCalloutCreateResponseMutation();
  const importDocument = useOfficeDocumentImport();
  const serverErrorMessage = useServerErrorMessage();
  const handleApolloError = useApolloErrorHandler();
  const [editingContributionId, setEditingContributionId] = useState<string | undefined>();
  // A multi-file selection: one document per file, imported together, no editor afterwards.
  const [batch, setBatch] = useState<BatchItem[]>([]);
  const [leftOut, setLeftOut] = useState<LeftOutFile[]>([]);
  const client = useApolloClient();

  const resetStagedState = () => {
    setDocumentName(fallbackName);
    setDocumentType(DEFAULT_DOCUMENT_TYPE);
    setFile(null);
    setImportError(null);
    setBatch([]);
    setLeftOut([]);
  };

  const handleOpen = () => {
    resetStagedState();
    setDialogOpen(true);
  };

  // Direct close with no discard prompt — used by the success paths (the user's
  // input has been committed, so there is nothing to lose). Cancel / Esc / overlay /
  // X route through the guard's `requestClose`/`handleOpenChange` instead.
  const closeDialog = () => {
    setDialogOpen(false);
  };

  // When the parent opens the dialog (inline-trigger path), reset staged state — mirrors what
  // `handleOpen` does for the in-grid trigger card path.
  useEffect(() => {
    if (dialogOpen) {
      setDocumentName(fallbackName);
      setDocumentType(DEFAULT_DOCUMENT_TYPE);
      setFile(null);
      setImportError(null);
      setBatch([]);
      setLeftOut([]);
    }
  }, [dialogOpen, fallbackName]);

  const formatList = COLLABORA_IMPORT_EXTENSIONS_P1.join(', ');
  const capMb = Math.round(COLLABORA_IMPORT_MAX_BYTES / (1024 * 1024));
  const errorMessage = deriveCollaboraImportErrorMessage(importError, t, formatList, capMb);

  const handleFileChange = (next: File | null) => {
    if (!next) {
      setFile(null);
      return;
    }
    // Client-side pre-check BEFORE any network call.
    const validation = validateCollaboraImportFile([next]);
    if (!validation.ok) {
      setImportError(validation.error);
      setFile(null);
      return;
    }
    setImportError(null);
    setFile(next);
  };

  const handleFiles = (files: File[]) => {
    const selection = selectFiles(files, checkImportFile);
    setLeftOut(prev => [...prev, ...selection.leftOut]);
    setImportError(null);
    setFile(null);
    setBatch(selection.kept.map(toBatchItem));
  };

  // The documents exist; a failed tree reload only delays seeing them.
  const reloadTree = () =>
    client.refetchQueries({ include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'] }).catch(() => undefined);

  const createResponseDocument = async (displayName: string, document: DocType | { adopt: string }) => {
    const { data } = await createResponse({
      variables: { input: { parent: calloutId, blueprint: documentResponseBlueprint(displayName, document) } },
    });
    return data?.createPost.node.id;
  };

  // An import (an office file or a PDF) is a draft of the callout's space made from the file, which the new response
  // adopts as its document (useOfficeDocumentImport).
  const importFile = async (importedFile: File, displayName: string) => {
    if (!spaceId) throw new Error('The callout has no space to import the document into');
    const draft = await importDocument(spaceId, importedFile, displayName);
    return createResponseDocument(displayName, { adopt: draft });
  };

  const importErrorMessage = (err: unknown) => {
    const cause = failureCause(err);
    if (cause === 415) return t('callout.documentImportErrorUnsupported', { formats: formatList });
    if (!(err instanceof ApolloError))
      logError(new Error('Document contribution import failed', { cause: err as Error }));
    return serverErrorMessage(err, t('callout.documentImportFailed'));
  };

  const importBatch = async () => {
    setBatch(prev => prev.map(item => ({ ...item, status: 'importing', error: undefined })));
    const results = await promiseAllSettledThrottled(
      batch.map(item => async () => {
        try {
          await importFile(item.file, filenameWithoutExtension(item.file.name));
          setBatch(prev => prev.filter(staged => staged.key !== item.key));
        } catch (err) {
          const error = importErrorMessage(err);
          setBatch(prev =>
            prev.map(staged => (staged.key === item.key ? { ...staged, status: 'failed', error } : staged))
          );
          throw err;
        }
      }),
      MAX_CONCURRENT_UPLOADS
    );
    if (results.some(result => result.status === 'fulfilled')) {
      await reloadTree();
      onCreated?.();
    }
    if (results.every(result => result.status === 'fulfilled')) closeDialog();
  };

  const trimmedName = documentName.trim();

  const [handleSubmit, submitting] = useLoadingState(async () => {
    if (batch.length > 0) {
      await importBatch();
      return;
    }
    if (file) {
      // Upload path — the document type follows the file. The title is the one the user typed, or else the
      // uploaded filename without its extension.
      const displayName =
        trimmedName && trimmedName !== fallbackName ? trimmedName : filenameWithoutExtension(file.name);
      try {
        const createdPostId = await importFile(file, displayName);
        await reloadTree();
        onCreated?.();
        closeDialog();
        if (createdPostId) setEditingContributionId(createdPostId);
      } catch (err) {
        // A staged file hides the inline import error, so every failure is a notification.
        notify(importErrorMessage(err), 'error');
      }
      return;
    }

    // Blank-create path — an empty document with the chosen title and type.
    const docType = docTypeOf(documentType);
    if (!trimmedName || !docType) return;
    try {
      const postId = await createResponseDocument(trimmedName, docType);
      await reloadTree();
      onCreated?.();
      closeDialog();
      if (postId) setEditingContributionId(postId);
    } catch (err) {
      // The native client has no global error link: the server's reason is shown here, and the dialog stays open.
      if (!(err instanceof ApolloError)) throw err;
      handleApolloError(err);
    }
  });

  // The user has authored something worth guarding once they staged a file or
  // changed the title away from its default. Route every close affordance
  // (Cancel, Esc, overlay click, the X control) through the discard-confirm guard.
  const isDirty = file !== null || batch.length > 0 || trimmedName !== fallbackName;
  const { handleOpenChange, requestClose, guardElement } = useDialogCloseGuard({
    isDirty,
    onClose: closeDialog,
    blockClose: submitting,
  });

  return (
    <>
      {!inlineTrigger && <ContributionAddCard label={t('callout.addDocument')} icon={FileText} onClick={handleOpen} />}
      <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col overflow-hidden" closeLabel={t('a11y.close')}>
          <DialogHeader className="shrink-0">
            <DialogTitle>{t('callout.createDocument')}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3 flex-1 min-h-0 overflow-y-auto">
            {batch.length > 0 ? (
              <StagedDocumentList
                items={batch}
                busy={submitting}
                onRemove={key => setBatch(prev => prev.filter(item => item.key !== key))}
              />
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <label htmlFor="crd-create-document-name" className="text-caption text-muted-foreground">
                    {t('callout.documentNameLabel')}
                  </label>
                  <Input
                    id="crd-create-document-name"
                    value={documentName}
                    onChange={e => setDocumentName(e.target.value)}
                    autoFocus={true}
                    disabled={submitting}
                  />
                </div>
                <CollaboraDocumentTypePicker
                  value={documentType}
                  onChange={setDocumentType}
                  upload={{
                    acceptAttr: COLLABORA_IMPORT_ACCEPT_ATTR,
                    file,
                    onFileChange: handleFileChange,
                    onFiles: handleFiles,
                    onError: setImportError,
                    error: importError,
                    errorMessage,
                    busy: submitting,
                    labelHint: t('callout.documentImportHint'),
                    labelMaxSize: t('callout.documentImportMaxSize', { cap: capMb }),
                    labelRemoveFile: t('callout.documentImportRemoveFile'),
                    labelOr: t('callout.documentImportOr'),
                  }}
                />
              </>
            )}
            <FileSelectionStatus pending={[]} leftOut={leftOut} onDismiss={() => setLeftOut([])} />
          </div>
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={requestClose} disabled={submitting}>
              {t('dialogs.cancel')}
            </Button>
            <Button
              {...dialogSubmitMarker}
              onClick={handleSubmit}
              disabled={submitting || (batch.length === 0 && !file && !trimmedName)}
              aria-busy={submitting}
            >
              {t('dialogs.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {guardElement}
      {editingContributionId && (
        <DocumentContributionConnector
          open={true}
          contributionId={editingContributionId}
          onClose={() => setEditingContributionId(undefined)}
        />
      )}
    </>
  );
}

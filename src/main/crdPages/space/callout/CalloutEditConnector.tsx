import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalloutFramingType, CalloutSelectionMode } from '@/core/apollo/generated/graphql-schema';
import { useCalloutEditableSelectionQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/crd/primitives/dialog';
import type { CalloutDetailsModelExtended } from '@/domain/collaboration/callout/models/CalloutDetailsModel';
import { postFraming } from '@/domain/collaboration/post/postFraming';
import { StorageConfigContextProvider } from '@/domain/storage/StorageBucket/StorageConfigContext';
import { CalloutFormConnector } from './CalloutFormConnector';

type CalloutEditConnectorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  calloutId: string;
  calloutsSetId?: string;
  /**
   * The fully-loaded callout from the parent (`LazyCalloutItem`'s
   * `useCalloutInView`). Threaded down so the form's whiteboard "Open" button
   * (T048) can launch the collaborative `CrdWhiteboardView` against the actual
   * server whiteboard.
   */
  editCallout?: CalloutDetailsModelExtended;
};

/**
 * Thin wrapper that renders `CalloutFormConnector` in edit mode. Pre-fetching
 * the callout and mapping it to form values is handled inside
 * `CalloutFormConnector` itself (wired in P3 — spec T041).
 */
export function CalloutEditConnector({
  open,
  onOpenChange,
  calloutId,
  calloutsSetId,
  editCallout,
}: CalloutEditConnectorProps) {
  const { t } = useTranslation('crd-space');
  const serverErrorMessage = useServerErrorMessage();
  // The dialog mounts for each edit. A save may update the callout before its references are written.
  const [openedWithStoredSelection] = useState(() => {
    const framing = editCallout?.framing.type;
    return (
      editCallout?.settings.framing.selection?.mode === CalloutSelectionMode.Custom &&
      (framing === CalloutFramingType.Contributors || framing === CalloutFramingType.Spaces)
    );
  });
  const readSelection = open && openedWithStoredSelection;
  // Only the editor needs stored references. The partial content read must not replace the cached display fields.
  const { data, error, loading } = useCalloutEditableSelectionQuery({
    variables: { id: calloutId },
    skip: !readSelection,
    fetchPolicy: 'no-cache',
  });

  if (readSelection && loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent closeLabel={t('contribution.close')}>
          <DialogTitle>{t('forms.editPost')}</DialogTitle>
          <DialogDescription role="status">{t('forms.selection.loading')}</DialogDescription>
        </DialogContent>
      </Dialog>
    );
  }

  const content = data?.post?.id === calloutId ? postFraming(data.post.content) : undefined;
  const ids = readSelection && !error && content && 'selectedIds' in content ? content.selectedIds : undefined;
  const visible = new Set(
    (content?.__typename === 'ContributorsContent'
      ? content.contributors
      : content?.__typename === 'SpacesContent'
        ? content.spaces
        : []
    )?.map(item => item.id)
  );
  const storedSelection = ids ? { ids, unavailableIds: new Set(ids.filter(id => !visible.has(id))) } : undefined;
  const selectionReadError =
    readSelection && !storedSelection ? serverErrorMessage(error, t('tabs.unavailable')) : undefined;

  return (
    // Scope description/reference uploads to the callout's own framing bucket (where an editor has
    // permanent FileUpload), not the ambient space bucket. Mirrors the legacy MUI `EditCalloutDialog`
    // (`locationType="callout"`). Create mode keeps the ambient space bucket + temporaryLocation.
    <StorageConfigContextProvider locationType="callout" calloutId={calloutId} skip={!open}>
      <CalloutFormConnector
        open={open}
        onOpenChange={onOpenChange}
        mode="edit"
        calloutId={calloutId}
        calloutsSetId={calloutsSetId}
        editCallout={editCallout}
        storedSelection={storedSelection}
        selectionReadError={selectionReadError}
      />
    </StorageConfigContextProvider>
  );
}

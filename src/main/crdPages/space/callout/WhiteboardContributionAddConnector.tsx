import { useApolloClient } from '@apollo/client';
import { PenTool } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCalloutCreateResponseMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { ContributionAddCard } from '@/crd/components/contribution/ContributionAddCard';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { Button } from '@/crd/primitives/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/crd/primitives/dialog';
import { Input } from '@/crd/primitives/input';
import {
  createdResponseDocument,
  documentResponseBlueprint,
} from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import { nativeWhiteboard } from '@/domain/collaboration/whiteboard/nativeWhiteboard';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import CrdWhiteboardView from '@/main/crdPages/whiteboard/CrdWhiteboardView';

type CreatedWhiteboard = ReturnType<typeof nativeWhiteboard>;

// `open` + `onOpenChange` form a discriminated pair: pass both (controlled) or neither
// (uncontrolled). Passing only one would compile but leave the dialog inert in one direction.
type ControlledOpen = { open: boolean; onOpenChange: (open: boolean) => void };
type UncontrolledOpen = { open?: undefined; onOpenChange?: undefined };

type WhiteboardContributionAddConnectorProps = {
  calloutId: string;
  /** The space whose tree holds the callout (its calloutsSetId), reloaded after a create. */
  spaceId: string | undefined;
  defaultDisplayName?: string;
  onCreated?: () => void;
  /** When true, suppresses the in-grid trigger card; a parent renders its own trigger and controls `open`. */
  inlineTrigger?: boolean;
} & (ControlledOpen | UncontrolledOpen);

export function WhiteboardContributionAddConnector({
  calloutId,
  defaultDisplayName,
  onCreated,
  inlineTrigger,
  open: controlledOpen,
  onOpenChange,
}: WhiteboardContributionAddConnectorProps) {
  const { t } = useTranslation('crd-space');
  const fallbackName = defaultDisplayName ?? t('callout.defaultWhiteboardName');
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const dialogOpen = isControlled ? controlledOpen : internalOpen;
  const setDialogOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [whiteboardName, setWhiteboardName] = useState(fallbackName);
  const [editingWhiteboard, setEditingWhiteboard] = useState<CreatedWhiteboard | undefined>();
  // A failed create is reported once, with the server's reason, as upstream's global error link shows it (#10654); the
  // native client has no global error link. The dialog stays open.
  const [createResponse] = useCalloutCreateResponseMutation();
  const client = useApolloClient();
  const handleApolloError = useApolloErrorHandler();

  const handleOpen = () => {
    setWhiteboardName(fallbackName);
    setDialogOpen(true);
  };

  const handleClose = () => {
    setDialogOpen(false);
  };

  // When the parent opens the dialog (inline-trigger path), reset the name to the fallback.
  // This mirrors what `handleOpen` does for the in-grid trigger card path.
  useEffect(() => {
    if (dialogOpen) setWhiteboardName(fallbackName);
  }, [dialogOpen, fallbackName]);

  const [handleCreate, creating] = useLoadingState(async () => {
    const trimmed = whiteboardName.trim();
    if (!trimmed) return;
    const { data } = await createResponse({
      variables: { input: { parent: calloutId, blueprint: documentResponseBlueprint(trimmed, DocType.Excalidraw) } },
    });
    // The whiteboard exists; a failed tree reload only delays seeing it.
    void client
      .refetchQueries({ include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'] })
      .catch(() => undefined);
    onCreated?.();
    handleClose();
    const created = createdResponseDocument(data);
    if (created) setEditingWhiteboard(nativeWhiteboard(created, trimmed));
  });

  return (
    <>
      {!inlineTrigger && <ContributionAddCard label={t('callout.addWhiteboard')} icon={PenTool} onClick={handleOpen} />}
      <Dialog
        open={dialogOpen}
        onOpenChange={open => {
          if (!open) handleClose();
        }}
      >
        <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden" closeLabel={t('a11y.close')}>
          <DialogHeader className="shrink-0">
            <DialogTitle>{t('callout.createWhiteboard')}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto">
            <label htmlFor="crd-create-whiteboard-name" className="text-caption text-muted-foreground">
              {t('callout.whiteboardNameLabel')}
            </label>
            <Input
              id="crd-create-whiteboard-name"
              value={whiteboardName}
              onChange={e => setWhiteboardName(e.target.value)}
              autoFocus={true}
              disabled={creating}
            />
          </div>
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={handleClose} disabled={creating}>
              {t('dialogs.cancel')}
            </Button>
            <Button
              {...dialogSubmitMarker}
              onClick={() => void handleCreate().catch(handleApolloError)}
              disabled={!whiteboardName.trim() || creating}
              aria-busy={creating}
            >
              {t('dialogs.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {editingWhiteboard && (
        <CrdWhiteboardView
          whiteboardId={editingWhiteboard.id}
          whiteboard={editingWhiteboard}
          authorization={editingWhiteboard.authorization}
          whiteboardShareUrl={editingWhiteboard.profile.url ?? ''}
          loadingWhiteboards={false}
          preventWhiteboardDeletion={true}
          backToWhiteboards={() => setEditingWhiteboard(undefined)}
        />
      )}
    </>
  );
}

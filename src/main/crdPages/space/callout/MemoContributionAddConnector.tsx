import { useApolloClient } from '@apollo/client';
import { StickyNote } from 'lucide-react';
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
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import { CrdMemoDialog } from '@/main/crdPages/memo/CrdMemoDialog';

// `open` + `onOpenChange` form a discriminated pair: pass both (controlled) or neither
// (uncontrolled). Passing only one would compile but leave the dialog inert in one direction.
type ControlledOpen = { open: boolean; onOpenChange: (open: boolean) => void };
type UncontrolledOpen = { open?: undefined; onOpenChange?: undefined };

type MemoContributionAddConnectorProps = {
  calloutId: string;
  /** The space whose tree holds the callout (its calloutsSetId), reloaded after a create. */
  spaceId: string | undefined;
  defaultDisplayName?: string;
  onCreated?: () => void;
  /** When true, suppresses the in-grid trigger card; a parent renders its own trigger and controls `open`. */
  inlineTrigger?: boolean;
} & (ControlledOpen | UncontrolledOpen);

export function MemoContributionAddConnector({
  calloutId,
  defaultDisplayName,
  onCreated,
  inlineTrigger,
  open: controlledOpen,
  onOpenChange,
}: MemoContributionAddConnectorProps) {
  const { t } = useTranslation('crd-space');
  const fallbackName = defaultDisplayName ?? t('callout.defaultMemoName');
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const createDialogOpen = isControlled ? controlledOpen : internalOpen;
  const setCreateDialogOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const [memoName, setMemoName] = useState(fallbackName);
  const [editingMemo, setEditingMemo] = useState<{ contributionId: string; memoId: string; title: string }>();
  const [createResponse] = useCalloutCreateResponseMutation();
  const client = useApolloClient();
  // The native client has no global error link: a failed create is reported here, and the dialog stays open.
  const handleApolloError = useApolloErrorHandler();

  const handleOpenCreate = () => {
    setMemoName(fallbackName);
    setCreateDialogOpen(true);
  };

  const handleCloseCreate = () => {
    setCreateDialogOpen(false);
  };

  // When the parent opens the dialog (inline-trigger path), reset the name to the fallback.
  // This mirrors what `handleOpenCreate` does for the in-grid trigger card path.
  useEffect(() => {
    if (createDialogOpen) setMemoName(fallbackName);
  }, [createDialogOpen, fallbackName]);

  const [handleCreate, creating] = useLoadingState(async () => {
    const trimmed = memoName.trim();
    if (!trimmed) return;
    const { data } = await createResponse({
      variables: { input: { parent: calloutId, blueprint: documentResponseBlueprint(trimmed, DocType.Richtext) } },
    });
    // The memo exists; a failed tree reload only delays seeing it.
    await client
      .refetchQueries({ include: ['SpacePostResponses', 'SpaceTree', 'SpaceStageFeed'] })
      .catch(() => undefined);
    onCreated?.();
    handleCloseCreate();
    const memo = createdResponseDocument(data);
    if (data && memo) setEditingMemo({ contributionId: data.createPost.node.id, memoId: memo.id, title: trimmed });
  });

  return (
    <>
      {!inlineTrigger && (
        <ContributionAddCard label={t('callout.addMemo')} icon={StickyNote} onClick={handleOpenCreate} />
      )}
      <Dialog
        open={createDialogOpen}
        onOpenChange={open => {
          if (!open) handleCloseCreate();
        }}
      >
        <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>{t('callout.createMemo')}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto">
            <label htmlFor="crd-create-memo-name" className="text-caption text-muted-foreground">
              {t('callout.memoNameLabel')}
            </label>
            <Input
              id="crd-create-memo-name"
              value={memoName}
              onChange={e => setMemoName(e.target.value)}
              autoFocus={true}
              disabled={creating}
            />
          </div>
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={handleCloseCreate} disabled={creating}>
              {t('dialogs.cancel')}
            </Button>
            <Button
              {...dialogSubmitMarker}
              onClick={() => void handleCreate().catch(handleApolloError)}
              disabled={!memoName.trim() || creating}
              aria-busy={creating}
            >
              {t('dialogs.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {editingMemo && (
        <CrdMemoDialog
          open={true}
          memoId={editingMemo.memoId}
          fallbackTitle={editingMemo.title}
          isContribution={true}
          signingOrigin={{ kind: 'contribution', calloutId, contributionId: editingMemo.contributionId }}
          onClose={() => setEditingMemo(undefined)}
        />
      )}
    </>
  );
}

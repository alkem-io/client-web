import { type ApolloError, useApolloClient } from '@apollo/client';
import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCalloutCreateResponseMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { ContributionAddCard } from '@/crd/components/contribution/ContributionAddCard';
import {
  LinkContributionDialog,
  type LinkContributionFormValues,
} from '@/crd/components/contribution/LinkContributionDialog';
import { linkResponseBlueprint } from '@/domain/collaboration/calloutContributions/documentResponseBlueprint';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import {
  StorageConfigContextProvider,
  useStorageConfigContext,
} from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';
import { LinkTermsHelper } from './LinkTermsHelper';
import { normalizeLinkContributionUrl } from './normalizeLinkContributionUrl';

// `open` + `onOpenChange` form a discriminated pair: pass both (controlled) or neither
// (uncontrolled). Passing only one would compile but leave the dialog inert in one direction.
type ControlledOpen = { open: boolean; onOpenChange: (open: boolean) => void };
type UncontrolledOpen = { open?: undefined; onOpenChange?: undefined };

type LinkContributionAddConnectorProps = {
  calloutId: string;
  onCreated?: () => void;
  /** When true, renders a small inline "+ Add link" button instead of the full add card.
   *  Used by the list-view feed branch where the Add affordance lives inside `ContributionLinkList`. */
  inlineTrigger?: boolean;
} & (ControlledOpen | UncontrolledOpen);

export function LinkContributionAddConnector({
  calloutId,
  onCreated,
  inlineTrigger,
  open: controlledOpen,
  onOpenChange,
}: LinkContributionAddConnectorProps) {
  const { t } = useTranslation('crd-space');
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <>
      {!inlineTrigger && (
        <ContributionAddCard label={t('callout.addLinkOrFile')} icon={Link2} onClick={() => setOpen(true)} />
      )}
      <StorageConfigContextProvider locationType="callout" calloutId={calloutId} skip={!open}>
        <LinkAddDialog calloutId={calloutId} open={open} onOpenChange={setOpen} onCreated={onCreated} />
      </StorageConfigContextProvider>
    </>
  );
}

function LinkAddDialog({
  calloutId,
  open,
  onOpenChange,
  onCreated,
}: {
  calloutId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}) {
  const storageConfig = useStorageConfigContext();
  // The client never deletes an upload: an abandoned one stays stored.
  const referenceUpload = useReferenceFileUpload(storageConfig);
  const [createResponse] = useCalloutCreateResponseMutation();
  const client = useApolloClient();
  const { t } = useTranslation('crd-space');
  const notify = useNotification();
  const handleError = useApolloErrorHandler();

  // A link response is a post under the callout with its one link (legacy createLinkOnCallout).
  const [handleSubmit, saving] = useLoadingState(async (rows: LinkContributionFormValues[]) => {
    // Several rows report their failures in one message here; one row shows the server's reason, as upstream's global
    // error link did (#10654) — the native client has no global error link.
    const isBatch = rows.length > 1;
    // Create all rows in parallel, then refresh the list once after every row has settled: the
    // rows commit in no fixed order, so no single row's mutation can carry the refresh.
    const results = await Promise.allSettled(
      rows.map(row =>
        createResponse({
          variables: {
            input: {
              parent: calloutId,
              blueprint: linkResponseBlueprint({
                uri: row.url,
                title: row.displayName,
                description: row.description || undefined,
              }),
            },
          },
        })
      )
    );
    if (results.some(result => result.status === 'fulfilled')) {
      try {
        // The visible list reads the callout's responses and its header count reads the callout itself; the space
        // tree feeds neither, and is not even an active query on the feed. Every card scrolled into view keeps its own
        // `PostDetail` and `SpacePostResponses` active, so only this callout's are re-read.
        await client.refetchQueries({
          include: ['SpaceTree', 'SpacePostResponses', 'PostDetail', 'SpaceStageFeed'],
          onQueryUpdated: ({ queryName, variables }) =>
            queryName === 'SpaceTree' ||
            queryName === 'SpaceStageFeed' ||
            (variables?.post ?? variables?.id) === calloutId,
        });
      } catch {
        // The links exist; a failed list refresh only delays seeing them.
      }
    }
    const failed = results.flatMap((result, index) => (result.status === 'rejected' ? [index] : []));
    if (failed.length > 0) {
      if (isBatch) notify(t('callout.linksCreateFailed', { count: failed.length, total: rows.length }), 'error');
      else handleError((results[0] as PromiseRejectedResult).reason as ApolloError);
      return failed;
    }
    onOpenChange(false);
    onCreated?.();
    return failed;
  });

  return (
    <LinkContributionDialog
      mode="create"
      open={open}
      onOpenChange={onOpenChange}
      normalizeUrl={normalizeLinkContributionUrl}
      saving={saving}
      onSubmit={handleSubmit}
      onFileUpload={referenceUpload.onFileUpload}
      uploadAccept={referenceUpload.accept}
      urlHelperSlot={<LinkTermsHelper />}
    />
  );
}

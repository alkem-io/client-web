import { type ApolloClient, useApolloClient } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  useCalloutDeletePostMutation,
  useSettingsUpdateTemplatePostMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import {
  LinkContributionDialog,
  type LinkContributionFormValues,
} from '@/crd/components/contribution/LinkContributionDialog';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import {
  StorageConfigContextProvider,
  useStorageConfigContext,
} from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';
import { LinkTermsHelper } from './LinkTermsHelper';
import { normalizeLinkContributionUrl } from './normalizeLinkContributionUrl';

const refreshLinkContributions = (client: ApolloClient<object>) =>
  client
    .refetchQueries({ include: ['SpaceTree', 'SpacePostResponses', 'PostDetail', 'SpaceStageFeed'] })
    .catch(() => undefined);

type EditTarget = {
  contributionId: string;
  url: string;
  displayName: string;
  description?: string;
  /** When 'delete', the connector skips the edit form and opens the destructive confirmation dialog directly. */
  intent?: 'edit' | 'delete';
};

type LinkContributionEditConnectorProps = {
  /** Owning callout — required for the file-upload storage context. */
  calloutId: string;
  target: EditTarget | undefined;
  onClose: () => void;
  /** When true, the edit dialog shows a delete button (and pending-delete confirmation). Defaults to false. */
  canDelete?: boolean;
  onSaved?: () => void;
  onDeleted?: () => void;
};

export function LinkContributionEditConnector({
  calloutId,
  target,
  onClose,
  canDelete,
  onSaved,
  onDeleted,
}: LinkContributionEditConnectorProps) {
  const { t } = useTranslation('crd-space');
  const [pendingDelete, setPendingDelete] = useState(false);
  const directDeleteIntent = target?.intent === 'delete';
  const showDeleteConfirm = pendingDelete || directDeleteIntent;
  const editFormOpen = Boolean(target) && !showDeleteConfirm;

  const client = useApolloClient();
  const [deleteContribution] = useCalloutDeletePostMutation();

  const [handleConfirmDelete, deleting] = useLoadingState(async () => {
    if (!target) return;
    // A link response is one post holding its link (the link post kind's one content row), so deleting the post
    // removes both; on failure the confirmation stays open for a retry and the global error link reports it.
    try {
      await deleteContribution({ variables: { id: target.contributionId } });
      await refreshLinkContributions(client);
      setPendingDelete(false);
      onDeleted?.();
      onClose();
    } catch {
      // Stay on the confirmation dialog so the user can retry.
    }
  });

  return (
    <>
      <StorageConfigContextProvider locationType="callout" calloutId={calloutId} skip={!editFormOpen}>
        <LinkEditDialog
          target={target}
          open={editFormOpen}
          canDelete={canDelete}
          onClose={onClose}
          onSaved={onSaved}
          onTriggerDelete={() => setPendingDelete(true)}
          deleting={deleting}
        />
      </StorageConfigContextProvider>
      <ConfirmationDialog
        open={showDeleteConfirm}
        onOpenChange={open => {
          if (deleting) return;
          if (!open) {
            setPendingDelete(false);
            if (directDeleteIntent) {
              onClose();
            }
          }
        }}
        variant="destructive"
        title={t('callout.linkDeleteConfirmTitle')}
        description={t('callout.linkDeleteConfirmDescription')}
        confirmLabel={t('callout.linkDelete')}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setPendingDelete(false);
          if (directDeleteIntent) {
            onClose();
          }
        }}
      />
    </>
  );
}

function LinkEditDialog({
  target,
  open,
  canDelete,
  onClose,
  onSaved,
  onTriggerDelete,
  deleting,
}: {
  target: EditTarget | undefined;
  open: boolean;
  canDelete?: boolean;
  onClose: () => void;
  onSaved?: () => void;
  onTriggerDelete: () => void;
  deleting: boolean;
}) {
  const storageConfig = useStorageConfigContext();
  // The client never deletes an upload: an abandoned one stays stored.
  const referenceUpload = useReferenceFileUpload(storageConfig);
  const client = useApolloClient();
  const [updatePost] = useSettingsUpdateTemplatePostMutation();

  const [handleSubmit, saving] = useLoadingState(async (values: LinkContributionFormValues) => {
    if (!target) return;
    // The link response's own post: its About and its one link (the link kind's edit_schema {uri, title}).
    await updatePost({
      variables: {
        id: target.contributionId,
        about: { displayName: values.displayName, description: values.description || undefined },
        content: { uri: values.url, title: values.displayName },
      },
    });
    await refreshLinkContributions(client);
    onSaved?.();
    onClose();
  });

  return (
    <LinkContributionDialog
      mode="edit"
      open={open}
      normalizeUrl={normalizeLinkContributionUrl}
      onOpenChange={next => {
        if (saving || deleting) return;
        if (!next) onClose();
      }}
      initialValues={
        target
          ? {
              url: target.url,
              displayName: target.displayName,
              description: target.description ?? '',
            }
          : undefined
      }
      saving={saving}
      onDelete={canDelete ? onTriggerDelete : undefined}
      onSubmit={handleSubmit}
      onFileUpload={referenceUpload.onFileUpload}
      uploadAccept={referenceUpload.accept}
      urlHelperSlot={<LinkTermsHelper />}
    />
  );
}

import { useEffect } from 'react';
import { useCalloutResponseDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { CalloutResponseEditorState } from '@/crd/components/contribution/CalloutResponseEditorState';
import { collaboraDocumentType } from '../dataMappers/calloutDataMapper';
import { CollaboraContributionEditorOverlay } from './CollaboraContributionEditorOverlay';
import { toCollaboraPreviewType } from './collaboraDocumentTypeMap';

type DocumentContributionConnectorProps = {
  open: boolean;
  contributionId: string;
  onClose: () => void;
  /** Omit to hide the delete affordance regardless of privileges — used by the "just created,
   *  open immediately" call site, which has no confirm-delete dialog to stage into (R5). */
  onDelete?: (contributionId: string, title: string) => void;
  /** The response's post: its document signs and returns here (spec 027 FR-045). */
  calloutId?: string;
  refreshAfterSigningAttemptId?: string;
  /** Called once the response's read has settled (its editor or its failure state shows), so a signing return's result
   *  dialog opens above it (spec 027 FR-045). */
  onSettled?: (focusTarget?: HTMLElement) => void;
};

export function DocumentContributionConnector({
  open,
  contributionId,
  onClose,
  onDelete,
  calloutId,
  refreshAfterSigningAttemptId,
  onSettled,
}: DocumentContributionConnectorProps) {
  const { data, error, loading } = useCalloutResponseDocumentQuery({
    variables: { id: contributionId },
    skip: !open || !contributionId,
    context: OWN_ERROR_HANDLING,
  });
  const errorMessage = useServerErrorMessage();
  const response = data?.post && 'content' in data.post ? data.post : undefined;
  const document = response?.content && 'document' in response.content ? response.content.document : undefined;
  const documentType = document && collaboraDocumentType(document.docType);
  const failed =
    !!error ||
    !response?.parentPost ||
    (!!calloutId && response.parentPost.id !== calloutId) ||
    !document ||
    !documentType;
  // The editor reports its own mount (onEditorMounted); only the failure state settles here.
  useEffect(() => {
    if (open && !loading && failed) onSettled?.();
  }, [open, loading, failed, onSettled]);

  if (!open) return null;
  if (failed) {
    return <CalloutResponseEditorState loading={loading} message={errorMessage(error, '')} onClose={onClose} />;
  }
  const title = response.about.displayName ?? '';

  return (
    <CollaboraContributionEditorOverlay
      open={open}
      collaboraDocumentId={document.id}
      title={title}
      documentType={toCollaboraPreviewType(documentType)}
      canRename={document.can.rename}
      canDelete={response.can.delete}
      onDelete={onDelete ? () => onDelete(contributionId, title) : undefined}
      onClose={onClose}
      signingOrigin={calloutId ? { kind: 'contribution', calloutId, contributionId } : undefined}
      refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
      onEditorMounted={onSettled}
    />
  );
}

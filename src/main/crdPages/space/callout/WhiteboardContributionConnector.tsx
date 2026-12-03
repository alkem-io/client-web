import { useEffect } from 'react';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useCalloutDeletePostMutation, useCalloutResponseDocumentQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { DocType } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useServerErrorMessage } from '@/core/apollo/hooks/useApolloErrorHandler';
import { CalloutResponseEditorState } from '@/crd/components/contribution/CalloutResponseEditorState';
import { nativeWhiteboard } from '@/domain/collaboration/whiteboard/nativeWhiteboard';
import buildGuestShareUrl from '@/domain/collaboration/whiteboard/utils/buildGuestShareUrl';
import CrdWhiteboardView from '@/main/crdPages/whiteboard/CrdWhiteboardView';

type WhiteboardContributionConnectorProps = {
  open: boolean;
  calloutId: string;
  contributionId: string;
  onClose: () => void;
  refreshAfterSigningAttemptId?: string;
  /** Called once the response's read has settled (its editor or its failure state shows), so a signing return's result
   *  dialog opens above it (spec 027 FR-045). */
  onSettled?: (focusTarget?: HTMLElement) => void;
};

export function WhiteboardContributionConnector({
  open,
  calloutId,
  contributionId,
  onClose,
  refreshAfterSigningAttemptId,
  onSettled,
}: WhiteboardContributionConnectorProps) {
  const { data, error, loading } = useCalloutResponseDocumentQuery({
    variables: { id: contributionId },
    skip: !open || !calloutId || !contributionId,
    context: OWN_ERROR_HANDLING,
  });
  const [deleteContribution] = useCalloutDeletePostMutation();
  const errorMessage = useServerErrorMessage();
  const response = data?.post && 'content' in data.post ? data.post : undefined;
  const document = response?.content && 'document' in response.content ? response.content.document : undefined;
  const failed =
    !!error || !response || response.parentPost?.id !== calloutId || document?.docType !== DocType.Excalidraw;
  // The editor reports its own mount (onEditorMounted); only the failure state settles here.
  useEffect(() => {
    if (open && !loading && failed) onSettled?.();
  }, [open, loading, failed, onSettled]);

  if (!open) return null;
  if (failed) {
    return <CalloutResponseEditorState loading={loading} message={errorMessage(error, '')} onClose={onClose} />;
  }
  const whiteboard = nativeWhiteboard(document, response.about.displayName ?? '');
  if (document.can.rename) whiteboard.authorization.myPrivileges.push(AuthorizationPrivilege.Update);
  if (response.can.delete) whiteboard.authorization.myPrivileges.push(AuthorizationPrivilege.Delete);

  const handleWhiteboardDeleted = async () => {
    await deleteContribution({
      variables: { id: contributionId },
      awaitRefetchQueries: true,
      refetchQueries: ['SpaceTree', 'SpacePostResponses', 'PostDetail'],
    });
    onClose();
  };

  return (
    <CrdWhiteboardView
      whiteboardId={whiteboard.id}
      whiteboard={whiteboard}
      authorization={whiteboard.authorization}
      whiteboardShareUrl={document.url ?? response.url ?? ''}
      guestShareUrl={buildGuestShareUrl(whiteboard.id)}
      loadingWhiteboards={false}
      backToWhiteboards={onClose}
      onWhiteboardDeleted={handleWhiteboardDeleted}
      signingOrigin={{ kind: 'contribution', calloutId, contributionId }}
      refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
      onEditorMounted={onSettled}
    />
  );
}

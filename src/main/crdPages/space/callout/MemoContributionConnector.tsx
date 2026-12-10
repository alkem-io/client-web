import { useCalloutDeletePostMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { CrdMemoDialog } from '@/main/crdPages/memo/CrdMemoDialog';

type MemoContributionConnectorProps = {
  open: boolean;
  calloutId: string;
  contributionId: string;
  memoId: string;
  /** The response's name, shown as the memo dialog's title. */
  title?: string;
  onClose: () => void;
  refreshAfterSigningAttemptId?: string;
  editorMountKey?: string;
  onEditorMounted?: (focusTarget: HTMLElement) => void;
};

export function MemoContributionConnector({
  open,
  calloutId,
  contributionId,
  memoId,
  title,
  onClose,
  refreshAfterSigningAttemptId,
  editorMountKey,
  onEditorMounted,
}: MemoContributionConnectorProps) {
  const [deleteContribution] = useCalloutDeletePostMutation();

  const handleMemoDeleted = async () => {
    await deleteContribution({
      variables: { id: contributionId },
      awaitRefetchQueries: true,
      refetchQueries: ['SpaceTree', 'SpacePostResponses', 'PostDetail'],
    });
  };

  if (!open) return null;

  return (
    <CrdMemoDialog
      open={open}
      memoId={memoId}
      fallbackTitle={title}
      isContribution={true}
      refreshAfterSigningAttemptId={refreshAfterSigningAttemptId}
      signingOrigin={{ kind: 'contribution', calloutId, contributionId }}
      editorMountKey={editorMountKey}
      onEditorMounted={onEditorMounted}
      onClose={onClose}
      onDelete={handleMemoDeleted}
    />
  );
}

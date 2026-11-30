import { useDeleteContributionMutation } from '@/core/apollo/generated/apollo-hooks';
import { CrdMemoDialog } from '@/main/crdPages/memo/CrdMemoDialog';

type MemoContributionConnectorProps = {
  open: boolean;
  calloutId: string;
  contributionId: string;
  memoId: string;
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
  onClose,
  refreshAfterSigningAttemptId,
  editorMountKey,
  onEditorMounted,
}: MemoContributionConnectorProps) {
  const [deleteContribution] = useDeleteContributionMutation();

  const handleMemoDeleted = async () => {
    await deleteContribution({
      variables: { contributionId },
      awaitRefetchQueries: true,
      refetchQueries: ['CalloutDetails', 'CalloutContributions'],
    });
  };

  if (!open) return null;

  return (
    <CrdMemoDialog
      open={open}
      memoId={memoId}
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

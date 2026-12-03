import { useMemoSignedCopiesQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { MemoSigningDialog, type SigningSubject } from '@/crd/components/memo/MemoSigningDialog';
import { signedCopies } from '@/domain/collaboration/memo/model/MemoModel';
import { useMemoSignatureActions } from './useMemoSignatureActions';

type MemoSignedCopiesDialogConnectorProps = {
  open: boolean;
  memoId: string;
  subject?: SigningSubject;
  onOpenChange: (open: boolean) => void;
  overlayClassName?: string;
  contentClassName?: string;
};

export function MemoSignedCopiesDialogConnector({
  open,
  memoId,
  subject,
  onOpenChange,
  overlayClassName,
  contentClassName,
}: MemoSignedCopiesDialogConnectorProps) {
  const signatureActions = useMemoSignatureActions();
  const history = useMemoSignedCopiesQuery({
    variables: { document: memoId },
    skip: !open,
    fetchPolicy: 'cache-and-network',
  });
  const node = history.data?.node;
  const signatures = signedCopies(node && 'attestations' in node ? node.attestations : []).map(signatureActions.view);

  return (
    <MemoSigningDialog
      open={open}
      onOpenChange={onOpenChange}
      subject={subject}
      overlayClassName={overlayClassName}
      contentClassName={contentClassName}
      onClose={() => onOpenChange(false)}
      mode="history"
      historyState={history.error ? 'error' : history.loading && !history.data ? 'loading' : 'ready'}
      signatures={signatures}
      onVerify={signatureActions.verify}
      onDownload={document => void signatureActions.download(document)}
      downloadingDocumentIds={signatureActions.downloadingDocumentIds}
      verifyDisabled={signatureActions.verifyDisabled}
    />
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useVerifyMemoSignatureMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { MemoSignedCopyFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { OWN_ERROR_HANDLING } from '@/core/apollo/graphqlLinks/ownErrorHandling';
import { useNotification } from '@/core/ui/notifications/useNotification';
import type { MemoSignatureDocument, MemoSignatureView } from '@/crd/components/memo/MemoSigningDialog';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { formatAbsoluteDateTime, formatMachineDateTime } from '@/crd/lib/dateTimeFormat';
import { downloadPdf } from './downloadPdf';

const VERIFICATIONS: Record<string, MemoSignatureView['verification']> = { VERIFIED: 'verified', INVALID: 'invalid' };

export function useMemoSignatureActions() {
  const { t, i18n } = useTranslation('crd-space');
  const notify = useNotification();
  const [downloadingDocumentIds, setDownloadingDocumentIds] = useState<ReadonlySet<string>>(() => new Set());
  const [verifyAttestation, verification] = useVerifyMemoSignatureMutation();
  const [verifiedId, setVerifiedId] = useState<string>();

  // verifyAttestation answers VERIFIED or INVALID as recorded; its UNAVAILABLE refusal, like any error, records nothing.
  const verificationFor = (attemptId: string): MemoSignatureView['verification'] =>
    verifiedId === attemptId
      ? verification.loading
        ? 'checking'
        : (VERIFICATIONS[
            (verification.data?.verifyAttestation.verification as { status?: string } | null)?.status ?? ''
          ] ?? 'unavailable')
      : undefined;

  const verify = (attemptId: string) => {
    setVerifiedId(attemptId);
    verifyAttestation({ variables: { id: attemptId }, context: OWN_ERROR_HANDLING }).catch(() => undefined);
  };

  const view = (copy: MemoSignedCopyFragment): MemoSignatureView => ({
    id: copy.id,
    document: copy.payloadFile,
    actor: copy.issuer && {
      profile: { displayName: copy.issuer.about?.displayName ?? '', url: copy.issuer.url ?? '' },
    },
    updatedDate: copy.issuedAt,
    recordedAt:
      formatAbsoluteDateTime(copy.issuedAt, resolveDateFnsLocale(i18n.language)) ??
      formatMachineDateTime(copy.issuedAt) ??
      '—',
    verification: verificationFor(copy.id),
  });

  const download = async (document: MemoSignatureDocument) => {
    setDownloadingDocumentIds(current => new Set(current).add(document.id));
    try {
      // No filename: the server names the copy after its occurrence (FR-030).
      await downloadPdf({ url: document.url });
    } catch {
      notify(t('memo.signing.downloadFailed'), 'error');
    } finally {
      setDownloadingDocumentIds(current => {
        const next = new Set(current);
        next.delete(document.id);
        return next;
      });
    }
  };

  return {
    verificationFor,
    verify,
    view,
    download,
    downloadingDocumentIds,
    verifyDisabled: verification.loading,
  };
}

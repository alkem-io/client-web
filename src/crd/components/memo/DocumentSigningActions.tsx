import { FileSignature } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { type SigningSubject, subjectKey } from '@/crd/components/memo/MemoSigningDialog';
import { Button } from '@/crd/primitives/button';

export type DocumentSigningActionsProps = {
  subject: SigningSubject;
  signedCopiesCount: number;
  onOpenSignedCopies: () => void;
  showSign: boolean;
  signDisabled: boolean;
  onSign: () => void;
  showCleverbaseGuidance: boolean;
};

/** A document's header actions for signing: its signed copies, Sign, and the Cleverbase guidance (FR-045). */
export function DocumentSigningActions({
  subject,
  signedCopiesCount,
  onOpenSignedCopies,
  showSign,
  signDisabled,
  onSign,
  showCleverbaseGuidance,
}: DocumentSigningActionsProps) {
  const { t } = useTranslation('crd-space');
  return (
    <>
      {signedCopiesCount > 0 && (
        <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={onOpenSignedCopies}>
          <FileSignature aria-hidden="true" />
          {t('memo.signing.signedCopiesCount', { count: signedCopiesCount })}
        </Button>
      )}
      {showSign && (
        <Button type="button" variant="outline" size="sm" className="mr-2" disabled={signDisabled} onClick={onSign}>
          <FileSignature aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">{t(subjectKey(subject, 'title'))}</span>
        </Button>
      )}
      {showCleverbaseGuidance && (
        <div className="flex max-w-56 flex-col items-end gap-1 text-right">
          <Button type="button" variant="outline" size="sm" disabled={true}>
            <FileSignature aria-hidden="true" />
            {t(subjectKey(subject, 'title'))}
          </Button>
          <span className="text-caption text-muted-foreground">{t('memo.signing.cleverbaseRequired')}</span>
          <a
            href="https://alkem.io/documentation/en-US/how-to/connected-accounts"
            target="_blank"
            rel="noreferrer"
            className="text-caption text-primary underline underline-offset-2 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('memo.signing.connectCleverbase')}
          </a>
        </div>
      )}
    </>
  );
}

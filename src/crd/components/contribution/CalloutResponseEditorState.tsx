import { useTranslation } from 'react-i18next';
import { Loading } from '@/crd/components/common/Loading';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/crd/primitives/dialog';

export function CalloutResponseEditorState({
  loading,
  message,
  onClose,
}: {
  loading: boolean;
  message?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation('crd-space');
  return (
    <Dialog open={true} onOpenChange={open => !open && onClose()}>
      <DialogContent closeLabel={t('contribution.close')}>
        <DialogTitle>{t('callout.document')}</DialogTitle>
        <DialogDescription asChild={true}>
          {loading ? (
            <Loading text={t('a11y.loadingContributions')} />
          ) : (
            <p role="alert">{message || t('collabora.footer.disconnect.terminal.notFound')}</p>
          )}
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}

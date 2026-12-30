import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Strip above a board that stays on screen after its viewer lost access. Mount it when the access ends, so it is announced. */
export function WhiteboardAccessEndedNotice() {
  const { t } = useTranslation('crd-whiteboard');

  return (
    <div role="alert" className="flex items-start gap-2 border-b border-warning/30 bg-warning/10 px-4 py-3 text-body">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{t('accessEnded.title')}</p>
        <p>{t('accessEnded.message')}</p>
      </div>
    </div>
  );
}

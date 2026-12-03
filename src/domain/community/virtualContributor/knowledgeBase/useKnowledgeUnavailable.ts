import { useTranslation } from 'react-i18next';
import { useNotification } from '@/core/ui/notifications/useNotification';

export function useKnowledgeUnavailable() {
  const { t } = useTranslation('crd-space');
  const notify = useNotification();
  return () => notify(t('tabs.unavailable'));
}

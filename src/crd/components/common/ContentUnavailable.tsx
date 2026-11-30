import { useTranslation } from 'react-i18next';

export function ContentUnavailable({ reason }: { reason?: 'rf3' }) {
  const { t, ready } = useTranslation('crd-space', { useSuspense: false });
  const key = reason === 'rf3' ? 'tabs.unavailableRf3' : 'tabs.unavailable';
  return ready ? <output className="block text-body text-muted-foreground">{t(key)}</output> : null;
}

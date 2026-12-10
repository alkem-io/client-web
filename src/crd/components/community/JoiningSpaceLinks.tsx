import { useTranslation } from 'react-i18next';

export function JoiningSpaceLinks({ spaces }: { spaces: readonly { displayName: string; url: string }[] }) {
  const { t } = useTranslation('crd-contributorSettings');
  if (spaces.length === 0) return null;
  return (
    <p className="mt-1 text-caption text-muted-foreground">
      {t('membershipInvitation.spacesToJoin')}{' '}
      {spaces.map(({ displayName, url }, index) => (
        <span key={url}>
          {index > 0 && ', '}
          <a
            href={url}
            className="rounded-sm underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {displayName}
          </a>
        </span>
      ))}
    </p>
  );
}

import { useTranslation } from 'react-i18next';
import type { NativeUserPageFaceQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { CompactContributorCard } from '@/crd/components/common/CompactContributorCard';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

type UserFace = Extract<NonNullable<NativeUserPageFaceQuery['node']>, { __typename?: 'User' }>;
type OrganizationCardFace = NonNullable<UserFace['organizations']>[number]['organization'];

export function AssociatedOrganizationCardConnector({ organization }: { organization: OrganizationCardFace }) {
  const { t } = useTranslation('crd-profilePages');
  if (!organization.url) return null;

  const name = organization.about.displayName ?? '';
  const count = organization.associateCount;
  const countLabel = count == null ? null : t('userProfile.sidebar.memberCountLine', { count });
  return (
    <CompactContributorCard
      id={organization.id}
      displayName={name}
      avatarImageUrl={aboutImage(organization.about, 'avatar')?.uri ?? null}
      caption={null}
      secondaryCaption={null}
      href={organization.url}
      badge={count == null ? undefined : { label: String(count), icon: 'users' }}
      ariaLabel={countLabel ? `${name} — ${countLabel}` : name}
    />
  );
}

import { useTranslation } from 'react-i18next';
import type { OrganizationProfileSpaceFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { SpaceGridCard } from '@/crd/components/user/SpaceGridCard';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

export function MembershipCardConnector({ space }: { space: OrganizationProfileSpaceFragment }) {
  const { t } = useTranslation('crd-profilePages');
  if (!space.url) return null;
  return (
    <SpaceGridCard
      space={{
        id: space.id,
        title: space.about.displayName ?? '',
        description: space.about.tagline ?? null,
        href: space.url,
        imageUrl: aboutImage(space.about, 'card')?.uri,
        color: pickColorFromId(space.id),
        isPrivate: !space.isContentPublic,
      }}
      labels={{
        privacyPrivate: t('common.spacePrivacy.private'),
        privacyPublic: t('common.spacePrivacy.public'),
      }}
    />
  );
}

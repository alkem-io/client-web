import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { getInitials } from '@/crd/lib/getInitials';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import type { HubSettingsHeaderData } from '@/main/crdPages/innovationHub/CrdInnovationHubSettingsPage.types';

export const mapInnovationHubToSettingsHeader = (hub: NativeHubDetailsFragment): HubSettingsHeaderData => ({
  name: hub.about.displayName ?? '',
  tagline: hub.about.tagline ?? '',
  bannerImageUrl: aboutImage(hub.about, 'banner')?.uri || undefined,
  thumbnailColor: pickColorFromId(hub.id),
  initials: getInitials(hub.about.displayName ?? ''),
});

import type { NativeHubDetailsFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

export type HubAboutFormValues = {
  subdomain: string;
  name: string;
  tagline: string;
  description: string;
  tags: string[];
  bannerImageUrl?: string;
};

export const mapInnovationHubToAboutValues = (hub: NativeHubDetailsFragment): HubAboutFormValues => ({
  subdomain: hub.subdomain ?? '',
  name: hub.about.displayName ?? '',
  tagline: hub.about.tagline ?? '',
  description: hub.about.description ?? '',
  tags: hub.tags,
  bannerImageUrl: aboutImage(hub.about, 'banner')?.uri || undefined,
});

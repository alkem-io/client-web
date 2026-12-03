import type { V2OrganizationProfileTabQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { OrgVerificationStatus } from '@/crd/components/contributor/settings/OrgVerifiedBadge';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

export type OrgProfileVisual = {
  id: string;
  uri: string | null;
  altText: string | null;
};

export type OrgProfileReference = {
  id: string;
  name: string;
  uri: string;
  description: string;
  recognized: boolean;
};

export type OrgProfileTagset = {
  id?: string;
  tags: string[];
};

export type OrgProfileFormValues = {
  /** Native profile owner used by the shared form. */
  profileId: string;
  /** Read-only org id. */
  organizationId: string;
  /** Read-only nameID — set at creation, can't be changed. */
  nameID: string;
  displayName: string;
  tagline: string;
  description: string;
  city: string;
  /** ISO code, never the localized country name. */
  country: string;
  /** `Keywords` profile tagset (case-insensitive lookup). */
  keywords: OrgProfileTagset;
  /** `Capabilities` profile tagset (case-insensitive lookup). */
  capabilities: OrgProfileTagset;
  contactEmail: string;
  domain: string;
  legalEntityName: string;
  website: string;
  /** Avatar / logo visual (immediate-commit on upload per FR-093). */
  avatar: OrgProfileVisual;
  /** Arbitrary references (non-recognized social tiles). */
  references: OrgProfileReference[];
  /** Recognized social tiles (LinkedIn / Bluesky / GitHub) — always present, may have empty id+uri when not yet set. */
  recognizedReferences: {
    linkedin: OrgProfileReference | null;
    bsky: OrgProfileReference | null;
    github: OrgProfileReference | null;
  };
  /** Read-only — `OrganizationVerifiedBadge` (FR-094). */
  verifiedStatus: OrgVerificationStatus;
};

export type OrgProfileQueryOrganization = Extract<
  NonNullable<V2OrganizationProfileTabQuery['node']>,
  { __typename?: 'Organization' }
>;

const RECOGNIZED = ['linkedin', 'bsky', 'github'] as const;

export const mapOrganizationToProfileFormValues = (org: OrgProfileQueryOrganization): OrgProfileFormValues => {
  const { about } = org;
  const location = about.location as { city?: unknown; country?: unknown } | null;
  const references = org.links.map(link => {
    const recognized = RECOGNIZED.some(kind => kind === link.role);
    return {
      id: link.id,
      name: recognized ? link.role : (link.title ?? ''),
      uri: link.uri,
      description: link.description ?? '',
      recognized,
    };
  });
  const socialLink = (kind: (typeof RECOGNIZED)[number]) =>
    references.find(ref => ref.recognized && ref.name === kind) ?? {
      id: '',
      name: kind,
      uri: '',
      description: '',
      recognized: true,
    };
  const avatar = aboutImage(about, 'avatar');
  return {
    profileId: org.id,
    organizationId: org.id,
    nameID: org.handle,
    displayName: about.displayName ?? '',
    tagline: about.tagline ?? '',
    description: about.description ?? '',
    city: typeof location?.city === 'string' ? location.city : '',
    country: typeof location?.country === 'string' ? location.country : '',
    keywords: { tags: org.tags },
    capabilities: { tags: org.capabilities },
    contactEmail: org.contactEmail ?? '',
    domain: org.domain ?? '',
    legalEntityName: org.legalName ?? '',
    website: org.website ?? '',
    avatar: { id: avatar?.id ?? '', uri: avatar?.uri ?? null, altText: avatar?.alternativeText ?? null },
    references: references.filter(ref => !ref.recognized),
    recognizedReferences: { linkedin: socialLink('linkedin'), bsky: socialLink('bsky'), github: socialLink('github') },
    verifiedStatus:
      org.verification === 'VERIFIED' ? 'verified' : org.verification === 'PENDING' ? 'pending' : 'notVerified',
  };
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** URL validator — same shape as the User Profile mapper. */
export const isValidUrlOrEmpty = (value: string): boolean => {
  if (!value) return true;
  try {
    void new URL(value);
    return true;
  } catch {
    return false;
  }
};

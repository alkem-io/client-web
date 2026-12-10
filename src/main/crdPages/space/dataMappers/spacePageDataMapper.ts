import { SpaceVisibility } from '@/core/apollo/generated/graphql-schema';
import type { SpaceDocumentFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { groupEntriesForDisplay, resolveSelectedValues } from '@/crd/components/classification/types';
import type { SpaceAboutData, SpaceLeadData } from '@/crd/components/space/SpaceAboutView';
import type { LeadItem } from '@/crd/components/space/sidebar/InfoBlock';
import { getInitials } from '@/crd/lib/getInitials';
import { type AboutImages, aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { type AboutFacet, facetLinks, facetPurpose, mapClassificationFacets } from '@/domain/space/about/aboutFacets';
import { mapContributorPreview, type PreviewProfileLike } from './contributorPreviewMapper';

export { getInitials };

export type SpaceVisibilityData = {
  status: 'active' | 'archived' | 'demo' | 'inactive';
  contactHref?: string;
};

export function mapSpaceVisibility(visibility: SpaceVisibility | undefined): SpaceVisibilityData {
  switch (visibility) {
    case SpaceVisibility.Archived:
      return { status: 'archived' };
    case SpaceVisibility.Demo:
      return { status: 'demo' };
    case SpaceVisibility.Inactive:
      return { status: 'inactive' };
    default:
      return { status: 'active' };
  }
}

type LeadContributorLike = {
  id: string;
  canMessage?: boolean;
  profile?: (Omit<PreviewProfileLike, 'keywords'> & { keywords?: { tags: string[] } | null }) | null;
};

const leadPreview = (
  contributor: LeadContributorLike,
  kind: 'user' | 'organization',
  currentUserId: string | undefined
) =>
  contributor.profile
    ? mapContributorPreview(
        contributor.id,
        kind,
        { ...contributor.profile, keywords: contributor.profile.keywords?.tags },
        currentUserId,
        contributor.canMessage
      )
    : undefined;

function mapLeadContributor(
  contributor: LeadContributorLike,
  type: 'person' | 'org',
  currentUserId: string | undefined
): LeadItem | undefined {
  const preview = leadPreview(contributor, type === 'person' ? 'user' : 'organization', currentUserId);
  if (!preview) return undefined;
  return {
    id: preview.id,
    name: preview.name,
    avatarUrl: preview.avatarUrl,
    initials: getInitials(preview.name) || '??',
    location: preview.locationLabel,
    href: preview.href,
    type,
    preview,
  };
}

export function mapSidebarLeads(
  leadUsers: LeadContributorLike[] | undefined,
  leadOrganizations: LeadContributorLike[] | undefined,
  currentUserId: string | undefined
): LeadItem[] {
  const users = (leadUsers ?? [])
    .map(u => mapLeadContributor(u, 'person', currentUserId))
    .filter((l): l is LeadItem => l !== undefined);
  const orgs = (leadOrganizations ?? [])
    .map(o => mapLeadContributor(o, 'org', currentUserId))
    .filter((l): l is LeadItem => l !== undefined);
  return [...users, ...orgs];
}

type NativeLocation = { city?: string | null; country?: string | null } | null | undefined;

type NativeActorFace = {
  id: string;
  actorType: string;
  url?: string | null;
  about?: (AboutImages & { displayName?: string | null; location?: unknown }) | null;
  can?: { message: boolean } | null;
};

/** A native actor face in the legacy contributor-profile shape the existing mappers read. */
export const actorProfile = (actor: NativeActorFace) => ({
  id: actor.id,
  canMessage: actor.can?.message,
  profile: actor.about
    ? {
        displayName: actor.about.displayName ?? '',
        url: actor.url ?? '',
        avatar: aboutImage(actor.about, 'avatar'),
        location: actor.about.location as NativeLocation,
      }
    : undefined,
});

/** The actors of one actorType (legacy kept users and organizations in separate lists). */
export const actorsOfType = (actors: readonly NativeActorFace[] | null | undefined, actorType: string) =>
  (actors ?? []).filter(actor => actor.actorType === actorType).map(actorProfile);

/** The guidelines text and its own link role on the space. */
export const nativeGuidelines = (
  space: { guidelines?: unknown; about: { facets?: Parameters<typeof facetLinks>[0] } } | undefined
) => {
  const value = space?.guidelines as string | { displayName?: string; description?: string } | null | undefined;
  const references = facetLinks(space?.about.facets, 'guidelines').map(link => ({
    id: link.id,
    name: link.title ?? '',
    uri: link.uri,
    description: link.description ?? undefined,
  }));
  if (value == null && references.length === 0) return undefined;
  return { ...(typeof value === 'string' ? { description: value } : value), references };
};

type SpaceLeadType = SpaceAboutData['leadUsers'][number]['type'];

const cityCountry = (location: NativeLocation) =>
  [location?.city, location?.country].filter(Boolean).join(', ') || undefined;

const aboutLead = (profile: NonNullable<ReturnType<typeof actorProfile>['profile']>, type: SpaceLeadType) => ({
  name: profile.displayName,
  avatarUrl: profile.avatar?.uri,
  type,
  location: cityCountry(profile.location),
  href: profile.url,
});

type FacetedAbout = { about: { facets: readonly AboutFacet[] } };

/** The About's why/who: the core.purpose facet (A4.1; H-about-meta-8), absent when the space holds none. */
export const nativePurpose = (space: FacetedAbout | undefined) => facetPurpose(space?.about.facets);

/** The space's references: its link roles' links in their order (legacy profile.references; aboutFacets). */
export const nativeReferences = (space: FacetedAbout | undefined) =>
  facetLinks(space?.about.facets).map(link => ({
    name: link.title ?? '',
    uri: link.uri,
    description: link.description ?? undefined,
  }));

/**
 * The space's classification groups for the About (A4.2; FR-018/D2): the instance settings carry the shown/hidden flag
 * (`visible`) and the entry order (`order`); an editor also sees hidden and empty groups, a reader neither (legacy
 * groupEntriesForDisplay).
 */
export const nativeClassifications = (space: FacetedAbout | undefined, canEdit: boolean) => {
  const entries = mapClassificationFacets(space?.about.facets);
  return groupEntriesForDisplay(entries, { canEdit }).map(entry => ({
    id: entry.id,
    displayLabel: entry.displayLabel,
    values: resolveSelectedValues(entry).map(value => value.label),
    hidden: !entry.display,
  }));
};

/**
 * The About props from the D2 Space document (021 F054-F068), the model's fields as legacy renders them: why/who,
 * references and classifications from the About's facets (aboutFacets), the host's and leads' faces; a field the space
 * holds no value for comes back null and renders as legacy renders absent data.
 */
export const mapNativeSpaceAbout = (
  space: SpaceDocumentFragment | undefined,
  currentUserId?: string
): SpaceAboutData => {
  const host = space?.host && actorProfile(space.host).profile;
  const purpose = nativePurpose(space);
  return {
    name: space?.about.displayName ?? '',
    tagline: space?.about.tagline ?? undefined,
    description: space?.about.description ?? undefined,
    location: cityCountry(space?.about.location as NativeLocation),
    metrics: space?.memberCount == null ? [] : [{ name: 'members', value: String(space.memberCount) }],
    who: purpose?.who ?? undefined,
    why: purpose?.why ?? undefined,
    provider: host ? aboutLead(host, 'organization') : undefined,
    ...mapAboutLeads(actorsOfType(space?.leads, 'user'), actorsOfType(space?.leads, 'organization'), currentUserId),
    references: nativeReferences(space),
    // Unique: the tag lists key each tag by its text, and a Space can be served the same tag twice.
    tags: [...new Set(space?.tags)],
    classifications: nativeClassifications(space, space?.can.update ?? false),
  };
};

function mapAboutLead(
  contributor: LeadContributorLike,
  type: SpaceLeadData['type'],
  currentUserId: string | undefined
): SpaceLeadData | undefined {
  const preview = leadPreview(contributor, type === 'person' ? 'user' : 'organization', currentUserId);
  if (!preview) return undefined;
  return {
    name: preview.name,
    avatarUrl: preview.avatarUrl,
    type,
    location: preview.locationLabel,
    href: preview.href ?? '',
    preview,
  };
}

/** The About dialog's lead lists, from the same preview the sidebar leads use. */
export function mapAboutLeads(
  leadUsers: LeadContributorLike[] | undefined,
  leadOrganizations: LeadContributorLike[] | undefined,
  currentUserId: string | undefined
): Pick<SpaceAboutData, 'leadUsers' | 'leadOrganizations'> {
  const isLead = (lead: SpaceLeadData | undefined): lead is SpaceLeadData => lead !== undefined;
  return {
    leadUsers: (leadUsers ?? []).map(u => mapAboutLead(u, 'person', currentUserId)).filter(isLead),
    leadOrganizations: (leadOrganizations ?? [])
      .map(o => mapAboutLead(o, 'organization', currentUserId))
      .filter(isLead),
  };
}

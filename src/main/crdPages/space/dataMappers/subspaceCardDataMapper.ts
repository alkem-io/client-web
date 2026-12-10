import { CommunityMembershipStatus, SpaceSortMode, SpaceVisibility } from '@/core/apollo/generated/graphql-schema';
import type { NativeSpaceCardFragment, NativeSubspaceCardFragment } from '@/core/apollo/generated-v2/graphql-schema';
import type { SpaceCardData, SpaceLead } from '@/crd/components/space/SpaceCard';
import { excerptVisibility } from '@/crd/lib/markdownExcerpt';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { type AboutFacet, facetPurpose } from '@/domain/space/about/aboutFacets';
import { getInitials } from './spacePageDataMapper';

type SubspaceQueryData = {
  id: string;
  visibility?: SpaceVisibility;
  about: {
    why?: string | null;
    who?: string | null;
    profile: {
      displayName: string;
      tagline?: string | null;
      description?: string | null;
      url: string;
      avatar?: { uri: string } | null;
      cardBanner?: { uri: string } | null;
      tagset?: { tags: string[] } | null;
    };
    isContentPublic?: boolean;
    membership?: {
      myMembershipStatus?: CommunityMembershipStatus;
      leadUsers?: Array<{
        profile?: {
          displayName: string;
          avatar?: { uri: string } | null;
        } | null;
      }>;
      leadOrganizations?: Array<{
        profile?: {
          displayName: string;
          avatar?: { uri: string } | null;
        } | null;
      }>;
    };
  };
  pinned?: boolean;
};

function mapSubspaceToCardData(subspace: SubspaceQueryData, showPinIndicator: boolean): SpaceCardData {
  const profile = subspace.about.profile;
  const membership = subspace.about.membership;

  const leads: SpaceLead[] = [];
  for (const u of membership?.leadUsers ?? []) {
    if (u.profile) {
      leads.push({
        name: u.profile.displayName,
        avatarUrl: u.profile.avatar?.uri ?? '',
        type: 'person',
      });
    }
  }
  for (const o of membership?.leadOrganizations ?? []) {
    if (o.profile) {
      leads.push({
        name: o.profile.displayName,
        avatarUrl: o.profile.avatar?.uri ?? '',
        type: 'org',
      });
    }
  }

  return {
    id: subspace.id,
    name: profile.displayName,
    description: profile.tagline ?? '',
    // Expanded-card excerpt sources. Naming trap: `what` is the About
    // *description* — never rename/alias this to `description`, which above already
    // carries the tagline. `who` is likewise never fetched for a compact post;
    // `why` is fetched unconditionally by the shared `SubspaceCard` fragment today
    // regardless of variant (pre-existing) and simply maps through harmlessly
    // when the field wasn't selected (`undefined`) — only `variant === 'expanded'` reads it.
    what: profile.description ?? undefined,
    why: subspace.about.why ?? undefined,
    who: subspace.about.who ?? undefined,
    // Decided here, once per fetch, so the expanded list never parses markdown
    // inside a render (every resize tick and search keystroke re-renders it).
    sectionVisibility: excerptVisibility(profile.description, subspace.about.why, subspace.about.who),
    // L1/L2 subspace card = cardBanner + inline avatar + title. Per the canonical visual-fields
    // rule, never substitute cardBanner for avatar (or vice versa). When either is missing the
    // SpaceCard renders the deterministic gradient/initials from `avatarColor`.
    bannerImageUrl: profile.cardBanner?.uri || undefined,
    avatarUrl: profile.avatar?.uri || undefined,
    initials: getInitials(profile.displayName),
    avatarColor: pickColorFromId(subspace.id),
    isPrivate: !subspace.about.isContentPublic,
    isMember: membership?.myMembershipStatus === CommunityMembershipStatus.Member,
    isPinned: showPinIndicator && (subspace.pinned ?? false),
    tags: profile.tagset?.tags ?? [],
    leads,
    href: profile.url,
    status: mapVisibilityToStatus(subspace.visibility),
  };
}

/**
 * Translate the GraphQL SpaceVisibility enum to the plain status string
 * consumed by CRD filter pills.
 */
function mapVisibilityToStatus(visibility?: SpaceVisibility): string {
  switch (visibility) {
    case SpaceVisibility.Archived:
      return 'archived';
    case SpaceVisibility.Inactive:
      return 'inactive';
    case SpaceVisibility.Demo:
      return 'demo';
    default:
      return 'active';
  }
}

/**
 * Map subspace query results into CRD SpaceCard props.
 *
 * The pin indicator is only rendered when the parent space uses alphabetical
 * sorting (FR-031). Pass the parent space's `sortMode` so the mapper can zero
 * out `isPinned` for other modes.
 */
export function mapSubspacesToCardDataList(subspaces: SubspaceQueryData[], sortMode?: SpaceSortMode): SpaceCardData[] {
  const showPinIndicator = sortMode === SpaceSortMode.Alphabetical;
  return subspaces.map(s => mapSubspaceToCardData(s, showPinIndicator));
}

export function nativeSpaceCard(space: NativeSpaceCardFragment): SpaceCardData {
  if (!space.url) throw new Error(`Subspace ${space.id} has no canonical destination`);
  return {
    id: space.id,
    name: space.about.displayName ?? '',
    description: space.about.tagline ?? '',
    avatarUrl: aboutImage(space.about, 'avatar')?.uri,
    bannerImageUrl: aboutImage(space.about, 'card')?.uri,
    initials: getInitials(space.about.displayName ?? ''),
    avatarColor: pickColorFromId(space.id),
    href: space.url,
    isPublicAudience: space.audience === 'PUBLIC',
    isPrivate: !space.isContentPublic,
    visibility: space.status.toLowerCase() as SpaceCardData['visibility'],
    tags: space.tags,
    leads: (space.leads ?? []).flatMap(lead =>
      lead?.about
        ? [
            {
              name: lead.about.displayName ?? '',
              avatarUrl: aboutImage(lead.about, 'avatar')?.uri ?? '',
              type: lead.actorType === 'organization' ? ('org' as const) : ('person' as const),
            },
          ]
        : []
    ),
  };
}

export function nativeSubspaceCard(space: NativeSubspaceCardFragment, showPins: boolean): SpaceCardData {
  return {
    ...nativeSpaceCard(space),
    isLocked: !space.can.read,
    isMember: space.membership?.roles.includes('member'),
    isPinned: showPins && Boolean(space.pinned),
    status: space.status.toLowerCase(),
  };
}

/**
 * The expanded-card excerpt fields of a natively served space: `what` is the About
 * description (never the tagline, which the card's `description` slot carries), `why`
 * and `who` come from the core purpose facet. Section visibility is decided here, once
 * where the data is shaped, so the expanded list never parses markdown inside a render.
 */
export function nativeSubspaceExcerpt(about: {
  description?: string | null;
  purpose?: readonly AboutFacet[] | null;
}): Pick<SpaceCardData, 'what' | 'why' | 'who' | 'sectionVisibility'> {
  const purpose = facetPurpose(about.purpose);
  return {
    what: about.description ?? undefined,
    why: purpose?.why ?? undefined,
    who: purpose?.who ?? undefined,
    sectionVisibility: excerptVisibility(about.description, purpose?.why, purpose?.who),
  };
}

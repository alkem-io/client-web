import { format, type Locale, parseISO } from 'date-fns';
import { type ActorType, ContributorCollectionView } from '@/core/apollo/generated/graphql-schema';
import type {
  ContributorCardFragment,
  PostBodyFragment,
  SpaceContributorCardsQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import type { ContributorCardData } from '@/crd/components/callout/ContributorCollection/ContributorCard';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import {
  contributorCollectionFromServer,
  contributorTypeFromServer,
} from '@/main/crdPages/space/callout/contributorCollectionMapper';

export type ContributorCardModel = Omit<ContributorCardData, 'joinedMonthLabel' | 'canMessage'> & {
  joinedDate?: string;
};

// The server stores and serves coordinates as `lat`/`lng`; each can be redacted
// on its own, so a pin needs both as finite numbers.
type NativeLocation = { city?: string; country?: string; lat?: number; lng?: number } | null | undefined;

/**
 * The card's tag list: the given lists in order, each in stored order. Tags are
 * trimmed, blanks are dropped, and duplicates (ignoring case) are kept once, at
 * their first occurrence and with that spelling.
 */
export function mergeContributorTags(...lists: (readonly string[] | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const raw of lists.flatMap(list => list ?? [])) {
    const tag = raw.trim();
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    merged.push(tag);
  }
  return merged;
}

// Per type: a user's skills then keywords; an organisation's keywords (its
// `tags` set) then capabilities; a virtual contributor's keywords.
function contributorTags(actor: ContributorCardFragment): string[] {
  if ('skills' in actor) return mergeContributorTags(actor.skills, actor.keywords);
  if ('capabilities' in actor) return mergeContributorTags(actor.tags, actor.capabilities);
  if ('keywords' in actor) return mergeContributorTags(actor.keywords);
  return [];
}

function mapActorToContributorCard(actor: ContributorCardFragment): ContributorCardModel {
  const location = actor.about?.location as NativeLocation;
  const hasValidCoordinates = Number.isFinite(location?.lat) && Number.isFinite(location?.lng);
  return {
    id: actor.id,
    type: contributorTypeFromServer(actor.actorType.toUpperCase() as ActorType),
    name: actor.about?.displayName ?? '',
    avatarUrl: aboutImage(actor.about, 'avatar')?.uri,
    href: actor.url ?? undefined,
    locationLabel: [location?.city, location?.country].filter(Boolean).join(', ') || undefined,
    latitude: hasValidCoordinates ? location?.lat : undefined,
    longitude: hasValidCoordinates ? location?.lng : undefined,
    hasValidCoordinates,
    tagline: actor.about?.tagline ?? undefined,
    tags: contributorTags(actor),
    associatesCount: 'associateCount' in actor ? (actor.associateCount ?? undefined) : undefined,
    websiteUrl: 'website' in actor ? (actor.website ?? undefined) : undefined,
  };
}

type ContributorsSettings = {
  types: string[];
  default_type?: string;
  view?: string;
  map?: { longitude: number; latitude: number; zoom: number };
  selection?: { mode?: string };
};

/** A contributors post's settings (post_kind contributors) as legacy's settings.framing.contributors. */
export function contributorsSettingsFromPost(stored: unknown) {
  const settings = (stored ?? null) as ContributorsSettings | null;
  const toActorType = (type: string) => type.toUpperCase() as ActorType;
  return (
    settings && {
      contributorTypes: settings.types.map(toActorType),
      defaultContributorType: toActorType(settings.default_type ?? settings.types[0] ?? 'user'),
      defaultView: settings.view === 'map' ? ContributorCollectionView.Map : ContributorCollectionView.List,
      mapView: settings.map,
    }
  );
}

export function nativeContributorCollection(content: PostBodyFragment['content']) {
  const collection = content?.__typename === 'ContributorsContent' ? content : undefined;
  const settings = (collection?.settings ?? null) as ContributorsSettings | null;
  const config = contributorCollectionFromServer(contributorsSettingsFromPost(settings));
  const countOf = (type: string) => collection?.counts?.find(entry => entry.type === type)?.count ?? 0;
  return {
    ...config,
    counts: {
      users: countOf('user'),
      organizations: countOf('organization'),
      virtualContributors: countOf('virtual_contributor'),
    },
    isCustomSelection: settings?.selection?.mode === 'custom',
  };
}

export function nativeContributorCards(content: NonNullable<SpaceContributorCardsQuery['post']>['content']) {
  if (content?.__typename !== 'ContributorsContent') return undefined;
  return content.contributorDetails?.map(
    ({ actor, roleLabel, joinedDate }): ContributorCardModel => ({
      ...mapActorToContributorCard(actor),
      roleLabel: roleLabel === 'lead' ? 'lead' : 'member',
      joinedDate: joinedDate ?? undefined,
    })
  );
}

/**
 * Formats the raw ISO `joinedDate` into a ready "Oct 2023"-style label, in the
 * given locale. The server truncates every value to the first day of the
 * month at 00:00 UTC, so it always sits on a month boundary — formatting the
 * *local* calendar day of that instant would read as the previous month for
 * every viewer whose device is west of UTC. Reading the UTC year/month
 * directly (and building a new, local-midnight `Date` from them) sidesteps
 * that entirely: the label is the same in every timezone.
 *
 * Returns `undefined` for an unparsable value rather than throwing, so a
 * malformed date never turns into a broken row (or the literal text
 * "Invalid Date").
 */
export function formatJoinedMonth(iso: string, locale: Locale | undefined): string | undefined {
  const parsed = parseISO(iso);
  if (Number.isNaN(parsed.getTime())) return undefined;
  const monthStart = new Date(parsed.getUTCFullYear(), parsed.getUTCMonth(), 1);
  return format(monthStart, 'MMM yyyy', { locale });
}

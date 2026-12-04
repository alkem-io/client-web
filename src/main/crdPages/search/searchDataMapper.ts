import { DocType, type SearchOverlayQuery } from '@/core/apollo/generated-v2/graphql-schema';
import type { OrgResultCardData } from '@/crd/components/search/OrgResultCard';
import type { PostResultCardData, PostType } from '@/crd/components/search/PostResultCard';
import type { ResponseResultCardData } from '@/crd/components/search/ResponseResultCard';
import type { UserResultCardData } from '@/crd/components/search/UserResultCard';
import type { SpaceCardData } from '@/crd/components/space/SpaceCard';
import { getInitials } from '@/crd/lib/getInitials';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { nativeSpaceCard } from '@/main/crdPages/space/dataMappers/subspaceCardDataMapper';

export type SearchOverlayBucket = SearchOverlayQuery['search'][number];
export type SearchOverlayHit = SearchOverlayBucket['hits'][number];

export type SearchFallbackLabels = {
  organization: string;
};

type HitNode = NonNullable<SearchOverlayHit['node']>;

// The hit's node is told apart by the schema's own discriminator, Node.entityType. The generated union is keyed by
// __typename, so the map below only names, at the type level, the generated member each entityType value is:
// 'space' -> Space, 'post' -> Post, 'document' -> Document, 'user' -> User, 'organization' -> Organization.
const ENTITY_TYPENAMES = {
  space: 'Space',
  post: 'Post',
  document: 'Document',
  user: 'User',
  organization: 'Organization',
} as const;
type EntityType = keyof typeof ENTITY_TYPENAMES;
type NodeOf<E extends EntityType> = Extract<HitNode, { __typename?: (typeof ENTITY_TYPENAMES)[E] }>;

const nodeOf = <E extends EntityType>(hit: SearchOverlayHit, entityType: E): NodeOf<E> | undefined =>
  hit.node?.entityType === entityType ? (hit.node as NodeOf<E>) : undefined;

const DOC_TYPE_TO_POST_TYPE: Record<DocType, PostType> = {
  [DocType.Excalidraw]: 'whiteboard',
  [DocType.Richtext]: 'memo',
  [DocType.OfficeText]: 'collaboraDocument',
  [DocType.OfficeSheet]: 'collaboraDocument',
  [DocType.OfficeSlides]: 'collaboraDocument',
  [DocType.OfficeDrawing]: 'collaboraDocument',
  [DocType.Pdf]: 'collaboraDocument',
};

function formatDate(date: string | undefined): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function truncate(text: string, maxLength = 200): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}...`;
}

const spaceName = (hit: SearchOverlayHit) => hit.space?.about.displayName ?? '';

// A post or a document hit as a card; the Go API serves no author for a document, so its author stays empty.
function contentCard(hit: SearchOverlayHit): PostResultCardData | undefined {
  const post = nodeOf(hit, 'post');
  if (post?.url) {
    return {
      id: post.id,
      title: post.about.displayName ?? '',
      snippet: '',
      type: 'post',
      author: {
        name: post.author?.about?.displayName ?? '',
        avatarUrl: aboutImage(post.author?.about, 'avatar')?.uri,
      },
      date: formatDate(post.createdAt),
      spaceName: spaceName(hit),
      href: post.url,
    };
  }
  const document = nodeOf(hit, 'document');
  // A document addressed by its own url, else by its containing callout's.
  const href = document?.url ?? hit.parentPost?.url;
  if (!document || !href) return undefined;
  return {
    id: document.id,
    title: document.documentAbout?.displayName ?? hit.parentPost?.about.displayName ?? '',
    snippet: '',
    type: DOC_TYPE_TO_POST_TYPE[document.docType],
    bannerUrl: document.preview?.url,
    author: { name: '' },
    date: formatDate(document.updatedAt),
    spaceName: spaceName(hit),
    href,
  };
}

export function mapSpaceHits(hits: SearchOverlayHit[]): SpaceCardData[] {
  return hits.flatMap(hit => {
    const space = nodeOf(hit, 'space');
    if (!space?.url) return [];
    // A SPACES hit's space is the top-most visible space above it, the hit itself at the top level.
    const root = hit.space && hit.space.id !== space.id && hit.space.url ? hit.space : undefined;
    const rootName = root?.about.displayName ?? '';
    return [
      {
        ...nativeSpaceCard(space),
        leads: [],
        matchedTerms: hit.matched.length > 0,
        parent: root?.url
          ? {
              name: rootName,
              href: root.url,
              avatarUrl: aboutImage(root.about, 'avatar')?.uri,
              initials: getInitials(rootName),
              avatarColor: pickColorFromId(root.id),
            }
          : undefined,
      },
    ];
  });
}

export function mapPostHits(calloutHits: SearchOverlayHit[], framingHits: SearchOverlayHit[]): PostResultCardData[] {
  return [...calloutHits, ...framingHits].flatMap(hit => {
    const card = contentCard(hit);
    return card ? [card] : [];
  });
}

export function mapResponseHits(contributionHits: SearchOverlayHit[]): ResponseResultCardData[] {
  return contributionHits.flatMap(hit => {
    const card = contentCard(hit);
    if (!card) return [];
    const post = nodeOf(hit, 'post');
    const { bannerUrl: _banner, ...response } = card;
    return [
      {
        ...response,
        snippet: truncate(post?.about.description ?? ''),
        parentPostTitle: hit.parentPost?.about.displayName ?? '',
      },
    ];
  });
}

export function mapUserHits(contributorHits: SearchOverlayHit[]): UserResultCardData[] {
  return contributorHits.flatMap(hit => {
    const user = nodeOf(hit, 'user');
    if (!user?.url) return [];
    return [
      {
        id: user.id,
        name: user.about.displayName ?? '',
        avatarUrl: aboutImage(user.about, 'avatar')?.uri,
        href: user.url,
      },
    ];
  });
}

export function mapOrgHits(contributorHits: SearchOverlayHit[], labels: SearchFallbackLabels): OrgResultCardData[] {
  return contributorHits.flatMap(hit => {
    const organization = nodeOf(hit, 'organization');
    if (!organization?.url) return [];
    return [
      {
        id: organization.id,
        name: organization.about.displayName ?? '',
        logoUrl: aboutImage(organization.about, 'avatar')?.uri,
        type: labels.organization,
        tagline: organization.about.tagline ?? undefined,
        href: organization.url,
      },
    ];
  });
}

import { format as formatDate, type Locale } from 'date-fns';
import type { TFunction } from 'i18next';
import {
  Building2,
  HelpCircle,
  Lightbulb,
  MessageSquare,
  MoreHorizontal,
  Newspaper,
  Rocket,
  Settings,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { ForumDiscussionCategory } from '@/core/apollo/generated/graphql-schema';
import type {
  ForumDiscussionCardFragment,
  NativeForumDiscussionQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import { MarkdownContent } from '@/crd/components/common/MarkdownContent';
import type {
  ForumCategoryEntry,
  ForumDiscussionDetailData,
  ForumDiscussionListItemData,
} from '@/crd/components/forum/forumTypes';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { ALL_SLUG, slugFor } from '@/main/crdPages/topLevelPages/forum/useCategorySlug';
import type { NativeForumCategory, NativeForumDiscussion } from '@/main/crdPages/topLevelPages/forum/useNativeForum';

const renderCategoryIcon = (category: ForumDiscussionCategory | undefined): ReactNode => {
  switch (category) {
    case ForumDiscussionCategory.Releases:
      return <Rocket className="size-4" />;
    case ForumDiscussionCategory.PlatformFunctionalities:
      return <Settings className="size-4" />;
    case ForumDiscussionCategory.CommunityBuilding:
      return <Users className="size-4" />;
    case ForumDiscussionCategory.ChallengeCentric:
      return <Building2 className="size-4" />;
    case ForumDiscussionCategory.Help:
      return <HelpCircle className="size-4" />;
    case ForumDiscussionCategory.Other:
      return <MoreHorizontal className="size-4" />;
    case ForumDiscussionCategory.Newsletter:
      return <Newspaper className="size-4" />;
    case ForumDiscussionCategory.TipsAndTricks:
      return <Lightbulb className="size-4" />;
    default:
      return <MessageSquare className="size-4" />;
  }
};

type ResolvedNode = NonNullable<NativeForumDiscussionQuery['resolve']['node']>;
/** The discussion post as resolve(url) returns it. */
export type ForumDiscussionPost = Extract<ResolvedNode, { __typename?: 'Post' }>;

type MapperContext = {
  /** Bound `t` from `useTranslation('crd-forum')`. */
  t: TFunction<'crd-forum'>;
  /** Bound `t` from default `useTranslation()` namespace — used for category enum labels. */
  tDefault: TFunction;
  /** date-fns Locale for the active language. */
  locale: Locale;
};

const formatDiscussionDate = (timestamp: number | undefined, locale: Locale): string =>
  timestamp ? formatDate(new Date(timestamp), 'EEE, dd/MM/yyyy', { locale }) : '';

const timestampOf = (createdAt: string): number => Date.parse(createdAt) || 0;

// The post's author as the server returns it (ActorIdentity); no separate author lookup.
const authorOf = (post: Pick<ForumDiscussionCardFragment, 'id' | 'author'>) => ({
  id: post.author?.id ?? post.id,
  displayName: post.author?.about?.displayName ?? '',
  avatarUrl: aboutImage(post.author?.about, 'avatar')?.uri,
});

// The categories a new discussion may go to: each active category whose own verdict grants CREATE. The editorial
// releases/newsletter gates are those categories' verdicts (brief c7-forum; DECISIONS.md:831).
export const discussionCreationCategoriesFor = (
  categories: readonly NativeForumCategory[]
): ForumDiscussionCategory[] =>
  categories.filter(category => !category.archived && category.canCreate).map(category => category.category);

// The edit dialog's category selector: the creatable categories plus the post's own current category, so a post
// already sitting in an archived or editorial category can always stay where it is.
export const availableCategoriesFor = (
  categories: readonly NativeForumCategory[],
  currentCategory: ForumDiscussionCategory
): ForumDiscussionCategory[] => {
  const base = discussionCreationCategoriesFor(categories);
  return base.includes(currentCategory) ? base : [...base, currentCategory];
};

export const buildCategoryEntries = (
  validCategories: ForumDiscussionCategory[],
  t: TFunction<'crd-forum'>,
  tDefault: TFunction
): ForumCategoryEntry[] => {
  return [
    {
      slug: ALL_SLUG,
      label: t('categories.all'),
      iconNode: renderCategoryIcon(undefined),
    },
    ...validCategories.map<ForumCategoryEntry>(category => ({
      slug: slugFor(category),
      label: tDefault(`common.enums.discussion-category.${category}` as never),
      iconNode: renderCategoryIcon(category),
    })),
  ];
};

export const mapDiscussionsToListData = (
  discussions: readonly NativeForumDiscussion[],
  context: MapperContext
): ForumDiscussionListItemData[] =>
  discussions.flatMap<ForumDiscussionListItemData>(discussion => {
    // As the legacy list: a discussion without a URL cannot be opened, so it is not listed.
    if (!discussion.url) return [];
    const author = authorOf(discussion);
    const timestamp = timestampOf(discussion.createdAt);
    const formattedDate = formatDiscussionDate(timestamp, context.locale);
    const commentCount = discussion.room?.messageCount ?? 0;
    const title = discussion.about.displayName ?? '';

    const ariaLabel = context.t('list.itemAriaLabel', {
      title,
      author: author.displayName,
      date: formattedDate,
      count: commentCount,
    });

    return [
      {
        id: discussion.id,
        title,
        iconNode: renderCategoryIcon(discussion.category),
        author,
        formattedDate,
        // Sort by real creation time, not by lexical id order.
        timestamp,
        commentCount,
        href: discussion.url,
        ariaLabel,
      },
    ];
  });

export const mapDiscussionToDetailData = (
  discussion: ForumDiscussionPost | undefined,
  category: ForumDiscussionCategory | undefined,
  context: MapperContext
): ForumDiscussionDetailData | undefined => {
  if (!discussion) return undefined;

  const author = authorOf(discussion);
  const description = discussion.about.description ?? '';
  const bodyContent: ReactNode = description ? <MarkdownContent content={description} /> : null;

  // The server's url may be absolute or root-relative; only prepend the origin to a path.
  const url = discussion.url ?? '';
  const shareUrl = /^https?:\/\//i.test(url) ? url : `${window.location.origin}${url}`;

  return {
    id: discussion.id,
    iconNode: renderCategoryIcon(category),
    title: discussion.about.displayName ?? '',
    categorySlug: category ? slugFor(category) : undefined,
    shareUrl,
    body: { contentNode: bodyContent },
    author: { ...author, avatarColor: pickColorFromId(author.id) },
    formattedDate: formatDiscussionDate(timestampOf(discussion.createdAt), context.locale),
  };
};

export const buildMetaLine = (item: ForumDiscussionListItemData, t: TFunction<'crd-forum'>): string =>
  t('list.metaLine', {
    author: item.author.displayName,
    date: item.formattedDate,
    count: item.commentCount,
  });

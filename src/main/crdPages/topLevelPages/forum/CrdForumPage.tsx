import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useSearchParams } from 'react-router-dom';
import useNavigate from '@/core/routing/useNavigate';
import { usePageTitle } from '@/core/routing/usePageTitle';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ForumDiscussionList } from '@/crd/components/forum/ForumDiscussionList';
import { ForumDiscussionListHeader } from '@/crd/components/forum/ForumDiscussionListHeader';
import { ForumEmptyState } from '@/crd/components/forum/ForumEmptyState';
import { ForumInitiateDiscussionDialog } from '@/crd/components/forum/ForumInitiateDiscussionDialog';
import type { ForumSortOrder } from '@/crd/components/forum/forumTypes';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { Button } from '@/crd/primitives/button';
import {
  ForumDiscussionFormConnector,
  type ForumDiscussionFormState,
} from '@/main/crdPages/topLevelPages/forum/ForumDiscussionFormConnector';
import {
  buildMetaLine,
  discussionCreationCategoriesFor,
  mapDiscussionsToListData,
} from '@/main/crdPages/topLevelPages/forum/forumDataMapper';
import { ALL_SLUG, categoryFor } from '@/main/crdPages/topLevelPages/forum/useCategorySlug';
import { useNativeForum } from '@/main/crdPages/topLevelPages/forum/useNativeForum';

const CrdForumPage = () => {
  const { t } = useTranslation('crd-forum');
  const { t: tDefault, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  usePageTitle(tDefault('pages.titles.forum'));

  const params = useParams<{ categorySlug?: string }>();
  const slugFromUrl = params.categorySlug ?? ALL_SLUG;

  // The forum read polls (no server tick); a new discussion appears on the next poll or on the refetch after create.
  const {
    categories,
    activeCategories: validCategories,
    discussions,
    loading,
    unavailable,
  } = useNativeForum({ refresh: true });

  // Each category's own CREATE verdict decides where a discussion may go, the editorial releases/newsletter gates
  // included; the Initiate action shows while any category grants it (legacy: the forum's CreateDiscussion).
  const discussionCreationCategories = discussionCreationCategoriesFor(categories);
  const canCreateDiscussion = discussionCreationCategories.length > 0;

  // Resolve the URL slug against the active list the server actually sent, not
  // just the categories this build was compiled against — otherwise a category
  // the server knows and this client doesn't resolves to `undefined` and the
  // filter below degrades into "show every discussion" on that category's page.
  const activeCategory = categoryFor(slugFromUrl, validCategories);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<ForumSortOrder>('newest');

  // Initiate-discussion dialog state. The dialog opens via the Initiate button
  // OR via the `?dialog=new` query param — but only when the viewer has
  // CreateDiscussion. Unprivileged viewers landing on `?dialog=new` see the
  // landing page unchanged.
  const [isInitiateOpen, setIsInitiateOpen] = useState(false);
  const [formState, setFormState] = useState<ForumDiscussionFormState>({
    submitForm: () => {},
    submitDisabled: true,
    busy: false,
  });

  const dialogParam = searchParams.get('dialog');
  useEffect(() => {
    if (dialogParam === 'new' && canCreateDiscussion) {
      setIsInitiateOpen(true);
    }
  }, [dialogParam, canCreateDiscussion]);

  const handleCloseInitiate = (next: boolean) => {
    setIsInitiateOpen(next);
    if (!next && searchParams.has('dialog')) {
      navigate('/forum');
    }
  };

  const locale = resolveDateFnsLocale(i18n.language);

  const allItems = mapDiscussionsToListData(discussions, { t, tDefault, locale });

  const filteredItems = allItems.filter(item => {
    const discussion = discussions.find(d => d.id === item.id);
    if (!discussion) return false;
    const matchesCategory = !activeCategory || discussion.category === activeCategory;
    if (!matchesCategory) return false;
    if (!searchQuery) return true;
    const needle = searchQuery.toLowerCase();
    return item.title.toLowerCase().includes(needle) || item.author.displayName.toLowerCase().includes(needle);
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    // Sort by real creation timestamp (not by lexical id order). When two
    // discussions share a timestamp — or both are 0 because the timestamp
    // is missing — fall back to id so the order is still deterministic.
    const delta = a.timestamp - b.timestamp;
    if (delta !== 0) return sortOrder === 'oldest' ? delta : -delta;
    return sortOrder === 'oldest' ? a.id.localeCompare(b.id) : b.id.localeCompare(a.id);
  });

  return (
    <div className="flex flex-col gap-4">
      <ForumDiscussionListHeader
        countLabel={t('list.headerCount', { count: sortedItems.length })}
        initiateSlot={
          canCreateDiscussion ? (
            <Button size="sm" onClick={() => setIsInitiateOpen(true)} className="gap-1.5">
              <Plus aria-hidden="true" className="size-4" />
              {t('list.initiate')}
            </Button>
          ) : null
        }
        searchValue={searchQuery}
        searchPlaceholder={t('list.searchPlaceholder')}
        searchAriaLabel={t('list.searchAriaLabel')}
        onSearchChange={setSearchQuery}
        sortValue={sortOrder}
        sortAriaLabel={t('list.sort.ariaLabel')}
        sortOptions={[
          { value: 'newest', label: t('list.sort.newest') },
          { value: 'oldest', label: t('list.sort.oldest') },
        ]}
        onSortChange={setSortOrder}
      />
      <ForumDiscussionList
        items={sortedItems}
        metaLineFor={item => buildMetaLine(item, t)}
        loading={loading}
        loadingLabel={t('list.loading')}
        emptySlot={
          unavailable ? (
            <ContentUnavailable />
          ) : (
            <ForumEmptyState title={t('list.empty.title')} subtitle={t('list.empty.subtitle')} />
          )
        }
        onActivate={id => {
          const item = sortedItems.find(entry => entry.id === id);
          if (item?.href) navigate(item.href);
        }}
      />

      {canCreateDiscussion ? (
        <ForumInitiateDiscussionDialog
          open={isInitiateOpen}
          onOpenChange={handleCloseInitiate}
          mode="initiate"
          title={t('dialog.create.title')}
          submitLabel={t('dialog.create.submit')}
          cancelLabel={t('dialog.cancel')}
          closeLabel={t('dialog.close')}
          submitDisabled={formState.submitDisabled}
          busy={formState.busy}
          onSubmit={formState.submitForm}
        >
          <ForumDiscussionFormConnector
            mode="initiate"
            categories={categories}
            availableCategories={discussionCreationCategories}
            onStateChange={setFormState}
            onCompleted={() => setIsInitiateOpen(false)}
          />
        </ForumInitiateDiscussionDialog>
      ) : null}
    </div>
  );
};

export default CrdForumPage;

import { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import {
  useForumDeleteDiscussionMutation,
  useNativeForumDiscussionQuery,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { ResolveState } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { routeResolutionVariables } from '@/core/routing/routeResolutionQuery';
import useNavigate from '@/core/routing/useNavigate';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
import { ForumDiscussionDetail } from '@/crd/components/forum/ForumDiscussionDetail';
import { ForumDiscussionDetailSkeleton } from '@/crd/components/forum/ForumDiscussionDetailSkeleton';
import { ForumInitiateDiscussionDialog } from '@/crd/components/forum/ForumInitiateDiscussionDialog';
import { resolveDateFnsLocale } from '@/crd/lib/dateFnsLocale';
import { CrdRouteStatusView } from '@/main/crdPages/error/CrdNotFoundView';
import { DiscussionCommentsConnector } from '@/main/crdPages/topLevelPages/forum/DiscussionCommentsConnector';
import {
  ForumDiscussionFormConnector,
  type ForumDiscussionFormState,
} from '@/main/crdPages/topLevelPages/forum/ForumDiscussionFormConnector';
import {
  availableCategoriesFor,
  type ForumDiscussionPost,
  mapDiscussionToDetailData,
} from '@/main/crdPages/topLevelPages/forum/forumDataMapper';
import { ALL_SLUG, slugFor } from '@/main/crdPages/topLevelPages/forum/useCategorySlug';
import {
  categoryOfHandle,
  isUnavailableRead,
  useNativeForum,
} from '@/main/crdPages/topLevelPages/forum/useNativeForum';

const CrdDiscussionPage = () => {
  const { t } = useTranslation('crd-forum');
  const { t: tDefault, i18n } = useTranslation();
  const navigate = useNavigate();
  const handleError = useApolloErrorHandler();

  // The URL carries the discussion's legacy nameId: the server resolves the legacy URL to the post and its category.
  const { pathname } = useLocation();
  const { data, loading, error } = useNativeForumDiscussionQuery({ variables: routeResolutionVariables(pathname) });
  const { categories } = useNativeForum();

  const resolution = data?.resolve;
  const node = resolution?.node;
  const discussion = node?.entityType === 'post' ? (node as ForumDiscussionPost) : undefined;
  const categoryAncestor = resolution?.ancestors.find(
    (ancestor): ancestor is Extract<typeof ancestor, { handle: string }> => 'handle' in ancestor
  );
  const categoryHandle = categoryAncestor?.handle;
  const category = categoryHandle ? categoryOfHandle(categoryHandle) : undefined;

  // Edit / delete dialog state. Always declared (no conditional hooks) — the
  // dialogs only render when we have a discussion and the right privileges.
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [pendingDeleteDiscussion, setPendingDeleteDiscussion] = useState(false);
  const [editFormState, setEditFormState] = useState<ForumDiscussionFormState>({
    submitForm: () => {},
    submitDisabled: true,
    busy: false,
  });

  const [deleteDiscussion, { loading: deletingDiscussion }] = useForumDeleteDiscussionMutation({
    refetchQueries: ['NativeForum'],
  });

  const detailData = mapDiscussionToDetailData(discussion, category, {
    t,
    tDefault,
    locale: resolveDateFnsLocale(i18n.language),
  });

  if (error) {
    if (isUnavailableRead(error)) return <ContentUnavailable />;
    throw error;
  }
  if (resolution && resolution.state !== ResolveState.Ok) {
    return <CrdRouteStatusView status={resolution.state === ResolveState.Forbidden ? 'forbidden' : 'notFound'} />;
  }
  if (loading || !discussion || !detailData) {
    if (resolution && !loading) return <CrdRouteStatusView status="notFound" />;
    return <ForumDiscussionDetailSkeleton loadingLabel={t('detail.loading')} />;
  }

  const activeSlug = category ? slugFor(category) : ALL_SLUG;
  const backHref = activeSlug !== ALL_SLUG ? `/forum/${activeSlug}` : '/forum';

  // The post's own verdicts (Post.can) decide edit and delete.
  const canEditDiscussion = discussion.can.update;
  const canDeleteDiscussion = discussion.can.delete;

  const detailDataWithActions = {
    ...detailData,
    onEdit: canEditDiscussion ? () => setIsEditOpen(true) : undefined,
    onDelete: canDeleteDiscussion ? () => setPendingDeleteDiscussion(true) : undefined,
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteDiscussion({ variables: { id: discussion.id } });
    } catch (cause) {
      if (!(cause instanceof ApolloError)) throw cause;
      handleError(cause);
      return;
    }
    setPendingDeleteDiscussion(false);
    navigate(backHref);
  };

  return (
    <>
      <ForumDiscussionDetail
        data={detailDataWithActions}
        backHref={backHref}
        backLabel={t('detail.back')}
        shareLabel={t('detail.share')}
        editLabel={t('detail.edit')}
        deleteLabel={t('detail.delete')}
        commentsSlot={<DiscussionCommentsConnector discussion={discussion} />}
        onBack={() => navigate(backHref)}
      />

      {canEditDiscussion && category ? (
        <ForumInitiateDiscussionDialog
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
          mode="update"
          title={t('dialog.update.title')}
          submitLabel={t('dialog.update.submit')}
          cancelLabel={t('dialog.cancel')}
          closeLabel={t('dialog.close')}
          submitDisabled={editFormState.submitDisabled}
          busy={editFormState.busy}
          onSubmit={editFormState.submitForm}
        >
          <ForumDiscussionFormConnector
            mode="update"
            categories={categories}
            discussion={{
              id: discussion.id,
              title: detailData.title,
              description: discussion.about.description ?? '',
              category,
            }}
            availableCategories={availableCategoriesFor(categories, category)}
            onStateChange={setEditFormState}
            onCompleted={() => setIsEditOpen(false)}
          />
        </ForumInitiateDiscussionDialog>
      ) : null}

      {canDeleteDiscussion ? (
        <ConfirmationDialog
          open={pendingDeleteDiscussion}
          onOpenChange={setPendingDeleteDiscussion}
          title={tDefault('components.discussion.delete-discussion')}
          description={t('dialog.delete.description')}
          confirmLabel={t('dialog.delete.confirm')}
          cancelLabel={t('dialog.cancel')}
          variant="destructive"
          loading={deletingDiscussion}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      ) : null}
    </>
  );
};

export default CrdDiscussionPage;

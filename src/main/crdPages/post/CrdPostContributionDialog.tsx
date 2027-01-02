import { ApolloError } from '@apollo/client';
import { ChevronLeft, Loader2, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ValidationError } from 'yup';
import {
  useCalloutDeletePostMutation,
  usePostContributionCreateMutation,
  usePostContributionDeleteLinkMutation,
  usePostContributionMoveMutation,
  usePostContributionSettingsQuery,
  usePostContributionUpdateMutation,
  usePostContributionUpsertLinkMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import type { PostBodyFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { Loading } from '@/crd/components/common/Loading';
import { ConfirmationDialog } from '@/crd/components/dialogs/ConfirmationDialog';
// MarkdownEditor lives at @/crd/forms/markdown/MarkdownEditor — non-collaborative editor (single-author posts).
import { MarkdownEditor } from '@/crd/forms/markdown/MarkdownEditor';
import { ReferencesEditor } from '@/crd/forms/references/ReferencesEditor';
import { TagsInput } from '@/crd/forms/tags-input';
import { useScreenSize } from '@/crd/hooks/useMediaQuery';
import { useVisibleViewportArea } from '@/crd/hooks/useVisibleViewportArea';
import { dialogSubmitMarker } from '@/crd/lib/dialogSubmitShortcut';
import { ensureHttps } from '@/crd/lib/ensureHttps';
import { cn } from '@/crd/lib/utils';
import { Button } from '@/crd/primitives/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/crd/primitives/dialog';
import { Input } from '@/crd/primitives/input';
import { Label } from '@/crd/primitives/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/crd/primitives/select';
import { Switch } from '@/crd/primitives/switch';
import { useCachedPost } from '@/domain/collaboration/callout/useCalloutDetails/useCalloutDetails';
import useValidationMessageTranslation from '@/domain/shared/i18n/ValidationMessageTranslation/useValidationMessageTranslation';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
import { treePosts, useSpaceTree } from '@/domain/space/hooks/useSpacePage';
import { useStorageConfigContext } from '@/domain/storage/StorageBucket/StorageConfigContext';
import { useMarkdownEditorIntegration } from '@/main/crdPages/markdown/useMarkdownEditorIntegration';
import { useReferenceFileUpload } from '@/main/crdPages/utils/useReferenceFileUpload';
import {
  emptyPostContributionFormValues,
  type PostContributionFormValues,
  postContributionFormSchema,
} from './postContributionFormSchema';

type CrdPostContributionDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** create — render an empty form; edit — fetch the post and prefill. */
  mode: 'create' | 'edit';
  /** Required in both modes. The callout the post belongs to. */
  calloutId: string;
  /** edit mode only: drives the "Post location" dropdown (sibling-callout list). */
  calloutsSetId?: string;
  /** edit mode: the underlying Post id (from `ContributionCardData.postId`). */
  postId?: string;
  /** edit mode: the response post id, deleted with the native deletePost (useCalloutDeletePostMutation). */
  contributionId?: string;
  defaultDisplayName?: string;
  defaultDescription?: string;
  /**
   * create mode only: the Tasks board column the new post starts in. Only
   * meaningful when the callout is a Tasks board; the server defaults to the
   * first column when omitted.
   */
  taskColumn?: string;
  /**
   * Tasks board only: retitles the dialog and the create submit button in
   * task-specific terms ("Create task" / "Edit task" / "Create task"). Left
   * false for ordinary post-with-responses callouts so their strings are
   * unchanged.
   */
  isTaskBoard?: boolean;
  /** Escape hatch to raise the dialog's stacking above a custom overlay (e.g. the fullscreen task board at z-[100]). */
  overlayClassName?: string;
  contentClassName?: string;
  onCreated?: (post: { id: string }) => void;
  onDeleted?: () => void;
  onUpdated?: () => void;
};

type FieldErrors = Partial<Record<'displayName' | 'description', string>>;

type TaskBoardContent = Extract<NonNullable<PostBodyFragment['content']>, { __typename: 'TaskBoardContent' }>;

// A response post (server-go cmd/core/post_controls_test.go postControlsBlueprint): its kind is the callout's response
// kind (text, or task on a Tasks board), and the response's title and markdown body are its profile.
const responseBlueprint = (contentKind: string, displayName: string, description: string) => ({
  v: 1,
  root: 'post',
  nodes: [
    {
      key: 'post',
      parent: null,
      type: 'post',
      data: { content_kind: contentKind, settings: {}, response_policy: {} },
      profile: { display_name: displayName, description },
      attributes: [],
    },
  ],
  choiceSets: [],
  labels: [],
  references: [],
  links: [],
  defaults: [],
  files: [],
  assets: {},
  artifacts: {},
  bindings: { assets: {}, documents: {} },
});

/**
 * Create / edit form for a post contribution (a "response", or a "task" on a Tasks
 * board). Deliberately form-only: it carries no comment surface, because while this
 * dialog is open the user is writing, not discussing. The post's comments belong to
 * the read-only surfaces — the callout detail dialog's discussion section and the
 * feed card — which is where saving or cancelling lands the user, count unchanged.
 */
export function CrdPostContributionDialog({
  open,
  onOpenChange,
  mode,
  calloutId,
  calloutsSetId,
  postId,
  contributionId,
  defaultDisplayName,
  defaultDescription,
  taskColumn,
  isTaskBoard,
  overlayClassName,
  contentClassName,
  onCreated,
  onDeleted,
  onUpdated,
}: CrdPostContributionDialogProps) {
  const { t } = useTranslation('crd-space');
  const { isSmallScreen } = useScreenSize();
  // Full screen on a small screen: follow the visible area so the actions stay above
  // the on-screen keyboard.
  const visibleArea = useVisibleViewportArea(open && isSmallScreen);

  const translateValidation = useValidationMessageTranslation();
  const notify = useNotification();
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();
  // Markdown-image and reference-file uploads attach to the owner of the storage the connector scopes (the callout
  // while the post does not exist yet, the post on edit).
  const markdownIntegration = useMarkdownEditorIntegration();
  const referenceUpload = useReferenceFileUpload(useStorageConfigContext());
  const titleFieldId = useId();
  const descriptionFieldId = useId();
  const tagsFieldId = useId();

  const fallbackName = defaultDisplayName ?? t('callout.defaultPostName');
  const fallbackDescription = defaultDescription ?? '';

  const [values, setValues] = useState<PostContributionFormValues>(() =>
    mode === 'create'
      ? emptyPostContributionFormValues(fallbackName, fallbackDescription)
      : emptyPostContributionFormValues('')
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isDirty, setIsDirty] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  // Create mode only — per-action choice, off by default, never persisted (FR-002).
  // Reset alongside the rest of the create-mode form state below.
  const [notifyMembers, setNotifyMembers] = useState(false);

  // Edit mode — fetch the post; prefill once data arrives.
  const { data, loading: loadingPost } = usePostContributionSettingsQuery({
    variables: { id: postId ?? '' },
    skip: mode !== 'edit' || !postId || !open,
  });
  const post = data?.post ?? undefined;
  const canDelete = post?.can.delete ?? false;
  const canMove = post?.can.move ?? false;
  // Create mode — the callout post the page already holds: its response kind is the new post's kind, and a Tasks
  // board's columns name the stage a new task starts in.
  const callout = useCachedPost(mode === 'create' ? calloutId : undefined);

  // "Post location" dropdown — lets the user move this contribution to a
  // different callout in the same space that collects this response's kind
  // (the server admits a response only under a post of its own response kind).
  // Mirrors MUI `CalloutContributionDialogPost` (`PostCalloutsInCalloutSet`:
  // the readable POST callouts of the callouts-set, by sort order): the space's
  // own posts from the page's space tree, in their designed order.
  const { tree: siblingTree } = useSpaceTree(mode === 'edit' && open && canMove ? calloutsSetId : undefined);
  const siblingCallouts = post
    ? treePosts(siblingTree).filter(sibling =>
        sibling.allowedResponseTypes.includes(post.contentKind === 'text' ? 'post' : post.contentKind)
      )
    : [];
  const [targetCalloutId, setTargetCalloutId] = useState<string>(calloutId);
  // Mutable baseline for move detection. After a successful move, the prop
  // `calloutId` doesn't change but the contribution now lives in
  // `targetCalloutId` — so subsequent saves must compare against the new
  // location, not the immutable prop, otherwise the move re-fires and fails.
  const baselineCalloutIdRef = useRef<string>(calloutId);
  // Reset the dropdown to the current callout whenever the dialog opens against a fresh post.
  useEffect(() => {
    if (open) {
      setTargetCalloutId(calloutId);
      baselineCalloutIdRef.current = calloutId;
    }
  }, [open, calloutId]);
  const isMoveTargetChanged = targetCalloutId !== baselineCalloutIdRef.current;

  const [moveContributionToCallout] = usePostContributionMoveMutation();

  // Reset state on open / mode change.
  useEffect(() => {
    if (!open) return;
    if (mode === 'create') {
      setValues(emptyPostContributionFormValues(fallbackName, fallbackDescription));
      setIsDirty(false);
      setErrors({});
      setNotifyMembers(false);
    }
  }, [open, mode, fallbackName, fallbackDescription]);

  // Prefill from server data in edit mode. Apollo can hand back a fresh
  // reference for `data.lookup.post` whenever the cache is touched (refetch,
  // sibling mutation, normalized-field invalidation), so guard against
  // re-prefilling and clobbering in-flight user edits — only seed once per
  // post id per open dialog session.
  const prefilledPostIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      prefilledPostIdRef.current = null;
      return;
    }
    if (mode !== 'edit' || !post) return;
    if (prefilledPostIdRef.current === post.id) return;
    setValues({
      displayName: post.about.displayName ?? '',
      description: post.about.description ?? '',
      tags: post.tags,
      references: post.links.map(link => ({
        id: link.id,
        name: link.title ?? '',
        uri: link.uri,
        description: link.description ?? '',
      })),
    });
    setIsDirty(false);
    setErrors({});
    prefilledPostIdRef.current = post.id;
  }, [mode, post, open]);

  const updateField = <K extends keyof PostContributionFormValues>(field: K, value: PostContributionFormValues[K]) => {
    setValues(prev => ({ ...prev, [field]: value }));
    setIsDirty(true);
    if (errors[field as keyof FieldErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const [createPost, { loading: creating }] = usePostContributionCreateMutation();
  const [updatePost, { loading: updating }] = usePostContributionUpdateMutation();
  const [deleteContribution] = useCalloutDeletePostMutation();
  // A failed write reports one message with the server's reason (see the catches below).
  const [upsertLink] = usePostContributionUpsertLinkMutation();
  const [deleteLink] = usePostContributionDeleteLinkMutation();

  const validate = (): boolean => {
    try {
      postContributionFormSchema.validateSync(values, { abortEarly: false });
      setErrors({});
      return true;
    } catch (err) {
      if (err instanceof ValidationError) {
        const next: FieldErrors = {};
        for (const inner of err.inner) {
          if (!inner.path) continue;
          if (inner.path === 'displayName' || inner.path === 'description') {
            // Yup messages from our shared validators are either translation keys (strings)
            // or { message, ...interpolations } objects — translate them via the i18n helper.
            const message = inner.message as unknown;
            next[inner.path as keyof FieldErrors] =
              translateValidation(message as Parameters<typeof translateValidation>[0]) ?? '';
          }
        }
        setErrors(next);
      }
      return false;
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (mode === 'create') {
      const board = callout?.contentKind === 'task_board' ? (callout.content as TaskBoardContent | null) : undefined;
      let created: { id: string } | undefined;
      try {
        const { data: createData } = await createPost({
          variables: {
            input: {
              parent: calloutId,
              // Present only for a Tasks board: the column (stage) the task starts
              // in; the server defaults to the first column when omitted.
              stage: board?.columns.find(column => column.name === taskColumn)?.id,
              blueprint: responseBlueprint(
                board && callout?.allowedResponseTypes.includes('task') ? 'task' : 'text',
                values.displayName.trim(),
                values.description
              ),
              // Explicit on every create — omission means "notify" server-side, so the
              // off-by-default switch state must always be sent (FR-005).
              notify: notifyMembers,
            },
          },
          // The space tree holds the callouts, their responses and the Tasks boards' tasks.
          refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
          awaitRefetchQueries: true,
        });
        created = createData?.createPost.node;
      } catch (err) {
        logError(new Error('Post creation failed', { cause: err as Error }));
        // One message with the server's reason, as upstream's global error link shows it (#10654); the native client
        // has no global error link. The form stays open with the user's input intact.
        if (err instanceof ApolloError) handleError(err);
        else notify(tCore('apollo.errors.generic'), 'error');
        return;
      }
      // Tags and references — `CreatePostInput` carries neither (a blueprint
      // label names an existing choice, not a free tag), so the tags and any
      // rows the user typed in the "More options" section need follow-up
      // `updatePost` / `upsertLink` calls against the new post.
      // Mirrors the edit-mode "new rows" branch below.
      if (created) {
        const newReferenceRows = values.references.filter(r => r.name.trim() && r.uri.trim());
        if (values.tags.length > 0 || newReferenceRows.length > 0) {
          try {
            if (values.tags.length > 0) {
              await updatePost({ variables: { id: created.id, tags: values.tags } });
            }
            for (const row of newReferenceRows) {
              await upsertLink({
                variables: {
                  owner: created.id,
                  title: row.name.trim(),
                  uri: ensureHttps(row.uri),
                  description: row.description?.trim() || undefined,
                },
              });
            }
          } catch (err) {
            logError(new Error('Post reference creation failed', { cause: err as Error }));
            // One message with the server's reason, as upstream's global error link shows it (#10654); the native
            // client has no global error link.
            if (err instanceof ApolloError) handleError(err);
            else notify(tCore('apollo.errors.generic'), 'error');
          }
        }
        onCreated?.({ id: created.id });
      }
      onOpenChange(false);
    } else if (mode === 'edit' && post) {
      // References — diff the form's `references` against the server's
      // `post.links`. Rows without an `id` are brand-new and need
      // `upsertLink`; original rows missing from the form are
      // deletions. A row whose title/url/description was edited is converted
      // to delete+create (matches MUI's post-edit dialog approach).
      const originalReferences = post.links.map(link => ({
        id: link.id,
        name: link.title ?? '',
        uri: link.uri,
        description: link.description,
      }));
      const originalById = new Map(originalReferences.map(r => [r.id, r]));
      const currentIds = new Set(values.references.map(r => r.id).filter(Boolean) as string[]);

      // Existing rows whose content has changed → delete+recreate.
      const modifiedRows = values.references.filter((r): r is (typeof values.references)[number] & { id: string } => {
        if (!r.id) return false;
        const original = originalById.get(r.id);
        if (!original) return false;
        if (!r.name.trim() || !r.uri.trim()) return false;
        return (
          original.name !== r.name.trim() ||
          original.uri !== ensureHttps(r.uri) ||
          (original.description ?? '') !== (r.description?.trim() ?? '')
        );
      });
      const modifiedIds = new Set(modifiedRows.map(r => r.id));
      const removedIds = originalReferences.map(r => r.id).filter(id => !currentIds.has(id) || modifiedIds.has(id));
      const newRows = values.references.filter(r => !r.id && r.name.trim() && r.uri.trim());
      const rowsToCreate = [...newRows, ...modifiedRows];

      try {
        for (const refId of removedIds) {
          await deleteLink({ variables: { id: refId } });
        }
        for (const row of rowsToCreate) {
          await upsertLink({
            variables: {
              owner: post.id,
              title: row.name.trim(),
              uri: ensureHttps(row.uri),
              description: row.description?.trim() || undefined,
            },
          });
        }
      } catch (err) {
        logError(new Error('Post reference CRUD failed', { cause: err as Error }));
        // One message with the server's reason, as upstream's global error link shows it (#10654); the native client
        // has no global error link.
        if (err instanceof ApolloError) handleError(err);
        else notify(tCore('apollo.errors.generic'), 'error');
      }

      try {
        await updatePost({
          variables: {
            id: post.id,
            about: { displayName: values.displayName.trim(), description: values.description },
            tags: values.tags,
          },
          refetchQueries: ['PostContributionSettings'],
        });
      } catch (err) {
        logError(new Error('Post update failed', { cause: err as Error }));
        // One message with the server's reason, as upstream's global error link shows it (#10654); the native client
        // has no global error link. The form stays open with the user's input intact.
        if (err instanceof ApolloError) handleError(err);
        else notify(tCore('apollo.errors.generic'), 'error');
        return;
      }

      // Post-location move — runs AFTER the in-place update so the new
      // callout doesn't receive a stale-content version. MUI parity:
      // `CalloutContributionDialogPost` calls `moveContributionToCallout`
      // when the target callout differs from the current one.
      if (isMoveTargetChanged && contributionId && canMove) {
        try {
          await moveContributionToCallout({
            variables: { id: contributionId, parent: targetCalloutId },
            // The space tree holds the callouts, their responses, the Tasks
            // boards' tasks and this dropdown's list, so both the source and the
            // destination re-render, and the list is read again before the next save.
            refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
            awaitRefetchQueries: true,
          });
          baselineCalloutIdRef.current = targetCalloutId;
          notify(t('postLocation.moved'), 'success');
        } catch (err) {
          logError(new Error('Post move failed', { cause: err as Error }));
          // One message with the server's reason, as upstream's global error link shows it (#10654); the native
          // client has no global error link.
          if (err instanceof ApolloError) handleError(err);
          else notify(tCore('apollo.errors.generic'), 'error');
        }
      }

      notify(t('contribution.edit'), 'success');
      setIsDirty(false);
      onUpdated?.();
      // A successful save ends the editing session, so dismiss the dialog just
      // like the create branch does. Clearing the dirty flag first keeps the
      // unsaved-changes confirmation out of the way; the close is deliberately
      // the direct prop call rather than `requestClose`. A failed update returns
      // before reaching here, so a failed save still leaves the form open with
      // the user's input intact.
      onOpenChange(false);
    }
  };

  const [handleDelete, deleting] = useLoadingState(async () => {
    if (mode !== 'edit' || !contributionId) return;
    await deleteContribution({
      variables: { id: contributionId },
      refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
      awaitRefetchQueries: true,
    });
    setDeleteConfirmOpen(false);
    onDeleted?.();
    onOpenChange(false);
  });

  const requestClose = () => {
    if (isDirty) {
      setCloseConfirmOpen(true);
    } else {
      onOpenChange(false);
    }
  };

  const submitting = creating || updating;
  const dialogTitle = isTaskBoard
    ? mode === 'create'
      ? t('callout.createTask')
      : t('callout.editTask')
    : mode === 'create'
      ? t('callout.createPost')
      : t('callout.editPost');

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={isOpen => {
          if (!isOpen) requestClose();
          else onOpenChange(true);
        }}
      >
        <DialogContent
          overlayClassName={overlayClassName}
          hideClose={isSmallScreen}
          style={visibleArea ? { ...visibleArea, bottom: 'auto' } : undefined}
          className={cn(
            'flex flex-col overflow-hidden',
            // Full screen on a small screen, like the chat panel. No duration: the height
            // follows the on-screen keyboard and must not lag behind it. No height cap either:
            // the base dialog's would leave a strip of the page showing along the bottom.
            isSmallScreen
              ? 'inset-0 max-w-none max-h-none translate-x-0 translate-y-0 rounded-none border-none p-4 duration-0'
              : 'sm:max-w-3xl max-h-[90vh]',
            contentClassName
          )}
        >
          <DialogHeader className={cn('shrink-0', isSmallScreen && 'flex-row items-center gap-1 text-left')}>
            {isSmallScreen && (
              <DialogClose asChild={true}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-ml-2 shrink-0 text-muted-foreground"
                  aria-label={t('calloutDialog.close')}
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </Button>
              </DialogClose>
            )}
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription className="sr-only">{dialogTitle}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 min-w-0 flex-1 min-h-0 overflow-y-auto">
            {mode === 'edit' && loadingPost && !post && <Loading />}

            {(mode === 'create' || post) && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor={titleFieldId} className="text-body text-foreground">
                    {t('callout.postNameLabel')}
                  </Label>
                  <Input
                    id={titleFieldId}
                    value={values.displayName}
                    onChange={e => updateField('displayName', e.target.value)}
                    autoFocus={mode === 'create'}
                    disabled={submitting}
                    aria-invalid={!!errors.displayName}
                    aria-describedby={errors.displayName ? `${titleFieldId}-error` : undefined}
                  />
                  {errors.displayName && (
                    <p id={`${titleFieldId}-error`} className="text-caption text-destructive" aria-live="polite">
                      {errors.displayName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={descriptionFieldId} className="text-body text-foreground">
                    {t('callout.postDescriptionLabel')}
                  </Label>
                  <MarkdownEditor
                    value={values.description}
                    onChange={value => updateField('description', value)}
                    disabled={submitting}
                    placeholder={t('callout.postDescriptionPlaceholder')}
                    onImageUpload={markdownIntegration.onImageUpload}
                    iframeAllowedUrls={markdownIntegration.iframeAllowedUrls}
                    onError={markdownIntegration.onError}
                  />
                  {errors.description && (
                    <p className="text-caption text-destructive" aria-live="polite">
                      {errors.description}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={tagsFieldId} className="text-body text-foreground">
                    {t('callout.postTagsLabel')}
                  </Label>
                  <TagsInput
                    value={values.tags}
                    onChange={tags => updateField('tags', tags)}
                    placeholder={t('forms.tagsPlaceholder')}
                    minLength={2}
                    formatTooShortErrorMessage={min => t('forms.tagsTooShort', { min })}
                  />
                </div>

                <ReferencesEditor
                  rows={values.references}
                  onChange={rows => updateField('references', rows)}
                  disabled={submitting}
                  onFileUpload={referenceUpload.onFileUpload}
                  uploadAccept={referenceUpload.accept}
                  // Same layer as this dialog's own confirmations below (client-web#10843).
                  confirmOverlayClassName={overlayClassName}
                  confirmContentClassName={contentClassName}
                />

                {/* Post location — MUI parity (`post-edit.postLocation.*`). Rendered only
                    in edit mode when the user may move the post (`can.move`) AND the
                    space has more than one callout collecting its kind. The actual
                    move happens on Save (see `handleSubmit`). */}
                {mode === 'edit' && canMove && siblingCallouts.length > 1 && (
                  <div className="space-y-1.5">
                    <Label className="text-body text-foreground">{t('postLocation.label')}</Label>
                    <Select
                      value={targetCalloutId}
                      onValueChange={value => {
                        setTargetCalloutId(value);
                        setIsDirty(true);
                      }}
                      disabled={submitting}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      {/* z-[130]: this dialog is elevated (z-[120]) when editing a
                          task on a board, and the primitive's default z-50 dropdown
                          would open behind it. Matches the editor toolbar dialogs. */}
                      <SelectContent className="z-[130]">
                        {siblingCallouts.map(sibling => (
                          <SelectItem key={sibling.id} value={sibling.id}>
                            {sibling.about.displayName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-caption text-muted-foreground">{t('postLocation.warning')}</p>
                  </div>
                )}
              </>
            )}
          </div>

          <DialogFooter className="shrink-0 flex items-center justify-between gap-2 sm:justify-between">
            <div>
              {mode === 'edit' && canDelete && (
                <Button
                  variant="outline"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={submitting || deleting}
                  className="text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4 mr-1.5" aria-hidden="true" />
                  {t('callout.postDelete')}
                </Button>
              )}
            </div>
            {/* Wraps on a small screen: in longer languages the notify switch would push the submit button off screen. */}
            <div className={cn('flex items-center gap-2', isSmallScreen && 'flex-wrap justify-end')}>
              {mode === 'create' && (
                <div className="flex items-center gap-2 mr-2">
                  <Switch
                    id="contribution-notify-members"
                    checked={notifyMembers}
                    onCheckedChange={checked => {
                      setNotifyMembers(checked);
                      // Mark dirty like the target-callout Select does: this is a
                      // deliberate user choice, so closing after changing it must
                      // route through the discard confirmation rather than
                      // dropping it silently.
                      setIsDirty(true);
                    }}
                    disabled={submitting}
                  />
                  <Label htmlFor="contribution-notify-members" className="text-body text-muted-foreground">
                    {t('forms.notifyMembers')}
                  </Label>
                </div>
              )}
              <Button variant="ghost" onClick={requestClose} disabled={submitting || deleting}>
                {t('dialogs.cancel')}
              </Button>
              <Button
                {...dialogSubmitMarker}
                onClick={handleSubmit}
                disabled={submitting || deleting || referenceUpload.uploading}
                aria-busy={submitting}
              >
                {submitting && <Loader2 aria-hidden="true" className="mr-1.5 size-4 animate-spin" />}
                {mode === 'create'
                  ? isTaskBoard
                    ? t('callout.taskCreate')
                    : t('callout.postCreate')
                  : t('callout.postSave')}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={closeConfirmOpen}
        onOpenChange={setCloseConfirmOpen}
        title={t('callout.postUnsavedCloseTitle')}
        description={t('callout.postUnsavedCloseDescription')}
        confirmLabel={t('callout.postUnsavedCloseConfirm')}
        cancelLabel={t('callout.postUnsavedCloseCancel')}
        variant="destructive"
        // When this dialog is elevated above the board (z-[110]/z-[120]), the
        // confirmation must ride the same layer or it renders behind the post
        // dialog's overlay. Harmless (undefined) when the dialog is not elevated.
        overlayClassName={overlayClassName}
        contentClassName={contentClassName}
        onConfirm={() => {
          setCloseConfirmOpen(false);
          onOpenChange(false);
        }}
      />

      <ConfirmationDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t('callout.postDeleteConfirmTitle')}
        description={t('callout.postDeleteConfirmDescription')}
        confirmLabel={t('callout.postDelete')}
        variant="destructive"
        loading={deleting}
        // See the unsaved-close dialog above: match the post dialog's elevation
        // so the confirmation is not trapped behind its overlay when stacked over
        // the board.
        overlayClassName={overlayClassName}
        contentClassName={contentClassName}
        onConfirm={handleDelete}
      />
    </>
  );
}

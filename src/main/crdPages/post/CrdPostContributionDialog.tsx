import { ApolloError } from '@apollo/client';
import { ChevronLeft, Loader2, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ValidationError } from 'yup';
import {
  useCreatePostOnCalloutMutation,
  useCreateReferenceOnProfileMutation,
  useDeleteContributionMutation,
  useDeleteReferenceMutation,
  useMoveContributionToCalloutMutation,
  usePostCalloutsInCalloutSetQuery,
  usePostSettingsQuery,
  useUpdatePostMutation,
} from '@/core/apollo/generated/apollo-hooks';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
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
import useValidationMessageTranslation from '@/domain/shared/i18n/ValidationMessageTranslation/useValidationMessageTranslation';
import useLoadingState from '@/domain/shared/utils/useLoadingState';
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
  /** edit mode: the wrapping Contribution id, used for delete via `useDeleteContributionMutation`. */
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
  // Create mode: the post (and its storage bucket) doesn't exist yet, so both markdown-image and
  // reference-file uploads must use the temporary location against the callout bucket (scoped by the
  // connector) — the server relocates them to the post on save. Edit mode uploads straight to the
  // post's own bucket (`temporaryLocation: false`).
  const markdownIntegration = useMarkdownEditorIntegration({ temporaryLocation: mode === 'create' });
  const referenceUpload = useReferenceFileUpload(useStorageConfigContext(), { temporaryLocation: mode === 'create' });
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
  const { data, loading: loadingPost } = usePostSettingsQuery({
    variables: { postId: postId ?? '', calloutId },
    skip: mode !== 'edit' || !postId || !open,
  });
  const post = data?.lookup.post;
  const tagsetId = post?.profile.tagset?.id;
  const canDelete = (post?.authorization?.myPrivileges ?? []).includes(AuthorizationPrivilege.Delete);
  const canMove = (post?.authorization?.myPrivileges ?? []).includes(AuthorizationPrivilege.MovePost);

  // "Post location" dropdown — lets the user move this contribution to a
  // different POST-type callout in the same callouts-set. Mirrors MUI
  // `CalloutContributionDialogPost` (uses the same `PostCalloutsInCalloutSet`
  // query + `moveContributionToCallout` mutation).
  const { data: siblingCalloutsData, refetch: refetchSiblingCallouts } = usePostCalloutsInCalloutSetQuery({
    variables: { calloutsSetId: calloutsSetId ?? '' },
    skip: mode !== 'edit' || !calloutsSetId || !open || !canMove,
  });
  const siblingCallouts = siblingCalloutsData?.lookup.calloutsSet?.callouts ?? [];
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

  const [moveContributionToCallout] = useMoveContributionToCalloutMutation();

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
      displayName: post.profile.displayName,
      description: post.profile.description ?? '',
      tags: post.profile.tagset?.tags ?? [],
      references: (post.profile.references ?? []).map(ref => ({
        id: ref.id,
        name: ref.name,
        uri: ref.uri,
        description: ref.description ?? '',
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

  const [createPost, { loading: creating }] = useCreatePostOnCalloutMutation();
  const [updatePost, { loading: updating }] = useUpdatePostMutation();
  const [deleteContribution] = useDeleteContributionMutation();
  // A failed reference change or move reports one message with the server's reason (see the catches below).
  const [createReferenceOnProfile] = useCreateReferenceOnProfileMutation();
  const [deleteReference] = useDeleteReferenceMutation();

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
      const { data: createData } = await createPost({
        variables: {
          calloutId,
          post: {
            profileData: {
              displayName: values.displayName.trim(),
              description: values.description,
            },
            tags: values.tags,
          },
          // Present only for a Tasks board; the server ignores it otherwise and
          // defaults to the first column when omitted.
          taskColumn,
          // Explicit on every create — omission means "notify" server-side, so the
          // off-by-default switch state must always be sent (FR-005).
          sendNotification: notifyMembers,
        },
        refetchQueries: ['CalloutDetails', 'CalloutContributions', 'TaskBoardData'],
        awaitRefetchQueries: true,
      });
      const created = createData?.createContributionOnCallout.post;
      // References — `CreatePostInput` doesn't accept references inline, so any
      // rows the user typed in the "More options" section need a follow-up
      // `createReferenceOnProfile` call against the new post's profile id.
      // Mirrors the edit-mode "new rows" branch below.
      if (created) {
        const newReferenceRows = values.references.filter(r => r.name.trim() && r.uri.trim());
        if (newReferenceRows.length > 0) {
          try {
            for (const row of newReferenceRows) {
              await createReferenceOnProfile({
                variables: {
                  input: {
                    profileID: created.profile.id,
                    name: row.name.trim(),
                    uri: ensureHttps(row.uri),
                    description: row.description?.trim() || undefined,
                  },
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
      // `post.profile.references`. Rows without an `id` are brand-new and need
      // `createReferenceOnProfile`; original rows missing from the form are
      // deletions. Update-in-place isn't supported by the schema, so a row
      // whose title/url/description was edited is converted to delete+create
      // (matches MUI's post-edit dialog approach).
      const originalReferences = post.profile.references ?? [];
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
          await deleteReference({ variables: { input: { ID: refId } } });
        }
        for (const row of rowsToCreate) {
          await createReferenceOnProfile({
            variables: {
              input: {
                profileID: post.profile.id,
                name: row.name.trim(),
                uri: ensureHttps(row.uri),
                description: row.description?.trim() || undefined,
              },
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

      await updatePost({
        variables: {
          input: {
            ID: post.id,
            profileData: {
              displayName: values.displayName.trim(),
              description: values.description,
              tagsets: tagsetId ? [{ ID: tagsetId, tags: values.tags }] : undefined,
            },
          },
        },
        refetchQueries: ['PostSettings'],
      });

      // Post-location move — runs AFTER the in-place update so the new
      // callout doesn't receive a stale-content version. MUI parity:
      // `CalloutContributionDialogPost` calls `moveContributionToCallout`
      // when the target callout differs from the current one.
      if (isMoveTargetChanged && contributionId && canMove) {
        try {
          await moveContributionToCallout({
            variables: { contributionId, calloutId: targetCalloutId },
            // Also refresh any Tasks board views: the server may have added or
            // dropped the task-column classification (moving a post into a board
            // makes it a task; moving a task out makes it a plain post), so both
            // the source and destination boards must re-render.
            refetchQueries: ['CalloutContributions', 'CalloutDetails', 'TaskBoardData'],
          });
          await refetchSiblingCallouts();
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
      // the direct prop call rather than `requestClose`. Mutation failures throw
      // before reaching here, so a failed save still leaves the form open with
      // the user's input intact.
      onOpenChange(false);
    }
  };

  const [handleDelete, deleting] = useLoadingState(async () => {
    if (mode !== 'edit' || !contributionId) return;
    await deleteContribution({
      variables: { contributionId },
      refetchQueries: ['CalloutDetails', 'CalloutContributions'],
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
            // follows the on-screen keyboard and must not lag behind it.
            isSmallScreen
              ? 'inset-0 max-w-none translate-x-0 translate-y-0 rounded-none border-none p-4 duration-0'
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
                />

                {/* Post location — MUI parity (`post-edit.postLocation.*`). Rendered only
                    in edit mode when the user has `MovePost` privilege AND the parent
                    callouts-set has more than one post-collecting callout. The actual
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
                            {sibling.framing.profile.displayName}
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

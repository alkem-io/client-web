import { Loader2 } from 'lucide-react';
import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { claimEscape } from '@/crd/lib/claimEscape';
import { Button } from '@/crd/primitives/button';
import { CommentInput } from './CommentInput';
import { CommentItem } from './CommentItem';
import type { CommentData, CommentsContainerData, CrdMentionSearch } from './types';

type CommentThreadProps = CommentsContainerData & {
  mentionSearch?: CrdMentionSearch;
  /** Called when a reply box opens or closes, with the open comment's id or undefined. */
  onReplyTargetChange?: (commentId: string | undefined) => void;
  /** Extra reply-input props. When set, the box stays open until onReply settles,
   *  so a failed send can be retried; otherwise it closes on submit. */
  replyInputProps?: Partial<ComponentProps<typeof CommentInput>>;
  /** Ignores reply open/close toggles, e.g. while a reply is being sent. */
  replyTogglesLocked?: boolean;
  /** Saves an edited text. The editor closes when this resolves `true` and stays open, with its text, on `false`. */
  onEdit?: (commentId: string, content: string) => Promise<boolean>;
  /** Called when the editor opens or closes, with the edited comment's id or undefined. */
  onEditTargetChange?: (commentId: string | undefined) => void;
  /** Extra editor props, with the text being edited in `value`. While `disabled`, the open editor cannot be left. */
  editInputProps?: Partial<ComponentProps<typeof CommentInput>>;
  onMessageContributor?: ComponentProps<typeof CommentItem>['onMessageContributor'];
};

function CommentEditor({ onCancel, ...inputProps }: ComponentProps<typeof CommentInput> & { onCancel: () => void }) {
  const { t } = useTranslation('crd-space');
  const editorRef = useRef<HTMLDivElement | null>(null);
  const { disabled } = inputProps;

  // A window capture listener runs before Radix's document-level one, which would close the dialog around the thread.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { target } = event;
      if (!(target instanceof Element) || !editorRef.current?.contains(target)) return;
      const expanded = target.getAttribute('aria-expanded') === 'true';
      // An open emoji picker keeps focus on its button and closes itself.
      if (expanded && !(target instanceof HTMLTextAreaElement)) return;
      if (!claimEscape(event)) return;
      // With the mention list open, or text being composed by an input method, this Escape ends only that.
      if (disabled || expanded || event.isComposing) return;
      onCancel();
    };
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [onCancel, disabled]);

  return (
    <div ref={editorRef} className="space-y-1.5 py-1">
      <CommentInput
        hideAvatar={true}
        autoFocus={true}
        refocusAfterSubmit={true}
        placeholder={t('comments.editing')}
        submitLabel={t('comments.editSave')}
        {...inputProps}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-caption"
        disabled={disabled}
        onClick={onCancel}
      >
        {t('comments.editCancel')}
      </Button>
    </div>
  );
}

/**
 * Thread list component: comment count header + comment items + reply indentation.
 * Top-level comments render newest-first; replies render oldest-first within
 * their parent thread. Does NOT include a top-level comment input — that is
 * rendered by the parent composite above the thread.
 *
 * The per-comment reply input is positioned at the END of the parent's reply
 * group (after any existing replies) so it visually lands in the same spot
 * where the new reply will appear once posted.
 */
export function CommentThread({
  comments,
  currentUser,
  loading,
  canComment = true,
  canReact = canComment,
  onReply,
  onDelete,
  onAddReaction,
  onRemoveReaction,
  mentionSearch,
  onReplyTargetChange,
  replyInputProps,
  replyTogglesLocked = false,
  onEdit,
  onEditTargetChange,
  editInputProps,
  onMessageContributor,
}: CommentThreadProps) {
  const { t } = useTranslation('crd-space');

  // Which top-level comment's Reply button is open. Lifted here (vs. inside
  // each CommentItem) so the reply input renders at the bottom of the parent's
  // reply group — matching where the new reply lands after posting.
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | undefined>(undefined);

  const setReplyTarget = (commentId: string | undefined) => {
    setReplyingToCommentId(commentId);
    onReplyTargetChange?.(commentId);
  };

  const toggleReply = (commentId: string) => {
    if (replyTogglesLocked) return;
    setReplyTarget(replyingToCommentId === commentId ? undefined : commentId);
  };

  const [editingCommentId, setEditingCommentId] = useState<string | undefined>(undefined);

  const setEditTarget = (commentId: string | undefined) => {
    setEditingCommentId(commentId);
    onEditTargetChange?.(commentId);
  };

  const startEdit = (commentId: string) => {
    // An edit being saved keeps its editor until the save settles.
    if (editInputProps?.disabled) return;
    setEditTarget(commentId);
  };

  const editorOf = (comment: CommentData) =>
    onEdit &&
    editingCommentId === comment.id &&
    !comment.isDeleted && (
      <CommentEditor
        mentionSearch={mentionSearch}
        {...editInputProps}
        onCancel={() => setEditTarget(undefined)}
        onSubmit={content => {
          void onEdit(comment.id, content).then(saved => {
            if (saved) setEditTarget(undefined);
          });
        }}
      />
    );

  const topLevel = comments.filter(comment => !comment.parentId);
  const repliesByParent = new Map<string, CommentData[]>();

  for (const comment of comments) {
    if (!comment.parentId) continue;

    const existing = repliesByParent.get(comment.parentId) ?? [];
    repliesByParent.set(comment.parentId, [...existing, comment]);
  }

  // Sort numerically on the raw epoch-ms field. The display `timestamp`
  // ("2 minutes ago") cannot be parsed back into a Date, so sorting on it
  // would silently no-op (NaN comparator) — see CommentData.timestampMs.
  const sortedTopLevel = [...topLevel].sort((a, b) => b.timestampMs - a.timestampMs);

  for (const [parentId, replies] of repliesByParent.entries()) {
    repliesByParent.set(
      parentId,
      [...replies].sort((a, b) => a.timestampMs - b.timestampMs)
    );
  }

  return (
    <div className="space-y-4" data-dialog-submit-ignore="">
      {/* Comment list */}
      {loading ? (
        <output
          className="flex items-center gap-2 text-body text-muted-foreground py-4"
          aria-label={t('comments.loading')}
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{t('comments.loading')}</span>
        </output>
      ) : comments.length === 0 ? null : (
        <ul className="space-y-4">
          {sortedTopLevel.map(comment => {
            const replies = repliesByParent.get(comment.id) ?? [];
            const isReplyOpen = replyingToCommentId === comment.id;
            const replyInputId = `comment-reply-input-${comment.id}`;

            return (
              <li key={comment.id} className="space-y-3">
                <CommentItem
                  comment={comment}
                  canComment={canComment}
                  canReact={canReact}
                  isReplyOpen={isReplyOpen}
                  replyInputId={replyInputId}
                  onToggleReply={canComment ? () => toggleReply(comment.id) : undefined}
                  onDelete={onDelete}
                  onEdit={onEdit && startEdit}
                  editor={editorOf(comment)}
                  onAddReaction={onAddReaction}
                  onRemoveReaction={onRemoveReaction}
                  onMessageContributor={onMessageContributor}
                />

                {replies.length > 0 && (
                  <ul className="space-y-3">
                    {replies.map((reply, index) => {
                      // The last reply gets a "Reply in this thread" button that
                      // opens the SAME input as the root comment's Reply button,
                      // so a user reading to the bottom of a long thread can
                      // reply without scrolling back up.
                      const isLastReply = index === replies.length - 1;

                      return (
                        <li key={reply.id}>
                          <CommentItem
                            comment={reply}
                            canComment={canComment}
                            canReact={canReact}
                            isReply={true}
                            isReplyOpen={isLastReply ? isReplyOpen : undefined}
                            replyInputId={isLastReply ? replyInputId : undefined}
                            onToggleReply={isLastReply && canComment ? () => toggleReply(comment.id) : undefined}
                            onDelete={onDelete}
                            onEdit={onEdit && startEdit}
                            editor={editorOf(reply)}
                            onAddReaction={onAddReaction}
                            onRemoveReaction={onRemoveReaction}
                            onMessageContributor={onMessageContributor}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}

                {isReplyOpen && !comment.isDeleted && (
                  <div id={replyInputId} className="ml-6 md:ml-10">
                    <CommentInput
                      currentUser={currentUser}
                      mentionSearch={mentionSearch}
                      autoFocus={true}
                      {...replyInputProps}
                      onSubmit={content => {
                        if (!replyInputProps) {
                          onReply(comment.id, content);
                          setReplyTarget(undefined);
                          return;
                        }
                        void Promise.resolve(onReply(comment.id, content)).then(sent => {
                          if (sent !== false) setReplyTarget(undefined);
                        });
                      }}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

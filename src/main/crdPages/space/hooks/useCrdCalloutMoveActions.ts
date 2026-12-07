import { ApolloError, useApolloClient } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { useSpaceReorderLayoutPostsMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { error as logError } from '@/core/logging/sentry/log';
import { useNotification } from '@/core/ui/notifications/useNotification';
import { refreshSpacePostWindows } from '@/domain/space/hooks/spacePostWindows';

export type CalloutMoveActions = {
  /** True when the callout is the first in the list — hides Move Up / Move To Top. */
  isTop: boolean;
  /** True when the callout is the last in the list — hides Move Down / Move To Bottom. */
  isBottom: boolean;
  onMoveUp?: () => Promise<void>;
  onMoveDown?: () => Promise<void>;
  onMoveToTop?: () => Promise<void>;
  onMoveToBottom?: () => Promise<void>;
};

type UseCrdCalloutMoveActionsParams = {
  calloutsSetId: string | undefined;
  /** All callout ids in the feed, sorted by current `sortOrder`. */
  orderedCalloutIds: string[];
  calloutId: string;
};

/**
 * Move-actions helper (plan D9 / T065). Given the ordered callout-id list plus
 * a callout id, returns `{ isTop, isBottom, onMove* }`. A mutation failure shows one
 * message with the server's reason (the native client has no global error link), and leaves the cache
 * untouched — Apollo's normalized cache re-reads the original `sortOrder` on
 * the next list query.
 */
export function useCrdCalloutMoveActions({
  calloutsSetId,
  orderedCalloutIds,
  calloutId,
}: UseCrdCalloutMoveActionsParams): CalloutMoveActions {
  const notify = useNotification();
  const client = useApolloClient();
  const handleError = useApolloErrorHandler();
  // A failure that carries no Apollo error gets the generic message.
  const { t: tCore } = useTranslation();
  const [updateSortOrder, { loading: submitting }] = useSpaceReorderLayoutPostsMutation();

  const index = orderedCalloutIds.indexOf(calloutId);
  const isTop = index <= 0;
  const isBottom = index < 0 || index >= orderedCalloutIds.length - 1;

  const submit = async (nextIds: string[]) => {
    if (!calloutsSetId) return;
    // A previous move is still in flight: each handler computes `nextIds` from
    // the snapshot captured at render time, so a rapid double-click would
    // otherwise submit a stale ordering. Drop the second click — the user
    // will see the parent re-render with the new order before the next move
    // is acceptable.
    if (submitting) return;
    try {
      await updateSortOrder({
        // The callouts are the posts of their set's owner (reorderPosts orders an owner's or a stage's posts).
        variables: { input: { parent: calloutsSetId, ids: nextIds } },
      });
      await refreshSpacePostWindows(client, calloutsSetId);
    } catch (err) {
      logError(new Error('Callout sort-order update failed', { cause: err as Error }));
      // One message with the server's reason, as upstream's global error link shows it (#10654); the native client has
      // no global error link.
      if (err instanceof ApolloError) handleError(err);
      else notify(tCore('apollo.errors.generic'), 'error');
    }
  };

  const swap = (i: number, j: number): string[] => {
    const copy = [...orderedCalloutIds];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  };

  const moveToIndex = (target: number): string[] => {
    const copy = [...orderedCalloutIds];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    return copy;
  };

  return {
    isTop,
    isBottom,
    onMoveUp: isTop ? undefined : () => submit(swap(index, index - 1)),
    onMoveDown: isBottom ? undefined : () => submit(swap(index, index + 1)),
    onMoveToTop: isTop ? undefined : () => submit(moveToIndex(0)),
    onMoveToBottom: isBottom ? undefined : () => submit(moveToIndex(orderedCalloutIds.length - 1)),
  };
}

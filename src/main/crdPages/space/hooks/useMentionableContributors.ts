import type { MatrixClient } from 'matrix-js-sdk';
import { useEffect, useRef } from 'react';
import { useRoomMentionCandidatesLazyQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { mentionIds } from '@/crd/components/comment/mentionMarkup';
import type { CrdMentionSearch, CrdMentionSuggestion } from '@/crd/components/comment/types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';

const MAX_USERS_LISTED = 30;
const MAX_SPACES_IN_MENTION = 2;
const MAX_MENTION_LENGTH = 30;
const MENTION_INVALID_CHARS_REGEXP = /[?]/;
const MENTION_DEBOUNCE_MS = 300;

const hasExcessiveSpaces = (searchTerm: string) => searchTerm.trim().split(' ').length > MAX_SPACES_IN_MENTION + 1;

/** FC-D19: space and forum comments search only the readers of the actual room. */
export function useMentionableContributors(room: string | undefined, client: MatrixClient | null) {
  const [query] = useRoomMentionCandidatesLazyQuery({ fetchPolicy: 'network-only' });
  // A profile link names the same Matrix user in every room, so the map outlives a room change: a draft picked in a
  // chat, left and reopened (the room goes undefined and back), must still send its m.mentions.
  const actorIdsByTarget = useRef(new Map<string, string>());
  const roomRef = useRef(room);
  const emptyQueriesRef = useRef<string[]>([]);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingResolversRef = useRef<Array<(suggestions: CrdMentionSuggestion[]) => void>>([]);

  useEffect(() => {
    roomRef.current = room;
    emptyQueriesRef.current = [];
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      for (const resolve of pendingResolversRef.current.splice(0)) resolve([]);
    };
  }, [room]);

  const searchMentions: CrdMentionSearch = search => {
    const emptyQueries = emptyQueriesRef.current;

    if (
      !room ||
      !search ||
      emptyQueries.some(query => search.startsWith(query)) ||
      hasExcessiveSpaces(search) ||
      MENTION_INVALID_CHARS_REGEXP.test(search) ||
      search.length > MAX_MENTION_LENGTH
    ) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      for (const resolve of pendingResolversRef.current.splice(0)) {
        resolve([]);
      }
      return Promise.resolve([]);
    }

    return new Promise<CrdMentionSuggestion[]>(resolve => {
      pendingResolversRef.current.push(resolve);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(async () => {
        debounceTimerRef.current = null;
        const resolvers = pendingResolversRef.current.splice(0);

        try {
          const { data } = await query({
            variables: { room, prefix: search, first: MAX_USERS_LISTED },
          });
          // A reply for a room the user has since left is dropped.
          const edges = room === roomRef.current ? (data?.mentionCandidates.edges ?? []) : [];
          const suggestions: CrdMentionSuggestion[] = edges.flatMap(({ node: actor }) => {
            const actorId = client && nativeMatrixId(actor.id, '@', client);
            const target = actor.url || (actorId ? `https://matrix.to/#/${encodeURIComponent(actorId)}` : undefined);
            if (!target) return [];
            if (actorId) actorIdsByTarget.current.set(target, actorId);
            const location = actor.about?.location as { city?: string; country?: string } | null | undefined;
            return [
              {
                id: target,
                displayName: actor.about?.displayName ?? '',
                avatarUrl: aboutImage(actor.about, 'avatar')?.uri,
                ...(actor.actorType === 'virtual_contributor'
                  ? { virtualContributor: true, unavailable: true }
                  : { city: location?.city, country: location?.country }),
              },
            ];
          });

          if (suggestions.length === 0) {
            emptyQueries.push(search);
          }

          for (const resolve of resolvers) {
            resolve(suggestions);
          }
        } catch {
          for (const resolve of resolvers) {
            resolve([]);
          }
        }
      }, MENTION_DEBOUNCE_MS);
    });
  };

  const mentionedUsers = (value: string) =>
    Array.from(
      new Set(
        mentionIds(value).flatMap(target => {
          const actor = actorIdsByTarget.current.get(target);
          return actor ? [actor] : [];
        })
      )
    );

  return { searchMentions, mentionedUsers };
}

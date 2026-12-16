import { useEffect, useRef } from 'react';
import { useRoomMentionCandidatesLazyQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { CrdMentionSearch, CrdMentionSuggestion } from '@/crd/components/comment/types';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';

const MAX_USERS_LISTED = 30;
const MAX_SPACES_IN_MENTION = 2;
const MAX_MENTION_LENGTH = 30;
const MENTION_INVALID_CHARS_REGEXP = /[?]/;
const MENTION_DEBOUNCE_MS = 300;

const hasExcessiveSpaces = (searchTerm: string) => searchTerm.trim().split(' ').length > MAX_SPACES_IN_MENTION + 1;

/** FC-D19: mentions search only the readers of the actual room. */
export function useMentionableContributors(room: string | undefined) {
  const [query] = useRoomMentionCandidatesLazyQuery({ fetchPolicy: 'network-only' });
  const emptyQueriesRef = useRef<string[]>([]);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingResolversRef = useRef<Array<(suggestions: CrdMentionSuggestion[]) => void>>([]);

  useEffect(() => {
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
          const edges = emptyQueries === emptyQueriesRef.current ? (data?.mentionCandidates.edges ?? []) : [];
          const suggestions: CrdMentionSuggestion[] = edges.map(({ node: actor }) => {
            const location = actor.about?.location as { city?: string; country?: string } | null | undefined;
            return {
              id: actor.id,
              displayName: actor.about?.displayName ?? '',
              avatarUrl: aboutImage(actor.about, 'avatar')?.uri,
              ...(actor.actorType === 'virtual_contributor'
                ? { virtualContributor: true, unavailable: true }
                : { city: location?.city, country: location?.country }),
            };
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

  return { searchMentions };
}

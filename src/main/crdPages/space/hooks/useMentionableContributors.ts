import { useEffect, useRef } from 'react';
import {
  useForumMentionableContributorsLazyQuery,
  useMentionableContributorsLazyQuery,
} from '@/core/apollo/generated/apollo-hooks';
import { ActorType } from '@/core/apollo/generated/graphql-schema';
import { mentionIds } from '@/crd/components/comment/mentionMarkup';
import type { CrdMentionSearch, CrdMentionSuggestion } from '@/crd/components/comment/types';
import { useSpace } from '@/domain/space/context/useSpace';
import { useSubSpace } from '@/domain/space/hooks/useSubSpace';

const MAX_USERS_LISTED = 30;
const MAX_SPACES_IN_MENTION = 2;
const MAX_MENTION_LENGTH = 30;
const MENTION_INVALID_CHARS_REGEXP = /[?]/;
const MENTION_DEBOUNCE_MS = 300;

const hasExcessiveSpaces = (searchTerm: string) => searchTerm.trim().split(' ').length > MAX_SPACES_IN_MENTION + 1;

/**
 * Integration-layer hook wrapping the `MentionableContributors` query for use
 * by CRD comment inputs. Returns a plain search callback that maps the Apollo
 * result onto the CRD-facing `CrdMentionSuggestion` shape — the CRD component
 * never imports Apollo or domain types.
 *
 * Mirrors the input-filtering rules from `CommentInputField.tsx` (legacy MUI):
 * empty queries, queries with invalid chars (`?`), >2 internal spaces, and
 * queries longer than 30 chars short-circuit to `[]`.
 *
 * Network calls are debounced by {@link MENTION_DEBOUNCE_MS} ms (trailing
 * edge). Calls that arrive within the window share a single resolved value —
 * each pending Promise resolves with the suggestions for the *latest* search
 * term, so the caller never sees a stale or empty intermediate result.
 *
 * The Space ID is taken from the innermost available Space context (subspace
 * first, then space). The server derives the visibility-aware Member scope
 * from that ID alone — no role-set / parent-space lookup happens here.
 *
 * Outside any Space (e.g. the platform Forum), no Space ID is available; the
 * hook falls back to the Forum-level `mentionableContributors` field, which is
 * platform-wide and returns all platform Contributors of the default types.
 *
 * `mentionedUserIds(body)` returns the actor ids of the users mentioned in a
 * composed body: the markup carries each suggestion's profile URL, so the ids
 * come from the suggestions this composer was offered. The sender puts them in
 * `m.mentions.user_ids` (decision A9.10), the only place the server reads
 * mentions from.
 */
export function useMentionableContributors(): {
  search: CrdMentionSearch;
  mentionedUserIds: (body: string) => string[];
} {
  const [querySpaceUsers] = useMentionableContributorsLazyQuery();
  const [queryForumUsers] = useForumMentionableContributorsLazyQuery();
  const { space } = useSpace();
  const { subspace } = useSubSpace();

  const emptyQueriesRef = useRef<string[]>([]);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingResolversRef = useRef<Array<(suggestions: CrdMentionSuggestion[]) => void>>([]);
  const userIdsByUrlRef = useRef(new Map<string, string>());

  const spaceID = subspace.id || space.id;

  useEffect(() => {
    emptyQueriesRef.current = [];
  }, [spaceID]);

  useEffect(
    () => () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    },
    []
  );

  const mentionedUserIds = (body: string) =>
    Array.from(new Set(mentionIds(body).flatMap(url => userIdsByUrlRef.current.get(url) ?? [])));

  const searchContributors = (search: string): Promise<CrdMentionSuggestion[]> => {
    const emptyQueries = emptyQueriesRef.current;

    if (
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
          const contributors = spaceID
            ? (
                await querySpaceUsers({
                  variables: { spaceID, filter: { displayName: search }, limit: MAX_USERS_LISTED },
                  fetchPolicy: 'network-only',
                  errorPolicy: 'all', // todo: temporarily ignore unsufficient VC read access
                })
              ).data?.lookup?.space?.mentionableContributors
            : // Forum is platform-wide and has no membership scope; restrict to Users
              // so mentions there target people only.
              (
                await queryForumUsers({
                  variables: { filter: { displayName: search }, limit: MAX_USERS_LISTED, types: [ActorType.User] },
                  fetchPolicy: 'network-only',
                  errorPolicy: 'all', // todo: temporarily ignore unsufficient VC read access
                })
              ).data?.platform?.forum?.mentionableContributors;

          const suggestions: CrdMentionSuggestion[] = [];

          contributors?.forEach(contributor => {
            if (!contributor.profile?.url) return;
            const isVc = contributor.type === ActorType.VirtualContributor;
            if (contributor.type === ActorType.User)
              userIdsByUrlRef.current.set(contributor.profile.url, contributor.id);
            suggestions.push({
              id: contributor.profile.url,
              displayName: contributor.profile.displayName,
              avatarUrl: contributor.profile.avatar?.uri,
              ...(isVc
                ? // TEMP: VCs disabled (#10398) — restore: { virtualContributor: true }
                  { virtualContributor: true, unavailable: true }
                : {
                    city: contributor.profile.location?.city,
                    country: contributor.profile.location?.country,
                  }),
            });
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

  return { search: searchContributors, mentionedUserIds };
}

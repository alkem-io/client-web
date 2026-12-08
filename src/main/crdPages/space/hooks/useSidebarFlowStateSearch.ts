import { useState } from 'react';
import { useSpaceTagsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { FlowStateSearchStatus } from '@/crd/components/search/FlowStateSearchResults';
import type { SearchSectionProps } from '@/crd/components/space/sidebar/SearchSection';
import { toSearchTerm } from '@/main/crdPages/search/searchTerm';
import { useDebouncedValue } from '@/main/crdPages/utils/useDebouncedValue';
import { useFlowStateSearch } from './useFlowStateSearch';

/** Debounce window between a keystroke and the search it drives. */
const SEARCH_DEBOUNCE_MS = 300;
const isEmptySearchText = (text: string) => text === '';

/**
 * The search terms of the widget: the applied text and every selected tag joined into exactly one term, never split
 * into words, cut to the length the server accepts. No term while both are empty.
 */
export function buildFlowStateSearchTerms(appliedText: string, tags: readonly string[]): string[] {
  const term = toSearchTerm([appliedText.trim(), ...tags].filter(Boolean).join(' '));
  return term ? [term] : [];
}

export type UseSidebarFlowStateSearchParams = {
  /** True when the `search` widget is configured; nothing is fetched otherwise. */
  enabled: boolean;
  /** The space or subspace whose own callouts the tag chips count. */
  tagsSpaceId: string | undefined;
  /** The flow state searched. Changing it clears the text and selected tags. */
  flowStateId: string | undefined;
  feedTags?: { data?: readonly { tag: string; count: number }[] | null; loading: boolean; unavailable: boolean };
};

export type UseSidebarFlowStateSearchResult = {
  /** Props for the sidebar `SearchSection` widget. */
  section: SearchSectionProps;
  /** True while a filter is applied — the page then renders the results instead of the feed. */
  isSearching: boolean;
  status: FlowStateSearchStatus;
  appending: boolean;
  hasMore: boolean;
  sentinelRef: (node?: Element | null) => void;
  retry: () => void;
  /** The matched callouts, in rank order. */
  calloutIds: string[];
};

/**
 * State and data for the sidebar search widget. The page owns it because the sidebar
 * renders twice (desktop column and mobile drawer) while the results replace the feed.
 */
export function useSidebarFlowStateSearch({
  enabled,
  tagsSpaceId,
  flowStateId,
  feedTags,
}: UseSidebarFlowStateSearchParams): UseSidebarFlowStateSearchResult {
  const [searchedFlowStateId, setSearchedFlowStateId] = useState(flowStateId);
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  // A search never leaks across flow states.
  const stageChanged = searchedFlowStateId !== flowStateId;
  if (stageChanged) {
    setSearchedFlowStateId(flowStateId);
    setText('');
    setTags([]);
  }
  // Clearing the field applies immediately — only a non-empty value waits out the
  // debounce, so a term typed right after a clear can never re-apply the cleared one.
  const appliedText = useDebouncedValue(text, SEARCH_DEBOUNCE_MS, { immediate: isEmptySearchText }).trim();
  // spaceTags reads the current flow state's tags directly (021 DEP-021-SEARCH).
  const spaceTags = useSpaceTagsQuery({
    variables: { space: tagsSpaceId ?? '', stage: flowStateId },
    skip: !enabled || !tagsSpaceId || !!feedTags,
  });
  const allTags = (feedTags?.data ?? spaceTags.data?.spaceTags ?? [])
    .slice()
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map(({ tag }) => tag);
  const terms = stageChanged ? [] : buildFlowStateSearchTerms(appliedText, tags);
  const isSearching = enabled && terms.length > 0;
  const search = useFlowStateSearch({ flowStateId, terms, skip: !enabled });

  return {
    section: {
      text,
      onTextChange: setText,
      appliedText,
      allTags,
      tagsLoading: feedTags?.loading ?? spaceTags.loading,
      tagsUnavailable: feedTags?.unavailable ?? spaceTags.error !== undefined,
      selectedTags: tags,
      onToggleTag: (tag: string) =>
        setTags(prev => (prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])),
      matchCount:
        isSearching && (search.status === 'results' || search.status === 'empty')
          ? search.calloutIds.length
          : undefined,
      hasMore: search.hasMore,
      onClear: () => {
        setText('');
        setTags([]);
      },
    },
    isSearching,
    status: search.status,
    appending: search.appending,
    hasMore: search.hasMore,
    sentinelRef: search.sentinelRef,
    retry: search.retry,
    calloutIds: search.calloutIds,
  };
}

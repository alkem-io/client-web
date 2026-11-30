import { useState } from 'react';
import type { TagsetArgs } from '@/core/apollo/generated/graphql-schema';
import { useSpaceTagsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { FlowStateSearchStatus } from '@/crd/components/search/FlowStateSearchResults';
import type { SearchSectionProps } from '@/crd/components/space/sidebar/SearchSection';
import { useDebouncedValue } from '@/main/crdPages/utils/useDebouncedValue';
import { buildFlowStateSearchTerms, mapFlowStateSearchCalloutIds } from '../dataMappers/flowStateSearchDataMapper';
import { useFlowStateSearch } from './useFlowStateSearch';

/** Debounce window between a keystroke and the search it drives. */
const SEARCH_DEBOUNCE_MS = 300;
const isEmptySearchText = (text: string) => text === '';

export type UseSidebarFlowStateSearchParams = {
  /** True when the `search` widget is configured; nothing is fetched otherwise. */
  enabled: boolean;
  /**
   * The level-zero space id. Indexed callout documents carry the root space id, so a
   * subspace must pass its level-zero space here, never its own id.
   */
  spaceId: string | undefined;
  /**
   * The space whose callouts the tag chips count: the page's own space or subspace. spaceTags reads that space's direct
   * posts, so a subspace passes its own id here while the search scope stays the level-zero space.
   */
  tagsSpaceId: string | undefined;
  /** The flow state searched. A change of flow state clears the text and the tags. */
  flowStateId: string | undefined;
  /** Legacy's tag-query inputs, still passed by the pages; spaceTags reads the space and flow state instead. */
  calloutsSetId: string | undefined;
  classificationTagsets: TagsetArgs[] | undefined;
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
  /** The matched callout ids, in relevance order. */
  calloutIds: string[];
};

/**
 * State and data for the sidebar search widget. The page owns it because the sidebar
 * renders twice (desktop column and mobile drawer) while the results replace the feed.
 * The applied text and every selected tag are joined into exactly one term, which keeps
 * the request under the search service's term limit regardless of the tag count.
 */
export function useSidebarFlowStateSearch({
  enabled,
  spaceId,
  tagsSpaceId,
  flowStateId,
}: UseSidebarFlowStateSearchParams): UseSidebarFlowStateSearchResult {
  const [searchedFlowStateId, setSearchedFlowStateId] = useState(flowStateId);
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  // A search never leaks across flow states.
  if (searchedFlowStateId !== flowStateId) {
    setSearchedFlowStateId(flowStateId);
    setText('');
    setTags([]);
  }
  // Clearing the field applies immediately — only a non-empty value waits out the
  // debounce, so a term typed right after a clear can never re-apply the cleared one.
  const appliedText = useDebouncedValue(text, SEARCH_DEBOUNCE_MS, { immediate: isEmptySearchText }).trim();
  // The tag chips are WP-SRCH1's spaceTags for this space and flow state (021 DEP-021-SEARCH), most frequent first. A
  // refused read shows the tags area's own "not available yet" notice; the text search stays usable either way.
  const spaceTags = useSpaceTagsQuery({
    variables: { space: tagsSpaceId ?? '', stage: flowStateId },
    skip: !enabled || !tagsSpaceId,
  });
  const allTags = (spaceTags.data?.spaceTags ?? [])
    .slice()
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map(({ tag }) => tag);
  // Typed text and the selected chips drive the search, as upstream (16f797efe useSidebarFlowStateSearch.ts:77).
  const terms = buildFlowStateSearchTerms(appliedText, tags);
  const isSearching = enabled && terms.length > 0;
  const search = useFlowStateSearch({
    flowStateID: flowStateId,
    spaceID: spaceId,
    terms,
    skip: !isSearching,
  });
  const calloutIds = mapFlowStateSearchCalloutIds(search.results);

  return {
    section: {
      text,
      onTextChange: setText,
      appliedText,
      allTags,
      tagsLoading: spaceTags.loading,
      tagsUnavailable: spaceTags.error !== undefined,
      selectedTags: tags,
      onToggleTag: (tag: string) =>
        setTags(prev => (prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])),
      matchCount:
        isSearching && (search.status === 'results' || search.status === 'empty') ? calloutIds.length : undefined,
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
    calloutIds,
  };
}

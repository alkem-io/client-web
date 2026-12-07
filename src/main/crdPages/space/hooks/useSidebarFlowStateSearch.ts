import { useState } from 'react';
import { useSpaceTagsQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { SearchSectionProps } from '@/crd/components/space/sidebar/SearchSection';

export type UseSidebarFlowStateSearchParams = {
  /** True when the `search` widget is configured; nothing is fetched otherwise. */
  enabled: boolean;
  /** The space or subspace whose own callouts the tag chips count. */
  tagsSpaceId: string | undefined;
  /** Changing the flow state clears the text and selected tags. */
  flowStateId: string | undefined;
  feedTags?: { data?: readonly { tag: string; count: number }[] | null; loading: boolean; unavailable: boolean };
};

export type UseSidebarFlowStateSearchResult = {
  /** Props for the sidebar `SearchSection` widget. */
  section: SearchSectionProps;
  /** An active filter replaces the feed with the search availability message. */
  isSearching: boolean;
};

/**
 * State and data for the sidebar search widget. The page owns it because the sidebar
 * renders twice (desktop column and mobile drawer).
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
  if (searchedFlowStateId !== flowStateId) {
    setSearchedFlowStateId(flowStateId);
    setText('');
    setTags([]);
  }
  const appliedText = text.trim();
  // spaceTags reads the current flow state's tags directly (021 DEP-021-SEARCH).
  const spaceTags = useSpaceTagsQuery({
    variables: { space: tagsSpaceId ?? '', stage: flowStateId },
    skip: !enabled || !tagsSpaceId || !!feedTags,
  });
  const allTags = (feedTags?.data ?? spaceTags.data?.spaceTags ?? [])
    .slice()
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map(({ tag }) => tag);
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
      onClear: () => {
        setText('');
        setTags([]);
      },
    },
    isSearching: enabled && (appliedText !== '' || tags.length > 0),
  };
}

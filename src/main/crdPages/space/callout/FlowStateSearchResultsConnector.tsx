import { useTranslation } from 'react-i18next';
import { FlowStateSearchResults } from '@/crd/components/search/FlowStateSearchResults';
import type { UseSidebarFlowStateSearchResult } from '../hooks/useSidebarFlowStateSearch';
import { LazyCalloutItem } from './LazyCalloutItem';

type FlowStateSearchResultsConnectorProps = {
  search: Omit<UseSidebarFlowStateSearchResult, 'section'>;
  calloutsSetId: string | undefined;
};

/** The sidebar search's matches in place of the feed: one callout card per matched callout, in rank order. */
export function FlowStateSearchResultsConnector({ search, calloutsSetId }: FlowStateSearchResultsConnectorProps) {
  const { t } = useTranslation('crd-space');

  if (search.status === 'notAvailable') {
    return (
      <FlowStateSearchResults status={search.status} labels={{ notAvailable: t('knowledge.search.notAvailable') }} />
    );
  }

  return (
    <FlowStateSearchResults
      status={search.status}
      appending={search.appending}
      hasMore={search.hasMore}
      sentinelRef={search.sentinelRef}
      onRetry={search.retry}
      labels={{
        emptyTitle: t('knowledge.search.emptyTitle'),
        emptyDescription: t('knowledge.search.emptyDescription'),
        errorTitle: t('knowledge.search.errorTitle'),
        errorDescription: t('knowledge.search.errorDescription'),
        retry: t('knowledge.search.retry'),
        notAvailable: t('knowledge.search.notAvailable'),
        loadingLabel: t('knowledge.search.loadingLabel'),
        appendingLabel: t('knowledge.search.appendingLabel'),
      }}
    >
      {search.calloutIds.map(id => (
        <LazyCalloutItem
          key={id}
          calloutId={id}
          calloutsSetId={calloutsSetId}
          canReorder={false}
          forceDescriptionCollapsed={true}
        />
      ))}
    </FlowStateSearchResults>
  );
}

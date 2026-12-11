import { useTranslation } from 'react-i18next';
import type { SpaceLevel, SpaceVisibility } from '@/core/apollo/generated/graphql-schema';
import useNavigate from '@/core/routing/useNavigate';
import { usePageTitle } from '@/core/routing/usePageTitle';
import type { Identifiable } from '@/core/utils/Identifiable';
import { SpaceExplorer } from '@/crd/components/space/SpaceExplorer';
import type { Visual } from '@/domain/common/visual/Visual';
import { useConfig } from '@/domain/platform/config/useConfig';
import type { SpaceAboutLightModel } from '@/domain/space/about/model/spaceAboutLight.model';
import useSpaceExplorer from './useSpaceExplorer';

export type SpaceWithParent = Space & WithParent<ParentSpace>;

interface ParentSpace extends Identifiable {
  level: SpaceLevel;
  about: {
    profile: {
      displayName: string;
      avatar?: Visual;
      cardBanner?: Visual;
      url: string;
    };
  };
}

type WithParent<ParentInfo extends {}> = {
  parent?: ParentInfo & WithParent<ParentInfo>;
};

interface Space extends Identifiable {
  level: SpaceLevel;
  visibility?: SpaceVisibility;
  about: SpaceAboutLightModel;
  matchedTerms?: string[];
}

const SpaceExplorerPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(t('pages.titles.spaces'));
  const { isFeatureEnabled } = useConfig();

  const {
    spaces,
    loading,
    hasMore,
    fetchMore,
    notServed,
    authenticated,
    membershipFilter,
    setMembershipFilter,
    searchTerms,
    setSearchTerms,
    loadingSearchResults,
    searchTotal,
    searchTotalType,
    setTypeFilter,
    setColumns,
  } = useSpaceExplorer();

  return (
    <SpaceExplorer
      spaces={spaces ?? []}
      loading={loading}
      hasMore={hasMore}
      unavailable={notServed}
      authenticated={authenticated}
      searchTerms={searchTerms}
      loadingSearchResults={loadingSearchResults}
      searchTotal={searchTotal}
      searchTotalType={searchTotalType}
      onTypeFilterChange={setTypeFilter}
      onSearchTermsChange={setSearchTerms}
      membershipFilter={membershipFilter}
      onMembershipFilterChange={setMembershipFilter}
      onLoadMore={fetchMore}
      onSpaceClick={space => navigate(space.href)}
      onParentClick={parent => navigate(parent.href)}
      onColumnsChange={setColumns}
      lazyLoading={isFeatureEnabled('lazy-loading')}
    />
  );
};

export default SpaceExplorerPage;

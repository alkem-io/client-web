import { UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AUTH_SIGN_UP_PATH } from '@/core/auth/authentication/constants/authentication.constants';
import useNavigate from '@/core/routing/useNavigate';
import { SpaceExplorer } from '@/crd/components/space/SpaceExplorer';
import { Button } from '@/crd/primitives/button';
import useSpaceExplorer from '@/main/crdPages/spaces/useSpaceExplorer';

export default function DashboardUnauthenticated() {
  const { t } = useTranslation('crd-dashboard');
  const navigate = useNavigate();

  // Upstream's guest explorer (search, membership and Type filters, the search total) on the native explorer, wired as
  // SpaceExplorerPage wires it; Privacy and Type filtering live in SpaceExplorer.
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
  } = useSpaceExplorer();

  return (
    <>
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
        onParentClick={parent => navigate(parent.href)}
      />

      <div className="flex justify-center px-4 pb-8">
        <Button size="lg" className="gap-2" asChild={true}>
          <a href={AUTH_SIGN_UP_PATH}>
            <UserPlus className="h-5 w-5" aria-hidden="true" />
            {t('unauthenticated.signUp')}
          </a>
        </Button>
      </div>
    </>
  );
}

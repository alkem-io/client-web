import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import { normalizeLink } from '@/core/utils/links';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { Loading } from '@/crd/components/common/Loading';
import { CrdGenericErrorContent } from '@/main/crdPages/error/CrdGenericErrorContent';
import { useNativeForum } from '@/main/crdPages/topLevelPages/forum/useNativeForum';

// The no-release outcome: the error page legacy reached by throwing (CrdLatestReleaseRedirect threw 'No release
// discussions found' into the route boundary), rendered directly so it logs no console error.
const NO_RELEASE = new Error('No release discussions found');

// The newest readable discussion of config.pointers.releasesCategory (legacy platform.latestReleaseDiscussion).
const CrdLatestReleaseRedirect = () => {
  const { t } = useTranslation('crd-forum');
  const { categories, discussions, releasesCategoryId, loading, unavailable } = useNativeForum();

  if (loading) {
    return <Loading text={t('detail.loading')} />;
  }
  if (unavailable) {
    return <ContentUnavailable />;
  }

  const releases = categories.find(category => category.id === releasesCategoryId)?.category;
  const latest = discussions
    .filter(discussion => releases && discussion.category === releases && discussion.url)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];

  if (!latest?.url) {
    return <CrdGenericErrorContent error={NO_RELEASE} />;
  }

  return <Navigate to={normalizeLink(latest.url)} replace={true} />;
};

export default CrdLatestReleaseRedirect;

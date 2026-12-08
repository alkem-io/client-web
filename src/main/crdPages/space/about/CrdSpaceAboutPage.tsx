import { useLocation } from 'react-router-dom';
import { useBackWithDefaultUrl } from '@/core/routing/useBackWithDefaultUrl';
import { useSpace } from '@/domain/space/context/useSpace';
import { StorageConfigContextProvider } from '@/domain/storage/StorageBucket/StorageConfigContext';
import { CrdSpaceAbout } from './CrdSpaceAbout';

/**
 * CRD L0 Space About route (`/about`).
 *
 * Thin wrapper around the shared `CrdSpaceAbout` — the same component the
 * sidebar "About this Space" trigger mounts — so both entry points render an
 * identical About with the identical apply / guidelines / host-contact flow.
 *
 * Close behaviour: closing returns to the page the viewer came from, else to the
 * space. When the viewer has no read access, every address of the space
 * redirects back to this dialog, so closing leaves the space altogether: to the
 * page the viewer came from, else home.
 */
export default function CrdSpaceAboutPage() {
  const { space, permissions } = useSpace();
  const { pathname } = useLocation();
  // This route is `<space>/about`: the space is the address without its last segment.
  const spacePath = pathname.replace(/\/[^/]+\/?$/, '');
  const backToParentPage = useBackWithDefaultUrl(
    permissions.canRead ? space.about.profile.url : undefined,
    permissions.canRead ? undefined : spacePath
  );

  return (
    <StorageConfigContextProvider locationType="space" spaceId={space.id}>
      <CrdSpaceAbout open={true} onClose={backToParentPage} />
    </StorageConfigContextProvider>
  );
}

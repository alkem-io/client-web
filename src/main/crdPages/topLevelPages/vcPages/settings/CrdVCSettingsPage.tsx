import { Bot, Cog, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { usePageTitle } from '@/core/routing/usePageTitle';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';
import { SettingsShell } from '@/crd/components/contributor/settings/SettingsShell';
import type { SettingsTabDescriptor } from '@/crd/components/contributor/settings/SettingsTabStrip';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { buildSettingsUrl } from '@/main/routing/urlBuilders';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { SettingsUnsavedChangesContext, useSettingsUnsavedChanges } from '../../common/settingsUnsavedChanges';
import useVcSettingsAccessGuard from './useVcSettingsAccessGuard';
import useVcSettingsTab, { type VcSettingsTabId } from './useVcSettingsTab';

const computeFallback = (displayName: string | undefined): string => {
  const name = displayName?.trim() ?? '';
  if (!name) return '??';
  const parts = name.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

/**
 * Hosts the VC Settings shell — sticky header + 3-tab strip + outlet.
 * Access is gated by `useVcSettingsAccessGuard` (FR-013).
 */
const CrdVCSettingsPage = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const { vcId } = useUrlResolver();

  const { vc } = useVcSettingsAccessGuard(vcId);
  const profileUrl = vc?.url ?? undefined;
  const { activeTabId, onTabSelect } = useVcSettingsTab({ profileUrl });
  const unsavedChanges = useSettingsUnsavedChanges(onTabSelect);

  usePageTitle(t('vc.profile.pageTitle'));

  const displayName = vc?.about.displayName ?? '';
  const avatarUrl = aboutImage(vc?.about, 'avatar')?.uri;
  const avatarColor = vcId ? pickColorFromId(vcId) : undefined;

  const breadcrumbItems: BreadcrumbTrailItem[] =
    displayName && profileUrl
      ? [
          { label: displayName, href: profileUrl, icon: Bot },
          { label: t('breadcrumbs.settings'), href: buildSettingsUrl(profileUrl) },
          { label: t(`shell.tabs.vc.${activeTabId}`) },
        ]
      : [];
  useSetBreadcrumbs(breadcrumbItems);

  const tabs: ReadonlyArray<SettingsTabDescriptor<VcSettingsTabId>> = [
    { id: 'profile', label: t('shell.tabs.vc.profile'), icon: Bot },
    { id: 'membership', label: t('shell.tabs.vc.membership'), icon: Globe },
    { id: 'settings', label: t('shell.tabs.vc.settings'), icon: Cog },
  ];

  return (
    <SettingsUnsavedChangesContext value={unsavedChanges.context}>
      <SettingsShell
        header={{
          avatarUrl,
          avatarFallback: computeFallback(displayName),
          avatarColor,
          displayName: displayName || t('shared.loading'),
        }}
        tabs={tabs}
        activeTab={activeTabId}
        onTabChange={unsavedChanges.onTabChange}
      >
        <Outlet />
      </SettingsShell>
      {unsavedChanges.element}
    </SettingsUnsavedChangesContext>
  );
};

export default CrdVCSettingsPage;

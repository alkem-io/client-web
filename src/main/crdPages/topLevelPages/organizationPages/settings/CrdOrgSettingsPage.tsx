import { Briefcase, Building2, Cog, Globe, Mail, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { usePageTitle } from '@/core/routing/usePageTitle';
import type { BreadcrumbTrailItem } from '@/crd/components/common/BreadcrumbsTrail';
import { SettingsShell } from '@/crd/components/contributor/settings/SettingsShell';
import type { SettingsTabDescriptor } from '@/crd/components/contributor/settings/SettingsTabStrip';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import { buildSettingsUrl } from '@/main/routing/urlBuilders';
import { useSetBreadcrumbs } from '@/main/ui/breadcrumbs/BreadcrumbsContext';
import { SettingsUnsavedChangesContext, useSettingsUnsavedChanges } from '../../common/settingsUnsavedChanges';
import useOrgSettingsAccessGuard from './useOrgSettingsAccessGuard';
import useOrgSettingsTab, { type OrgSettingsTabId } from './useOrgSettingsTab';

const computeFallback = (displayName: string | undefined): string => {
  const name = displayName?.trim() ?? '';
  if (!name) return '??';
  const parts = name.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

/**
 * Hosts the Org Settings shell — sticky header + 6-tab strip + outlet.
 * Access is gated by `useOrgSettingsAccessGuard`; in `community-only` mode the
 * strip shows the Community tab alone.
 */
const CrdOrgSettingsPage = () => {
  const { t } = useTranslation('crd-contributorSettings');
  const { organizationId, native } = useOrganizationContext();
  const profileUrl = native?.url ?? undefined;

  const { accessMode } = useOrgSettingsAccessGuard({ profileUrl });
  const { activeTabId, onTabSelect } = useOrgSettingsTab({ profileUrl });
  const unsavedChanges = useSettingsUnsavedChanges(onTabSelect);

  // The shell is the only writer of the settings title: a lazy tab writing its own raced this one.
  usePageTitle(t(`shell.tabs.org.${activeTabId}`));

  const displayName = native?.about.displayName ?? '';
  const avatarUrl = aboutImage(native?.about, 'avatar')?.uri;
  const avatarColor = organizationId ? pickColorFromId(organizationId) : undefined;

  const breadcrumbItems: BreadcrumbTrailItem[] =
    displayName && profileUrl
      ? [
          { label: displayName, href: profileUrl, icon: Building2 },
          { label: t('breadcrumbs.settings'), href: buildSettingsUrl(profileUrl) },
          { label: t(`shell.tabs.org.${activeTabId}`) },
        ]
      : [];
  useSetBreadcrumbs(breadcrumbItems);

  const allTabs: ReadonlyArray<SettingsTabDescriptor<OrgSettingsTabId>> = [
    { id: 'profile', label: t('shell.tabs.org.profile'), icon: Briefcase },
    { id: 'account', label: t('shell.tabs.org.account'), icon: Briefcase },
    { id: 'associates', label: t('shell.tabs.org.associates'), icon: Users },
    { id: 'membership', label: t('shell.tabs.org.membership'), icon: Globe },
    { id: 'invitations', label: t('shell.tabs.org.invitations'), icon: Mail },
    { id: 'settings', label: t('shell.tabs.org.settings'), icon: Cog },
  ];
  // A viewer confined to the Associates tab sees no other tab to click into.
  const tabs = accessMode === 'community-only' ? allTabs.filter(tab => tab.id === 'associates') : allTabs;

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

export default CrdOrgSettingsPage;

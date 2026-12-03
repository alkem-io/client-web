import type { ApolloError } from '@apollo/client';
import { useState } from 'react';
import {
  NativeOrganizationProfileDocument,
  useV2OrganizationSettingsQuery,
  useV2SaveOrganizationSettingsMutation,
  useV2SetOrganizationSecondFactorMutation,
} from '@/core/apollo/generated-v2/apollo-hooks';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { OrgSettingsTabView } from '@/crd/components/organization/settings/OrgSettingsTabView';
import { useOrganizationContext } from '@/domain/community/organization/hooks/useOrganizationContext';
import { asSettingsValue } from '@/domain/community/userCurrent/native/useNativeUserSettings';
import { mapOrgSettings } from './orgSettingsMapper';

type SwitchKey =
  | 'allow_space_invitations'
  | 'allow_domain_join'
  | 'allow_applications'
  | 'contribution_roles_publicly_visible'
  | 'second_factor_required';

const CrdOrgSettingsTab = () => {
  const handleError = useApolloErrorHandler();
  const { organizationId, loading: loadingOrg } = useOrganizationContext();
  const native = useV2OrganizationSettingsQuery({
    variables: { id: organizationId },
    skip: !organizationId,
  });
  const [saveSettings] = useV2SaveOrganizationSettingsMutation();
  const [setSecondFactor] = useV2SetOrganizationSecondFactorMutation();
  const [pending, setPending] = useState<{ id: string; key: SwitchKey; next: boolean }>();
  const current = pending?.id === organizationId ? pending : undefined;

  const actor = native.data?.node;
  const settings =
    actor?.__typename === 'Organization' && actor.id === organizationId ? asSettingsValue(actor.settings) : undefined;
  const loading = loadingOrg || native.loading;
  if (!loading && (native.error || !settings)) return <ContentUnavailable />;

  const mapped = mapOrgSettings(settings);
  const selected = (key: SwitchKey, value: boolean) => (current?.key === key ? current.next : value);

  const commit = async (key: SwitchKey, next: boolean) => {
    if (!settings || current) return;
    const change = { id: organizationId, key, next };
    setPending(change);
    try {
      if (key === 'second_factor_required') {
        await setSecondFactor({ variables: { id: organizationId, required: next } });
        await native.refetch();
      } else {
        const { data } = await native.refetch();
        const org = data.node;
        const latest =
          org?.__typename === 'Organization' && org.id === organizationId ? asSettingsValue(org.settings) : undefined;
        if (!latest) throw new Error('Organization settings are unavailable');
        // setSettings replaces the object; the server preserves its read-only security settings.
        const { security: _security, ...writable } = latest;
        const value =
          key === 'allow_space_invitations'
            ? { ...writable, membership: { ...asSettingsValue(writable.membership), [key]: next } }
            : { ...writable, [key]: next };
        await saveSettings({
          variables: { id: organizationId, value },
          refetchQueries:
            key === 'allow_domain_join' || key === 'allow_applications' ? [NativeOrganizationProfileDocument] : [],
        });
      }
    } catch (error) {
      handleError(error as ApolloError);
    } finally {
      setPending(previous => (previous === change ? undefined : previous));
    }
  };

  return (
    <OrgSettingsTabView
      key={organizationId}
      loading={loading && !settings}
      allowSpaceInvitations={selected('allow_space_invitations', mapped.allowSpaceInvitations)}
      allowSpaceInvitationsSaving={Boolean(current)}
      onToggleAllowSpaceInvitations={next => void commit('allow_space_invitations', next)}
      allowUsersMatchingDomainToJoin={selected('allow_domain_join', mapped.allowUsersMatchingDomainToJoin)}
      allowUsersMatchingDomainToJoinSaving={Boolean(current)}
      onToggleAllowUsersMatchingDomainToJoin={next => void commit('allow_domain_join', next)}
      allowApplications={selected('allow_applications', mapped.allowApplications)}
      allowApplicationsSaving={Boolean(current)}
      onToggleAllowApplications={next => void commit('allow_applications', next)}
      contributionRolesPubliclyVisible={selected(
        'contribution_roles_publicly_visible',
        mapped.contributionRolesPubliclyVisible
      )}
      privacySaving={Boolean(current)}
      onToggleContributionRoles={next => void commit('contribution_roles_publicly_visible', next)}
      secondFactorRequired={selected('second_factor_required', mapped.secondFactorRequired)}
      secondFactorRequiredSaving={Boolean(current)}
      secondFactorUnavailable={false}
      onToggleSecondFactorRequired={next => void commit('second_factor_required', next)}
    />
  );
};

export default CrdOrgSettingsTab;

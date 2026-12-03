import { ApolloError } from '@apollo/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { RoleName } from '@/core/apollo/generated/graphql-schema';
import useNavigate from '@/core/routing/useNavigate';
import { RoleMembersEditor } from '@/crd/components/admin/roles/RoleMembersEditor';
import { ContentUnavailable } from '@/crd/components/common/ContentUnavailable';
import { Loading } from '@/crd/components/common/Loading';
import { Button } from '@/crd/primitives/button';
import useActionPermission from '@/domain/access/permissions/useActionPermission';
import {
  getOfferedPlatformRoles,
  getViewOnlyPlatformRoles,
  isFeaturePlatformRole,
  type RELEVANT_ROLES,
} from '@/domain/access/RoleSetManager/useRoleSetManager';
import {
  usePlatformRoleCandidates,
  usePlatformRoleEditor,
} from '@/domain/platformAdmin/management/authorization/usePlatformRoleEditor';
import {
  FEATURE_ROLE_ASSIGN_PRIVILEGES,
  PLATFORM_ROLE_ASSIGN_PRIVILEGES,
} from '@/main/crdPages/permissions/roleAssignmentPrivileges';
import usePermissionReasonText from '@/main/crdPages/permissions/usePermissionReasonText';
import { useDebouncedValue } from '@/main/crdPages/utils/useDebouncedValue';
import { usePlatformAdminData } from '../usePlatformAdminData';

type PlatformRole = (typeof RELEVANT_ROLES.Platform)[number];

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof ApolloError) {
    return error.graphQLErrors[0]?.message ?? error.message;
  }
  return error instanceof Error ? error.message : String(error);
};

const CrdAdminGlobalRolesPage = () => {
  const { t } = useTranslation('crd-admin');
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Debounced search so we don't refetch on every keystroke.
  const [searchInput, setSearchInput] = useState('');
  const searchTerm = useDebouncedValue(searchInput);
  const [orgSearchInput, setOrgSearchInput] = useState('');
  const orgSearchTerm = useDebouncedValue(orgSearchInput);

  // Client-side filter over the already-loaded current members (no refetch).
  const [memberSearch, setMemberSearch] = useState('');

  const [assignmentError, setAssignmentError] = useState<string | undefined>();

  const { privileges: myPrivileges, loading: privilegesPending } = usePlatformAdminData();
  const manageableRoles = getOfferedPlatformRoles(myPrivileges);
  const readOnly = manageableRoles.length === 0;
  const offeredRoles = readOnly ? getViewOnlyPlatformRoles(myPrivileges) : manageableRoles;

  const segments = pathname.split('/').filter(Boolean);
  const rolesIdx = segments.indexOf('roles');
  const roleFromUrl = rolesIdx >= 0 && rolesIdx < segments.length - 1 ? segments[rolesIdx + 1] : undefined;
  // client-15: a URL naming a role the operator isn't offered (typo, stale
  // link, retired role) must not silently fall back to the first offered
  // role — that showed the wrong role's holders/editor with no indication
  // anything was off. Only flag it once privileges have resolved (so a URL
  // holding steady through the first paint isn't misjudged) and only when a
  // role segment was actually present in the URL.
  const roleNotFound =
    !privilegesPending && roleFromUrl !== undefined && !offeredRoles.includes(roleFromUrl as PlatformRole);
  const selectedRole = roleNotFound ? undefined : (offeredRoles.find(role => role === roleFromUrl) ?? offeredRoles[0]);

  const { users, organizations, edit, loading, updating, unavailable } = usePlatformRoleEditor(selectedRole);

  const reasonText = usePermissionReasonText();
  const assignPermission = useActionPermission(
    myPrivileges,
    selectedRole && isFeaturePlatformRole(selectedRole)
      ? FEATURE_ROLE_ASSIGN_PRIVILEGES
      : PLATFORM_ROLE_ASSIGN_PRIVILEGES,
    privilegesPending
  );
  const { t: tCommon } = useTranslation('crd-common');
  const assignDisabledReason =
    reasonText(assignPermission) ??
    (unavailable || loading ? tCommon('apollo.errors.userMessages.operations.notAvailableYet') : undefined);

  const memberFilter = memberSearch.trim().toLowerCase();
  const filteredMembers = memberFilter
    ? users.filter(
        member =>
          member.displayName.toLowerCase().includes(memberFilter) ||
          (member.email?.toLowerCase().includes(memberFilter) ?? false)
      )
    : users;

  // SC-009 / FR-002: an organization may hold only a `Feature …` role.
  const showOrganizationSection = Boolean(selectedRole && isFeaturePlatformRole(selectedRole));
  const userCandidates = usePlatformRoleCandidates('user', searchTerm, users, readOnly || !selectedRole);

  const orgCandidates = usePlatformRoleCandidates(
    'organization',
    orgSearchTerm,
    organizations,
    readOnly || !showOrganizationSection
  );

  const changeRole = async (id: string, held: boolean) => {
    setAssignmentError(undefined);
    try {
      await edit(id, held);
    } catch (error) {
      setAssignmentError(extractErrorMessage(error));
    }
  };

  const roleLabels: Record<PlatformRole, string> = {
    [RoleName.PlatformRolesAdmin]: t('roles.PLATFORM_ROLES_ADMIN'),
    [RoleName.PlatformContentFullAccess]: t('roles.PLATFORM_CONTENT_FULL_ACCESS'),
    [RoleName.PlatformResourceAdmin]: t('roles.PLATFORM_RESOURCE_ADMIN'),
    [RoleName.PlatformSettingsAdmin]: t('roles.PLATFORM_SETTINGS_ADMIN'),
    [RoleName.PlatformOperationsAdmin]: t('roles.PLATFORM_OPERATIONS_ADMIN'),
    [RoleName.PlatformUsersAdmin]: t('roles.PLATFORM_USERS_ADMIN'),
    [RoleName.PlatformSupport]: t('roles.PLATFORM_SUPPORT'),
    [RoleName.PlatformLicenseManager]: t('roles.PLATFORM_LICENSE_MANAGER'),
    [RoleName.PlatformSpacesReader]: t('roles.PLATFORM_SPACES_READER'),
    [RoleName.PlatformAuditReader]: t('roles.PLATFORM_AUDIT_READER'),
    [RoleName.FeatureBetaTester]: t('roles.FEATURE_BETA_TESTER'),
    [RoleName.FeatureVirtualAssistant]: t('roles.FEATURE_VIRTUAL_ASSISTANT'),
    [RoleName.FeatureOrganizationCreator]: t('roles.FEATURE_ORGANIZATION_CREATOR'),
    [RoleName.FeatureVcCampaign]: t('roles.FEATURE_VC_CAMPAIGN'),
  };

  const roleDescriptions: Record<PlatformRole, string> = {
    [RoleName.PlatformRolesAdmin]: t('roleDescriptions.PLATFORM_ROLES_ADMIN'),
    [RoleName.PlatformContentFullAccess]: t('roleDescriptions.PLATFORM_CONTENT_FULL_ACCESS'),
    [RoleName.PlatformResourceAdmin]: t('roleDescriptions.PLATFORM_RESOURCE_ADMIN'),
    [RoleName.PlatformSettingsAdmin]: t('roleDescriptions.PLATFORM_SETTINGS_ADMIN'),
    [RoleName.PlatformOperationsAdmin]: t('roleDescriptions.PLATFORM_OPERATIONS_ADMIN'),
    [RoleName.PlatformUsersAdmin]: t('roleDescriptions.PLATFORM_USERS_ADMIN'),
    [RoleName.PlatformSupport]: t('roleDescriptions.PLATFORM_SUPPORT'),
    [RoleName.PlatformLicenseManager]: t('roleDescriptions.PLATFORM_LICENSE_MANAGER'),
    [RoleName.PlatformSpacesReader]: t('roleDescriptions.PLATFORM_SPACES_READER'),
    [RoleName.PlatformAuditReader]: t('roleDescriptions.PLATFORM_AUDIT_READER'),
    [RoleName.FeatureBetaTester]: t('roleDescriptions.FEATURE_BETA_TESTER'),
    [RoleName.FeatureVirtualAssistant]: t('roleDescriptions.FEATURE_VIRTUAL_ASSISTANT'),
    [RoleName.FeatureOrganizationCreator]: t('roleDescriptions.FEATURE_ORGANIZATION_CREATOR'),
    [RoleName.FeatureVcCampaign]: t('roleDescriptions.FEATURE_VC_CAMPAIGN'),
  };

  const selectRole = (role: PlatformRole) => {
    setAssignmentError(undefined);
    navigate(`/admin/authorization/roles/${role}`);
  };

  return (
    <div className="flex flex-col gap-6">
      {privilegesPending ? (
        <Loading />
      ) : offeredRoles.length === 0 ? (
        // corr-client-web-3/corr-client-web-7: an operator holding none of
        // PLATFORM_ROLES_ASSIGN, FEATURE_ROLE_ASSIGN or a holder-list-read
        // privilege gets an explicit, translated empty state instead of a blank
        // panel indistinguishable from a broken page. T013 dropped the
        // `legacyRoles.length === 0` conjunct with the legacy panel.
        <p className="text-body text-muted-foreground">{t('roleMembers.noAssignablePrivilege')}</p>
      ) : (
        <>
          <nav aria-label={t('roleMembers.roleLabel')} className="flex flex-wrap gap-2">
            {offeredRoles.map(role => (
              <Button
                key={role}
                type="button"
                variant={role === selectedRole ? 'default' : 'outline'}
                size="sm"
                aria-pressed={role === selectedRole}
                onClick={() => selectRole(role)}
              >
                {roleLabels[role]}
              </Button>
            ))}
          </nav>

          {readOnly && (
            // corr-client-web-7: a legacy holder-list-read privilege
            // (GLOBAL_SUPPORT, GLOBAL_LICENSE_MANAGER) authorizes viewing
            // these roles' holders, not managing them — say so rather
            // than silently hiding the add/remove affordances.
            <output className="text-body text-muted-foreground">{t('roleMembers.readOnlyNotice')}</output>
          )}

          {roleNotFound && <p className="text-body text-muted-foreground">{t('roles.notFound')}</p>}

          {selectedRole && !readOnly && unavailable && <ContentUnavailable />}

          {selectedRole && (
            <RoleMembersEditor
              roleLabel={roleLabels[selectedRole]}
              roleDescription={roleDescriptions[selectedRole]}
              errorMessage={assignmentError}
              members={filteredMembers}
              availableUsers={userCandidates.available}
              memberSearchTerm={memberSearch}
              onMemberSearchTermChange={setMemberSearch}
              searchTerm={searchInput}
              onSearchTermChange={setSearchInput}
              onAdd={id => changeRole(id, true)}
              onRemove={id => changeRole(id, false)}
              addDisabledReason={assignDisabledReason}
              removeDisabledReason={assignDisabledReason}
              loadingMembers={loading}
              loadingAvailable={userCandidates.loading}
              availableUnavailable={userCandidates.unavailable}
              updating={updating}
              holdersUnavailable={unavailable}
              hasMore={userCandidates.hasMore}
              readOnly={readOnly}
              onLoadMore={userCandidates.loadMore}
              organizationSection={
                showOrganizationSection
                  ? {
                      members: organizations,
                      availableOrganizations: orgCandidates.available,
                      searchTerm: orgSearchInput,
                      onSearchTermChange: setOrgSearchInput,
                      onAdd: id => changeRole(id, true),
                      onRemove: id => changeRole(id, false),
                      loadingMembers: loading,
                      loadingAvailable: orgCandidates.loading,
                      availableUnavailable: orgCandidates.unavailable ? 'rf3' : false,
                      hasMore: orgCandidates.hasMore,
                      onLoadMore: orgCandidates.loadMore,
                    }
                  : undefined
              }
            />
          )}
        </>
      )}
    </div>
  );
};

export default CrdAdminGlobalRolesPage;

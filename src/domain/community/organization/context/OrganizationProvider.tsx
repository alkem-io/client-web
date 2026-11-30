import React, { type PropsWithChildren } from 'react';
import { useOrganizationInfoQuery } from '@/core/apollo/generated/apollo-hooks';
import { AuthorizationPrivilege, type OrganizationInfoFragment } from '@/core/apollo/generated/graphql-schema';
import { useNativeOrganizationProfileQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeOrganizationProfileQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';

type NativeOrganization = Extract<NonNullable<NativeOrganizationProfileQuery['node']>, { can: unknown }>;

type OrganizationContextProps = {
  organization?: OrganizationInfoFragment;
  native?: NativeOrganization;
  unavailable?: boolean;
  refresh?: () => void;
  organizationId: string;
  roleSetId: string;
  canReadUsers: boolean;
  displayName: string;
  loading: boolean;
};

const OrganizationContext = React.createContext<OrganizationContextProps>({
  loading: true,
  canReadUsers: false,
  organizationId: '',
  roleSetId: '',
  displayName: '',
});

const OrganizationProvider = ({ children }: PropsWithChildren) => {
  const { organizationId, loading: resolvingOrganization } = useUrlResolver();
  const {
    isAuthenticated,
    platformPrivilegeWrapper: userWrapper,
    loading: isUserLoading,
    loadingMe,
  } = useCurrentUserContext();
  const { data } = useOrganizationInfoQuery({
    variables: {
      organizationId: organizationId!,
    },
    errorPolicy: 'all',
    skip: !organizationId || isUserLoading,
  });
  const organization = data?.lookup.organization;
  const report = useApolloErrorHandler();
  const id = organizationId ?? '';
  const operation = 'NativeOrganizationProfile';
  const query = useNativeOrganizationProfileQuery({
    // The RF3 fields are declared but the mounted actor face cannot read them yet.
    variables: { id, signedIn: isAuthenticated },
    skip: useWasNotServed(operation, id) || !id || loadingMe,
  });
  const unavailable = useNotServed(operation, id, query.error);
  if (query.error && !unavailable) throw query.error;
  const node = query.data?.node;
  const native = node && 'can' in node ? node : undefined;

  return (
    <OrganizationContext
      value={{
        organization,
        native,
        unavailable,
        refresh: () => {
          if (native) void query.refetch().catch(report);
        },
        organizationId: native?.id ?? '',
        roleSetId: organization?.roleSet.id ?? '',
        canReadUsers: userWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.ReadUsers) ?? false,
        displayName: native?.about.displayName ?? '',
        // The native face's loading, as before; the restored OrganizationInfo read settles on its own (its sections
        // read useOrganization's loading).
        loading: resolvingOrganization || loadingMe || query.loading,
      }}
    >
      {children}
    </OrganizationContext>
  );
};

export { OrganizationContext, OrganizationProvider };

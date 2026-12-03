import React, { type PropsWithChildren } from 'react';
import { useMatch } from 'react-router-dom';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useNativeOrganizationProfileQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import type { NativeOrganizationProfileQuery } from '@/core/apollo/generated-v2/graphql-schema';
import { useApolloErrorHandler } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useNotServed, useWasNotServed } from '@/core/apollo/v2/readAvailability';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { nameOfUrl } from '@/main/routing/urlParams';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';

type NativeOrganization = Extract<NonNullable<NativeOrganizationProfileQuery['node']>, { can: unknown }>;

type OrganizationContextProps = {
  native?: NativeOrganization;
  unavailable?: boolean;
  refresh?: () => void;
  organizationId: string;
  canReadUsers: boolean;
  displayName: string;
  loading: boolean;
};

const OrganizationContext = React.createContext<OrganizationContextProps>({
  loading: true,
  canReadUsers: false,
  organizationId: '',
  displayName: '',
});

const OrganizationProvider = ({ children }: PropsWithChildren) => {
  // The public profile page (/organization/:id exactly) also reads the RF3 profile fields. Matched here so the route
  // component stays legacy's own (the legacy-page guard binds route components by their text).
  const publicProfile = Boolean(useMatch(`/organization/:${nameOfUrl.organizationNameId}`));
  const { organizationId, loading: resolvingOrganization } = useUrlResolver();
  const { isAuthenticated, platformPrivilegeWrapper: userWrapper, loadingMe } = useCurrentUserContext();
  const report = useApolloErrorHandler();
  const id = organizationId ?? '';
  const operation = 'NativeOrganizationProfile';
  const query = useNativeOrganizationProfileQuery({
    variables: { id, signedIn: isAuthenticated, withRf3: publicProfile },
    skip: useWasNotServed(operation, id) || !id || loadingMe,
  });
  const unavailable = useNotServed(operation, id, query.error);
  if (query.error && !unavailable) throw query.error;
  const node = query.data?.node;
  const native = node?.id === id && node.__typename === 'Organization' ? node : undefined;

  return (
    <OrganizationContext
      value={{
        native,
        unavailable,
        refresh: () => {
          if (native) void query.refetch().catch(report);
        },
        organizationId: native?.id ?? '',
        canReadUsers: userWrapper?.hasPlatformPrivilege(AuthorizationPrivilege.ReadUsers) ?? false,
        displayName: native?.about.displayName ?? '',
        loading: resolvingOrganization || loadingMe || query.loading,
      }}
    >
      {children}
    </OrganizationContext>
  );
};

export { OrganizationContext, OrganizationProvider };

import type { PropsWithChildren } from 'react';
import { AuthorizationPrivilege, UrlType } from '@/core/apollo/generated/graphql-schema';
import { useSpacePageShellQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { shellSpace } from '@/domain/space/context/spacePageShellMapper';
import NonAdminRedirect from '@/main/admin/NonAdminRedirect';

interface NonSpaceAdminRedirectProps {
  spaceId: string | undefined;
}

const NonSpaceAdminRedirect = ({ spaceId, children }: PropsWithChildren<NonSpaceAdminRedirectProps>) => {
  const { data, loading: isLoadingPrivileges } = useSpacePageShellQuery({
    variables: { id: spaceId ?? '' },
    skip: !spaceId,
  });

  const space = shellSpace(data?.node, spaceId);

  return (
    <NonAdminRedirect
      privileges={undefined}
      admitted={space?.can.update}
      adminPrivilege={AuthorizationPrivilege.Update} // Space admins don't have ADMIN privilege for the space for now
      loading={isLoadingPrivileges || !spaceId}
      ancestorFallback={
        space?.url
          ? {
              type: UrlType.Space,
              url: space.url,
              space: {
                id: space.id,
              },
            }
          : undefined
      }
    >
      {children}
    </NonAdminRedirect>
  );
};

export default NonSpaceAdminRedirect;

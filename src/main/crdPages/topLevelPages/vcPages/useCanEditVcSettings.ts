import { useV2VcIdentityQuery } from '@/core/apollo/generated-v2/apollo-hooks';

const useCanEditVcSettings = (vcId: string | undefined) => {
  const { data, loading } = useV2VcIdentityQuery({
    variables: { id: vcId ?? '' },
    skip: !vcId,
  });
  const node = data?.node;
  const vc = node?.entityType === 'virtual_contributor' && 'can' in node ? node : undefined;
  const hasUpdatePrivilege = vc?.can.privileges.includes('UPDATE') ?? false;

  return { vc, canEditSettings: hasUpdatePrivilege, hasUpdatePrivilege, loading };
};

export type UseCanEditVcSettingsResult = ReturnType<typeof useCanEditVcSettings>;

export default useCanEditVcSettings;

import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { useV2VcProfileQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { isApolloNotFoundError } from '@/core/apollo/hooks/useApolloErrorHandler';
import { useAuthenticationContext } from '@/core/auth/authentication/hooks/useAuthenticationContext';
import useRestrictedRedirect from '@/core/routing/useRestrictedRedirect';
import useKnowledgeBase from '@/domain/community/virtualContributor/knowledgeBase/useKnowledgeBase';
import useUrlResolver from '@/main/routing/urlResolver/useUrlResolver';
import { vcProfileOf } from '../settings/profile/vcProfileMapper';
import { nativeVcProfileModel } from './vcProfileMapper';

export const useCrdVCProfilePageData = () => {
  const { vcId, loading: urlResolverLoading } = useUrlResolver();
  const { loading: authLoading } = useAuthenticationContext();
  const { data, loading: vcLoading, error } = useV2VcProfileQuery({ variables: { id: vcId ?? '' }, skip: !vcId });
  const native = vcProfileOf(data);
  const knowledge = native?.knowledge;
  const isBokKb = native?.knowledgeKind === 'knowledge_base';
  const {
    knowledgeBaseDescription,
    hasReadAccess: kbHasReadAccess,
    loading: kbLoading,
  } = useKnowledgeBase({ id: isBokKb ? vcId : undefined });

  const myPrivileges = [
    ...(native?.can.privileges.includes('READ') ? [AuthorizationPrivilege.Read] : []),
    ...(native?.can.privileges.includes('UPDATE') ? [AuthorizationPrivilege.Update] : []),
  ];
  const isNotFoundError = isApolloNotFoundError(error) || (!error && !!data && !native);
  useRestrictedRedirect({ data: native, error, skip: urlResolverLoading || vcLoading }, () => myPrivileges, {});

  const vc = nativeVcProfileModel(native);
  const heroLoading = authLoading || urlResolverLoading || vcLoading || !vcId;
  return {
    vcId,
    vc,
    myPrivileges,
    error,
    isNotFoundError,
    keywords: native?.keywords ?? [],
    bokSpaceProfile: knowledge
      ? {
          id: knowledge.id,
          displayName: knowledge.about.displayName ?? undefined,
          url: knowledge.url ?? undefined,
        }
      : undefined,
    hasSpaceProfileReadAccess: Boolean(knowledge),
    knowledgeBaseDescription: knowledgeBaseDescription ?? undefined,
    kbHasReadAccess,
    loading: {
      hero: heroLoading,
      sidebar: heroLoading,
      contentView: heroLoading,
      bodyOfKnowledge: heroLoading || (isBokKb && kbLoading),
    },
  };
};

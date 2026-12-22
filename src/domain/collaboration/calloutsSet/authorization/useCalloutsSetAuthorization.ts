import { useFragment } from '@apollo/client';
import { AuthorizationPrivilege } from '@/core/apollo/generated/graphql-schema';
import { CalloutsSetKnowledgeBaseFragmentDoc } from '@/core/apollo/generated-v2/apollo-hooks';
import type { CalloutsSetKnowledgeBaseFragment } from '@/core/apollo/generated-v2/graphql-schema';
import { useSpacePageData } from '@/domain/space/hooks/useSpacePage';

type CalloutsSetAuthorizationParams = {
  calloutsSetId: string | undefined;
  skip?: boolean;
};

type CalloutsSetAuthorizationType = {
  calloutsSetPrivileges: AuthorizationPrivilege[];
  canCreateCallout: boolean;
  canReadCalloutsSet: boolean;
  canMoveCallouts: boolean;
  loading: boolean;
};

/** A virtual contributor's knowledge base, as its knowledge read put it in the cache; no request. */
const useCachedKnowledgeBase = (id: string | undefined) => {
  const { data, complete } = useFragment<CalloutsSetKnowledgeBaseFragment>({
    fragment: CalloutsSetKnowledgeBaseFragmentDoc,
    fragmentName: 'CalloutsSetKnowledgeBase',
    from: { __typename: 'GenericNode', id: id ?? '' },
  });
  return id && complete && data.entityType === 'knowledge_base'
    ? (data as CalloutsSetKnowledgeBaseFragment)
    : undefined;
};

/**
 * Natively the set is its space (021 F029): its privileges are the D2 Space document's `can`, from the page cache.
 * A knowledge base has no space page: its privileges are its own, from the knowledge read.
 */
export const useCalloutsSetAuthorization = ({
  calloutsSetId,
  skip,
}: CalloutsSetAuthorizationParams): CalloutsSetAuthorizationType => {
  const id = skip ? undefined : calloutsSetId;
  const node = useSpacePageData(id, 'space')?.node;
  const can = node && 'can' in node ? node.can : undefined;
  const knowledgeBase = useCachedKnowledgeBase(id);
  const knowledgePrivileges = knowledgeBase?.privileges ?? [];
  const canRead = can ? can.read : knowledgePrivileges.includes(AuthorizationPrivilege.Read);
  const canCreate = can ? can.createPost : knowledgePrivileges.includes(AuthorizationPrivilege.CreateCallout);
  const canUpdate = can ? can.update : knowledgePrivileges.includes(AuthorizationPrivilege.Update);
  const calloutsSetPrivileges = [
    canRead ? AuthorizationPrivilege.Read : undefined,
    canCreate ? AuthorizationPrivilege.CreateCallout : undefined,
    canUpdate ? AuthorizationPrivilege.Update : undefined,
  ].filter(privilege => privilege !== undefined);

  return {
    calloutsSetPrivileges,
    canCreateCallout: canCreate,
    canReadCalloutsSet: canRead,
    canMoveCallouts: canUpdate,
    loading: Boolean(id) && !node && !knowledgeBase,
  };
};

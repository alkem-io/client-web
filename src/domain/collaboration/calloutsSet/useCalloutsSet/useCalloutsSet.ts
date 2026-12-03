import { treePosts, useSpaceTree } from '@/domain/space/hooks/useSpacePage';
import { useCalloutsSetAuthorization } from '../authorization/useCalloutsSetAuthorization';

interface UseCalloutsSetParams {
  calloutsSetId: string | undefined;
  skip?: boolean;
}

export interface UseCalloutsSetProvided {
  calloutsSetId: string | undefined;
  callouts: ReturnType<typeof treePosts> | undefined;
  canCreateCallout: boolean;
  loading: boolean;
}

/**
 * Natively the set is its space (021 F029): its callouts are the space's own posts in its space tree, in their designed
 * order, as the space feed reads them (useSpaceFeed); the feed connector reorders them itself.
 */
const useCalloutsSet = ({ calloutsSetId, skip }: UseCalloutsSetParams): UseCalloutsSetProvided => {
  const { canCreateCallout, loading: authorizationLoading } = useCalloutsSetAuthorization({ calloutsSetId, skip });
  const { tree, notServed } = useSpaceTree(skip ? undefined : calloutsSetId);

  return {
    calloutsSetId,
    callouts: tree && treePosts(tree),
    canCreateCallout,
    loading: (Boolean(calloutsSetId) && !skip && !tree && !notServed) || authorizationLoading,
  };
};

export default useCalloutsSet;

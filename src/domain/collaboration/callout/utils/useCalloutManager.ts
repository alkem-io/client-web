import { CalloutVisibility } from '@/core/apollo/generated/graphql-schema';
import { useCalloutDeletePostMutation, useCalloutSetPostStatusMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { Identifiable } from '@/core/utils/Identifiable';

type useCalloutEditProvided = {
  changeCalloutVisibility: (
    callout: Identifiable,
    visibility: CalloutVisibility,
    sendNotification: boolean
  ) => Promise<void>;
  deleteCallout: (callout: Identifiable) => Promise<void>;
};

// A callout is a native post: its Draft/Published visibility is the post lifecycle's publish/unpublish event and its
// delete is deletePost. A failed change or delete is reported by the global error handler, with the server's reason.
export const useCalloutManager = (): useCalloutEditProvided => {
  const [setPostStatus] = useCalloutSetPostStatusMutation();

  const handleVisibilityChange = async (
    callout: Identifiable,
    visibility: CalloutVisibility,
    sendNotification: boolean
  ) => {
    await setPostStatus({
      variables: {
        id: callout.id,
        event: visibility === CalloutVisibility.Published ? 'publish' : 'unpublish',
        notify: sendNotification,
      },
    });
  };

  // There is no deletion subscription: evicting the Post drops its dangling reference from every cached list on read,
  // and the page's space tree is read again.
  const [deletePost] = useCalloutDeletePostMutation({
    refetchQueries: ['SpaceTree', 'SpaceStageFeed', 'PostDetail', 'SpacePostResponses'],
    update(cache, { data }) {
      const deletedId = data?.deletePost?.deletedId;
      if (!deletedId) return;
      cache.evict({ id: cache.identify({ __typename: 'Post', id: deletedId }) });
      cache.gc();
    },
  });

  const handleDeleteCallout = async (callout: Identifiable) => {
    await deletePost({ variables: { id: callout.id } });
  };

  return {
    changeCalloutVisibility: handleVisibilityChange,
    deleteCallout: handleDeleteCallout,
  };
};

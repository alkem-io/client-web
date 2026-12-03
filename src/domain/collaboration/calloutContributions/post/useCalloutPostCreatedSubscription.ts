import { CalloutPostCreatedDocument } from '@/core/apollo/generated/apollo-hooks';
import type {
  CalloutContributionsQuery,
  CalloutPostCreatedSubscription,
  CalloutPostCreatedSubscriptionVariables,
} from '@/core/apollo/generated/graphql-schema';
import { ResponseCreatedDocument } from '@/core/apollo/generated-v2/apollo-hooks';
import type {
  ResponseCreatedSubscription,
  ResponseCreatedSubscriptionVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import createUseSubscriptionToSubEntityHook from '@/core/apollo/subscriptions/useSubscriptionToSubEntity';

const useCalloutPostCreatedSubscription = createUseSubscriptionToSubEntityHook<
  CalloutContributionsQuery['lookup']['callout'],
  CalloutPostCreatedSubscription,
  CalloutPostCreatedSubscriptionVariables
>({
  subscriptionDocument: CalloutPostCreatedDocument,
  updateSubEntity: (callout, subscriptionData) => {
    callout?.contributions?.push({
      id: subscriptionData.calloutPostCreated.contributionID,
      sortOrder: subscriptionData.calloutPostCreated.sortOrder,
      post: subscriptionData.calloutPostCreated.post,
    });
  },
});

/** A new response joins the open callout's connection. */
export const useResponseCreatedSubscription = createUseSubscriptionToSubEntityHook<
  { edges: Array<{ cursor: string; node: { id: string } }> },
  ResponseCreatedSubscription,
  ResponseCreatedSubscriptionVariables
>({
  subscriptionDocument: ResponseCreatedDocument,
  updateSubEntity: (responses, { responseCreated }) => {
    if (!responses || responses.edges.some(edge => edge.node.id === responseCreated.id)) {
      return;
    }
    responses.edges.push({ cursor: '', node: responseCreated });
  },
});

export default useCalloutPostCreatedSubscription;

import type { DefaultContext } from '@apollo/client';
import { usePollAddOptionMutation, usePollUpdateOptionsMutation } from '@/core/apollo/generated-v2/apollo-hooks';
import type { PollOptionInput } from '@/core/apollo/generated-v2/graphql-schema';

type UsePollOptionManagementParams = {
  /** The poll's post: a native poll is its post. */
  pollId: string;
  /** Apollo context for every option mutation — a caller that reports failures itself passes `OWN_ERROR_HANDLING`. */
  context?: DefaultContext;
};

export const usePollOptionManagement = ({ pollId, context }: UsePollOptionManagementParams) => {
  const [addPollOptionMutation, { loading: addLoading }] = usePollAddOptionMutation({ context });
  const [updatePollOptionsMutation, { loading: updateLoading }] = usePollUpdateOptionsMutation({ context });

  const addOption = (text: string) =>
    addPollOptionMutation({
      variables: { post: pollId, value: text },
    });

  /** Replaces the whole option list in one write: options left out are removed, options without an id are created,
   * a changed value renames, and the list order is the new order. */
  const updateOptions = (options: PollOptionInput[]) =>
    updatePollOptionsMutation({
      variables: { post: pollId, options },
    });

  return {
    addOption,
    updateOptions,
    loading: addLoading || updateLoading,
  };
};

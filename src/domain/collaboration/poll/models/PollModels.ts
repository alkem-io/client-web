import type { PollResultsDetail, PollResultsVisibility, PollStatus } from '@/core/apollo/generated/graphql-schema';
import type { PostFramingFragment } from '@/core/apollo/generated-v2/graphql-schema';

/** A poll's intrinsic content is shared by standalone posts and task boards. */
export type PollPostContent = Extract<PostFramingFragment, { __typename: 'PollContent' }>;

export type PollSettingsModel = {
  allowContributorsAddOptions: boolean;
  minResponses: number;
  maxResponses: number;
  resultsVisibility: PollResultsVisibility;
  resultsDetail: PollResultsDetail;
};

export type PollOptionModel = {
  id: string;
  text: string;
  sortOrder: number;
  voteCount?: number;
  votePercentage?: number;
  voters?: {
    id: string;
    profile?: {
      id: string;
      displayName: string;
      visual?: {
        id: string;
        uri: string;
      };
    };
  }[];
};

export type PollVoteModel = {
  id: string;
  selectedOptions: { id: string }[];
};

export type PollDetailsModel = {
  id: string;
  title: string;
  status: PollStatus;
  settings: PollSettingsModel;
  totalVotes?: number;
  /** The server's verdict on voting (Post.can.vote), the same on every read of the post. */
  canVote: boolean;
  canSeeDetailedResults: boolean;
  options: PollOptionModel[];
  myVote?: PollVoteModel;
};

export type PollSettingsFormValues = {
  allowContributorsAddOptions: boolean;
  minResponses: number;
  maxResponses: number;
  resultsVisibility: PollResultsVisibility;
  resultsDetail: PollResultsDetail;
};

export type PollFormFieldSubmittedValues = {
  title: string;
  options: string[];
  settings: PollSettingsFormValues;
};

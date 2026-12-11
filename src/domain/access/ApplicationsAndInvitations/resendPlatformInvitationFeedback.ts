import { ApolloError } from '@apollo/client';
import { AlkemioGraphqlErrorCode } from '@/main/constants/errors';

export type ResendFeedback = 'success' | 'throttled' | 'error';

// The cool-down refusal: the native server's code and the legacy server's code for the same situation.
const RESEND_COOL_DOWN_CODES: string[] = [
  AlkemioGraphqlErrorCode.INVITATION_RESEND_TOO_SOON,
  AlkemioGraphqlErrorCode.ROLESET_INVITATION_RESEND_THROTTLED,
];

/**
 * Maps the outcome of a resend-invitation-email request to the feedback the admin should see:
 * no error → success; the server's per-invitation cool-down → throttled (a normal, expected
 * refusal worth its own copy); anything else → a generic failure.
 */
export const resolveResendFeedback = (error?: unknown): ResendFeedback => {
  if (error === undefined || error === null) return 'success';
  if (
    error instanceof ApolloError &&
    error.graphQLErrors.some(graphQLError => RESEND_COOL_DOWN_CODES.includes(graphQLError.extensions?.code as string))
  ) {
    return 'throttled';
  }
  return 'error';
};

export const RESEND_FEEDBACK_TRANSLATION_KEY = {
  success: 'community.pendingMemberships.resendSuccess',
  throttled: 'community.pendingMemberships.resendThrottled',
  error: 'community.pendingMemberships.resendError',
} as const satisfies Record<ResendFeedback, string>;

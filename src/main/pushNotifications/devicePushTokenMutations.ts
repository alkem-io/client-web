import { gql } from '@apollo/client';

/**
 * The app badge reset, as an **inline `gql` document** imported by `useNativePushRegistration`. The device bind and
 * unbind are native (V2SubscribePush / V2UnsubscribePush, NativePush.v2.graphql); the badge reset has no native design
 * yet (wave-3 design note), so this upstream document stays until it does.
 */

export const ResetPushBadgeCountDocument = gql`
  mutation ResetPushBadgeCount {
    resetPushBadgeCount
  }
`;

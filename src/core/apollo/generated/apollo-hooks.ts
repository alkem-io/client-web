import * as Apollo from '@apollo/client';

import { gql } from '@apollo/client';
import type * as SchemaTypes from './graphql-schema';

const defaultOptions = {} as const;
export const RoleDefinitionPolicyFragmentDoc = gql`
    fragment RoleDefinitionPolicy on Role {
  id
  name
  organizationPolicy {
    minimum
    maximum
  }
  userPolicy {
    minimum
    maximum
  }
}
    `;
export const VisualModelFragmentDoc = gql`
    fragment VisualModel on Visual {
  id
  uri
  name
  alternativeText
}
    `;
export const TagsetDetailsFragmentDoc = gql`
    fragment TagsetDetails on Tagset {
  id
  name
  tags
  allowedValues
  type
}
    `;
export const RoleSetMemberUserFragmentDoc = gql`
    fragment RoleSetMemberUser on User {
  id
  isContactable
  profile {
    id
    displayName
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    location {
      id
      city
      country
    }
    tagsets {
      ...TagsetDetails
    }
    url
  }
  email
  firstName
  lastName
}
    `;
export const RoleSetMemberOrganizationFragmentDoc = gql`
    fragment RoleSetMemberOrganization on Organization {
  id
  profile {
    id
    displayName
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    description
    tagsets {
      ...TagsetDetails
    }
    location {
      id
      country
      city
    }
    url
  }
  verification {
    id
    status
  }
}
    `;
export const RoleSetMemberVirtualContributorFragmentDoc = gql`
    fragment RoleSetMemberVirtualContributor on VirtualContributor {
  id
  searchVisibility
  profile {
    id
    displayName
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    tagsets {
      ...TagsetDetails
    }
    location {
      id
      city
      country
    }
    url
  }
}
    `;
export const ActivityLogMemberJoinedFragmentDoc = gql`
    fragment ActivityLogMemberJoined on ActivityLogEntryMemberJoined {
  actorType
  actor {
    id
    profile {
      id
      url
      displayName
      visual(type: AVATAR) {
        id
        uri
      }
    }
  }
}
    `;
export const ActivityCalloutContextFragmentDoc = gql`
    fragment ActivityCalloutContext on Callout {
  id
  framing {
    id
    profile {
      id
      displayName
      url
    }
  }
}
    `;
export const ActivityLogCalloutPublishedFragmentDoc = gql`
    fragment ActivityLogCalloutPublished on ActivityLogEntryCalloutPublished {
  callout {
    ...ActivityCalloutContext
  }
}
    `;
export const ActivityLogCalloutPostCreatedFragmentDoc = gql`
    fragment ActivityLogCalloutPostCreated on ActivityLogEntryCalloutPostCreated {
  callout {
    ...ActivityCalloutContext
  }
  post {
    id
    profile {
      id
      url
      displayName
    }
  }
}
    `;
export const ActivityLogCalloutLinkCreatedFragmentDoc = gql`
    fragment ActivityLogCalloutLinkCreated on ActivityLogEntryCalloutLinkCreated {
  callout {
    ...ActivityCalloutContext
  }
  link {
    id
    profile {
      id
      displayName
    }
  }
}
    `;
export const ActivitySubjectProfileFragmentDoc = gql`
    fragment ActivitySubjectProfile on Profile {
  id
  displayName
  url
}
    `;
export const ActivityLogCalloutPostCommentFragmentDoc = gql`
    fragment ActivityLogCalloutPostComment on ActivityLogEntryCalloutPostComment {
  description
  post {
    id
    profile {
      ...ActivitySubjectProfile
    }
  }
}
    `;
export const ActivityLogCalloutWhiteboardCreatedFragmentDoc = gql`
    fragment ActivityLogCalloutWhiteboardCreated on ActivityLogEntryCalloutWhiteboardCreated {
  callout {
    ...ActivityCalloutContext
  }
  whiteboard {
    id
    profile {
      ...ActivitySubjectProfile
    }
  }
}
    `;
export const ActivityLogCalloutWhiteboardContentModifiedFragmentDoc = gql`
    fragment ActivityLogCalloutWhiteboardContentModified on ActivityLogEntryCalloutWhiteboardContentModified {
  callout {
    ...ActivityCalloutContext
  }
  whiteboard {
    id
    profile {
      ...ActivitySubjectProfile
    }
  }
}
    `;
export const ActivityLogCalloutMemoCreatedFragmentDoc = gql`
    fragment ActivityLogCalloutMemoCreated on ActivityLogEntryCalloutMemoCreated {
  callout {
    ...ActivityCalloutContext
  }
  memo {
    id
    profile {
      ...ActivitySubjectProfile
    }
  }
}
    `;
export const ActivityLogSubspaceCreatedFragmentDoc = gql`
    fragment ActivityLogSubspaceCreated on ActivityLogEntrySubspaceCreated {
  subspace {
    id
    about {
      id
      profile {
        ...ActivitySubjectProfile
      }
    }
  }
}
    `;
export const ActivityLogCalloutDiscussionCommentFragmentDoc = gql`
    fragment ActivityLogCalloutDiscussionComment on ActivityLogEntryCalloutDiscussionComment {
  description
  callout {
    ...ActivityCalloutContext
  }
}
    `;
export const ActivityLogCalendarEventCreatedFragmentDoc = gql`
    fragment ActivityLogCalendarEventCreated on ActivityLogEntryCalendarEventCreated {
  calendarEvent {
    id
    profile {
      ...ActivitySubjectProfile
    }
  }
}
    `;
export const ActivityLogUpdateSentFragmentDoc = gql`
    fragment ActivityLogUpdateSent on ActivityLogEntryUpdateSent {
  message
}
    `;
export const CalloutFormResponseDetailsFragmentDoc = gql`
    fragment CalloutFormResponseDetails on CalloutFormResponse {
  id
  createdDate
  createdBy {
    id
    profile {
      id
      displayName
      url
      avatar: visual(type: AVATAR) {
        id
        uri
      }
    }
  }
  answers {
    questionID
    prompt
    type
    text
    selectedOptions {
      id
      label
    }
  }
}
    `;
export const DashboardTopCalloutFragmentDoc = gql`
    fragment DashboardTopCallout on Callout {
  id
  framing {
    id
    profile {
      id
      url
      displayName
      description
    }
  }
  settings {
    visibility
  }
  activity
}
    `;
export const DashboardTopCalloutsFragmentDoc = gql`
    fragment DashboardTopCallouts on Collaboration {
  calloutsSet {
    id
    callouts(sortByActivity: true) {
      ...DashboardTopCallout
    }
  }
}
    `;
export const PollSettingsFieldsFragmentDoc = gql`
    fragment PollSettingsFields on PollSettings {
  allowContributorsAddOptions
  minResponses
  maxResponses
  resultsVisibility
  resultsDetail
}
    `;
export const PollOptionFieldsFragmentDoc = gql`
    fragment PollOptionFields on PollOption {
  id
  createdDate
  updatedDate
  text
  sortOrder
  voteCount
  votePercentage
  voters {
    id
    profile {
      id
      displayName
      visual(type: AVATAR) {
        id
        uri
      }
    }
  }
}
    `;
export const PollVoteFieldsFragmentDoc = gql`
    fragment PollVoteFields on PollVote {
  id
  createdDate
  updatedDate
  createdBy
  selectedOptions {
    id
  }
}
    `;
export const PollDetailsFragmentDoc = gql`
    fragment PollDetails on Poll {
  id
  createdDate
  updatedDate
  title
  status
  settings {
    ...PollSettingsFields
  }
  totalVotes
  canSeeDetailedResults
  options {
    ...PollOptionFields
  }
  myVote {
    ...PollVoteFields
  }
}
    `;
export const LinkDetailsWithAuthorizationFragmentDoc = gql`
    fragment LinkDetailsWithAuthorization on Link {
  id
  uri
  profile {
    id
    displayName
    description
  }
  authorization {
    id
    myPrivileges
  }
}
    `;
export const FullLocationFragmentDoc = gql`
    fragment fullLocation on Location {
  id
  country
  city
  addressLine1
  addressLine2
  stateOrProvince
  postalCode
}
    `;
export const BasicOrganizationDetailsFragmentDoc = gql`
    fragment BasicOrganizationDetails on Organization {
  id
  profile {
    id
    url
    displayName
    visual(type: AVATAR) {
      ...VisualModel
    }
  }
}
    `;
export const VisualModelFullFragmentDoc = gql`
    fragment VisualModelFull on Visual {
  id
  uri
  name
  allowedTypes
  aspectRatio
  maxHeight
  maxWidth
  minHeight
  minWidth
  alternativeText
}
    `;
export const UserDetailsFragmentDoc = gql`
    fragment UserDetails on User {
  id
  firstName
  lastName
  email
  phone
  profile {
    id
    displayName
    tagline
    location {
      id
      country
      city
    }
    description
    avatar: visual(type: AVATAR) {
      ...VisualModelFull
    }
    references {
      id
      name
      uri
      description
    }
    tagsets {
      ...TagsetDetails
    }
    url
  }
  settings {
    id
    homeSpace {
      spaceID
      autoRedirect
    }
    dashboard {
      activityView
    }
    notification {
      sound {
        chatMessage
        inAppNotification
      }
    }
  }
}
    `;
export const UserDetailsLightFragmentDoc = gql`
    fragment UserDetailsLight on User {
  id
  firstName
  lastName
  email
  profile {
    id
    displayName
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    url
  }
  settings {
    id
    homeSpace {
      spaceID
      autoRedirect
    }
    dashboard {
      activityView
    }
    notification {
      sound {
        chatMessage
        inAppNotification
      }
    }
  }
}
    `;
export const UserSettingsFragmentFragmentDoc = gql`
    fragment userSettingsFragment on UserSettings {
  id
  communication {
    allowOtherUsersToSendMessages
    allowOtherUsersToContactViaEmail
  }
  privacy {
    contributionRolesPubliclyVisible
  }
  homeSpace {
    spaceID
    autoRedirect
  }
  dashboard {
    activityView
  }
  notification {
    platform {
      admin {
        userProfileRemoved {
          email
          inApp
          push
        }
        userProfileCreated {
          email
          inApp
          push
        }
        spaceCreated {
          email
          inApp
          push
        }
        userGlobalRoleChanged {
          email
          inApp
          push
        }
        userEmailChanged {
          email
          inApp
          push
        }
      }
      forumDiscussionComment {
        email
        inApp
        push
      }
      forumDiscussionCreated {
        email
        inApp
        push
      }
    }
    organization {
      adminMentioned {
        email
        inApp
        push
      }
      adminMessageReceived {
        email
        inApp
        push
      }
      adminSpaceCommunityInvitation {
        email
        inApp
        push
      }
      adminAssociateInvitationResponse {
        email
        inApp
        push
      }
      adminAssociateApplicationReceived {
        email
        inApp
        push
      }
      adminAssociateJoined {
        email
        inApp
        push
      }
    }
    space {
      admin {
        communityApplicationReceived {
          email
          inApp
          push
        }
        collaborationCalloutContributionCreated {
          email
          inApp
          push
        }
        collaborationCalloutFormResponseReceived {
          email
          inApp
          push
        }
        communityNewMember {
          email
          inApp
          push
        }
        communityInvitationResponse {
          email
          inApp
          push
        }
        communicationMessageReceived {
          email
          inApp
          push
        }
        userEmailChanged {
          email
          inApp
          push
        }
      }
      collaborationCalloutContributionCreated {
        email
        inApp
        push
      }
      communicationUpdates {
        email
        inApp
        push
      }
      collaborationCalloutPublished {
        email
        inApp
        push
      }
      collaborationCalloutReaction {
        email
        inApp
        push
      }
      collaborationCalloutComment {
        email
        inApp
        push
      }
      collaborationCalloutPostContributionComment {
        email
        inApp
        push
      }
      communityCalendarEvents {
        email
        inApp
        push
      }
      collaborationPollVoteCastOnOwnPoll {
        email
        inApp
        push
      }
      collaborationPollVoteCastOnPollIVotedOn {
        email
        inApp
        push
      }
      collaborationPollModifiedOnPollIVotedOn {
        email
        inApp
        push
      }
      collaborationPollVoteAffectedByOptionChange {
        email
        inApp
        push
      }
    }
    user {
      membership {
        spaceCommunityInvitationReceived {
          email
          inApp
          push
        }
        spaceCommunityJoined {
          email
          inApp
          push
        }
        organizationAssociateInvitationReceived {
          email
          inApp
          push
        }
        organizationAssociateApplicationDecided {
          email
          inApp
          push
        }
      }
      mentioned {
        email
        inApp
        push
      }
      commentReply {
        email
        inApp
        push
      }
      messageReceived {
        email
        inApp
        push
      }
      conversationMessageDirect {
        email
        inApp
        push
      }
      conversationMessageGroup {
        email
        inApp
        push
      }
    }
    virtualContributor {
      adminSpaceCommunityInvitation {
        email
        inApp
        push
      }
    }
    sound {
      chatMessage
      inAppNotification
    }
  }
}
    `;
export const SpaceAboutMinimalUrlFragmentDoc = gql`
    fragment SpaceAboutMinimalUrl on SpaceAbout {
  id
  profile {
    id
    displayName
    tagline
    url
  }
}
    `;
export const InvitationDataFragmentDoc = gql`
    fragment InvitationData on CommunityInvitationResult {
  id
  spacePendingMembershipInfo {
    id
    level
    about {
      ...SpaceAboutMinimalUrl
    }
  }
  invitation {
    id
    welcomeMessage
    suggestedLanguage
    extraRoles
    invitedToParent
    nextEvents
    createdBy {
      id
      profile {
        id
        displayName
      }
    }
    state
    createdDate
    actor {
      id
      type
      profile {
        id
        displayName
        url
      }
    }
    spacesToJoinOnAccept {
      id
      displayName
      url
    }
  }
}
    `;
export const VirtualContributorWithModelCardFragmentDoc = gql`
    fragment VirtualContributorWithModelCard on VirtualContributor {
  bodyOfKnowledgeID
  bodyOfKnowledgeType
  bodyOfKnowledgeDescription
  aiPersona {
    id
    engine
  }
  modelCard {
    spaceUsage {
      modelCardEntry
      flags {
        name
        enabled
      }
    }
    aiEngine {
      isExternal
      hostingLocation
      isUsingOpenWeightsModel
      isInteractionDataUsedForTraining
      canAccessWebWhenAnswering
      areAnswersRestrictedToBodyOfKnowledge
      additionalTechnicalDetails
    }
    monitoring {
      isUsageMonitoredByAlkemio
    }
  }
}
    `;
export const InnovationHubSpaceFragmentDoc = gql`
    fragment InnovationHubSpace on Space {
  id
  visibility
  about {
    ...SpaceAboutMinimalUrl
    provider {
      id
      profile {
        id
        displayName
      }
    }
  }
}
    `;
export const InnovationPackProviderProfileWithAvatarFragmentDoc = gql`
    fragment InnovationPackProviderProfileWithAvatar on Actor {
  id
  profile {
    id
    displayName
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    url
  }
}
    `;
export const AccountResourceProfileFragmentDoc = gql`
    fragment AccountResourceProfile on Profile {
  id
  displayName
  tagline
  url
  avatar: visual(type: AVATAR) {
    ...VisualModel
  }
}
    `;
export const InnovationHubHomeInnovationHubFragmentDoc = gql`
    fragment InnovationHubHomeInnovationHub on InnovationHub {
  id
  nameID
  subdomain
  type
  spaceVisibilityFilter
  profile {
    id
    displayName
    tagline
    description
    banner: visual(type: BANNER_WIDE) {
      id
      uri
      alternativeText
    }
  }
  spaceListFilter {
    id
  }
  innovationPackListFilter {
    id
    profile {
      id
      displayName
      description
      tagset {
        ...TagsetDetails
      }
      url
    }
    templatesSet {
      id
      calloutTemplatesCount
      spaceTemplatesCount
      communityGuidelinesTemplatesCount
      postTemplatesCount
      whiteboardTemplatesCount
    }
    provider {
      ...InnovationPackProviderProfileWithAvatar
    }
  }
  virtualContributorListFilter {
    id
    profile {
      ...AccountResourceProfile
    }
  }
  authorization {
    myPrivileges
  }
}
    `;
export const PageInfoFragmentDoc = gql`
    fragment PageInfo on PageInfo {
  startCursor
  endCursor
  hasNextPage
}
    `;
export const ReferenceDetailsFragmentDoc = gql`
    fragment ReferenceDetails on Reference {
  id
  name
  uri
  description
}
    `;
export const ClassificationEntryFullFragmentDoc = gql`
    fragment ClassificationEntryFull on ClassificationEntry {
  id
  displayLabel
  cardinality
  display
  sortOrder
  values {
    id
    label
  }
  selectedValueIDs
}
    `;
export const SpaceAboutDetailsFragmentDoc = gql`
    fragment SpaceAboutDetails on SpaceAbout {
  id
  who
  why
  authorization {
    id
    myPrivileges
  }
  membership {
    roleSetID
    communityID
    myMembershipStatus
    leadOrganizations {
      id
      profile {
        id
        url
        displayName
        avatar: visual(type: AVATAR) {
          ...VisualModel
        }
        tagline
        location {
          id
          city
          country
        }
        keywords: tagset(tagsetName: KEYWORDS) {
          id
          tags
        }
      }
    }
    leadUsers {
      id
      profile {
        id
        url
        displayName
        avatar: visual(type: AVATAR) {
          ...VisualModel
        }
        tagline
        location {
          id
          city
          country
        }
        keywords: tagset(tagsetName: KEYWORDS) {
          id
          tags
        }
      }
    }
  }
  isContentPublic
  provider {
    id
    profile {
      id
      url
      displayName
      avatar: visual(type: AVATAR) {
        ...VisualModel
      }
      location {
        id
        city
        country
      }
      type
    }
  }
  profile {
    id
    url
    displayName
    tagline
    description
    tagset {
      ...TagsetDetails
    }
    avatar: visual(type: AVATAR) {
      ...VisualModelFull
    }
    cardBanner: visual(type: CARD) {
      ...VisualModelFull
    }
    banner: visual(type: BANNER) {
      ...VisualModelFull
    }
    references {
      ...ReferenceDetails
    }
    location {
      id
      city
      country
    }
  }
  guidelines {
    id
  }
  metrics {
    id
    name
    value
  }
  classifications {
    ...ClassificationEntryFull
  }
}
    `;
export const SubspaceVisualsFragmentDoc = gql`
    fragment SubspaceVisuals on Profile {
  avatar: visual(type: AVATAR) {
    ...VisualModel
  }
  cardBanner: visual(type: CARD) {
    ...VisualModel
  }
  banner: visual(type: BANNER) {
    ...VisualModel
    aspectRatio
  }
}
    `;
export const SpaceAboutLightFragmentDoc = gql`
    fragment SpaceAboutLight on SpaceAbout {
  id
  profile {
    id
    displayName
    url
    tagline
    description
    tagset {
      id
      tags
    }
    ...SubspaceVisuals
  }
  isContentPublic
  membership {
    myMembershipStatus
    myPrivileges
    communityID
    roleSetID
  }
  guidelines {
    id
  }
}
    `;
export const SpaceAboutCardBannerFragmentDoc = gql`
    fragment SpaceAboutCardBanner on SpaceAbout {
  id
  profile {
    id
    displayName
    url
    tagline
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    cardBanner: visual(type: CARD) {
      ...VisualModel
    }
    tagset {
      ...TagsetDetails
    }
  }
}
    `;
export const SpaceCardFragmentDoc = gql`
    fragment SpaceCard on Space {
  id
  level
  visibility
  about {
    ...SpaceAboutCardBanner
    membership {
      myPrivileges
      leadUsers {
        id
        profile {
          id
          url
          displayName
          avatar: visual(type: AVATAR) {
            ...VisualModel
          }
        }
      }
      leadOrganizations {
        id
        profile {
          id
          url
          displayName
          avatar: visual(type: AVATAR) {
            ...VisualModel
          }
        }
      }
    }
    isContentPublic
  }
}
    `;
export const DashboardTimelineAuthorizationFragmentDoc = gql`
    fragment DashboardTimelineAuthorization on Collaboration {
  timeline {
    id
    authorization {
      id
      myPrivileges
    }
  }
}
    `;
export const EventProfileFragmentDoc = gql`
    fragment EventProfile on Profile {
  id
  url
  displayName
  description
  tagset {
    ...TagsetDetails
  }
  references {
    id
    name
    uri
    description
  }
  location {
    id
    city
  }
}
    `;
export const SpaceAboutMinimalFragmentDoc = gql`
    fragment SpaceAboutMinimal on SpaceAbout {
  id
  profile {
    id
    displayName
    tagline
  }
}
    `;
export const CalendarEventInfoFragmentDoc = gql`
    fragment CalendarEventInfo on CalendarEvent {
  id
  type
  startDate
  durationDays
  durationMinutes
  wholeDay
  multipleDays
  visibleOnParentCalendar
  profile {
    ...EventProfile
  }
  subspace @include(if: $includeSubspace) {
    id
    about {
      ...SpaceAboutMinimal
    }
  }
}
    `;
export const ReactionDetailsFragmentDoc = gql`
    fragment ReactionDetails on Reaction {
  id
  emoji
  timestamp
  sender {
    id
    profile {
      id
      displayName
    }
  }
}
    `;
export const ContributorDetailsFragmentDoc = gql`
    fragment ContributorDetails on Actor {
  id
  type
  profile {
    id
    displayName
    url
    tagline
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
    description
    tagsets {
      ...TagsetDetails
    }
    location {
      id
      country
      city
    }
  }
}
    `;
export const MessageAttachmentDetailsFragmentDoc = gql`
    fragment MessageAttachmentDetails on MessageAttachment {
  externalReference
  displayName
  mimeType
  size
  width
  height
}
    `;
export const MessageDetailsFragmentDoc = gql`
    fragment MessageDetails on Message {
  id
  message
  timestamp
  reactions {
    ...ReactionDetails
  }
  threadID
  sender {
    ...ContributorDetails
  }
  attachments {
    ...MessageAttachmentDetails
  }
}
    `;
export const VcInteractionsDetailsFragmentDoc = gql`
    fragment VcInteractionsDetails on VcInteraction {
  threadID
  virtualContributorID
}
    `;
export const CommentsWithMessagesFragmentDoc = gql`
    fragment CommentsWithMessages on Room {
  id
  attachmentBucketId
  messagesCount
  authorization {
    id
    myPrivileges
  }
  messages {
    ...MessageDetails
  }
  vcInteractions {
    ...VcInteractionsDetails
  }
}
    `;
export const CalendarEventDetailsFragmentDoc = gql`
    fragment CalendarEventDetails on CalendarEvent {
  ...CalendarEventInfo
  authorization {
    id
    myPrivileges
  }
  createdBy {
    id
    profile {
      id
      url
      displayName
      visual(type: AVATAR) {
        id
        uri
      }
      tagsets {
        ...TagsetDetails
      }
    }
  }
  createdDate
  comments {
    ...CommentsWithMessages
  }
}
    `;
export const TaskBoardCalloutFragmentDoc = gql`
    fragment TaskBoardCallout on Callout {
  id
  authorization {
    id
    myPrivileges
  }
  settings {
    contribution {
      allowedTypes
    }
  }
  classification {
    id
    tagsets {
      id
      name
      allowedValues
    }
  }
  contributionDefaults {
    id
    defaultDisplayName
    postDescription
  }
  taskColumnCounts {
    column
    count
  }
}
    `;
export const TaskBoardContributionFragmentDoc = gql`
    fragment TaskBoardContribution on CalloutContribution {
  id
  sortOrder
  classification {
    id
    tagsets {
      id
      name
      tags
    }
  }
  post {
    id
    createdBy {
      id
      profile {
        id
        displayName
        avatar: visual(type: AVATAR) {
          id
          uri
        }
      }
    }
    profile {
      id
      displayName
      description
      tagset {
        id
        tags
      }
    }
    comments {
      id
      messagesCount
    }
  }
}
    `;
export const DeleteUserDocument = gql`
    mutation deleteUser($input: DeleteUserInput!) {
  deleteUser(deleteData: $input) {
    id
  }
}
    `;
export type DeleteUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteUserMutation,
  SchemaTypes.DeleteUserMutationVariables
>;

/**
 * __useDeleteUserMutation__
 *
 * To run a mutation, you first call `useDeleteUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteUserMutation, { data, loading, error }] = useDeleteUserMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useDeleteUserMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.DeleteUserMutation, SchemaTypes.DeleteUserMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.DeleteUserMutation, SchemaTypes.DeleteUserMutationVariables>(
    DeleteUserDocument,
    options
  );
}
export type DeleteUserMutationHookResult = ReturnType<typeof useDeleteUserMutation>;
export type DeleteUserMutationResult = Apollo.MutationResult<SchemaTypes.DeleteUserMutation>;
export type DeleteUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteUserMutation,
  SchemaTypes.DeleteUserMutationVariables
>;
export const PlatformAssistantAccessDocument = gql`
    query PlatformAssistantAccess {
  platform {
    id
    virtualAssistantAccess
  }
}
    `;

/**
 * __usePlatformAssistantAccessQuery__
 *
 * To run a query within a React component, call `usePlatformAssistantAccessQuery` and pass it any options that fit your needs.
 * When your component renders, `usePlatformAssistantAccessQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePlatformAssistantAccessQuery({
 *   variables: {
 *   },
 * });
 */
export function usePlatformAssistantAccessQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.PlatformAssistantAccessQuery,
    SchemaTypes.PlatformAssistantAccessQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PlatformAssistantAccessQuery, SchemaTypes.PlatformAssistantAccessQueryVariables>(
    PlatformAssistantAccessDocument,
    options
  );
}
export function usePlatformAssistantAccessLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PlatformAssistantAccessQuery,
    SchemaTypes.PlatformAssistantAccessQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.PlatformAssistantAccessQuery,
    SchemaTypes.PlatformAssistantAccessQueryVariables
  >(PlatformAssistantAccessDocument, options);
}
// @ts-expect-error
export function usePlatformAssistantAccessSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.PlatformAssistantAccessQuery,
    SchemaTypes.PlatformAssistantAccessQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformAssistantAccessQuery,
  SchemaTypes.PlatformAssistantAccessQueryVariables
>;
export function usePlatformAssistantAccessSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformAssistantAccessQuery,
        SchemaTypes.PlatformAssistantAccessQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformAssistantAccessQuery | undefined,
  SchemaTypes.PlatformAssistantAccessQueryVariables
>;
export function usePlatformAssistantAccessSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformAssistantAccessQuery,
        SchemaTypes.PlatformAssistantAccessQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.PlatformAssistantAccessQuery,
    SchemaTypes.PlatformAssistantAccessQueryVariables
  >(PlatformAssistantAccessDocument, options);
}
export type PlatformAssistantAccessQueryHookResult = ReturnType<typeof usePlatformAssistantAccessQuery>;
export type PlatformAssistantAccessLazyQueryHookResult = ReturnType<typeof usePlatformAssistantAccessLazyQuery>;
export type PlatformAssistantAccessSuspenseQueryHookResult = ReturnType<typeof usePlatformAssistantAccessSuspenseQuery>;
export type PlatformAssistantAccessQueryResult = Apollo.QueryResult<
  SchemaTypes.PlatformAssistantAccessQuery,
  SchemaTypes.PlatformAssistantAccessQueryVariables
>;
export function refetchPlatformAssistantAccessQuery(variables?: SchemaTypes.PlatformAssistantAccessQueryVariables) {
  return { query: PlatformAssistantAccessDocument, variables: variables };
}
export const NotificationsUnreadCountDocument = gql`
    subscription NotificationsUnreadCount {
  notificationsUnreadCount
}
    `;

/**
 * __useNotificationsUnreadCountSubscription__
 *
 * To run a query within a React component, call `useNotificationsUnreadCountSubscription` and pass it any options that fit your needs.
 * When your component renders, `useNotificationsUnreadCountSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNotificationsUnreadCountSubscription({
 *   variables: {
 *   },
 * });
 */
export function useNotificationsUnreadCountSubscription(
  baseOptions?: Apollo.SubscriptionHookOptions<
    SchemaTypes.NotificationsUnreadCountSubscription,
    SchemaTypes.NotificationsUnreadCountSubscriptionVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.NotificationsUnreadCountSubscription,
    SchemaTypes.NotificationsUnreadCountSubscriptionVariables
  >(NotificationsUnreadCountDocument, options);
}
export type NotificationsUnreadCountSubscriptionHookResult = ReturnType<typeof useNotificationsUnreadCountSubscription>;
export type NotificationsUnreadCountSubscriptionResult =
  Apollo.SubscriptionResult<SchemaTypes.NotificationsUnreadCountSubscription>;
export const DeleteVirtualContributorOnAccountDocument = gql`
    mutation DeleteVirtualContributorOnAccount($virtualContributorData: DeleteVirtualContributorInput!) {
  deleteVirtualContributor(deleteData: $virtualContributorData) {
    id
  }
}
    `;
export type DeleteVirtualContributorOnAccountMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteVirtualContributorOnAccountMutation,
  SchemaTypes.DeleteVirtualContributorOnAccountMutationVariables
>;

/**
 * __useDeleteVirtualContributorOnAccountMutation__
 *
 * To run a mutation, you first call `useDeleteVirtualContributorOnAccountMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteVirtualContributorOnAccountMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteVirtualContributorOnAccountMutation, { data, loading, error }] = useDeleteVirtualContributorOnAccountMutation({
 *   variables: {
 *      virtualContributorData: // value for 'virtualContributorData'
 *   },
 * });
 */
export function useDeleteVirtualContributorOnAccountMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.DeleteVirtualContributorOnAccountMutation,
    SchemaTypes.DeleteVirtualContributorOnAccountMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.DeleteVirtualContributorOnAccountMutation,
    SchemaTypes.DeleteVirtualContributorOnAccountMutationVariables
  >(DeleteVirtualContributorOnAccountDocument, options);
}
export type DeleteVirtualContributorOnAccountMutationHookResult = ReturnType<
  typeof useDeleteVirtualContributorOnAccountMutation
>;
export type DeleteVirtualContributorOnAccountMutationResult =
  Apollo.MutationResult<SchemaTypes.DeleteVirtualContributorOnAccountMutation>;
export type DeleteVirtualContributorOnAccountMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteVirtualContributorOnAccountMutation,
  SchemaTypes.DeleteVirtualContributorOnAccountMutationVariables
>;

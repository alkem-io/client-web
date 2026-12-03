import * as Apollo from '@apollo/client';

import { gql } from '@apollo/client';
import type * as SchemaTypes from './graphql-schema';

const defaultOptions = {} as const;
export const TagsetDetailsFragmentDoc = gql`
    fragment TagsetDetails on Tagset {
  id
  name
  tags
  allowedValues
  type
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
export const VisualModelFragmentDoc = gql`
    fragment VisualModel on Visual {
  id
  uri
  name
  alternativeText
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
    ${VisualModelFragmentDoc}`;
export const OrgPendingInvitationDataFragmentDoc = gql`
    fragment OrgPendingInvitationData on OrganizationInvitationResult {
  id
  invitation {
    id
    extraRoles
    welcomeMessage
    createdDate
    createdBy {
      id
      profile {
        id
        displayName
      }
    }
    nextEvents
  }
  organization {
    id
    profile {
      id
      displayName
      url
      avatar: visual(type: AVATAR) {
        ...VisualModel
      }
    }
  }
}
    ${VisualModelFragmentDoc}`;
export const OrgPendingApplicationDataFragmentDoc = gql`
    fragment OrgPendingApplicationData on OrganizationApplicationResult {
  id
  application {
    id
    state
    createdDate
    nextEvents
  }
  organization {
    id
    profile {
      id
      displayName
      url
      avatar: visual(type: AVATAR) {
        ...VisualModel
      }
    }
  }
}
    ${VisualModelFragmentDoc}`;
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
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}`;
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
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}`;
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
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}`;
export const AccountItemProfileFragmentDoc = gql`
    fragment AccountItemProfile on Profile {
  id
  displayName
  description
  avatar: visual(type: AVATAR) {
    ...VisualModel
  }
  url
}
    ${VisualModelFragmentDoc}`;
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
    ${ActivityCalloutContextFragmentDoc}`;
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
    ${ActivityCalloutContextFragmentDoc}`;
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
    ${ActivityCalloutContextFragmentDoc}`;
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
    ${ActivitySubjectProfileFragmentDoc}`;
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
    ${ActivityCalloutContextFragmentDoc}
${ActivitySubjectProfileFragmentDoc}`;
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
    ${ActivityCalloutContextFragmentDoc}
${ActivitySubjectProfileFragmentDoc}`;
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
    ${ActivityCalloutContextFragmentDoc}
${ActivitySubjectProfileFragmentDoc}`;
export const ActivityLogCalloutDiscussionCommentFragmentDoc = gql`
    fragment ActivityLogCalloutDiscussionComment on ActivityLogEntryCalloutDiscussionComment {
  description
  callout {
    ...ActivityCalloutContext
  }
}
    ${ActivityCalloutContextFragmentDoc}`;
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
    ${ActivitySubjectProfileFragmentDoc}`;
export const ActivityLogUpdateSentFragmentDoc = gql`
    fragment ActivityLogUpdateSent on ActivityLogEntryUpdateSent {
  message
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
    ${ActivitySubjectProfileFragmentDoc}`;
export const ActivityLogOnCollaborationFragmentDoc = gql`
    fragment ActivityLogOnCollaboration on ActivityLogEntry {
  id
  createdDate
  type
  ... on ActivityLogEntryMemberJoined {
    ...ActivityLogMemberJoined
  }
  ... on ActivityLogEntryCalloutPublished {
    ...ActivityLogCalloutPublished
  }
  ... on ActivityLogEntryCalloutPostCreated {
    ...ActivityLogCalloutPostCreated
  }
  ... on ActivityLogEntryCalloutLinkCreated {
    ...ActivityLogCalloutLinkCreated
  }
  ... on ActivityLogEntryCalloutPostComment {
    ...ActivityLogCalloutPostComment
  }
  ... on ActivityLogEntryCalloutWhiteboardCreated {
    ...ActivityLogCalloutWhiteboardCreated
  }
  ... on ActivityLogEntryCalloutWhiteboardContentModified {
    ...ActivityLogCalloutWhiteboardContentModified
  }
  ... on ActivityLogEntryCalloutMemoCreated {
    ...ActivityLogCalloutMemoCreated
  }
  ... on ActivityLogEntryCalloutDiscussionComment {
    ...ActivityLogCalloutDiscussionComment
  }
  ... on ActivityLogEntrySubspaceCreated {
    ...ActivityLogSubspaceCreated
  }
  ... on ActivityLogEntryUpdateSent {
    ...ActivityLogUpdateSent
  }
  ... on ActivityLogEntryCalendarEventCreated {
    ...ActivityLogCalendarEventCreated
  }
}
    ${ActivityLogMemberJoinedFragmentDoc}
${ActivityLogCalloutPublishedFragmentDoc}
${ActivityLogCalloutPostCreatedFragmentDoc}
${ActivityLogCalloutLinkCreatedFragmentDoc}
${ActivityLogCalloutPostCommentFragmentDoc}
${ActivityLogCalloutWhiteboardCreatedFragmentDoc}
${ActivityLogCalloutWhiteboardContentModifiedFragmentDoc}
${ActivityLogCalloutMemoCreatedFragmentDoc}
${ActivityLogCalloutDiscussionCommentFragmentDoc}
${ActivityLogSubspaceCreatedFragmentDoc}
${ActivityLogUpdateSentFragmentDoc}
${ActivityLogCalendarEventCreatedFragmentDoc}`;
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
export const ContributionAuthorFragmentDoc = gql`
    fragment ContributionAuthor on User {
  id
  profile {
    id
    displayName
    url
    avatar: visual(type: AVATAR) {
      ...VisualModel
    }
  }
}
    ${VisualModelFragmentDoc}`;
export const CalloutContributionsWhiteboardCardFragmentDoc = gql`
    fragment CalloutContributionsWhiteboardCard on Whiteboard {
  id
  profile {
    id
    url
    displayName
    visual(type: CARD) {
      ...VisualModel
    }
  }
  authorization {
    id
    myPrivileges
  }
  createdDate
  createdBy {
    ...ContributionAuthor
  }
}
    ${VisualModelFragmentDoc}
${ContributionAuthorFragmentDoc}`;
export const CalloutContributionsMemoCardFragmentDoc = gql`
    fragment CalloutContributionsMemoCard on Memo {
  id
  signatures {
    id
    document {
      id
    }
  }
  profile {
    id
    url
    displayName
  }
  markdown
  createdDate
  createdBy {
    ...ContributionAuthor
  }
}
    ${ContributionAuthorFragmentDoc}`;
export const CalloutContributionsPostCardFragmentDoc = gql`
    fragment CalloutContributionsPostCard on Post {
  id
  profile {
    id
    url
    displayName
    tagset {
      ...TagsetDetails
    }
    description
  }
  createdDate
  createdBy {
    ...ContributionAuthor
  }
  authorization {
    id
    myPrivileges
  }
  comments {
    id
    messagesCount
  }
}
    ${TagsetDetailsFragmentDoc}
${ContributionAuthorFragmentDoc}`;
export const CalloutContributionsCollaboraDocumentCardFragmentDoc = gql`
    fragment CalloutContributionsCollaboraDocumentCard on CollaboraDocument {
  id
  documentType
  previewUrl
  profile {
    id
    url
    displayName
  }
  authorization {
    id
    myPrivileges
  }
  createdDate
  createdBy {
    ...ContributionAuthor
  }
}
    ${ContributionAuthorFragmentDoc}`;
export const ReferenceDetailsFragmentDoc = gql`
    fragment ReferenceDetails on Reference {
  id
  name
  uri
  description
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
    ${PollSettingsFieldsFragmentDoc}
${PollOptionFieldsFragmentDoc}
${PollVoteFieldsFragmentDoc}`;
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
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}`;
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
    ${ReactionDetailsFragmentDoc}
${ContributorDetailsFragmentDoc}
${MessageAttachmentDetailsFragmentDoc}`;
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
    ${MessageDetailsFragmentDoc}
${VcInteractionsDetailsFragmentDoc}`;
export const CommunityGuidelinesDetailsFragmentDoc = gql`
    fragment CommunityGuidelinesDetails on CommunityGuidelines {
  id
  profile {
    id
    displayName
    description
    references {
      id
      name
      uri
      description
    }
  }
  authorization {
    id
    myPrivileges
  }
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
    ${VisualModelFragmentDoc}`;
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
    ${VisualModelFragmentDoc}`;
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
    ${VisualModelFullFragmentDoc}
${TagsetDetailsFragmentDoc}`;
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
    ${VisualModelFragmentDoc}`;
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
    ${SpaceAboutMinimalUrlFragmentDoc}`;
export const InnovationHubProfileFragmentDoc = gql`
    fragment InnovationHubProfile on Profile {
  id
  displayName
  description
  tagline
  tagset {
    ...TagsetDetails
  }
  visual(type: BANNER_WIDE) {
    ...VisualModelFull
  }
  url
}
    ${TagsetDetailsFragmentDoc}
${VisualModelFullFragmentDoc}`;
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
    ${SpaceAboutMinimalUrlFragmentDoc}`;
export const InnovationHubSettingsFragmentDoc = gql`
    fragment InnovationHubSettings on InnovationHub {
  id
  nameID
  subdomain
  account {
    id
  }
  profile {
    ...InnovationHubProfile
  }
  spaceListFilter {
    ...InnovationHubSpace
  }
  innovationPackListFilter {
    id
    profile {
      id
      displayName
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
      id
      profile {
        id
        displayName
      }
    }
  }
  virtualContributorListFilter {
    id
    profile {
      id
      displayName
      url
    }
    provider {
      id
      profile {
        id
        displayName
      }
    }
  }
  spaceVisibilityFilter
}
    ${InnovationHubProfileFragmentDoc}
${InnovationHubSpaceFragmentDoc}`;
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
    ${TagsetDetailsFragmentDoc}
${InnovationPackProviderProfileWithAvatarFragmentDoc}
${AccountResourceProfileFragmentDoc}`;
export const ConfigurationFragmentDoc = gql`
    fragment Configuration on Config {
  language {
    eligible
    default
  }
  authentication {
    providers {
      name
      label
      icon
      enabled
      config {
        __typename
        ... on OryConfig {
          kratosPublicBaseURL
          issuer
        }
      }
    }
  }
  locations {
    environment
    domain
    landing
    about
    blog
    feedback
    forumreleases
    privacy
    security
    support
    terms
    impact
    foundation
    opensource
    inspiration
    innovationLibrary
    releases
    help
    community
    newuser
    tips
    aup
    documentation
  }
  featureFlags {
    enabled
    name
  }
  sentry {
    enabled
    endpoint
    submitPII
    environment
  }
  apm {
    rumEnabled
    endpoint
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
export const ProfileVisualsFragmentDoc = gql`
    fragment ProfileVisuals on Profile {
  id
  banner: visual(type: BANNER) {
    ...VisualModel
  }
  cardBanner: visual(type: CARD) {
    ...VisualModel
  }
  avatar: visual(type: AVATAR) {
    ...VisualModel
  }
}
    ${VisualModelFragmentDoc}`;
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
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}`;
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
    ${SpaceAboutCardBannerFragmentDoc}
${VisualModelFragmentDoc}`;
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
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}
${VisualModelFullFragmentDoc}
${ReferenceDetailsFragmentDoc}
${ClassificationEntryFullFragmentDoc}`;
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
    ${VisualModelFragmentDoc}`;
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
    ${SubspaceVisualsFragmentDoc}`;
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
    ${DashboardTopCalloutFragmentDoc}`;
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
export const SpacePageFragmentDoc = gql`
    fragment SpacePage on Space {
  id
  level
  nameID
  about {
    ...SpaceAboutDetails
    membership {
      communityID
      roleSetID
    }
    profile {
      location {
        ...fullLocation
      }
    }
    provider {
      ...ContributorDetails
    }
    metrics {
      id
      name
      value
    }
  }
  authorization {
    id
    myPrivileges
  }
  collaboration {
    id
    innovationFlow {
      id
      states {
        displayName
      }
      currentState {
        displayName
      }
    }
    ...DashboardTopCallouts
    ...DashboardTimelineAuthorization
  }
}
    ${SpaceAboutDetailsFragmentDoc}
${FullLocationFragmentDoc}
${ContributorDetailsFragmentDoc}
${DashboardTopCalloutsFragmentDoc}
${DashboardTimelineAuthorizationFragmentDoc}`;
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
export const ProfileStorageConfigFragmentDoc = gql`
    fragment ProfileStorageConfig on Profile {
  id
  storageBucket {
    id
    allowedMimeTypes
    maxFileSize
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
    ${TagsetDetailsFragmentDoc}`;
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
    ${EventProfileFragmentDoc}
${SpaceAboutMinimalFragmentDoc}`;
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
    ${CalendarEventInfoFragmentDoc}
${TagsetDetailsFragmentDoc}
${CommentsWithMessagesFragmentDoc}`;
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
export const UrlResolverResultFragmentDoc = gql`
    fragment UrlResolverResult on UrlResolverQueryResults {
  type
  space {
    id
    level
    levelZeroSpaceID
    collaboration {
      id
      calloutsSet {
        id
        calloutId
        contributionId
        postId
        whiteboardId
      }
    }
    calendar {
      id
      calendarEventId
    }
    templatesSet {
      id
      templateId
    }
    parentSpaces
  }
  organizationId
  userId
  virtualContributor {
    id
    calloutsSet {
      id
      calloutId
      contributionId
      postId
    }
  }
  discussionId
  innovationPack {
    id
    templatesSet {
      id
      templateId
    }
  }
  innovationHubId
}
    `;
export const UrlResolverResultClosestAncestorFragmentDoc = gql`
    fragment UrlResolverResultClosestAncestor on UrlResolverQueryClosestAncestor {
  type
  space {
    id
    level
    levelZeroSpaceID
  }
}
    `;
export const SearchResultPostProfileFragmentDoc = gql`
    fragment SearchResultPostProfile on Profile {
  id
  description
  tagset {
    ...TagsetDetails
  }
}
    ${TagsetDetailsFragmentDoc}`;
export const PostParentFragmentDoc = gql`
    fragment PostParent on SearchResultPost {
  space {
    id
    level
    visibility
    about {
      ...SpaceAboutLight
    }
  }
  callout {
    id
    framing {
      id
      profile {
        id
        url
        displayName
      }
    }
  }
}
    ${SpaceAboutLightFragmentDoc}`;
export const SearchResultPostFragmentDoc = gql`
    fragment SearchResultPost on SearchResultPost {
  post {
    id
    profile {
      id
      url
      displayName
      visual(type: CARD) {
        ...VisualModel
      }
      ...SearchResultPostProfile
    }
    createdBy {
      id
      profile {
        id
        displayName
      }
    }
    createdDate
    comments {
      id
      messagesCount
    }
  }
  ...PostParent
}
    ${VisualModelFragmentDoc}
${SearchResultPostProfileFragmentDoc}
${PostParentFragmentDoc}`;
export const SearchResultProfileFragmentDoc = gql`
    fragment SearchResultProfile on Profile {
  id
  description
  location {
    id
    country
    city
  }
  tagsets {
    ...TagsetDetails
  }
  visual(type: AVATAR) {
    ...VisualModel
  }
  url
}
    ${TagsetDetailsFragmentDoc}
${VisualModelFragmentDoc}`;
export const SearchResultUserFragmentDoc = gql`
    fragment SearchResultUser on SearchResultUser {
  user {
    id
    isContactable
    profile {
      displayName
      ...SearchResultProfile
    }
  }
}
    ${SearchResultProfileFragmentDoc}`;
export const CalloutParentFragmentDoc = gql`
    fragment CalloutParent on SearchResultCallout {
  space {
    id
    about {
      ...SpaceAboutLight
    }
    level
  }
}
    ${SpaceAboutLightFragmentDoc}`;
export const SearchResultCalloutFragmentDoc = gql`
    fragment SearchResultCallout on SearchResultCallout {
  id
  callout {
    id
    framing {
      id
      profile {
        id
        displayName
        description
        url
        tagset {
          ...TagsetDetails
        }
      }
    }
    contributions {
      id
      post {
        id
      }
      whiteboard {
        id
      }
      link {
        id
      }
    }
    comments {
      id
      messagesCount
    }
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
    publishedBy {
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
  }
  ...CalloutParent
}
    ${TagsetDetailsFragmentDoc}
${CalloutParentFragmentDoc}`;
export const SearchResultOrganizationFragmentDoc = gql`
    fragment SearchResultOrganization on SearchResultOrganization {
  organization {
    id
    profile {
      displayName
      ...SearchResultProfile
    }
  }
}
    ${SearchResultProfileFragmentDoc}`;
export const SearchResultSpaceFragmentDoc = gql`
    fragment SearchResultSpace on SearchResultSpace {
  parentSpace {
    id
    level
    about {
      ...SpaceAboutLight
    }
  }
  space {
    id
    level
    about {
      id
      profile {
        id
        url
        displayName
        tagset {
          ...TagsetDetails
        }
        tagline
        visuals {
          ...VisualModel
        }
      }
      isContentPublic
    }
    visibility
  }
}
    ${SpaceAboutLightFragmentDoc}
${TagsetDetailsFragmentDoc}
${VisualModelFragmentDoc}`;
export const MemoParentFragmentDoc = gql`
    fragment MemoParent on SearchResultMemo {
  space {
    id
    level
    visibility
    about {
      ...SpaceAboutLight
    }
  }
  callout {
    id
    framing {
      id
      profile {
        id
        url
        displayName
      }
    }
  }
}
    ${SpaceAboutLightFragmentDoc}`;
export const SearchResultMemoFragmentDoc = gql`
    fragment SearchResultMemo on SearchResultMemo {
  memo {
    id
    profile {
      id
      url
      displayName
      description
      visual(type: CARD) {
        ...VisualModel
      }
      tagset {
        ...TagsetDetails
      }
    }
    createdBy {
      id
      profile {
        id
        displayName
      }
    }
    createdDate
    markdown
  }
  ...MemoParent
}
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}
${MemoParentFragmentDoc}`;
export const WhiteboardParentFragmentDoc = gql`
    fragment WhiteboardParent on SearchResultWhiteboard {
  space {
    id
    level
    visibility
    about {
      ...SpaceAboutLight
    }
  }
  callout {
    id
    framing {
      id
      profile {
        id
        url
        displayName
      }
    }
  }
}
    ${SpaceAboutLightFragmentDoc}`;
export const SearchResultWhiteboardFragmentDoc = gql`
    fragment SearchResultWhiteboard on SearchResultWhiteboard {
  whiteboard {
    id
    profile {
      id
      url
      displayName
      description
      preview: visual(type: WHITEBOARD_PREVIEW) {
        ...VisualModel
      }
      tagset {
        ...TagsetDetails
      }
    }
    createdBy {
      id
      profile {
        id
        displayName
      }
    }
    createdDate
  }
  ...WhiteboardParent
}
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}
${WhiteboardParentFragmentDoc}`;
export const CollaboraDocumentParentFragmentDoc = gql`
    fragment CollaboraDocumentParent on SearchResultCollaboraDocument {
  space {
    id
    level
    visibility
    about {
      ...SpaceAboutLight
    }
  }
  callout {
    id
    framing {
      id
      profile {
        id
        url
        displayName
      }
    }
  }
}
    ${SpaceAboutLightFragmentDoc}`;
export const SearchResultCollaboraDocumentFragmentDoc = gql`
    fragment SearchResultCollaboraDocument on SearchResultCollaboraDocument {
  isContribution
  collaboraDocument {
    id
    profile {
      id
      url
      displayName
      description
      visual(type: CARD) {
        ...VisualModel
      }
      tagset {
        ...TagsetDetails
      }
    }
    createdBy {
      id
      profile {
        id
        displayName
      }
    }
    createdDate
  }
  ...CollaboraDocumentParent
}
    ${VisualModelFragmentDoc}
${TagsetDetailsFragmentDoc}
${CollaboraDocumentParentFragmentDoc}`;
export const DashboardSpaceMembershipFragmentDoc = gql`
    fragment DashboardSpaceMembership on Space {
  id
  level
  about {
    ...SpaceAboutCardBanner
    isContentPublic
    profile {
      spaceBanner: visual(type: BANNER) {
        ...VisualModel
      }
    }
    isContentPublic
    membership {
      myMembershipStatus
    }
  }
  authorization {
    id
    myPrivileges
  }
}
    ${SpaceAboutCardBannerFragmentDoc}
${VisualModelFragmentDoc}`;
export const InvitationStateEventDocument = gql`
    mutation InvitationStateEvent($eventName: String!, $invitationId: UUID!) {
  eventOnInvitation(
    eventData: {eventName: $eventName, invitationID: $invitationId}
  ) {
    id
    nextEvents
    state
    extraRolesWithheld
  }
}
    `;
export type InvitationStateEventMutationFn = Apollo.MutationFunction<
  SchemaTypes.InvitationStateEventMutation,
  SchemaTypes.InvitationStateEventMutationVariables
>;

/**
 * __useInvitationStateEventMutation__
 *
 * To run a mutation, you first call `useInvitationStateEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useInvitationStateEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [invitationStateEventMutation, { data, loading, error }] = useInvitationStateEventMutation({
 *   variables: {
 *      eventName: // value for 'eventName'
 *      invitationId: // value for 'invitationId'
 *   },
 * });
 */
export function useInvitationStateEventMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.InvitationStateEventMutation,
    SchemaTypes.InvitationStateEventMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.InvitationStateEventMutation,
    SchemaTypes.InvitationStateEventMutationVariables
  >(InvitationStateEventDocument, options);
}
export type InvitationStateEventMutationHookResult = ReturnType<typeof useInvitationStateEventMutation>;
export type InvitationStateEventMutationResult = Apollo.MutationResult<SchemaTypes.InvitationStateEventMutation>;
export type InvitationStateEventMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.InvitationStateEventMutation,
  SchemaTypes.InvitationStateEventMutationVariables
>;
export const UserPendingMembershipsDocument = gql`
    query UserPendingMemberships {
  me {
    user {
      ...UserDetails
    }
    communityApplications(states: ["new"]) {
      id
      spacePendingMembershipInfo {
        id
        level
        about {
          ...SpaceAboutMinimalUrl
          profile {
            avatar: visual(type: AVATAR) {
              ...VisualModel
            }
            cardBanner: visual(type: CARD) {
              ...VisualModel
            }
          }
        }
      }
      application {
        id
        state
        createdDate
      }
    }
    communityInvitations(states: ["invited"]) {
      ...InvitationData
    }
    organizationInvitations(states: ["invited"]) {
      ...OrgPendingInvitationData
    }
    organizationApplications(states: ["new"]) {
      ...OrgPendingApplicationData
    }
  }
}
    ${UserDetailsFragmentDoc}
${SpaceAboutMinimalUrlFragmentDoc}
${VisualModelFragmentDoc}
${InvitationDataFragmentDoc}
${OrgPendingInvitationDataFragmentDoc}
${OrgPendingApplicationDataFragmentDoc}`;

/**
 * __useUserPendingMembershipsQuery__
 *
 * To run a query within a React component, call `useUserPendingMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserPendingMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserPendingMembershipsQuery({
 *   variables: {
 *   },
 * });
 */
export function useUserPendingMembershipsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.UserPendingMembershipsQuery,
    SchemaTypes.UserPendingMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserPendingMembershipsQuery, SchemaTypes.UserPendingMembershipsQueryVariables>(
    UserPendingMembershipsDocument,
    options
  );
}
export function useUserPendingMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.UserPendingMembershipsQuery,
    SchemaTypes.UserPendingMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserPendingMembershipsQuery, SchemaTypes.UserPendingMembershipsQueryVariables>(
    UserPendingMembershipsDocument,
    options
  );
}
export function useUserPendingMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.UserPendingMembershipsQuery,
        SchemaTypes.UserPendingMembershipsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.UserPendingMembershipsQuery,
    SchemaTypes.UserPendingMembershipsQueryVariables
  >(UserPendingMembershipsDocument, options);
}
export type UserPendingMembershipsQueryHookResult = ReturnType<typeof useUserPendingMembershipsQuery>;
export type UserPendingMembershipsLazyQueryHookResult = ReturnType<typeof useUserPendingMembershipsLazyQuery>;
export type UserPendingMembershipsSuspenseQueryHookResult = ReturnType<typeof useUserPendingMembershipsSuspenseQuery>;
export type UserPendingMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.UserPendingMembershipsQuery,
  SchemaTypes.UserPendingMembershipsQueryVariables
>;
export function refetchUserPendingMembershipsQuery(variables?: SchemaTypes.UserPendingMembershipsQueryVariables) {
  return { query: UserPendingMembershipsDocument, variables: variables };
}
export const AvailableOrganizationsDocument = gql`
    query AvailableOrganizations($first: Int!, $after: UUID, $filter: OrganizationFilterInput) {
  organizationsPaginated(first: $first, after: $after, filter: $filter) {
    organization {
      ...BasicOrganizationDetails
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${BasicOrganizationDetailsFragmentDoc}`;

/**
 * __useAvailableOrganizationsQuery__
 *
 * To run a query within a React component, call `useAvailableOrganizationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAvailableOrganizationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAvailableOrganizationsQuery({
 *   variables: {
 *      first: // value for 'first'
 *      after: // value for 'after'
 *      filter: // value for 'filter'
 *   },
 * });
 */
export function useAvailableOrganizationsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AvailableOrganizationsQuery,
    SchemaTypes.AvailableOrganizationsQueryVariables
  > &
    ({ variables: SchemaTypes.AvailableOrganizationsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AvailableOrganizationsQuery, SchemaTypes.AvailableOrganizationsQueryVariables>(
    AvailableOrganizationsDocument,
    options
  );
}
export function useAvailableOrganizationsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AvailableOrganizationsQuery,
    SchemaTypes.AvailableOrganizationsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AvailableOrganizationsQuery, SchemaTypes.AvailableOrganizationsQueryVariables>(
    AvailableOrganizationsDocument,
    options
  );
}
export function useAvailableOrganizationsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AvailableOrganizationsQuery,
        SchemaTypes.AvailableOrganizationsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.AvailableOrganizationsQuery,
    SchemaTypes.AvailableOrganizationsQueryVariables
  >(AvailableOrganizationsDocument, options);
}
export type AvailableOrganizationsQueryHookResult = ReturnType<typeof useAvailableOrganizationsQuery>;
export type AvailableOrganizationsLazyQueryHookResult = ReturnType<typeof useAvailableOrganizationsLazyQuery>;
export type AvailableOrganizationsSuspenseQueryHookResult = ReturnType<typeof useAvailableOrganizationsSuspenseQuery>;
export type AvailableOrganizationsQueryResult = Apollo.QueryResult<
  SchemaTypes.AvailableOrganizationsQuery,
  SchemaTypes.AvailableOrganizationsQueryVariables
>;
export function refetchAvailableOrganizationsQuery(variables: SchemaTypes.AvailableOrganizationsQueryVariables) {
  return { query: AvailableOrganizationsDocument, variables: variables };
}
export const AssignPlatformRoleToUserDocument = gql`
    mutation AssignPlatformRoleToUser($role: RoleName!, $contributorId: UUID!) {
  assignPlatformRoleToUser(roleData: {role: $role, actorID: $contributorId}) {
    id
  }
}
    `;
export type AssignPlatformRoleToUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.AssignPlatformRoleToUserMutation,
  SchemaTypes.AssignPlatformRoleToUserMutationVariables
>;

/**
 * __useAssignPlatformRoleToUserMutation__
 *
 * To run a mutation, you first call `useAssignPlatformRoleToUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignPlatformRoleToUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignPlatformRoleToUserMutation, { data, loading, error }] = useAssignPlatformRoleToUserMutation({
 *   variables: {
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useAssignPlatformRoleToUserMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AssignPlatformRoleToUserMutation,
    SchemaTypes.AssignPlatformRoleToUserMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.AssignPlatformRoleToUserMutation,
    SchemaTypes.AssignPlatformRoleToUserMutationVariables
  >(AssignPlatformRoleToUserDocument, options);
}
export type AssignPlatformRoleToUserMutationHookResult = ReturnType<typeof useAssignPlatformRoleToUserMutation>;
export type AssignPlatformRoleToUserMutationResult =
  Apollo.MutationResult<SchemaTypes.AssignPlatformRoleToUserMutation>;
export type AssignPlatformRoleToUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AssignPlatformRoleToUserMutation,
  SchemaTypes.AssignPlatformRoleToUserMutationVariables
>;
export const AssignPlatformRoleToOrganizationDocument = gql`
    mutation AssignPlatformRoleToOrganization($role: RoleName!, $contributorId: UUID!) {
  assignPlatformRoleToOrganization(
    roleData: {role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type AssignPlatformRoleToOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.AssignPlatformRoleToOrganizationMutation,
  SchemaTypes.AssignPlatformRoleToOrganizationMutationVariables
>;

/**
 * __useAssignPlatformRoleToOrganizationMutation__
 *
 * To run a mutation, you first call `useAssignPlatformRoleToOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignPlatformRoleToOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignPlatformRoleToOrganizationMutation, { data, loading, error }] = useAssignPlatformRoleToOrganizationMutation({
 *   variables: {
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useAssignPlatformRoleToOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AssignPlatformRoleToOrganizationMutation,
    SchemaTypes.AssignPlatformRoleToOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.AssignPlatformRoleToOrganizationMutation,
    SchemaTypes.AssignPlatformRoleToOrganizationMutationVariables
  >(AssignPlatformRoleToOrganizationDocument, options);
}
export type AssignPlatformRoleToOrganizationMutationHookResult = ReturnType<
  typeof useAssignPlatformRoleToOrganizationMutation
>;
export type AssignPlatformRoleToOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.AssignPlatformRoleToOrganizationMutation>;
export type AssignPlatformRoleToOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AssignPlatformRoleToOrganizationMutation,
  SchemaTypes.AssignPlatformRoleToOrganizationMutationVariables
>;
export const AssignRoleToUserDocument = gql`
    mutation AssignRoleToUser($roleSetId: UUID!, $role: RoleName!, $contributorId: UUID!) {
  assignRoleToUser(
    roleData: {roleSetID: $roleSetId, role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type AssignRoleToUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.AssignRoleToUserMutation,
  SchemaTypes.AssignRoleToUserMutationVariables
>;

/**
 * __useAssignRoleToUserMutation__
 *
 * To run a mutation, you first call `useAssignRoleToUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignRoleToUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignRoleToUserMutation, { data, loading, error }] = useAssignRoleToUserMutation({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useAssignRoleToUserMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AssignRoleToUserMutation,
    SchemaTypes.AssignRoleToUserMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.AssignRoleToUserMutation, SchemaTypes.AssignRoleToUserMutationVariables>(
    AssignRoleToUserDocument,
    options
  );
}
export type AssignRoleToUserMutationHookResult = ReturnType<typeof useAssignRoleToUserMutation>;
export type AssignRoleToUserMutationResult = Apollo.MutationResult<SchemaTypes.AssignRoleToUserMutation>;
export type AssignRoleToUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AssignRoleToUserMutation,
  SchemaTypes.AssignRoleToUserMutationVariables
>;
export const AssignRoleToOrganizationDocument = gql`
    mutation AssignRoleToOrganization($roleSetId: UUID!, $role: RoleName!, $contributorId: UUID!) {
  assignRoleToOrganization(
    roleData: {roleSetID: $roleSetId, role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type AssignRoleToOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.AssignRoleToOrganizationMutation,
  SchemaTypes.AssignRoleToOrganizationMutationVariables
>;

/**
 * __useAssignRoleToOrganizationMutation__
 *
 * To run a mutation, you first call `useAssignRoleToOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignRoleToOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignRoleToOrganizationMutation, { data, loading, error }] = useAssignRoleToOrganizationMutation({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useAssignRoleToOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AssignRoleToOrganizationMutation,
    SchemaTypes.AssignRoleToOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.AssignRoleToOrganizationMutation,
    SchemaTypes.AssignRoleToOrganizationMutationVariables
  >(AssignRoleToOrganizationDocument, options);
}
export type AssignRoleToOrganizationMutationHookResult = ReturnType<typeof useAssignRoleToOrganizationMutation>;
export type AssignRoleToOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.AssignRoleToOrganizationMutation>;
export type AssignRoleToOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AssignRoleToOrganizationMutation,
  SchemaTypes.AssignRoleToOrganizationMutationVariables
>;
export const AssignRoleToVirtualContributorDocument = gql`
    mutation AssignRoleToVirtualContributor($roleSetId: UUID!, $role: RoleName!, $contributorId: UUID!) {
  assignRoleToVirtualContributor(
    roleData: {roleSetID: $roleSetId, role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type AssignRoleToVirtualContributorMutationFn = Apollo.MutationFunction<
  SchemaTypes.AssignRoleToVirtualContributorMutation,
  SchemaTypes.AssignRoleToVirtualContributorMutationVariables
>;

/**
 * __useAssignRoleToVirtualContributorMutation__
 *
 * To run a mutation, you first call `useAssignRoleToVirtualContributorMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignRoleToVirtualContributorMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignRoleToVirtualContributorMutation, { data, loading, error }] = useAssignRoleToVirtualContributorMutation({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useAssignRoleToVirtualContributorMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AssignRoleToVirtualContributorMutation,
    SchemaTypes.AssignRoleToVirtualContributorMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.AssignRoleToVirtualContributorMutation,
    SchemaTypes.AssignRoleToVirtualContributorMutationVariables
  >(AssignRoleToVirtualContributorDocument, options);
}
export type AssignRoleToVirtualContributorMutationHookResult = ReturnType<
  typeof useAssignRoleToVirtualContributorMutation
>;
export type AssignRoleToVirtualContributorMutationResult =
  Apollo.MutationResult<SchemaTypes.AssignRoleToVirtualContributorMutation>;
export type AssignRoleToVirtualContributorMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AssignRoleToVirtualContributorMutation,
  SchemaTypes.AssignRoleToVirtualContributorMutationVariables
>;
export const RemovePlatformRoleFromUserDocument = gql`
    mutation RemovePlatformRoleFromUser($role: RoleName!, $contributorId: UUID!) {
  removePlatformRoleFromUser(roleData: {role: $role, actorID: $contributorId}) {
    id
    profile {
      id
      displayName
    }
  }
}
    `;
export type RemovePlatformRoleFromUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemovePlatformRoleFromUserMutation,
  SchemaTypes.RemovePlatformRoleFromUserMutationVariables
>;

/**
 * __useRemovePlatformRoleFromUserMutation__
 *
 * To run a mutation, you first call `useRemovePlatformRoleFromUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemovePlatformRoleFromUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removePlatformRoleFromUserMutation, { data, loading, error }] = useRemovePlatformRoleFromUserMutation({
 *   variables: {
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useRemovePlatformRoleFromUserMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemovePlatformRoleFromUserMutation,
    SchemaTypes.RemovePlatformRoleFromUserMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RemovePlatformRoleFromUserMutation,
    SchemaTypes.RemovePlatformRoleFromUserMutationVariables
  >(RemovePlatformRoleFromUserDocument, options);
}
export type RemovePlatformRoleFromUserMutationHookResult = ReturnType<typeof useRemovePlatformRoleFromUserMutation>;
export type RemovePlatformRoleFromUserMutationResult =
  Apollo.MutationResult<SchemaTypes.RemovePlatformRoleFromUserMutation>;
export type RemovePlatformRoleFromUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemovePlatformRoleFromUserMutation,
  SchemaTypes.RemovePlatformRoleFromUserMutationVariables
>;
export const RemovePlatformRoleFromOrganizationDocument = gql`
    mutation RemovePlatformRoleFromOrganization($role: RoleName!, $contributorId: UUID!) {
  removePlatformRoleFromOrganization(
    roleData: {role: $role, actorID: $contributorId}
  ) {
    id
    profile {
      id
      displayName
    }
  }
}
    `;
export type RemovePlatformRoleFromOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemovePlatformRoleFromOrganizationMutation,
  SchemaTypes.RemovePlatformRoleFromOrganizationMutationVariables
>;

/**
 * __useRemovePlatformRoleFromOrganizationMutation__
 *
 * To run a mutation, you first call `useRemovePlatformRoleFromOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemovePlatformRoleFromOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removePlatformRoleFromOrganizationMutation, { data, loading, error }] = useRemovePlatformRoleFromOrganizationMutation({
 *   variables: {
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useRemovePlatformRoleFromOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemovePlatformRoleFromOrganizationMutation,
    SchemaTypes.RemovePlatformRoleFromOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RemovePlatformRoleFromOrganizationMutation,
    SchemaTypes.RemovePlatformRoleFromOrganizationMutationVariables
  >(RemovePlatformRoleFromOrganizationDocument, options);
}
export type RemovePlatformRoleFromOrganizationMutationHookResult = ReturnType<
  typeof useRemovePlatformRoleFromOrganizationMutation
>;
export type RemovePlatformRoleFromOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.RemovePlatformRoleFromOrganizationMutation>;
export type RemovePlatformRoleFromOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemovePlatformRoleFromOrganizationMutation,
  SchemaTypes.RemovePlatformRoleFromOrganizationMutationVariables
>;
export const RemoveRoleFromUserDocument = gql`
    mutation RemoveRoleFromUser($roleSetId: UUID!, $role: RoleName!, $contributorId: UUID!) {
  removeRoleFromUser(
    roleData: {roleSetID: $roleSetId, role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type RemoveRoleFromUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemoveRoleFromUserMutation,
  SchemaTypes.RemoveRoleFromUserMutationVariables
>;

/**
 * __useRemoveRoleFromUserMutation__
 *
 * To run a mutation, you first call `useRemoveRoleFromUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveRoleFromUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeRoleFromUserMutation, { data, loading, error }] = useRemoveRoleFromUserMutation({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useRemoveRoleFromUserMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemoveRoleFromUserMutation,
    SchemaTypes.RemoveRoleFromUserMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.RemoveRoleFromUserMutation, SchemaTypes.RemoveRoleFromUserMutationVariables>(
    RemoveRoleFromUserDocument,
    options
  );
}
export type RemoveRoleFromUserMutationHookResult = ReturnType<typeof useRemoveRoleFromUserMutation>;
export type RemoveRoleFromUserMutationResult = Apollo.MutationResult<SchemaTypes.RemoveRoleFromUserMutation>;
export type RemoveRoleFromUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemoveRoleFromUserMutation,
  SchemaTypes.RemoveRoleFromUserMutationVariables
>;
export const RemoveRoleFromOrganizationDocument = gql`
    mutation removeRoleFromOrganization($roleSetId: UUID!, $role: RoleName!, $contributorId: UUID!) {
  removeRoleFromOrganization(
    roleData: {roleSetID: $roleSetId, role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type RemoveRoleFromOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemoveRoleFromOrganizationMutation,
  SchemaTypes.RemoveRoleFromOrganizationMutationVariables
>;

/**
 * __useRemoveRoleFromOrganizationMutation__
 *
 * To run a mutation, you first call `useRemoveRoleFromOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveRoleFromOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeRoleFromOrganizationMutation, { data, loading, error }] = useRemoveRoleFromOrganizationMutation({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useRemoveRoleFromOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemoveRoleFromOrganizationMutation,
    SchemaTypes.RemoveRoleFromOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RemoveRoleFromOrganizationMutation,
    SchemaTypes.RemoveRoleFromOrganizationMutationVariables
  >(RemoveRoleFromOrganizationDocument, options);
}
export type RemoveRoleFromOrganizationMutationHookResult = ReturnType<typeof useRemoveRoleFromOrganizationMutation>;
export type RemoveRoleFromOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.RemoveRoleFromOrganizationMutation>;
export type RemoveRoleFromOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemoveRoleFromOrganizationMutation,
  SchemaTypes.RemoveRoleFromOrganizationMutationVariables
>;
export const RemoveRoleFromVirtualContributorDocument = gql`
    mutation removeRoleFromVirtualContributor($roleSetId: UUID!, $role: RoleName!, $contributorId: UUID!) {
  removeRoleFromVirtualContributor(
    roleData: {roleSetID: $roleSetId, role: $role, actorID: $contributorId}
  ) {
    id
  }
}
    `;
export type RemoveRoleFromVirtualContributorMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemoveRoleFromVirtualContributorMutation,
  SchemaTypes.RemoveRoleFromVirtualContributorMutationVariables
>;

/**
 * __useRemoveRoleFromVirtualContributorMutation__
 *
 * To run a mutation, you first call `useRemoveRoleFromVirtualContributorMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveRoleFromVirtualContributorMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeRoleFromVirtualContributorMutation, { data, loading, error }] = useRemoveRoleFromVirtualContributorMutation({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      role: // value for 'role'
 *      contributorId: // value for 'contributorId'
 *   },
 * });
 */
export function useRemoveRoleFromVirtualContributorMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemoveRoleFromVirtualContributorMutation,
    SchemaTypes.RemoveRoleFromVirtualContributorMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RemoveRoleFromVirtualContributorMutation,
    SchemaTypes.RemoveRoleFromVirtualContributorMutationVariables
  >(RemoveRoleFromVirtualContributorDocument, options);
}
export type RemoveRoleFromVirtualContributorMutationHookResult = ReturnType<
  typeof useRemoveRoleFromVirtualContributorMutation
>;
export type RemoveRoleFromVirtualContributorMutationResult =
  Apollo.MutationResult<SchemaTypes.RemoveRoleFromVirtualContributorMutation>;
export type RemoveRoleFromVirtualContributorMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemoveRoleFromVirtualContributorMutation,
  SchemaTypes.RemoveRoleFromVirtualContributorMutationVariables
>;
export const RoleSetAuthorizationDocument = gql`
    query RoleSetAuthorization($roleSetId: UUID!) {
  platform {
    authorization {
      myPrivileges
    }
  }
  lookup {
    roleSet(ID: $roleSetId) {
      id
      authorization {
        id
        myPrivileges
      }
      roleNames
    }
  }
}
    `;

/**
 * __useRoleSetAuthorizationQuery__
 *
 * To run a query within a React component, call `useRoleSetAuthorizationQuery` and pass it any options that fit your needs.
 * When your component renders, `useRoleSetAuthorizationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useRoleSetAuthorizationQuery({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *   },
 * });
 */
export function useRoleSetAuthorizationQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.RoleSetAuthorizationQuery,
    SchemaTypes.RoleSetAuthorizationQueryVariables
  > &
    ({ variables: SchemaTypes.RoleSetAuthorizationQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.RoleSetAuthorizationQuery, SchemaTypes.RoleSetAuthorizationQueryVariables>(
    RoleSetAuthorizationDocument,
    options
  );
}
export function useRoleSetAuthorizationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.RoleSetAuthorizationQuery,
    SchemaTypes.RoleSetAuthorizationQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.RoleSetAuthorizationQuery, SchemaTypes.RoleSetAuthorizationQueryVariables>(
    RoleSetAuthorizationDocument,
    options
  );
}
export function useRoleSetAuthorizationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.RoleSetAuthorizationQuery,
        SchemaTypes.RoleSetAuthorizationQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.RoleSetAuthorizationQuery, SchemaTypes.RoleSetAuthorizationQueryVariables>(
    RoleSetAuthorizationDocument,
    options
  );
}
export type RoleSetAuthorizationQueryHookResult = ReturnType<typeof useRoleSetAuthorizationQuery>;
export type RoleSetAuthorizationLazyQueryHookResult = ReturnType<typeof useRoleSetAuthorizationLazyQuery>;
export type RoleSetAuthorizationSuspenseQueryHookResult = ReturnType<typeof useRoleSetAuthorizationSuspenseQuery>;
export type RoleSetAuthorizationQueryResult = Apollo.QueryResult<
  SchemaTypes.RoleSetAuthorizationQuery,
  SchemaTypes.RoleSetAuthorizationQueryVariables
>;
export function refetchRoleSetAuthorizationQuery(variables: SchemaTypes.RoleSetAuthorizationQueryVariables) {
  return { query: RoleSetAuthorizationDocument, variables: variables };
}
export const RoleSetRoleAssignmentDocument = gql`
    query RoleSetRoleAssignment($roleSetId: UUID!, $roles: [RoleName!]!, $includeUsers: Boolean = false, $includeOrganizations: Boolean = false, $includeVirtualContributors: Boolean = false, $includeRoleDefinitions: Boolean = false) {
  lookup {
    roleSet(ID: $roleSetId) {
      id
      usersInRoles(roles: $roles) @include(if: $includeUsers) {
        role
        users {
          ...RoleSetMemberUser
        }
      }
      organizationsInRoles(roles: $roles) @include(if: $includeOrganizations) {
        role
        organizations {
          ...RoleSetMemberOrganization
        }
      }
      virtualContributorsInRoles(roles: $roles) @include(if: $includeVirtualContributors) {
        role
        virtualContributors {
          ...RoleSetMemberVirtualContributor
        }
      }
      roleDefinitions(roles: $roles) @include(if: $includeRoleDefinitions) {
        ...RoleDefinitionPolicy
      }
    }
  }
}
    ${RoleSetMemberUserFragmentDoc}
${RoleSetMemberOrganizationFragmentDoc}
${RoleSetMemberVirtualContributorFragmentDoc}
${RoleDefinitionPolicyFragmentDoc}`;

/**
 * __useRoleSetRoleAssignmentQuery__
 *
 * To run a query within a React component, call `useRoleSetRoleAssignmentQuery` and pass it any options that fit your needs.
 * When your component renders, `useRoleSetRoleAssignmentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useRoleSetRoleAssignmentQuery({
 *   variables: {
 *      roleSetId: // value for 'roleSetId'
 *      roles: // value for 'roles'
 *      includeUsers: // value for 'includeUsers'
 *      includeOrganizations: // value for 'includeOrganizations'
 *      includeVirtualContributors: // value for 'includeVirtualContributors'
 *      includeRoleDefinitions: // value for 'includeRoleDefinitions'
 *   },
 * });
 */
export function useRoleSetRoleAssignmentQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.RoleSetRoleAssignmentQuery,
    SchemaTypes.RoleSetRoleAssignmentQueryVariables
  > &
    ({ variables: SchemaTypes.RoleSetRoleAssignmentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.RoleSetRoleAssignmentQuery, SchemaTypes.RoleSetRoleAssignmentQueryVariables>(
    RoleSetRoleAssignmentDocument,
    options
  );
}
export function useRoleSetRoleAssignmentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.RoleSetRoleAssignmentQuery,
    SchemaTypes.RoleSetRoleAssignmentQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.RoleSetRoleAssignmentQuery, SchemaTypes.RoleSetRoleAssignmentQueryVariables>(
    RoleSetRoleAssignmentDocument,
    options
  );
}
export function useRoleSetRoleAssignmentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.RoleSetRoleAssignmentQuery,
        SchemaTypes.RoleSetRoleAssignmentQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.RoleSetRoleAssignmentQuery,
    SchemaTypes.RoleSetRoleAssignmentQueryVariables
  >(RoleSetRoleAssignmentDocument, options);
}
export type RoleSetRoleAssignmentQueryHookResult = ReturnType<typeof useRoleSetRoleAssignmentQuery>;
export type RoleSetRoleAssignmentLazyQueryHookResult = ReturnType<typeof useRoleSetRoleAssignmentLazyQuery>;
export type RoleSetRoleAssignmentSuspenseQueryHookResult = ReturnType<typeof useRoleSetRoleAssignmentSuspenseQuery>;
export type RoleSetRoleAssignmentQueryResult = Apollo.QueryResult<
  SchemaTypes.RoleSetRoleAssignmentQuery,
  SchemaTypes.RoleSetRoleAssignmentQueryVariables
>;
export function refetchRoleSetRoleAssignmentQuery(variables: SchemaTypes.RoleSetRoleAssignmentQueryVariables) {
  return { query: RoleSetRoleAssignmentDocument, variables: variables };
}
export const AccountInformationDocument = gql`
    query AccountInformation($accountId: UUID!) {
  lookup {
    account(ID: $accountId) {
      id
      externalSubscriptionID
      authorization {
        id
        myPrivileges
      }
      license {
        id
        availableEntitlements
        entitlements {
          type
          limit
          usage
        }
      }
      host {
        id
      }
      spaces {
        id
        level
        authorization {
          id
          myPrivileges
        }
        license {
          id
          availableEntitlements
        }
        about {
          id
          profile {
            id
            displayName
            url
            cardBanner: visual(type: CARD) {
              ...VisualModel
            }
            tagline
          }
          membership {
            myPrivileges
          }
        }
      }
      virtualContributors {
        id
        profile {
          ...AccountItemProfile
          tagline
        }
      }
      innovationPacks {
        id
        profile {
          ...AccountItemProfile
        }
        templatesSet {
          id
          calloutTemplatesCount
          spaceTemplatesCount
          communityGuidelinesTemplatesCount
          postTemplatesCount
          whiteboardTemplatesCount
        }
      }
      innovationHubs {
        id
        nameID
        profile {
          ...AccountItemProfile
          banner: visual(type: BANNER_WIDE) {
            ...VisualModel
          }
        }
        subdomain
      }
    }
  }
}
    ${VisualModelFragmentDoc}
${AccountItemProfileFragmentDoc}`;

/**
 * __useAccountInformationQuery__
 *
 * To run a query within a React component, call `useAccountInformationQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountInformationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountInformationQuery({
 *   variables: {
 *      accountId: // value for 'accountId'
 *   },
 * });
 */
export function useAccountInformationQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AccountInformationQuery,
    SchemaTypes.AccountInformationQueryVariables
  > &
    ({ variables: SchemaTypes.AccountInformationQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AccountInformationQuery, SchemaTypes.AccountInformationQueryVariables>(
    AccountInformationDocument,
    options
  );
}
export function useAccountInformationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountInformationQuery,
    SchemaTypes.AccountInformationQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AccountInformationQuery, SchemaTypes.AccountInformationQueryVariables>(
    AccountInformationDocument,
    options
  );
}
export function useAccountInformationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.AccountInformationQuery, SchemaTypes.AccountInformationQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.AccountInformationQuery, SchemaTypes.AccountInformationQueryVariables>(
    AccountInformationDocument,
    options
  );
}
export type AccountInformationQueryHookResult = ReturnType<typeof useAccountInformationQuery>;
export type AccountInformationLazyQueryHookResult = ReturnType<typeof useAccountInformationLazyQuery>;
export type AccountInformationSuspenseQueryHookResult = ReturnType<typeof useAccountInformationSuspenseQuery>;
export type AccountInformationQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountInformationQuery,
  SchemaTypes.AccountInformationQueryVariables
>;
export function refetchAccountInformationQuery(variables: SchemaTypes.AccountInformationQueryVariables) {
  return { query: AccountInformationDocument, variables: variables };
}
export const ActivityCreatedDocument = gql`
    subscription activityCreated($input: ActivityCreatedSubscriptionInput!) {
  activityCreated(input: $input) {
    activity {
      ...ActivityLogOnCollaboration
    }
  }
}
    ${ActivityLogOnCollaborationFragmentDoc}`;

/**
 * __useActivityCreatedSubscription__
 *
 * To run a query within a React component, call `useActivityCreatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useActivityCreatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useActivityCreatedSubscription({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useActivityCreatedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.ActivityCreatedSubscription,
    SchemaTypes.ActivityCreatedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.ActivityCreatedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.ActivityCreatedSubscription,
    SchemaTypes.ActivityCreatedSubscriptionVariables
  >(ActivityCreatedDocument, options);
}
export type ActivityCreatedSubscriptionHookResult = ReturnType<typeof useActivityCreatedSubscription>;
export type ActivityCreatedSubscriptionResult = Apollo.SubscriptionResult<SchemaTypes.ActivityCreatedSubscription>;
export const CalloutContributionDocument = gql`
    query CalloutContribution($contributionId: UUID!, $includeLink: Boolean! = false, $includeWhiteboard: Boolean! = false, $includeMemo: Boolean! = false, $includePost: Boolean! = false, $includeCollaboraDocument: Boolean! = false) {
  lookup {
    contribution(ID: $contributionId) {
      id
      sortOrder
      authorization {
        id
        myPrivileges
      }
      link @include(if: $includeLink) {
        ...LinkDetailsWithAuthorization
      }
      whiteboard @include(if: $includeWhiteboard) {
        id
        guestContributionsAllowed
        profile {
          id
          url
          displayName
          preview: visual(type: WHITEBOARD_PREVIEW) {
            ...VisualModel
          }
        }
        createdDate
        createdBy {
          ...ContributionAuthor
        }
      }
      memo @include(if: $includeMemo) {
        id
        profile {
          id
          url
          displayName
        }
        markdown
        createdDate
        createdBy {
          ...ContributionAuthor
        }
      }
      post @include(if: $includePost) {
        id
        createdBy {
          ...ContributionAuthor
        }
        createdDate
        comments {
          id
          messagesCount
        }
        profile {
          id
          url
          displayName
          description
          visuals {
            ...VisualModel
          }
          tagset {
            ...TagsetDetails
          }
          references {
            id
            name
            uri
            description
          }
        }
      }
      collaboraDocument @include(if: $includeCollaboraDocument) {
        id
        documentType
        previewUrl
        profile {
          id
          url
          displayName
        }
        authorization {
          id
          myPrivileges
        }
        createdDate
        createdBy {
          ...ContributionAuthor
        }
      }
    }
  }
}
    ${LinkDetailsWithAuthorizationFragmentDoc}
${VisualModelFragmentDoc}
${ContributionAuthorFragmentDoc}
${TagsetDetailsFragmentDoc}`;

/**
 * __useCalloutContributionQuery__
 *
 * To run a query within a React component, call `useCalloutContributionQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutContributionQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutContributionQuery({
 *   variables: {
 *      contributionId: // value for 'contributionId'
 *      includeLink: // value for 'includeLink'
 *      includeWhiteboard: // value for 'includeWhiteboard'
 *      includeMemo: // value for 'includeMemo'
 *      includePost: // value for 'includePost'
 *      includeCollaboraDocument: // value for 'includeCollaboraDocument'
 *   },
 * });
 */
export function useCalloutContributionQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutContributionQuery,
    SchemaTypes.CalloutContributionQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutContributionQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutContributionQuery, SchemaTypes.CalloutContributionQueryVariables>(
    CalloutContributionDocument,
    options
  );
}
export function useCalloutContributionLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutContributionQuery,
    SchemaTypes.CalloutContributionQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutContributionQuery, SchemaTypes.CalloutContributionQueryVariables>(
    CalloutContributionDocument,
    options
  );
}
export function useCalloutContributionSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutContributionQuery,
        SchemaTypes.CalloutContributionQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutContributionQuery, SchemaTypes.CalloutContributionQueryVariables>(
    CalloutContributionDocument,
    options
  );
}
export type CalloutContributionQueryHookResult = ReturnType<typeof useCalloutContributionQuery>;
export type CalloutContributionLazyQueryHookResult = ReturnType<typeof useCalloutContributionLazyQuery>;
export type CalloutContributionSuspenseQueryHookResult = ReturnType<typeof useCalloutContributionSuspenseQuery>;
export type CalloutContributionQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutContributionQuery,
  SchemaTypes.CalloutContributionQueryVariables
>;
export function refetchCalloutContributionQuery(variables: SchemaTypes.CalloutContributionQueryVariables) {
  return { query: CalloutContributionDocument, variables: variables };
}
export const CalloutContributionCommentsDocument = gql`
    query CalloutContributionComments($contributionId: UUID!, $includePost: Boolean = false) {
  lookup {
    contribution(ID: $contributionId) {
      id
      post @include(if: $includePost) {
        id
        comments {
          ...CommentsWithMessages
        }
      }
    }
  }
}
    ${CommentsWithMessagesFragmentDoc}`;

/**
 * __useCalloutContributionCommentsQuery__
 *
 * To run a query within a React component, call `useCalloutContributionCommentsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutContributionCommentsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutContributionCommentsQuery({
 *   variables: {
 *      contributionId: // value for 'contributionId'
 *      includePost: // value for 'includePost'
 *   },
 * });
 */
export function useCalloutContributionCommentsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutContributionCommentsQuery,
    SchemaTypes.CalloutContributionCommentsQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutContributionCommentsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CalloutContributionCommentsQuery,
    SchemaTypes.CalloutContributionCommentsQueryVariables
  >(CalloutContributionCommentsDocument, options);
}
export function useCalloutContributionCommentsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutContributionCommentsQuery,
    SchemaTypes.CalloutContributionCommentsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CalloutContributionCommentsQuery,
    SchemaTypes.CalloutContributionCommentsQueryVariables
  >(CalloutContributionCommentsDocument, options);
}
export function useCalloutContributionCommentsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutContributionCommentsQuery,
        SchemaTypes.CalloutContributionCommentsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CalloutContributionCommentsQuery,
    SchemaTypes.CalloutContributionCommentsQueryVariables
  >(CalloutContributionCommentsDocument, options);
}
export type CalloutContributionCommentsQueryHookResult = ReturnType<typeof useCalloutContributionCommentsQuery>;
export type CalloutContributionCommentsLazyQueryHookResult = ReturnType<typeof useCalloutContributionCommentsLazyQuery>;
export type CalloutContributionCommentsSuspenseQueryHookResult = ReturnType<
  typeof useCalloutContributionCommentsSuspenseQuery
>;
export type CalloutContributionCommentsQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutContributionCommentsQuery,
  SchemaTypes.CalloutContributionCommentsQueryVariables
>;
export function refetchCalloutContributionCommentsQuery(
  variables: SchemaTypes.CalloutContributionCommentsQueryVariables
) {
  return { query: CalloutContributionCommentsDocument, variables: variables };
}
export const DeleteContributionDocument = gql`
    mutation DeleteContribution($contributionId: UUID!) {
  deleteContribution(deleteData: {ID: $contributionId}) {
    id
  }
}
    `;
export type DeleteContributionMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteContributionMutation,
  SchemaTypes.DeleteContributionMutationVariables
>;

/**
 * __useDeleteContributionMutation__
 *
 * To run a mutation, you first call `useDeleteContributionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteContributionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteContributionMutation, { data, loading, error }] = useDeleteContributionMutation({
 *   variables: {
 *      contributionId: // value for 'contributionId'
 *   },
 * });
 */
export function useDeleteContributionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.DeleteContributionMutation,
    SchemaTypes.DeleteContributionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.DeleteContributionMutation, SchemaTypes.DeleteContributionMutationVariables>(
    DeleteContributionDocument,
    options
  );
}
export type DeleteContributionMutationHookResult = ReturnType<typeof useDeleteContributionMutation>;
export type DeleteContributionMutationResult = Apollo.MutationResult<SchemaTypes.DeleteContributionMutation>;
export type DeleteContributionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteContributionMutation,
  SchemaTypes.DeleteContributionMutationVariables
>;
export const CalloutPostCreatedDocument = gql`
    subscription CalloutPostCreated($calloutId: UUID!) {
  calloutPostCreated(calloutID: $calloutId) {
    contributionID
    sortOrder
    post {
      ...CalloutContributionsPostCard
    }
  }
}
    ${CalloutContributionsPostCardFragmentDoc}`;

/**
 * __useCalloutPostCreatedSubscription__
 *
 * To run a query within a React component, call `useCalloutPostCreatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useCalloutPostCreatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutPostCreatedSubscription({
 *   variables: {
 *      calloutId: // value for 'calloutId'
 *   },
 * });
 */
export function useCalloutPostCreatedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.CalloutPostCreatedSubscription,
    SchemaTypes.CalloutPostCreatedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.CalloutPostCreatedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.CalloutPostCreatedSubscription,
    SchemaTypes.CalloutPostCreatedSubscriptionVariables
  >(CalloutPostCreatedDocument, options);
}
export type CalloutPostCreatedSubscriptionHookResult = ReturnType<typeof useCalloutPostCreatedSubscription>;
export type CalloutPostCreatedSubscriptionResult =
  Apollo.SubscriptionResult<SchemaTypes.CalloutPostCreatedSubscription>;
export const CalloutContributionsDocument = gql`
    query CalloutContributions($calloutId: UUID!, $includeLink: Boolean! = false, $includeWhiteboard: Boolean! = false, $includeMemo: Boolean! = false, $includePost: Boolean! = false, $includeCollaboraDocument: Boolean! = false, $filter: [CalloutContributionType!] = [LINK, WHITEBOARD, MEMO, POST, COLLABORA_DOCUMENT], $limit: Int) {
  lookup {
    callout(ID: $calloutId) {
      id
      contributions(filter: {types: $filter}, limit: $limit) {
        id
        sortOrder
        link @include(if: $includeLink) {
          ...LinkDetailsWithAuthorization
        }
        whiteboard @include(if: $includeWhiteboard) {
          ...CalloutContributionsWhiteboardCard
        }
        memo @include(if: $includeMemo) {
          ...CalloutContributionsMemoCard
        }
        post @include(if: $includePost) {
          ...CalloutContributionsPostCard
        }
        collaboraDocument @include(if: $includeCollaboraDocument) {
          ...CalloutContributionsCollaboraDocumentCard
        }
      }
      contributionsCount {
        link @include(if: $includeLink)
        whiteboard @include(if: $includeWhiteboard)
        memo @include(if: $includeMemo)
        post @include(if: $includePost)
      }
    }
  }
}
    ${LinkDetailsWithAuthorizationFragmentDoc}
${CalloutContributionsWhiteboardCardFragmentDoc}
${CalloutContributionsMemoCardFragmentDoc}
${CalloutContributionsPostCardFragmentDoc}
${CalloutContributionsCollaboraDocumentCardFragmentDoc}`;

/**
 * __useCalloutContributionsQuery__
 *
 * To run a query within a React component, call `useCalloutContributionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutContributionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutContributionsQuery({
 *   variables: {
 *      calloutId: // value for 'calloutId'
 *      includeLink: // value for 'includeLink'
 *      includeWhiteboard: // value for 'includeWhiteboard'
 *      includeMemo: // value for 'includeMemo'
 *      includePost: // value for 'includePost'
 *      includeCollaboraDocument: // value for 'includeCollaboraDocument'
 *      filter: // value for 'filter'
 *      limit: // value for 'limit'
 *   },
 * });
 */
export function useCalloutContributionsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutContributionsQuery,
    SchemaTypes.CalloutContributionsQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutContributionsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutContributionsQuery, SchemaTypes.CalloutContributionsQueryVariables>(
    CalloutContributionsDocument,
    options
  );
}
export function useCalloutContributionsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutContributionsQuery,
    SchemaTypes.CalloutContributionsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutContributionsQuery, SchemaTypes.CalloutContributionsQueryVariables>(
    CalloutContributionsDocument,
    options
  );
}
export function useCalloutContributionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutContributionsQuery,
        SchemaTypes.CalloutContributionsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutContributionsQuery, SchemaTypes.CalloutContributionsQueryVariables>(
    CalloutContributionsDocument,
    options
  );
}
export type CalloutContributionsQueryHookResult = ReturnType<typeof useCalloutContributionsQuery>;
export type CalloutContributionsLazyQueryHookResult = ReturnType<typeof useCalloutContributionsLazyQuery>;
export type CalloutContributionsSuspenseQueryHookResult = ReturnType<typeof useCalloutContributionsSuspenseQuery>;
export type CalloutContributionsQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutContributionsQuery,
  SchemaTypes.CalloutContributionsQueryVariables
>;
export function refetchCalloutContributionsQuery(variables: SchemaTypes.CalloutContributionsQueryVariables) {
  return { query: CalloutContributionsDocument, variables: variables };
}
export const MemoMarkdownDocument = gql`
    query MemoMarkdown($id: UUID!) {
  lookup {
    memo(ID: $id) {
      id
      markdown
    }
  }
}
    `;

/**
 * __useMemoMarkdownQuery__
 *
 * To run a query within a React component, call `useMemoMarkdownQuery` and pass it any options that fit your needs.
 * When your component renders, `useMemoMarkdownQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMemoMarkdownQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useMemoMarkdownQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.MemoMarkdownQuery, SchemaTypes.MemoMarkdownQueryVariables> &
    ({ variables: SchemaTypes.MemoMarkdownQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.MemoMarkdownQuery, SchemaTypes.MemoMarkdownQueryVariables>(
    MemoMarkdownDocument,
    options
  );
}
export function useMemoMarkdownLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.MemoMarkdownQuery, SchemaTypes.MemoMarkdownQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.MemoMarkdownQuery, SchemaTypes.MemoMarkdownQueryVariables>(
    MemoMarkdownDocument,
    options
  );
}
export function useMemoMarkdownSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MemoMarkdownQuery, SchemaTypes.MemoMarkdownQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.MemoMarkdownQuery, SchemaTypes.MemoMarkdownQueryVariables>(
    MemoMarkdownDocument,
    options
  );
}
export type MemoMarkdownQueryHookResult = ReturnType<typeof useMemoMarkdownQuery>;
export type MemoMarkdownLazyQueryHookResult = ReturnType<typeof useMemoMarkdownLazyQuery>;
export type MemoMarkdownSuspenseQueryHookResult = ReturnType<typeof useMemoMarkdownSuspenseQuery>;
export type MemoMarkdownQueryResult = Apollo.QueryResult<
  SchemaTypes.MemoMarkdownQuery,
  SchemaTypes.MemoMarkdownQueryVariables
>;
export function refetchMemoMarkdownQuery(variables: SchemaTypes.MemoMarkdownQueryVariables) {
  return { query: MemoMarkdownDocument, variables: variables };
}
export const PollVoteUpdatedDocument = gql`
    subscription PollVoteUpdated($pollID: UUID!) {
  pollVoteUpdated(pollID: $pollID) {
    pollEventType
    poll {
      ...PollDetails
    }
  }
}
    ${PollDetailsFragmentDoc}`;

/**
 * __usePollVoteUpdatedSubscription__
 *
 * To run a query within a React component, call `usePollVoteUpdatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `usePollVoteUpdatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePollVoteUpdatedSubscription({
 *   variables: {
 *      pollID: // value for 'pollID'
 *   },
 * });
 */
export function usePollVoteUpdatedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.PollVoteUpdatedSubscription,
    SchemaTypes.PollVoteUpdatedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.PollVoteUpdatedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.PollVoteUpdatedSubscription,
    SchemaTypes.PollVoteUpdatedSubscriptionVariables
  >(PollVoteUpdatedDocument, options);
}
export type PollVoteUpdatedSubscriptionHookResult = ReturnType<typeof usePollVoteUpdatedSubscription>;
export type PollVoteUpdatedSubscriptionResult = Apollo.SubscriptionResult<SchemaTypes.PollVoteUpdatedSubscription>;
export const PollOptionsChangedDocument = gql`
    subscription PollOptionsChanged($pollID: UUID!) {
  pollOptionsChanged(pollID: $pollID) {
    pollEventType
    poll {
      ...PollDetails
    }
  }
}
    ${PollDetailsFragmentDoc}`;

/**
 * __usePollOptionsChangedSubscription__
 *
 * To run a query within a React component, call `usePollOptionsChangedSubscription` and pass it any options that fit your needs.
 * When your component renders, `usePollOptionsChangedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePollOptionsChangedSubscription({
 *   variables: {
 *      pollID: // value for 'pollID'
 *   },
 * });
 */
export function usePollOptionsChangedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.PollOptionsChangedSubscription,
    SchemaTypes.PollOptionsChangedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.PollOptionsChangedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.PollOptionsChangedSubscription,
    SchemaTypes.PollOptionsChangedSubscriptionVariables
  >(PollOptionsChangedDocument, options);
}
export type PollOptionsChangedSubscriptionHookResult = ReturnType<typeof usePollOptionsChangedSubscription>;
export type PollOptionsChangedSubscriptionResult =
  Apollo.SubscriptionResult<SchemaTypes.PollOptionsChangedSubscription>;
export const CreateReferenceOnProfileDocument = gql`
    mutation createReferenceOnProfile($input: CreateReferenceOnProfileInput!) {
  createReferenceOnProfile(referenceInput: $input) {
    ...ReferenceDetails
  }
}
    ${ReferenceDetailsFragmentDoc}`;
export type CreateReferenceOnProfileMutationFn = Apollo.MutationFunction<
  SchemaTypes.CreateReferenceOnProfileMutation,
  SchemaTypes.CreateReferenceOnProfileMutationVariables
>;

/**
 * __useCreateReferenceOnProfileMutation__
 *
 * To run a mutation, you first call `useCreateReferenceOnProfileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateReferenceOnProfileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createReferenceOnProfileMutation, { data, loading, error }] = useCreateReferenceOnProfileMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateReferenceOnProfileMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CreateReferenceOnProfileMutation,
    SchemaTypes.CreateReferenceOnProfileMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CreateReferenceOnProfileMutation,
    SchemaTypes.CreateReferenceOnProfileMutationVariables
  >(CreateReferenceOnProfileDocument, options);
}
export type CreateReferenceOnProfileMutationHookResult = ReturnType<typeof useCreateReferenceOnProfileMutation>;
export type CreateReferenceOnProfileMutationResult =
  Apollo.MutationResult<SchemaTypes.CreateReferenceOnProfileMutation>;
export type CreateReferenceOnProfileMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CreateReferenceOnProfileMutation,
  SchemaTypes.CreateReferenceOnProfileMutationVariables
>;
export const DeleteReferenceDocument = gql`
    mutation deleteReference($input: DeleteReferenceInput!) {
  deleteReference(deleteData: $input) {
    id
  }
}
    `;
export type DeleteReferenceMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteReferenceMutation,
  SchemaTypes.DeleteReferenceMutationVariables
>;

/**
 * __useDeleteReferenceMutation__
 *
 * To run a mutation, you first call `useDeleteReferenceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteReferenceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteReferenceMutation, { data, loading, error }] = useDeleteReferenceMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useDeleteReferenceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.DeleteReferenceMutation,
    SchemaTypes.DeleteReferenceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.DeleteReferenceMutation, SchemaTypes.DeleteReferenceMutationVariables>(
    DeleteReferenceDocument,
    options
  );
}
export type DeleteReferenceMutationHookResult = ReturnType<typeof useDeleteReferenceMutation>;
export type DeleteReferenceMutationResult = Apollo.MutationResult<SchemaTypes.DeleteReferenceMutation>;
export type DeleteReferenceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteReferenceMutation,
  SchemaTypes.DeleteReferenceMutationVariables
>;
export const CreateTagsetOnProfileDocument = gql`
    mutation createTagsetOnProfile($input: CreateTagsetOnProfileInput!) {
  createTagsetOnProfile(tagsetData: $input) {
    ...TagsetDetails
  }
}
    ${TagsetDetailsFragmentDoc}`;
export type CreateTagsetOnProfileMutationFn = Apollo.MutationFunction<
  SchemaTypes.CreateTagsetOnProfileMutation,
  SchemaTypes.CreateTagsetOnProfileMutationVariables
>;

/**
 * __useCreateTagsetOnProfileMutation__
 *
 * To run a mutation, you first call `useCreateTagsetOnProfileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateTagsetOnProfileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createTagsetOnProfileMutation, { data, loading, error }] = useCreateTagsetOnProfileMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateTagsetOnProfileMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CreateTagsetOnProfileMutation,
    SchemaTypes.CreateTagsetOnProfileMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CreateTagsetOnProfileMutation,
    SchemaTypes.CreateTagsetOnProfileMutationVariables
  >(CreateTagsetOnProfileDocument, options);
}
export type CreateTagsetOnProfileMutationHookResult = ReturnType<typeof useCreateTagsetOnProfileMutation>;
export type CreateTagsetOnProfileMutationResult = Apollo.MutationResult<SchemaTypes.CreateTagsetOnProfileMutation>;
export type CreateTagsetOnProfileMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CreateTagsetOnProfileMutation,
  SchemaTypes.CreateTagsetOnProfileMutationVariables
>;
export const UploadVisualDocument = gql`
    mutation uploadVisual($file: Upload!, $uploadData: VisualUploadImageInput!) {
  uploadImageOnVisual(file: $file, uploadData: $uploadData) {
    id
    uri
    alternativeText
    aspectRatio
  }
}
    `;
export type UploadVisualMutationFn = Apollo.MutationFunction<
  SchemaTypes.UploadVisualMutation,
  SchemaTypes.UploadVisualMutationVariables
>;

/**
 * __useUploadVisualMutation__
 *
 * To run a mutation, you first call `useUploadVisualMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUploadVisualMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [uploadVisualMutation, { data, loading, error }] = useUploadVisualMutation({
 *   variables: {
 *      file: // value for 'file'
 *      uploadData: // value for 'uploadData'
 *   },
 * });
 */
export function useUploadVisualMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.UploadVisualMutation, SchemaTypes.UploadVisualMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.UploadVisualMutation, SchemaTypes.UploadVisualMutationVariables>(
    UploadVisualDocument,
    options
  );
}
export type UploadVisualMutationHookResult = ReturnType<typeof useUploadVisualMutation>;
export type UploadVisualMutationResult = Apollo.MutationResult<SchemaTypes.UploadVisualMutation>;
export type UploadVisualMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UploadVisualMutation,
  SchemaTypes.UploadVisualMutationVariables
>;
export const SendMessageToRoomDocument = gql`
    mutation sendMessageToRoom($messageData: RoomSendMessageInput!) {
  sendMessageToRoom(messageData: $messageData) {
    id
    message
    sender {
      id
      type
    }
    timestamp
    attachments {
      ...MessageAttachmentDetails
    }
  }
}
    ${MessageAttachmentDetailsFragmentDoc}`;
export type SendMessageToRoomMutationFn = Apollo.MutationFunction<
  SchemaTypes.SendMessageToRoomMutation,
  SchemaTypes.SendMessageToRoomMutationVariables
>;

/**
 * __useSendMessageToRoomMutation__
 *
 * To run a mutation, you first call `useSendMessageToRoomMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSendMessageToRoomMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [sendMessageToRoomMutation, { data, loading, error }] = useSendMessageToRoomMutation({
 *   variables: {
 *      messageData: // value for 'messageData'
 *   },
 * });
 */
export function useSendMessageToRoomMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SendMessageToRoomMutation,
    SchemaTypes.SendMessageToRoomMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SendMessageToRoomMutation, SchemaTypes.SendMessageToRoomMutationVariables>(
    SendMessageToRoomDocument,
    options
  );
}
export type SendMessageToRoomMutationHookResult = ReturnType<typeof useSendMessageToRoomMutation>;
export type SendMessageToRoomMutationResult = Apollo.MutationResult<SchemaTypes.SendMessageToRoomMutation>;
export type SendMessageToRoomMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SendMessageToRoomMutation,
  SchemaTypes.SendMessageToRoomMutationVariables
>;
export const UpdateCommunityGuidelinesDocument = gql`
    mutation UpdateCommunityGuidelines($communityGuidelinesData: UpdateCommunityGuidelinesEntityInput!) {
  updateCommunityGuidelines(communityGuidelinesData: $communityGuidelinesData) {
    ...CommunityGuidelinesDetails
  }
}
    ${CommunityGuidelinesDetailsFragmentDoc}`;
export type UpdateCommunityGuidelinesMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateCommunityGuidelinesMutation,
  SchemaTypes.UpdateCommunityGuidelinesMutationVariables
>;

/**
 * __useUpdateCommunityGuidelinesMutation__
 *
 * To run a mutation, you first call `useUpdateCommunityGuidelinesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateCommunityGuidelinesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateCommunityGuidelinesMutation, { data, loading, error }] = useUpdateCommunityGuidelinesMutation({
 *   variables: {
 *      communityGuidelinesData: // value for 'communityGuidelinesData'
 *   },
 * });
 */
export function useUpdateCommunityGuidelinesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateCommunityGuidelinesMutation,
    SchemaTypes.UpdateCommunityGuidelinesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.UpdateCommunityGuidelinesMutation,
    SchemaTypes.UpdateCommunityGuidelinesMutationVariables
  >(UpdateCommunityGuidelinesDocument, options);
}
export type UpdateCommunityGuidelinesMutationHookResult = ReturnType<typeof useUpdateCommunityGuidelinesMutation>;
export type UpdateCommunityGuidelinesMutationResult =
  Apollo.MutationResult<SchemaTypes.UpdateCommunityGuidelinesMutation>;
export type UpdateCommunityGuidelinesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateCommunityGuidelinesMutation,
  SchemaTypes.UpdateCommunityGuidelinesMutationVariables
>;
export const ActorDetailsDocument = gql`
    query ActorDetails($actorId: UUID!) {
  actor(id: $actorId) {
    id
    type
    nameID
    profile {
      id
      displayName
      url
    }
    ... on User {
      email
      firstName
      lastName
      phone
      isContactable
    }
    ... on Organization {
      contactEmail
      domain
      legalEntityName
    }
    ... on VirtualContributor {
      bodyOfKnowledgeType
    }
  }
}
    `;

/**
 * __useActorDetailsQuery__
 *
 * To run a query within a React component, call `useActorDetailsQuery` and pass it any options that fit your needs.
 * When your component renders, `useActorDetailsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useActorDetailsQuery({
 *   variables: {
 *      actorId: // value for 'actorId'
 *   },
 * });
 */
export function useActorDetailsQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.ActorDetailsQuery, SchemaTypes.ActorDetailsQueryVariables> &
    ({ variables: SchemaTypes.ActorDetailsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ActorDetailsQuery, SchemaTypes.ActorDetailsQueryVariables>(
    ActorDetailsDocument,
    options
  );
}
export function useActorDetailsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.ActorDetailsQuery, SchemaTypes.ActorDetailsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ActorDetailsQuery, SchemaTypes.ActorDetailsQueryVariables>(
    ActorDetailsDocument,
    options
  );
}
export function useActorDetailsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ActorDetailsQuery, SchemaTypes.ActorDetailsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ActorDetailsQuery, SchemaTypes.ActorDetailsQueryVariables>(
    ActorDetailsDocument,
    options
  );
}
export type ActorDetailsQueryHookResult = ReturnType<typeof useActorDetailsQuery>;
export type ActorDetailsLazyQueryHookResult = ReturnType<typeof useActorDetailsLazyQuery>;
export type ActorDetailsSuspenseQueryHookResult = ReturnType<typeof useActorDetailsSuspenseQuery>;
export type ActorDetailsQueryResult = Apollo.QueryResult<
  SchemaTypes.ActorDetailsQuery,
  SchemaTypes.ActorDetailsQueryVariables
>;
export function refetchActorDetailsQuery(variables: SchemaTypes.ActorDetailsQueryVariables) {
  return { query: ActorDetailsDocument, variables: variables };
}
export const AccountResourcesInfoDocument = gql`
    query AccountResourcesInfo($accountId: UUID!) {
  lookup {
    account(ID: $accountId) {
      id
      spaces {
        id
        visibility
        about {
          id
          profile {
            ...AccountResourceProfile
            tagset {
              id
              tags
            }
            cardBanner: visual(type: CARD) {
              ...VisualModel
            }
          }
        }
      }
      virtualContributors {
        id
        profile {
          ...AccountResourceProfile
        }
      }
      innovationPacks {
        id
        profile {
          ...AccountResourceProfile
        }
        templatesSet {
          id
          calloutTemplatesCount
          spaceTemplatesCount
          communityGuidelinesTemplatesCount
          postTemplatesCount
          whiteboardTemplatesCount
        }
      }
      innovationHubs {
        id
        nameID
        profile {
          ...AccountResourceProfile
          banner: visual(type: BANNER_WIDE) {
            ...VisualModel
          }
        }
        subdomain
      }
    }
  }
}
    ${AccountResourceProfileFragmentDoc}
${VisualModelFragmentDoc}`;

/**
 * __useAccountResourcesInfoQuery__
 *
 * To run a query within a React component, call `useAccountResourcesInfoQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountResourcesInfoQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountResourcesInfoQuery({
 *   variables: {
 *      accountId: // value for 'accountId'
 *   },
 * });
 */
export function useAccountResourcesInfoQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AccountResourcesInfoQuery,
    SchemaTypes.AccountResourcesInfoQueryVariables
  > &
    ({ variables: SchemaTypes.AccountResourcesInfoQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AccountResourcesInfoQuery, SchemaTypes.AccountResourcesInfoQueryVariables>(
    AccountResourcesInfoDocument,
    options
  );
}
export function useAccountResourcesInfoLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountResourcesInfoQuery,
    SchemaTypes.AccountResourcesInfoQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AccountResourcesInfoQuery, SchemaTypes.AccountResourcesInfoQueryVariables>(
    AccountResourcesInfoDocument,
    options
  );
}
export function useAccountResourcesInfoSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AccountResourcesInfoQuery,
        SchemaTypes.AccountResourcesInfoQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.AccountResourcesInfoQuery, SchemaTypes.AccountResourcesInfoQueryVariables>(
    AccountResourcesInfoDocument,
    options
  );
}
export type AccountResourcesInfoQueryHookResult = ReturnType<typeof useAccountResourcesInfoQuery>;
export type AccountResourcesInfoLazyQueryHookResult = ReturnType<typeof useAccountResourcesInfoLazyQuery>;
export type AccountResourcesInfoSuspenseQueryHookResult = ReturnType<typeof useAccountResourcesInfoSuspenseQuery>;
export type AccountResourcesInfoQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountResourcesInfoQuery,
  SchemaTypes.AccountResourcesInfoQueryVariables
>;
export function refetchAccountResourcesInfoQuery(variables: SchemaTypes.AccountResourcesInfoQueryVariables) {
  return { query: AccountResourcesInfoDocument, variables: variables };
}
export const SpaceContributionDetailsDocument = gql`
    query SpaceContributionDetails($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      level
      visibility
      about {
        id
        profile {
          id
          url
          displayName
          tagline
          avatar: visual(type: AVATAR) {
            ...VisualModel
          }
          cardBanner: visual(type: CARD) {
            ...VisualModel
          }
          tagset {
            id
            tags
          }
        }
        membership {
          roleSetID
          communityID
          leadUsers {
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
              tagsets {
                id
                tags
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
              location {
                id
                city
                country
              }
              tagsets {
                id
                tags
              }
            }
          }
        }
        isContentPublic
      }
    }
  }
}
    ${VisualModelFragmentDoc}`;

/**
 * __useSpaceContributionDetailsQuery__
 *
 * To run a query within a React component, call `useSpaceContributionDetailsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceContributionDetailsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceContributionDetailsQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceContributionDetailsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceContributionDetailsQuery,
    SchemaTypes.SpaceContributionDetailsQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceContributionDetailsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceContributionDetailsQuery, SchemaTypes.SpaceContributionDetailsQueryVariables>(
    SpaceContributionDetailsDocument,
    options
  );
}
export function useSpaceContributionDetailsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceContributionDetailsQuery,
    SchemaTypes.SpaceContributionDetailsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceContributionDetailsQuery,
    SchemaTypes.SpaceContributionDetailsQueryVariables
  >(SpaceContributionDetailsDocument, options);
}
export function useSpaceContributionDetailsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceContributionDetailsQuery,
        SchemaTypes.SpaceContributionDetailsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceContributionDetailsQuery,
    SchemaTypes.SpaceContributionDetailsQueryVariables
  >(SpaceContributionDetailsDocument, options);
}
export type SpaceContributionDetailsQueryHookResult = ReturnType<typeof useSpaceContributionDetailsQuery>;
export type SpaceContributionDetailsLazyQueryHookResult = ReturnType<typeof useSpaceContributionDetailsLazyQuery>;
export type SpaceContributionDetailsSuspenseQueryHookResult = ReturnType<
  typeof useSpaceContributionDetailsSuspenseQuery
>;
export type SpaceContributionDetailsQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceContributionDetailsQuery,
  SchemaTypes.SpaceContributionDetailsQueryVariables
>;
export function refetchSpaceContributionDetailsQuery(variables: SchemaTypes.SpaceContributionDetailsQueryVariables) {
  return { query: SpaceContributionDetailsDocument, variables: variables };
}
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
export const UserAccountDocument = gql`
    query UserAccount($userId: UUID!) {
  lookup {
    user(ID: $userId) {
      id
      profile {
        id
        displayName
      }
      account {
        id
      }
    }
  }
}
    `;

/**
 * __useUserAccountQuery__
 *
 * To run a query within a React component, call `useUserAccountQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserAccountQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserAccountQuery({
 *   variables: {
 *      userId: // value for 'userId'
 *   },
 * });
 */
export function useUserAccountQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.UserAccountQuery, SchemaTypes.UserAccountQueryVariables> &
    ({ variables: SchemaTypes.UserAccountQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserAccountQuery, SchemaTypes.UserAccountQueryVariables>(
    UserAccountDocument,
    options
  );
}
export function useUserAccountLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.UserAccountQuery, SchemaTypes.UserAccountQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserAccountQuery, SchemaTypes.UserAccountQueryVariables>(
    UserAccountDocument,
    options
  );
}
export function useUserAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UserAccountQuery, SchemaTypes.UserAccountQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UserAccountQuery, SchemaTypes.UserAccountQueryVariables>(
    UserAccountDocument,
    options
  );
}
export type UserAccountQueryHookResult = ReturnType<typeof useUserAccountQuery>;
export type UserAccountLazyQueryHookResult = ReturnType<typeof useUserAccountLazyQuery>;
export type UserAccountSuspenseQueryHookResult = ReturnType<typeof useUserAccountSuspenseQuery>;
export type UserAccountQueryResult = Apollo.QueryResult<
  SchemaTypes.UserAccountQuery,
  SchemaTypes.UserAccountQueryVariables
>;
export function refetchUserAccountQuery(variables: SchemaTypes.UserAccountQueryVariables) {
  return { query: UserAccountDocument, variables: variables };
}
export const AccountDeletionPreflightDocument = gql`
    query accountDeletionPreflight {
  me {
    accountDeletion {
      canDelete
      sessionFresh
      truncated
      externalSubscriptionLinked
      blockers {
        kind
        resourceID
        displayName
        url
        selfResolvable
      }
      totals {
        kind
        total
      }
    }
  }
}
    `;

/**
 * __useAccountDeletionPreflightQuery__
 *
 * To run a query within a React component, call `useAccountDeletionPreflightQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountDeletionPreflightQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountDeletionPreflightQuery({
 *   variables: {
 *   },
 * });
 */
export function useAccountDeletionPreflightQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.AccountDeletionPreflightQuery,
    SchemaTypes.AccountDeletionPreflightQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AccountDeletionPreflightQuery, SchemaTypes.AccountDeletionPreflightQueryVariables>(
    AccountDeletionPreflightDocument,
    options
  );
}
export function useAccountDeletionPreflightLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountDeletionPreflightQuery,
    SchemaTypes.AccountDeletionPreflightQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.AccountDeletionPreflightQuery,
    SchemaTypes.AccountDeletionPreflightQueryVariables
  >(AccountDeletionPreflightDocument, options);
}
export function useAccountDeletionPreflightSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AccountDeletionPreflightQuery,
        SchemaTypes.AccountDeletionPreflightQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.AccountDeletionPreflightQuery,
    SchemaTypes.AccountDeletionPreflightQueryVariables
  >(AccountDeletionPreflightDocument, options);
}
export type AccountDeletionPreflightQueryHookResult = ReturnType<typeof useAccountDeletionPreflightQuery>;
export type AccountDeletionPreflightLazyQueryHookResult = ReturnType<typeof useAccountDeletionPreflightLazyQuery>;
export type AccountDeletionPreflightSuspenseQueryHookResult = ReturnType<
  typeof useAccountDeletionPreflightSuspenseQuery
>;
export type AccountDeletionPreflightQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountDeletionPreflightQuery,
  SchemaTypes.AccountDeletionPreflightQueryVariables
>;
export function refetchAccountDeletionPreflightQuery(variables?: SchemaTypes.AccountDeletionPreflightQueryVariables) {
  return { query: AccountDeletionPreflightDocument, variables: variables };
}
export const UserDocument = gql`
    query user($id: UUID!) {
  lookup {
    user(ID: $id) {
      ...UserDetails
      authorization {
        id
        myPrivileges
      }
    }
  }
}
    ${UserDetailsFragmentDoc}`;

/**
 * __useUserQuery__
 *
 * To run a query within a React component, call `useUserQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useUserQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables> &
    ({ variables: SchemaTypes.UserQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables>(UserDocument, options);
}
export function useUserLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables>(UserDocument, options);
}
export function useUserSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables>(UserDocument, options);
}
export type UserQueryHookResult = ReturnType<typeof useUserQuery>;
export type UserLazyQueryHookResult = ReturnType<typeof useUserLazyQuery>;
export type UserSuspenseQueryHookResult = ReturnType<typeof useUserSuspenseQuery>;
export type UserQueryResult = Apollo.QueryResult<SchemaTypes.UserQuery, SchemaTypes.UserQueryVariables>;
export function refetchUserQuery(variables: SchemaTypes.UserQueryVariables) {
  return { query: UserDocument, variables: variables };
}
export const UpdateUserDocument = gql`
    mutation updateUser($input: UpdateUserInput!) {
  updateUser(userData: $input) {
    ...UserDetails
  }
}
    ${UserDetailsFragmentDoc}`;
export type UpdateUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateUserMutation,
  SchemaTypes.UpdateUserMutationVariables
>;

/**
 * __useUpdateUserMutation__
 *
 * To run a mutation, you first call `useUpdateUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateUserMutation, { data, loading, error }] = useUpdateUserMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useUpdateUserMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.UpdateUserMutation, SchemaTypes.UpdateUserMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.UpdateUserMutation, SchemaTypes.UpdateUserMutationVariables>(
    UpdateUserDocument,
    options
  );
}
export type UpdateUserMutationHookResult = ReturnType<typeof useUpdateUserMutation>;
export type UpdateUserMutationResult = Apollo.MutationResult<SchemaTypes.UpdateUserMutation>;
export type UpdateUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateUserMutation,
  SchemaTypes.UpdateUserMutationVariables
>;
export const UpdateUserSettingsDocument = gql`
    mutation updateUserSettings($settingsData: UpdateUserSettingsInput!) {
  updateUserSettings(settingsData: $settingsData) {
    id
    settings {
      id
      language
      languageOfferAnswered
      homeSpace {
        spaceID
        autoRedirect
      }
      dashboard {
        activityView
      }
      notification {
        user {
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
        }
        space {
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
          collaborationCalloutContributionCreated {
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
          admin {
            communityApplicationReceived {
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
        }
        platform {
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
          admin {
            userProfileCreated {
              email
              inApp
              push
            }
            userProfileRemoved {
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
            spaceCreated {
              email
              inApp
              push
            }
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
        virtualContributor {
          adminSpaceCommunityInvitation {
            email
            inApp
            push
          }
        }
      }
    }
  }
}
    `;
export type UpdateUserSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateUserSettingsMutation,
  SchemaTypes.UpdateUserSettingsMutationVariables
>;

/**
 * __useUpdateUserSettingsMutation__
 *
 * To run a mutation, you first call `useUpdateUserSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateUserSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateUserSettingsMutation, { data, loading, error }] = useUpdateUserSettingsMutation({
 *   variables: {
 *      settingsData: // value for 'settingsData'
 *   },
 * });
 */
export function useUpdateUserSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateUserSettingsMutation,
    SchemaTypes.UpdateUserSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.UpdateUserSettingsMutation, SchemaTypes.UpdateUserSettingsMutationVariables>(
    UpdateUserSettingsDocument,
    options
  );
}
export type UpdateUserSettingsMutationHookResult = ReturnType<typeof useUpdateUserSettingsMutation>;
export type UpdateUserSettingsMutationResult = Apollo.MutationResult<SchemaTypes.UpdateUserSettingsMutation>;
export type UpdateUserSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateUserSettingsMutation,
  SchemaTypes.UpdateUserSettingsMutationVariables
>;
export const UserSettingsDocument = gql`
    query userSettings($userID: UUID!) {
  lookup {
    user(ID: $userID) {
      id
      settings {
        ...userSettingsFragment
      }
    }
  }
}
    ${UserSettingsFragmentFragmentDoc}`;

/**
 * __useUserSettingsQuery__
 *
 * To run a query within a React component, call `useUserSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserSettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserSettingsQuery({
 *   variables: {
 *      userID: // value for 'userID'
 *   },
 * });
 */
export function useUserSettingsQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.UserSettingsQuery, SchemaTypes.UserSettingsQueryVariables> &
    ({ variables: SchemaTypes.UserSettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserSettingsQuery, SchemaTypes.UserSettingsQueryVariables>(
    UserSettingsDocument,
    options
  );
}
export function useUserSettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.UserSettingsQuery, SchemaTypes.UserSettingsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserSettingsQuery, SchemaTypes.UserSettingsQueryVariables>(
    UserSettingsDocument,
    options
  );
}
export function useUserSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UserSettingsQuery, SchemaTypes.UserSettingsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UserSettingsQuery, SchemaTypes.UserSettingsQueryVariables>(
    UserSettingsDocument,
    options
  );
}
export type UserSettingsQueryHookResult = ReturnType<typeof useUserSettingsQuery>;
export type UserSettingsLazyQueryHookResult = ReturnType<typeof useUserSettingsLazyQuery>;
export type UserSettingsSuspenseQueryHookResult = ReturnType<typeof useUserSettingsSuspenseQuery>;
export type UserSettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.UserSettingsQuery,
  SchemaTypes.UserSettingsQueryVariables
>;
export function refetchUserSettingsQuery(variables: SchemaTypes.UserSettingsQueryVariables) {
  return { query: UserSettingsDocument, variables: variables };
}
export const CurrentUserLightDocument = gql`
    query CurrentUserLight {
  me {
    user {
      ...UserDetailsLight
      settings {
        id
        designVersion
        language
        languageOfferAnswered
      }
      account {
        id
        authorization {
          id
          myPrivileges
        }
        license {
          id
          availableEntitlements
        }
      }
    }
  }
}
    ${UserDetailsLightFragmentDoc}`;

/**
 * __useCurrentUserLightQuery__
 *
 * To run a query within a React component, call `useCurrentUserLightQuery` and pass it any options that fit your needs.
 * When your component renders, `useCurrentUserLightQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCurrentUserLightQuery({
 *   variables: {
 *   },
 * });
 */
export function useCurrentUserLightQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.CurrentUserLightQuery, SchemaTypes.CurrentUserLightQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CurrentUserLightQuery, SchemaTypes.CurrentUserLightQueryVariables>(
    CurrentUserLightDocument,
    options
  );
}
export function useCurrentUserLightLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CurrentUserLightQuery,
    SchemaTypes.CurrentUserLightQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CurrentUserLightQuery, SchemaTypes.CurrentUserLightQueryVariables>(
    CurrentUserLightDocument,
    options
  );
}
export function useCurrentUserLightSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CurrentUserLightQuery, SchemaTypes.CurrentUserLightQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CurrentUserLightQuery, SchemaTypes.CurrentUserLightQueryVariables>(
    CurrentUserLightDocument,
    options
  );
}
export type CurrentUserLightQueryHookResult = ReturnType<typeof useCurrentUserLightQuery>;
export type CurrentUserLightLazyQueryHookResult = ReturnType<typeof useCurrentUserLightLazyQuery>;
export type CurrentUserLightSuspenseQueryHookResult = ReturnType<typeof useCurrentUserLightSuspenseQuery>;
export type CurrentUserLightQueryResult = Apollo.QueryResult<
  SchemaTypes.CurrentUserLightQuery,
  SchemaTypes.CurrentUserLightQueryVariables
>;
export function refetchCurrentUserLightQuery(variables?: SchemaTypes.CurrentUserLightQueryVariables) {
  return { query: CurrentUserLightDocument, variables: variables };
}
export const AiPersonaDocument = gql`
    query AiPersona($id: UUID!) {
  virtualContributor(ID: $id) {
    id
    aiPersona {
      id
      prompt
      engine
      externalConfig {
        apiKey
        assistantId
        model
      }
      promptGraph {
        start
        end
        edges {
          from
          to
        }
        state {
          title
          type
          properties {
            description
            name
            type
            optional
            items {
              title
              type
              properties {
                name
                type
              }
            }
          }
        }
        nodes {
          input_variables
          name
          prompt
          system
          output {
            title
            type
            properties {
              description
              name
              type
              optional
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useAiPersonaQuery__
 *
 * To run a query within a React component, call `useAiPersonaQuery` and pass it any options that fit your needs.
 * When your component renders, `useAiPersonaQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAiPersonaQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useAiPersonaQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables> &
    ({ variables: SchemaTypes.AiPersonaQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables>(AiPersonaDocument, options);
}
export function useAiPersonaLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables>(
    AiPersonaDocument,
    options
  );
}
export function useAiPersonaSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables>(
    AiPersonaDocument,
    options
  );
}
export type AiPersonaQueryHookResult = ReturnType<typeof useAiPersonaQuery>;
export type AiPersonaLazyQueryHookResult = ReturnType<typeof useAiPersonaLazyQuery>;
export type AiPersonaSuspenseQueryHookResult = ReturnType<typeof useAiPersonaSuspenseQuery>;
export type AiPersonaQueryResult = Apollo.QueryResult<SchemaTypes.AiPersonaQuery, SchemaTypes.AiPersonaQueryVariables>;
export function refetchAiPersonaQuery(variables: SchemaTypes.AiPersonaQueryVariables) {
  return { query: AiPersonaDocument, variables: variables };
}
export const VirtualContributorDocument = gql`
    query VirtualContributor($id: UUID!) {
  lookup {
    virtualContributor(ID: $id) {
      id
      authorization {
        id
        myPrivileges
      }
      platformSettings {
        promptGraphEditingEnabled
      }
      settings {
        privacy {
          knowledgeBaseContentVisible
        }
      }
      searchVisibility
      listedInStore
      status
      bodyOfKnowledgeID
      bodyOfKnowledgeType
      bodyOfKnowledgeDescription
      aiPersona {
        id
        engine
        prompt
      }
      profile {
        id
        displayName
        description
        tagline
        tagsets {
          ...TagsetDetails
        }
        url
        avatar: visual(type: AVATAR) {
          ...VisualModelFull
        }
        references {
          id
          name
          uri
          description
        }
      }
    }
  }
}
    ${TagsetDetailsFragmentDoc}
${VisualModelFullFragmentDoc}`;

/**
 * __useVirtualContributorQuery__
 *
 * To run a query within a React component, call `useVirtualContributorQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVirtualContributorQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorQuery,
    SchemaTypes.VirtualContributorQueryVariables
  > &
    ({ variables: SchemaTypes.VirtualContributorQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VirtualContributorQuery, SchemaTypes.VirtualContributorQueryVariables>(
    VirtualContributorDocument,
    options
  );
}
export function useVirtualContributorLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorQuery,
    SchemaTypes.VirtualContributorQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VirtualContributorQuery, SchemaTypes.VirtualContributorQueryVariables>(
    VirtualContributorDocument,
    options
  );
}
export function useVirtualContributorSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.VirtualContributorQuery, SchemaTypes.VirtualContributorQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.VirtualContributorQuery, SchemaTypes.VirtualContributorQueryVariables>(
    VirtualContributorDocument,
    options
  );
}
export type VirtualContributorQueryHookResult = ReturnType<typeof useVirtualContributorQuery>;
export type VirtualContributorLazyQueryHookResult = ReturnType<typeof useVirtualContributorLazyQuery>;
export type VirtualContributorSuspenseQueryHookResult = ReturnType<typeof useVirtualContributorSuspenseQuery>;
export type VirtualContributorQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorQuery,
  SchemaTypes.VirtualContributorQueryVariables
>;
export function refetchVirtualContributorQuery(variables: SchemaTypes.VirtualContributorQueryVariables) {
  return { query: VirtualContributorDocument, variables: variables };
}
export const VirtualContributorProviderDocument = gql`
    query VirtualContributorProvider($id: UUID!) {
  lookup {
    virtualContributor(ID: $id) {
      id
      provider {
        id
        profile {
          id
          displayName
          url
          location {
            country
            city
          }
          avatar: visual(type: AVATAR) {
            ...VisualModel
          }
          tagsets {
            id
            tags
          }
        }
      }
    }
  }
}
    ${VisualModelFragmentDoc}`;

/**
 * __useVirtualContributorProviderQuery__
 *
 * To run a query within a React component, call `useVirtualContributorProviderQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorProviderQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorProviderQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVirtualContributorProviderQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorProviderQuery,
    SchemaTypes.VirtualContributorProviderQueryVariables
  > &
    ({ variables: SchemaTypes.VirtualContributorProviderQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VirtualContributorProviderQuery,
    SchemaTypes.VirtualContributorProviderQueryVariables
  >(VirtualContributorProviderDocument, options);
}
export function useVirtualContributorProviderLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorProviderQuery,
    SchemaTypes.VirtualContributorProviderQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VirtualContributorProviderQuery,
    SchemaTypes.VirtualContributorProviderQueryVariables
  >(VirtualContributorProviderDocument, options);
}
export function useVirtualContributorProviderSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VirtualContributorProviderQuery,
        SchemaTypes.VirtualContributorProviderQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VirtualContributorProviderQuery,
    SchemaTypes.VirtualContributorProviderQueryVariables
  >(VirtualContributorProviderDocument, options);
}
export type VirtualContributorProviderQueryHookResult = ReturnType<typeof useVirtualContributorProviderQuery>;
export type VirtualContributorProviderLazyQueryHookResult = ReturnType<typeof useVirtualContributorProviderLazyQuery>;
export type VirtualContributorProviderSuspenseQueryHookResult = ReturnType<
  typeof useVirtualContributorProviderSuspenseQuery
>;
export type VirtualContributorProviderQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorProviderQuery,
  SchemaTypes.VirtualContributorProviderQueryVariables
>;
export function refetchVirtualContributorProviderQuery(
  variables: SchemaTypes.VirtualContributorProviderQueryVariables
) {
  return { query: VirtualContributorProviderDocument, variables: variables };
}
export const SpaceBodyOfKnowledgeAuthorizationPrivilegesDocument = gql`
    query SpaceBodyOfKnowledgeAuthorizationPrivileges($spaceId: UUID!) {
  lookup {
    myPrivileges {
      space(ID: $spaceId)
    }
  }
}
    `;

/**
 * __useSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery__
 *
 * To run a query within a React component, call `useSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
  > &
    (
      | { variables: SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables; skip?: boolean }
      | { skip: boolean }
    )
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
  >(SpaceBodyOfKnowledgeAuthorizationPrivilegesDocument, options);
}
export function useSpaceBodyOfKnowledgeAuthorizationPrivilegesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
  >(SpaceBodyOfKnowledgeAuthorizationPrivilegesDocument, options);
}
export function useSpaceBodyOfKnowledgeAuthorizationPrivilegesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
        SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
  >(SpaceBodyOfKnowledgeAuthorizationPrivilegesDocument, options);
}
export type SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryHookResult = ReturnType<
  typeof useSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery
>;
export type SpaceBodyOfKnowledgeAuthorizationPrivilegesLazyQueryHookResult = ReturnType<
  typeof useSpaceBodyOfKnowledgeAuthorizationPrivilegesLazyQuery
>;
export type SpaceBodyOfKnowledgeAuthorizationPrivilegesSuspenseQueryHookResult = ReturnType<
  typeof useSpaceBodyOfKnowledgeAuthorizationPrivilegesSuspenseQuery
>;
export type SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery,
  SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
>;
export function refetchSpaceBodyOfKnowledgeAuthorizationPrivilegesQuery(
  variables: SchemaTypes.SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables
) {
  return { query: SpaceBodyOfKnowledgeAuthorizationPrivilegesDocument, variables: variables };
}
export const SpaceBodyOfKnowledgeAboutDocument = gql`
    query SpaceBodyOfKnowledgeAbout($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      about {
        ...SpaceAboutLight
      }
    }
  }
}
    ${SpaceAboutLightFragmentDoc}`;

/**
 * __useSpaceBodyOfKnowledgeAboutQuery__
 *
 * To run a query within a React component, call `useSpaceBodyOfKnowledgeAboutQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceBodyOfKnowledgeAboutQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceBodyOfKnowledgeAboutQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceBodyOfKnowledgeAboutQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
  >(SpaceBodyOfKnowledgeAboutDocument, options);
}
export function useSpaceBodyOfKnowledgeAboutLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
  >(SpaceBodyOfKnowledgeAboutDocument, options);
}
export function useSpaceBodyOfKnowledgeAboutSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
        SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
    SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
  >(SpaceBodyOfKnowledgeAboutDocument, options);
}
export type SpaceBodyOfKnowledgeAboutQueryHookResult = ReturnType<typeof useSpaceBodyOfKnowledgeAboutQuery>;
export type SpaceBodyOfKnowledgeAboutLazyQueryHookResult = ReturnType<typeof useSpaceBodyOfKnowledgeAboutLazyQuery>;
export type SpaceBodyOfKnowledgeAboutSuspenseQueryHookResult = ReturnType<
  typeof useSpaceBodyOfKnowledgeAboutSuspenseQuery
>;
export type SpaceBodyOfKnowledgeAboutQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceBodyOfKnowledgeAboutQuery,
  SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables
>;
export function refetchSpaceBodyOfKnowledgeAboutQuery(variables: SchemaTypes.SpaceBodyOfKnowledgeAboutQueryVariables) {
  return { query: SpaceBodyOfKnowledgeAboutDocument, variables: variables };
}
export const VirtualContributorProfileWithModelCardDocument = gql`
    query VirtualContributorProfileWithModelCard($id: UUID!) {
  lookup {
    virtualContributor(ID: $id) {
      id
      authorization {
        id
        myPrivileges
      }
      settings {
        privacy {
          knowledgeBaseContentVisible
        }
      }
      searchVisibility
      listedInStore
      status
      ...VirtualContributorWithModelCard
      profile {
        id
        displayName
        description
        tagline
        tagsets {
          ...TagsetDetails
        }
        url
        avatar: visual(type: AVATAR) {
          ...VisualModel
        }
        references {
          id
          name
          uri
          description
        }
      }
      provider {
        id
        profile {
          id
          displayName
          description
          tagline
          url
          avatar: visual(type: AVATAR) {
            ...VisualModel
          }
        }
      }
    }
  }
}
    ${VirtualContributorWithModelCardFragmentDoc}
${TagsetDetailsFragmentDoc}
${VisualModelFragmentDoc}`;

/**
 * __useVirtualContributorProfileWithModelCardQuery__
 *
 * To run a query within a React component, call `useVirtualContributorProfileWithModelCardQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorProfileWithModelCardQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorProfileWithModelCardQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVirtualContributorProfileWithModelCardQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorProfileWithModelCardQuery,
    SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
  > &
    (
      | { variables: SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables; skip?: boolean }
      | { skip: boolean }
    )
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VirtualContributorProfileWithModelCardQuery,
    SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
  >(VirtualContributorProfileWithModelCardDocument, options);
}
export function useVirtualContributorProfileWithModelCardLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorProfileWithModelCardQuery,
    SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VirtualContributorProfileWithModelCardQuery,
    SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
  >(VirtualContributorProfileWithModelCardDocument, options);
}
export function useVirtualContributorProfileWithModelCardSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VirtualContributorProfileWithModelCardQuery,
        SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VirtualContributorProfileWithModelCardQuery,
    SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
  >(VirtualContributorProfileWithModelCardDocument, options);
}
export type VirtualContributorProfileWithModelCardQueryHookResult = ReturnType<
  typeof useVirtualContributorProfileWithModelCardQuery
>;
export type VirtualContributorProfileWithModelCardLazyQueryHookResult = ReturnType<
  typeof useVirtualContributorProfileWithModelCardLazyQuery
>;
export type VirtualContributorProfileWithModelCardSuspenseQueryHookResult = ReturnType<
  typeof useVirtualContributorProfileWithModelCardSuspenseQuery
>;
export type VirtualContributorProfileWithModelCardQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorProfileWithModelCardQuery,
  SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
>;
export function refetchVirtualContributorProfileWithModelCardQuery(
  variables: SchemaTypes.VirtualContributorProfileWithModelCardQueryVariables
) {
  return { query: VirtualContributorProfileWithModelCardDocument, variables: variables };
}
export const UpdateAiPersonaDocument = gql`
    mutation updateAiPersona($aiPersonaData: UpdateAiPersonaInput!) {
  aiServerUpdateAiPersona(aiPersonaData: $aiPersonaData) {
    id
    prompt
    promptGraph {
      start
      end
      edges {
        from
        to
      }
      state {
        title
        type
        properties {
          description
          name
          type
          optional
        }
      }
      nodes {
        input_variables
        name
        prompt
        system
        output {
          title
          type
          properties {
            description
            name
            type
            optional
          }
        }
      }
    }
    externalConfig {
      apiKey
    }
  }
}
    `;
export type UpdateAiPersonaMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateAiPersonaMutation,
  SchemaTypes.UpdateAiPersonaMutationVariables
>;

/**
 * __useUpdateAiPersonaMutation__
 *
 * To run a mutation, you first call `useUpdateAiPersonaMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateAiPersonaMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateAiPersonaMutation, { data, loading, error }] = useUpdateAiPersonaMutation({
 *   variables: {
 *      aiPersonaData: // value for 'aiPersonaData'
 *   },
 * });
 */
export function useUpdateAiPersonaMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateAiPersonaMutation,
    SchemaTypes.UpdateAiPersonaMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.UpdateAiPersonaMutation, SchemaTypes.UpdateAiPersonaMutationVariables>(
    UpdateAiPersonaDocument,
    options
  );
}
export type UpdateAiPersonaMutationHookResult = ReturnType<typeof useUpdateAiPersonaMutation>;
export type UpdateAiPersonaMutationResult = Apollo.MutationResult<SchemaTypes.UpdateAiPersonaMutation>;
export type UpdateAiPersonaMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateAiPersonaMutation,
  SchemaTypes.UpdateAiPersonaMutationVariables
>;
export const RefreshBodyOfKnowledgeDocument = gql`
    mutation refreshBodyOfKnowledge($refreshData: RefreshVirtualContributorBodyOfKnowledgeInput!) {
  refreshVirtualContributorBodyOfKnowledge(refreshData: $refreshData)
}
    `;
export type RefreshBodyOfKnowledgeMutationFn = Apollo.MutationFunction<
  SchemaTypes.RefreshBodyOfKnowledgeMutation,
  SchemaTypes.RefreshBodyOfKnowledgeMutationVariables
>;

/**
 * __useRefreshBodyOfKnowledgeMutation__
 *
 * To run a mutation, you first call `useRefreshBodyOfKnowledgeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRefreshBodyOfKnowledgeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [refreshBodyOfKnowledgeMutation, { data, loading, error }] = useRefreshBodyOfKnowledgeMutation({
 *   variables: {
 *      refreshData: // value for 'refreshData'
 *   },
 * });
 */
export function useRefreshBodyOfKnowledgeMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RefreshBodyOfKnowledgeMutation,
    SchemaTypes.RefreshBodyOfKnowledgeMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RefreshBodyOfKnowledgeMutation,
    SchemaTypes.RefreshBodyOfKnowledgeMutationVariables
  >(RefreshBodyOfKnowledgeDocument, options);
}
export type RefreshBodyOfKnowledgeMutationHookResult = ReturnType<typeof useRefreshBodyOfKnowledgeMutation>;
export type RefreshBodyOfKnowledgeMutationResult = Apollo.MutationResult<SchemaTypes.RefreshBodyOfKnowledgeMutation>;
export type RefreshBodyOfKnowledgeMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RefreshBodyOfKnowledgeMutation,
  SchemaTypes.RefreshBodyOfKnowledgeMutationVariables
>;
export const UpdateVirtualContributorDocument = gql`
    mutation UpdateVirtualContributor($virtualContributorData: UpdateVirtualContributorInput!) {
  updateVirtualContributor(virtualContributorData: $virtualContributorData) {
    id
    listedInStore
    status
    searchVisibility
    settings {
      privacy {
        knowledgeBaseContentVisible
      }
    }
    profile {
      id
      tagline
      tagsets {
        ...TagsetDetails
      }
      displayName
      description
      references {
        id
        name
        uri
        description
      }
    }
  }
}
    ${TagsetDetailsFragmentDoc}`;
export type UpdateVirtualContributorMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateVirtualContributorMutation,
  SchemaTypes.UpdateVirtualContributorMutationVariables
>;

/**
 * __useUpdateVirtualContributorMutation__
 *
 * To run a mutation, you first call `useUpdateVirtualContributorMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateVirtualContributorMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateVirtualContributorMutation, { data, loading, error }] = useUpdateVirtualContributorMutation({
 *   variables: {
 *      virtualContributorData: // value for 'virtualContributorData'
 *   },
 * });
 */
export function useUpdateVirtualContributorMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateVirtualContributorMutation,
    SchemaTypes.UpdateVirtualContributorMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.UpdateVirtualContributorMutation,
    SchemaTypes.UpdateVirtualContributorMutationVariables
  >(UpdateVirtualContributorDocument, options);
}
export type UpdateVirtualContributorMutationHookResult = ReturnType<typeof useUpdateVirtualContributorMutation>;
export type UpdateVirtualContributorMutationResult =
  Apollo.MutationResult<SchemaTypes.UpdateVirtualContributorMutation>;
export type UpdateVirtualContributorMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateVirtualContributorMutation,
  SchemaTypes.UpdateVirtualContributorMutationVariables
>;
export const UpdateVirtualContributorPlatformSettingsDocument = gql`
    mutation UpdateVirtualContributorPlatformSettings($settingsData: UpdateVirtualContributorPlatformSettingsInput!) {
  updateVirtualContributorPlatformSettings(settingsData: $settingsData) {
    id
    aiPersona {
      id
    }
    platformSettings {
      promptGraphEditingEnabled
    }
  }
}
    `;
export type UpdateVirtualContributorPlatformSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateVirtualContributorPlatformSettingsMutation,
  SchemaTypes.UpdateVirtualContributorPlatformSettingsMutationVariables
>;

/**
 * __useUpdateVirtualContributorPlatformSettingsMutation__
 *
 * To run a mutation, you first call `useUpdateVirtualContributorPlatformSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateVirtualContributorPlatformSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateVirtualContributorPlatformSettingsMutation, { data, loading, error }] = useUpdateVirtualContributorPlatformSettingsMutation({
 *   variables: {
 *      settingsData: // value for 'settingsData'
 *   },
 * });
 */
export function useUpdateVirtualContributorPlatformSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateVirtualContributorPlatformSettingsMutation,
    SchemaTypes.UpdateVirtualContributorPlatformSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.UpdateVirtualContributorPlatformSettingsMutation,
    SchemaTypes.UpdateVirtualContributorPlatformSettingsMutationVariables
  >(UpdateVirtualContributorPlatformSettingsDocument, options);
}
export type UpdateVirtualContributorPlatformSettingsMutationHookResult = ReturnType<
  typeof useUpdateVirtualContributorPlatformSettingsMutation
>;
export type UpdateVirtualContributorPlatformSettingsMutationResult =
  Apollo.MutationResult<SchemaTypes.UpdateVirtualContributorPlatformSettingsMutation>;
export type UpdateVirtualContributorPlatformSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateVirtualContributorPlatformSettingsMutation,
  SchemaTypes.UpdateVirtualContributorPlatformSettingsMutationVariables
>;
export const UpdateVirtualContributorSettingsDocument = gql`
    mutation UpdateVirtualContributorSettings($settingsData: UpdateVirtualContributorSettingsInput!) {
  updateVirtualContributorSettings(settingsData: $settingsData) {
    id
    listedInStore
    status
    searchVisibility
    settings {
      privacy {
        knowledgeBaseContentVisible
      }
    }
    profile {
      id
      tagline
      tagsets {
        ...TagsetDetails
      }
      displayName
      description
      references {
        id
        name
        uri
        description
      }
    }
  }
}
    ${TagsetDetailsFragmentDoc}`;
export type UpdateVirtualContributorSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateVirtualContributorSettingsMutation,
  SchemaTypes.UpdateVirtualContributorSettingsMutationVariables
>;

/**
 * __useUpdateVirtualContributorSettingsMutation__
 *
 * To run a mutation, you first call `useUpdateVirtualContributorSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateVirtualContributorSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateVirtualContributorSettingsMutation, { data, loading, error }] = useUpdateVirtualContributorSettingsMutation({
 *   variables: {
 *      settingsData: // value for 'settingsData'
 *   },
 * });
 */
export function useUpdateVirtualContributorSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateVirtualContributorSettingsMutation,
    SchemaTypes.UpdateVirtualContributorSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.UpdateVirtualContributorSettingsMutation,
    SchemaTypes.UpdateVirtualContributorSettingsMutationVariables
  >(UpdateVirtualContributorSettingsDocument, options);
}
export type UpdateVirtualContributorSettingsMutationHookResult = ReturnType<
  typeof useUpdateVirtualContributorSettingsMutation
>;
export type UpdateVirtualContributorSettingsMutationResult =
  Apollo.MutationResult<SchemaTypes.UpdateVirtualContributorSettingsMutation>;
export type UpdateVirtualContributorSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateVirtualContributorSettingsMutation,
  SchemaTypes.UpdateVirtualContributorSettingsMutationVariables
>;
export const VirtualContributorKnowledgeBaseLastUpdatedDocument = gql`
    query VirtualContributorKnowledgeBaseLastUpdated($id: UUID!) {
  virtualContributor(ID: $id) {
    id
    aiPersona {
      id
      bodyOfKnowledgeLastUpdated
    }
  }
}
    `;

/**
 * __useVirtualContributorKnowledgeBaseLastUpdatedQuery__
 *
 * To run a query within a React component, call `useVirtualContributorKnowledgeBaseLastUpdatedQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorKnowledgeBaseLastUpdatedQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorKnowledgeBaseLastUpdatedQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVirtualContributorKnowledgeBaseLastUpdatedQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
  > &
    (
      | { variables: SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables; skip?: boolean }
      | { skip: boolean }
    )
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
  >(VirtualContributorKnowledgeBaseLastUpdatedDocument, options);
}
export function useVirtualContributorKnowledgeBaseLastUpdatedLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
  >(VirtualContributorKnowledgeBaseLastUpdatedDocument, options);
}
export function useVirtualContributorKnowledgeBaseLastUpdatedSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
        SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
  >(VirtualContributorKnowledgeBaseLastUpdatedDocument, options);
}
export type VirtualContributorKnowledgeBaseLastUpdatedQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgeBaseLastUpdatedQuery
>;
export type VirtualContributorKnowledgeBaseLastUpdatedLazyQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgeBaseLastUpdatedLazyQuery
>;
export type VirtualContributorKnowledgeBaseLastUpdatedSuspenseQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgeBaseLastUpdatedSuspenseQuery
>;
export type VirtualContributorKnowledgeBaseLastUpdatedQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQuery,
  SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
>;
export function refetchVirtualContributorKnowledgeBaseLastUpdatedQuery(
  variables: SchemaTypes.VirtualContributorKnowledgeBaseLastUpdatedQueryVariables
) {
  return { query: VirtualContributorKnowledgeBaseLastUpdatedDocument, variables: variables };
}
export const VirtualContributorKnowledgeBaseDocument = gql`
    query VirtualContributorKnowledgeBase($id: UUID!) {
  virtualContributor(ID: $id) {
    id
    knowledgeBase {
      id
      authorization {
        id
        myPrivileges
      }
      profile {
        id
        displayName
        description
      }
      calloutsSet {
        id
      }
    }
  }
}
    `;

/**
 * __useVirtualContributorKnowledgeBaseQuery__
 *
 * To run a query within a React component, call `useVirtualContributorKnowledgeBaseQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorKnowledgeBaseQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorKnowledgeBaseQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVirtualContributorKnowledgeBaseQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorKnowledgeBaseQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
  > &
    ({ variables: SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VirtualContributorKnowledgeBaseQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
  >(VirtualContributorKnowledgeBaseDocument, options);
}
export function useVirtualContributorKnowledgeBaseLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorKnowledgeBaseQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VirtualContributorKnowledgeBaseQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
  >(VirtualContributorKnowledgeBaseDocument, options);
}
export function useVirtualContributorKnowledgeBaseSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VirtualContributorKnowledgeBaseQuery,
        SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VirtualContributorKnowledgeBaseQuery,
    SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
  >(VirtualContributorKnowledgeBaseDocument, options);
}
export type VirtualContributorKnowledgeBaseQueryHookResult = ReturnType<typeof useVirtualContributorKnowledgeBaseQuery>;
export type VirtualContributorKnowledgeBaseLazyQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgeBaseLazyQuery
>;
export type VirtualContributorKnowledgeBaseSuspenseQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgeBaseSuspenseQuery
>;
export type VirtualContributorKnowledgeBaseQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorKnowledgeBaseQuery,
  SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
>;
export function refetchVirtualContributorKnowledgeBaseQuery(
  variables: SchemaTypes.VirtualContributorKnowledgeBaseQueryVariables
) {
  return { query: VirtualContributorKnowledgeBaseDocument, variables: variables };
}
export const VirtualContributorKnowledgePrivilegesDocument = gql`
    query VirtualContributorKnowledgePrivileges($id: UUID!) {
  virtualContributor(ID: $id) {
    id
    knowledgeBase {
      id
      authorization {
        id
        myPrivileges
      }
    }
  }
}
    `;

/**
 * __useVirtualContributorKnowledgePrivilegesQuery__
 *
 * To run a query within a React component, call `useVirtualContributorKnowledgePrivilegesQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorKnowledgePrivilegesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorKnowledgePrivilegesQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVirtualContributorKnowledgePrivilegesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
    SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
  > &
    ({ variables: SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
    SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
  >(VirtualContributorKnowledgePrivilegesDocument, options);
}
export function useVirtualContributorKnowledgePrivilegesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
    SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
    SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
  >(VirtualContributorKnowledgePrivilegesDocument, options);
}
export function useVirtualContributorKnowledgePrivilegesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
        SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
    SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
  >(VirtualContributorKnowledgePrivilegesDocument, options);
}
export type VirtualContributorKnowledgePrivilegesQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgePrivilegesQuery
>;
export type VirtualContributorKnowledgePrivilegesLazyQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgePrivilegesLazyQuery
>;
export type VirtualContributorKnowledgePrivilegesSuspenseQueryHookResult = ReturnType<
  typeof useVirtualContributorKnowledgePrivilegesSuspenseQuery
>;
export type VirtualContributorKnowledgePrivilegesQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorKnowledgePrivilegesQuery,
  SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
>;
export function refetchVirtualContributorKnowledgePrivilegesQuery(
  variables: SchemaTypes.VirtualContributorKnowledgePrivilegesQueryVariables
) {
  return { query: VirtualContributorKnowledgePrivilegesDocument, variables: variables };
}
export const VcMembershipsDocument = gql`
    query VCMemberships($virtualContributorId: UUID!) {
  lookup {
    virtualContributor(ID: $virtualContributorId) {
      id
      authorization {
        id
        myPrivileges
      }
    }
  }
  rolesVirtualContributor(rolesData: {actorID: $virtualContributorId}) {
    spaces {
      id
      subspaces {
        id
        level
      }
    }
  }
  me {
    id
    communityInvitations(states: ["invited"]) {
      ...InvitationData
    }
  }
}
    ${InvitationDataFragmentDoc}`;

/**
 * __useVcMembershipsQuery__
 *
 * To run a query within a React component, call `useVcMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useVcMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVcMembershipsQuery({
 *   variables: {
 *      virtualContributorId: // value for 'virtualContributorId'
 *   },
 * });
 */
export function useVcMembershipsQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.VcMembershipsQuery, SchemaTypes.VcMembershipsQueryVariables> &
    ({ variables: SchemaTypes.VcMembershipsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VcMembershipsQuery, SchemaTypes.VcMembershipsQueryVariables>(
    VcMembershipsDocument,
    options
  );
}
export function useVcMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.VcMembershipsQuery, SchemaTypes.VcMembershipsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VcMembershipsQuery, SchemaTypes.VcMembershipsQueryVariables>(
    VcMembershipsDocument,
    options
  );
}
export function useVcMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.VcMembershipsQuery, SchemaTypes.VcMembershipsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.VcMembershipsQuery, SchemaTypes.VcMembershipsQueryVariables>(
    VcMembershipsDocument,
    options
  );
}
export type VcMembershipsQueryHookResult = ReturnType<typeof useVcMembershipsQuery>;
export type VcMembershipsLazyQueryHookResult = ReturnType<typeof useVcMembershipsLazyQuery>;
export type VcMembershipsSuspenseQueryHookResult = ReturnType<typeof useVcMembershipsSuspenseQuery>;
export type VcMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.VcMembershipsQuery,
  SchemaTypes.VcMembershipsQueryVariables
>;
export function refetchVcMembershipsQuery(variables: SchemaTypes.VcMembershipsQueryVariables) {
  return { query: VcMembershipsDocument, variables: variables };
}
export const BannerInnovationHubDocument = gql`
    query BannerInnovationHub($subdomain: String) {
  platform {
    id
    innovationHub(subdomain: $subdomain) {
      id
      profile {
        id
        displayName
      }
      spaceListFilter {
        id
      }
    }
  }
}
    `;

/**
 * __useBannerInnovationHubQuery__
 *
 * To run a query within a React component, call `useBannerInnovationHubQuery` and pass it any options that fit your needs.
 * When your component renders, `useBannerInnovationHubQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useBannerInnovationHubQuery({
 *   variables: {
 *      subdomain: // value for 'subdomain'
 *   },
 * });
 */
export function useBannerInnovationHubQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.BannerInnovationHubQuery,
    SchemaTypes.BannerInnovationHubQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.BannerInnovationHubQuery, SchemaTypes.BannerInnovationHubQueryVariables>(
    BannerInnovationHubDocument,
    options
  );
}
export function useBannerInnovationHubLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.BannerInnovationHubQuery,
    SchemaTypes.BannerInnovationHubQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.BannerInnovationHubQuery, SchemaTypes.BannerInnovationHubQueryVariables>(
    BannerInnovationHubDocument,
    options
  );
}
export function useBannerInnovationHubSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.BannerInnovationHubQuery,
        SchemaTypes.BannerInnovationHubQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.BannerInnovationHubQuery, SchemaTypes.BannerInnovationHubQueryVariables>(
    BannerInnovationHubDocument,
    options
  );
}
export type BannerInnovationHubQueryHookResult = ReturnType<typeof useBannerInnovationHubQuery>;
export type BannerInnovationHubLazyQueryHookResult = ReturnType<typeof useBannerInnovationHubLazyQuery>;
export type BannerInnovationHubSuspenseQueryHookResult = ReturnType<typeof useBannerInnovationHubSuspenseQuery>;
export type BannerInnovationHubQueryResult = Apollo.QueryResult<
  SchemaTypes.BannerInnovationHubQuery,
  SchemaTypes.BannerInnovationHubQueryVariables
>;
export function refetchBannerInnovationHubQuery(variables?: SchemaTypes.BannerInnovationHubQueryVariables) {
  return { query: BannerInnovationHubDocument, variables: variables };
}
export const InnovationHubByIdDocument = gql`
    query InnovationHubById($id: UUID!) {
  platform {
    id
    innovationHub(id: $id) {
      ...InnovationHubHomeInnovationHub
    }
  }
}
    ${InnovationHubHomeInnovationHubFragmentDoc}`;

/**
 * __useInnovationHubByIdQuery__
 *
 * To run a query within a React component, call `useInnovationHubByIdQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationHubByIdQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationHubByIdQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useInnovationHubByIdQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationHubByIdQuery,
    SchemaTypes.InnovationHubByIdQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationHubByIdQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.InnovationHubByIdQuery, SchemaTypes.InnovationHubByIdQueryVariables>(
    InnovationHubByIdDocument,
    options
  );
}
export function useInnovationHubByIdLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationHubByIdQuery,
    SchemaTypes.InnovationHubByIdQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.InnovationHubByIdQuery, SchemaTypes.InnovationHubByIdQueryVariables>(
    InnovationHubByIdDocument,
    options
  );
}
export function useInnovationHubByIdSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.InnovationHubByIdQuery, SchemaTypes.InnovationHubByIdQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.InnovationHubByIdQuery, SchemaTypes.InnovationHubByIdQueryVariables>(
    InnovationHubByIdDocument,
    options
  );
}
export type InnovationHubByIdQueryHookResult = ReturnType<typeof useInnovationHubByIdQuery>;
export type InnovationHubByIdLazyQueryHookResult = ReturnType<typeof useInnovationHubByIdLazyQuery>;
export type InnovationHubByIdSuspenseQueryHookResult = ReturnType<typeof useInnovationHubByIdSuspenseQuery>;
export type InnovationHubByIdQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationHubByIdQuery,
  SchemaTypes.InnovationHubByIdQueryVariables
>;
export function refetchInnovationHubByIdQuery(variables: SchemaTypes.InnovationHubByIdQueryVariables) {
  return { query: InnovationHubByIdDocument, variables: variables };
}
export const DashboardSpacesDocument = gql`
    query DashboardSpaces($visibilities: [SpaceVisibility!] = [ACTIVE]) {
  spaces(filter: {visibilities: $visibilities}) {
    ...SpaceCard
  }
}
    ${SpaceCardFragmentDoc}`;

/**
 * __useDashboardSpacesQuery__
 *
 * To run a query within a React component, call `useDashboardSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useDashboardSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDashboardSpacesQuery({
 *   variables: {
 *      visibilities: // value for 'visibilities'
 *   },
 * });
 */
export function useDashboardSpacesQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.DashboardSpacesQuery, SchemaTypes.DashboardSpacesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.DashboardSpacesQuery, SchemaTypes.DashboardSpacesQueryVariables>(
    DashboardSpacesDocument,
    options
  );
}
export function useDashboardSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.DashboardSpacesQuery, SchemaTypes.DashboardSpacesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.DashboardSpacesQuery, SchemaTypes.DashboardSpacesQueryVariables>(
    DashboardSpacesDocument,
    options
  );
}
export function useDashboardSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.DashboardSpacesQuery, SchemaTypes.DashboardSpacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.DashboardSpacesQuery, SchemaTypes.DashboardSpacesQueryVariables>(
    DashboardSpacesDocument,
    options
  );
}
export type DashboardSpacesQueryHookResult = ReturnType<typeof useDashboardSpacesQuery>;
export type DashboardSpacesLazyQueryHookResult = ReturnType<typeof useDashboardSpacesLazyQuery>;
export type DashboardSpacesSuspenseQueryHookResult = ReturnType<typeof useDashboardSpacesSuspenseQuery>;
export type DashboardSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.DashboardSpacesQuery,
  SchemaTypes.DashboardSpacesQueryVariables
>;
export function refetchDashboardSpacesQuery(variables?: SchemaTypes.DashboardSpacesQueryVariables) {
  return { query: DashboardSpacesDocument, variables: variables };
}
export const UpdateInnovationHubDocument = gql`
    mutation updateInnovationHub($hubData: UpdateInnovationHubInput!) {
  updateInnovationHub(updateData: $hubData) {
    ...InnovationHubSettings
  }
}
    ${InnovationHubSettingsFragmentDoc}`;
export type UpdateInnovationHubMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateInnovationHubMutation,
  SchemaTypes.UpdateInnovationHubMutationVariables
>;

/**
 * __useUpdateInnovationHubMutation__
 *
 * To run a mutation, you first call `useUpdateInnovationHubMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateInnovationHubMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateInnovationHubMutation, { data, loading, error }] = useUpdateInnovationHubMutation({
 *   variables: {
 *      hubData: // value for 'hubData'
 *   },
 * });
 */
export function useUpdateInnovationHubMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateInnovationHubMutation,
    SchemaTypes.UpdateInnovationHubMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.UpdateInnovationHubMutation, SchemaTypes.UpdateInnovationHubMutationVariables>(
    UpdateInnovationHubDocument,
    options
  );
}
export type UpdateInnovationHubMutationHookResult = ReturnType<typeof useUpdateInnovationHubMutation>;
export type UpdateInnovationHubMutationResult = Apollo.MutationResult<SchemaTypes.UpdateInnovationHubMutation>;
export type UpdateInnovationHubMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateInnovationHubMutation,
  SchemaTypes.UpdateInnovationHubMutationVariables
>;
export const InnovationHubSettingsDocument = gql`
    query InnovationHubSettings($innovationHubId: UUID!) {
  platform {
    id
    innovationHub(id: $innovationHubId) {
      ...InnovationHubSettings
    }
  }
}
    ${InnovationHubSettingsFragmentDoc}`;

/**
 * __useInnovationHubSettingsQuery__
 *
 * To run a query within a React component, call `useInnovationHubSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationHubSettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationHubSettingsQuery({
 *   variables: {
 *      innovationHubId: // value for 'innovationHubId'
 *   },
 * });
 */
export function useInnovationHubSettingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationHubSettingsQuery,
    SchemaTypes.InnovationHubSettingsQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationHubSettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.InnovationHubSettingsQuery, SchemaTypes.InnovationHubSettingsQueryVariables>(
    InnovationHubSettingsDocument,
    options
  );
}
export function useInnovationHubSettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationHubSettingsQuery,
    SchemaTypes.InnovationHubSettingsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.InnovationHubSettingsQuery, SchemaTypes.InnovationHubSettingsQueryVariables>(
    InnovationHubSettingsDocument,
    options
  );
}
export function useInnovationHubSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationHubSettingsQuery,
        SchemaTypes.InnovationHubSettingsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationHubSettingsQuery,
    SchemaTypes.InnovationHubSettingsQueryVariables
  >(InnovationHubSettingsDocument, options);
}
export type InnovationHubSettingsQueryHookResult = ReturnType<typeof useInnovationHubSettingsQuery>;
export type InnovationHubSettingsLazyQueryHookResult = ReturnType<typeof useInnovationHubSettingsLazyQuery>;
export type InnovationHubSettingsSuspenseQueryHookResult = ReturnType<typeof useInnovationHubSettingsSuspenseQuery>;
export type InnovationHubSettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationHubSettingsQuery,
  SchemaTypes.InnovationHubSettingsQueryVariables
>;
export function refetchInnovationHubSettingsQuery(variables: SchemaTypes.InnovationHubSettingsQueryVariables) {
  return { query: InnovationHubSettingsDocument, variables: variables };
}
export const InnovationHubDocument = gql`
    query InnovationHub($subdomain: String) {
  platform {
    id
    innovationHub(subdomain: $subdomain) {
      ...InnovationHubHomeInnovationHub
    }
  }
}
    ${InnovationHubHomeInnovationHubFragmentDoc}`;

/**
 * __useInnovationHubQuery__
 *
 * To run a query within a React component, call `useInnovationHubQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationHubQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationHubQuery({
 *   variables: {
 *      subdomain: // value for 'subdomain'
 *   },
 * });
 */
export function useInnovationHubQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.InnovationHubQuery, SchemaTypes.InnovationHubQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.InnovationHubQuery, SchemaTypes.InnovationHubQueryVariables>(
    InnovationHubDocument,
    options
  );
}
export function useInnovationHubLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.InnovationHubQuery, SchemaTypes.InnovationHubQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.InnovationHubQuery, SchemaTypes.InnovationHubQueryVariables>(
    InnovationHubDocument,
    options
  );
}
export function useInnovationHubSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.InnovationHubQuery, SchemaTypes.InnovationHubQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.InnovationHubQuery, SchemaTypes.InnovationHubQueryVariables>(
    InnovationHubDocument,
    options
  );
}
export type InnovationHubQueryHookResult = ReturnType<typeof useInnovationHubQuery>;
export type InnovationHubLazyQueryHookResult = ReturnType<typeof useInnovationHubLazyQuery>;
export type InnovationHubSuspenseQueryHookResult = ReturnType<typeof useInnovationHubSuspenseQuery>;
export type InnovationHubQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationHubQuery,
  SchemaTypes.InnovationHubQueryVariables
>;
export function refetchInnovationHubQuery(variables?: SchemaTypes.InnovationHubQueryVariables) {
  return { query: InnovationHubDocument, variables: variables };
}
export const ConfigurationDocument = gql`
    query configuration {
  platform {
    configuration {
      ...Configuration
    }
    settings {
      integration {
        iframeAllowedUrls
      }
    }
    metadata {
      services {
        name
        version
      }
    }
  }
}
    ${ConfigurationFragmentDoc}`;

/**
 * __useConfigurationQuery__
 *
 * To run a query within a React component, call `useConfigurationQuery` and pass it any options that fit your needs.
 * When your component renders, `useConfigurationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useConfigurationQuery({
 *   variables: {
 *   },
 * });
 */
export function useConfigurationQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.ConfigurationQuery, SchemaTypes.ConfigurationQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ConfigurationQuery, SchemaTypes.ConfigurationQueryVariables>(
    ConfigurationDocument,
    options
  );
}
export function useConfigurationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.ConfigurationQuery, SchemaTypes.ConfigurationQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ConfigurationQuery, SchemaTypes.ConfigurationQueryVariables>(
    ConfigurationDocument,
    options
  );
}
export function useConfigurationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ConfigurationQuery, SchemaTypes.ConfigurationQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ConfigurationQuery, SchemaTypes.ConfigurationQueryVariables>(
    ConfigurationDocument,
    options
  );
}
export type ConfigurationQueryHookResult = ReturnType<typeof useConfigurationQuery>;
export type ConfigurationLazyQueryHookResult = ReturnType<typeof useConfigurationLazyQuery>;
export type ConfigurationSuspenseQueryHookResult = ReturnType<typeof useConfigurationSuspenseQuery>;
export type ConfigurationQueryResult = Apollo.QueryResult<
  SchemaTypes.ConfigurationQuery,
  SchemaTypes.ConfigurationQueryVariables
>;
export function refetchConfigurationQuery(variables?: SchemaTypes.ConfigurationQueryVariables) {
  return { query: ConfigurationDocument, variables: variables };
}
export const AccountSearchUsersDocument = gql`
    query AccountSearchUsers($first: Int!, $filter: UserFilterInput) {
  platformAdmin {
    users(first: $first, filter: $filter) {
      users {
        id
        account {
          id
          authorization {
            id
            myPrivileges
          }
        }
        profile {
          id
          displayName
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
}
    `;

/**
 * __useAccountSearchUsersQuery__
 *
 * To run a query within a React component, call `useAccountSearchUsersQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountSearchUsersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountSearchUsersQuery({
 *   variables: {
 *      first: // value for 'first'
 *      filter: // value for 'filter'
 *   },
 * });
 */
export function useAccountSearchUsersQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AccountSearchUsersQuery,
    SchemaTypes.AccountSearchUsersQueryVariables
  > &
    ({ variables: SchemaTypes.AccountSearchUsersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AccountSearchUsersQuery, SchemaTypes.AccountSearchUsersQueryVariables>(
    AccountSearchUsersDocument,
    options
  );
}
export function useAccountSearchUsersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountSearchUsersQuery,
    SchemaTypes.AccountSearchUsersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AccountSearchUsersQuery, SchemaTypes.AccountSearchUsersQueryVariables>(
    AccountSearchUsersDocument,
    options
  );
}
export function useAccountSearchUsersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.AccountSearchUsersQuery, SchemaTypes.AccountSearchUsersQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.AccountSearchUsersQuery, SchemaTypes.AccountSearchUsersQueryVariables>(
    AccountSearchUsersDocument,
    options
  );
}
export type AccountSearchUsersQueryHookResult = ReturnType<typeof useAccountSearchUsersQuery>;
export type AccountSearchUsersLazyQueryHookResult = ReturnType<typeof useAccountSearchUsersLazyQuery>;
export type AccountSearchUsersSuspenseQueryHookResult = ReturnType<typeof useAccountSearchUsersSuspenseQuery>;
export type AccountSearchUsersQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountSearchUsersQuery,
  SchemaTypes.AccountSearchUsersQueryVariables
>;
export function refetchAccountSearchUsersQuery(variables: SchemaTypes.AccountSearchUsersQueryVariables) {
  return { query: AccountSearchUsersDocument, variables: variables };
}
export const AccountSearchOrganizationsDocument = gql`
    query AccountSearchOrganizations($first: Int!, $filter: OrganizationFilterInput) {
  platformAdmin {
    organizations(first: $first, filter: $filter) {
      organization {
        id
        account {
          id
          authorization {
            id
            myPrivileges
          }
        }
        profile {
          id
          displayName
        }
      }
      pageInfo {
        hasNextPage
      }
    }
  }
}
    `;

/**
 * __useAccountSearchOrganizationsQuery__
 *
 * To run a query within a React component, call `useAccountSearchOrganizationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountSearchOrganizationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountSearchOrganizationsQuery({
 *   variables: {
 *      first: // value for 'first'
 *      filter: // value for 'filter'
 *   },
 * });
 */
export function useAccountSearchOrganizationsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AccountSearchOrganizationsQuery,
    SchemaTypes.AccountSearchOrganizationsQueryVariables
  > &
    ({ variables: SchemaTypes.AccountSearchOrganizationsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.AccountSearchOrganizationsQuery,
    SchemaTypes.AccountSearchOrganizationsQueryVariables
  >(AccountSearchOrganizationsDocument, options);
}
export function useAccountSearchOrganizationsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountSearchOrganizationsQuery,
    SchemaTypes.AccountSearchOrganizationsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.AccountSearchOrganizationsQuery,
    SchemaTypes.AccountSearchOrganizationsQueryVariables
  >(AccountSearchOrganizationsDocument, options);
}
export function useAccountSearchOrganizationsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AccountSearchOrganizationsQuery,
        SchemaTypes.AccountSearchOrganizationsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.AccountSearchOrganizationsQuery,
    SchemaTypes.AccountSearchOrganizationsQueryVariables
  >(AccountSearchOrganizationsDocument, options);
}
export type AccountSearchOrganizationsQueryHookResult = ReturnType<typeof useAccountSearchOrganizationsQuery>;
export type AccountSearchOrganizationsLazyQueryHookResult = ReturnType<typeof useAccountSearchOrganizationsLazyQuery>;
export type AccountSearchOrganizationsSuspenseQueryHookResult = ReturnType<
  typeof useAccountSearchOrganizationsSuspenseQuery
>;
export type AccountSearchOrganizationsQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountSearchOrganizationsQuery,
  SchemaTypes.AccountSearchOrganizationsQueryVariables
>;
export function refetchAccountSearchOrganizationsQuery(
  variables: SchemaTypes.AccountSearchOrganizationsQueryVariables
) {
  return { query: AccountSearchOrganizationsDocument, variables: variables };
}
export const SpaceConversionUrlResolveDocument = gql`
    query SpaceConversionUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    space {
      id
      level
      levelZeroSpaceID
    }
  }
}
    `;

/**
 * __useSpaceConversionUrlResolveQuery__
 *
 * To run a query within a React component, call `useSpaceConversionUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceConversionUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceConversionUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useSpaceConversionUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceConversionUrlResolveQuery,
    SchemaTypes.SpaceConversionUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceConversionUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceConversionUrlResolveQuery,
    SchemaTypes.SpaceConversionUrlResolveQueryVariables
  >(SpaceConversionUrlResolveDocument, options);
}
export function useSpaceConversionUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceConversionUrlResolveQuery,
    SchemaTypes.SpaceConversionUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceConversionUrlResolveQuery,
    SchemaTypes.SpaceConversionUrlResolveQueryVariables
  >(SpaceConversionUrlResolveDocument, options);
}
export function useSpaceConversionUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceConversionUrlResolveQuery,
        SchemaTypes.SpaceConversionUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceConversionUrlResolveQuery,
    SchemaTypes.SpaceConversionUrlResolveQueryVariables
  >(SpaceConversionUrlResolveDocument, options);
}
export type SpaceConversionUrlResolveQueryHookResult = ReturnType<typeof useSpaceConversionUrlResolveQuery>;
export type SpaceConversionUrlResolveLazyQueryHookResult = ReturnType<typeof useSpaceConversionUrlResolveLazyQuery>;
export type SpaceConversionUrlResolveSuspenseQueryHookResult = ReturnType<
  typeof useSpaceConversionUrlResolveSuspenseQuery
>;
export type SpaceConversionUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceConversionUrlResolveQuery,
  SchemaTypes.SpaceConversionUrlResolveQueryVariables
>;
export function refetchSpaceConversionUrlResolveQuery(variables: SchemaTypes.SpaceConversionUrlResolveQueryVariables) {
  return { query: SpaceConversionUrlResolveDocument, variables: variables };
}
export const SpaceConversionLookupDocument = gql`
    query SpaceConversionLookup($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      level
      about {
        id
        profile {
          id
          displayName
          url
        }
      }
      account {
        id
        host {
          id
          profile {
            id
            displayName
          }
        }
      }
      community {
        roleSet {
          memberUsers: usersInRole(role: MEMBER) {
            id
          }
          leadUsers: usersInRole(role: LEAD) {
            id
          }
          memberOrganizations: organizationsInRole(role: MEMBER) {
            id
          }
          leadOrganizations: organizationsInRole(role: LEAD) {
            id
          }
          virtualContributorsInRole(role: MEMBER) {
            id
          }
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceConversionLookupQuery__
 *
 * To run a query within a React component, call `useSpaceConversionLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceConversionLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceConversionLookupQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceConversionLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceConversionLookupQuery,
    SchemaTypes.SpaceConversionLookupQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceConversionLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceConversionLookupQuery, SchemaTypes.SpaceConversionLookupQueryVariables>(
    SpaceConversionLookupDocument,
    options
  );
}
export function useSpaceConversionLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceConversionLookupQuery,
    SchemaTypes.SpaceConversionLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceConversionLookupQuery, SchemaTypes.SpaceConversionLookupQueryVariables>(
    SpaceConversionLookupDocument,
    options
  );
}
export function useSpaceConversionLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceConversionLookupQuery,
        SchemaTypes.SpaceConversionLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceConversionLookupQuery,
    SchemaTypes.SpaceConversionLookupQueryVariables
  >(SpaceConversionLookupDocument, options);
}
export type SpaceConversionLookupQueryHookResult = ReturnType<typeof useSpaceConversionLookupQuery>;
export type SpaceConversionLookupLazyQueryHookResult = ReturnType<typeof useSpaceConversionLookupLazyQuery>;
export type SpaceConversionLookupSuspenseQueryHookResult = ReturnType<typeof useSpaceConversionLookupSuspenseQuery>;
export type SpaceConversionLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceConversionLookupQuery,
  SchemaTypes.SpaceConversionLookupQueryVariables
>;
export function refetchSpaceConversionLookupQuery(variables: SchemaTypes.SpaceConversionLookupQueryVariables) {
  return { query: SpaceConversionLookupDocument, variables: variables };
}
export const SpaceConversionSiblingSubspacesDocument = gql`
    query SpaceConversionSiblingSubspaces($levelZeroSpaceId: UUID!) {
  lookup {
    space(ID: $levelZeroSpaceId) {
      id
      subspaces {
        id
        level
        about {
          id
          profile {
            id
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceConversionSiblingSubspacesQuery__
 *
 * To run a query within a React component, call `useSpaceConversionSiblingSubspacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceConversionSiblingSubspacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceConversionSiblingSubspacesQuery({
 *   variables: {
 *      levelZeroSpaceId: // value for 'levelZeroSpaceId'
 *   },
 * });
 */
export function useSpaceConversionSiblingSubspacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
  >(SpaceConversionSiblingSubspacesDocument, options);
}
export function useSpaceConversionSiblingSubspacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
  >(SpaceConversionSiblingSubspacesDocument, options);
}
export function useSpaceConversionSiblingSubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceConversionSiblingSubspacesQuery,
        SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
  >(SpaceConversionSiblingSubspacesDocument, options);
}
export type SpaceConversionSiblingSubspacesQueryHookResult = ReturnType<typeof useSpaceConversionSiblingSubspacesQuery>;
export type SpaceConversionSiblingSubspacesLazyQueryHookResult = ReturnType<
  typeof useSpaceConversionSiblingSubspacesLazyQuery
>;
export type SpaceConversionSiblingSubspacesSuspenseQueryHookResult = ReturnType<
  typeof useSpaceConversionSiblingSubspacesSuspenseQuery
>;
export type SpaceConversionSiblingSubspacesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceConversionSiblingSubspacesQuery,
  SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
>;
export function refetchSpaceConversionSiblingSubspacesQuery(
  variables: SchemaTypes.SpaceConversionSiblingSubspacesQueryVariables
) {
  return { query: SpaceConversionSiblingSubspacesDocument, variables: variables };
}
export const ConvertSpaceL1ToL0Document = gql`
    mutation ConvertSpaceL1ToL0($spaceL1ID: UUID!) {
  convertSpaceL1ToSpaceL0(convertData: {spaceL1ID: $spaceL1ID}) {
    id
  }
}
    `;
export type ConvertSpaceL1ToL0MutationFn = Apollo.MutationFunction<
  SchemaTypes.ConvertSpaceL1ToL0Mutation,
  SchemaTypes.ConvertSpaceL1ToL0MutationVariables
>;

/**
 * __useConvertSpaceL1ToL0Mutation__
 *
 * To run a mutation, you first call `useConvertSpaceL1ToL0Mutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useConvertSpaceL1ToL0Mutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [convertSpaceL1ToL0Mutation, { data, loading, error }] = useConvertSpaceL1ToL0Mutation({
 *   variables: {
 *      spaceL1ID: // value for 'spaceL1ID'
 *   },
 * });
 */
export function useConvertSpaceL1ToL0Mutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ConvertSpaceL1ToL0Mutation,
    SchemaTypes.ConvertSpaceL1ToL0MutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.ConvertSpaceL1ToL0Mutation, SchemaTypes.ConvertSpaceL1ToL0MutationVariables>(
    ConvertSpaceL1ToL0Document,
    options
  );
}
export type ConvertSpaceL1ToL0MutationHookResult = ReturnType<typeof useConvertSpaceL1ToL0Mutation>;
export type ConvertSpaceL1ToL0MutationResult = Apollo.MutationResult<SchemaTypes.ConvertSpaceL1ToL0Mutation>;
export type ConvertSpaceL1ToL0MutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ConvertSpaceL1ToL0Mutation,
  SchemaTypes.ConvertSpaceL1ToL0MutationVariables
>;
export const ConvertSpaceL1ToL2Document = gql`
    mutation ConvertSpaceL1ToL2($spaceL1ID: UUID!, $parentSpaceL1ID: UUID!) {
  convertSpaceL1ToSpaceL2(
    convertData: {spaceL1ID: $spaceL1ID, parentSpaceL1ID: $parentSpaceL1ID}
  ) {
    id
  }
}
    `;
export type ConvertSpaceL1ToL2MutationFn = Apollo.MutationFunction<
  SchemaTypes.ConvertSpaceL1ToL2Mutation,
  SchemaTypes.ConvertSpaceL1ToL2MutationVariables
>;

/**
 * __useConvertSpaceL1ToL2Mutation__
 *
 * To run a mutation, you first call `useConvertSpaceL1ToL2Mutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useConvertSpaceL1ToL2Mutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [convertSpaceL1ToL2Mutation, { data, loading, error }] = useConvertSpaceL1ToL2Mutation({
 *   variables: {
 *      spaceL1ID: // value for 'spaceL1ID'
 *      parentSpaceL1ID: // value for 'parentSpaceL1ID'
 *   },
 * });
 */
export function useConvertSpaceL1ToL2Mutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ConvertSpaceL1ToL2Mutation,
    SchemaTypes.ConvertSpaceL1ToL2MutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.ConvertSpaceL1ToL2Mutation, SchemaTypes.ConvertSpaceL1ToL2MutationVariables>(
    ConvertSpaceL1ToL2Document,
    options
  );
}
export type ConvertSpaceL1ToL2MutationHookResult = ReturnType<typeof useConvertSpaceL1ToL2Mutation>;
export type ConvertSpaceL1ToL2MutationResult = Apollo.MutationResult<SchemaTypes.ConvertSpaceL1ToL2Mutation>;
export type ConvertSpaceL1ToL2MutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ConvertSpaceL1ToL2Mutation,
  SchemaTypes.ConvertSpaceL1ToL2MutationVariables
>;
export const ConvertSpaceL2ToL1Document = gql`
    mutation ConvertSpaceL2ToL1($spaceL2ID: UUID!) {
  convertSpaceL2ToSpaceL1(convertData: {spaceL2ID: $spaceL2ID}) {
    id
  }
}
    `;
export type ConvertSpaceL2ToL1MutationFn = Apollo.MutationFunction<
  SchemaTypes.ConvertSpaceL2ToL1Mutation,
  SchemaTypes.ConvertSpaceL2ToL1MutationVariables
>;

/**
 * __useConvertSpaceL2ToL1Mutation__
 *
 * To run a mutation, you first call `useConvertSpaceL2ToL1Mutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useConvertSpaceL2ToL1Mutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [convertSpaceL2ToL1Mutation, { data, loading, error }] = useConvertSpaceL2ToL1Mutation({
 *   variables: {
 *      spaceL2ID: // value for 'spaceL2ID'
 *   },
 * });
 */
export function useConvertSpaceL2ToL1Mutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ConvertSpaceL2ToL1Mutation,
    SchemaTypes.ConvertSpaceL2ToL1MutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.ConvertSpaceL2ToL1Mutation, SchemaTypes.ConvertSpaceL2ToL1MutationVariables>(
    ConvertSpaceL2ToL1Document,
    options
  );
}
export type ConvertSpaceL2ToL1MutationHookResult = ReturnType<typeof useConvertSpaceL2ToL1Mutation>;
export type ConvertSpaceL2ToL1MutationResult = Apollo.MutationResult<SchemaTypes.ConvertSpaceL2ToL1Mutation>;
export type ConvertSpaceL2ToL1MutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ConvertSpaceL2ToL1Mutation,
  SchemaTypes.ConvertSpaceL2ToL1MutationVariables
>;
export const MoveSpaceL1ToL0Document = gql`
    mutation MoveSpaceL1ToL0($spaceL1ID: UUID!, $targetSpaceL0ID: UUID!, $autoInvite: Boolean, $invitationMessage: String) {
  moveSpaceL1ToSpaceL0(
    moveData: {spaceL1ID: $spaceL1ID, targetSpaceL0ID: $targetSpaceL0ID, autoInvite: $autoInvite, invitationMessage: $invitationMessage}
  ) {
    id
    about {
      id
      profile {
        id
        url
      }
    }
  }
}
    `;
export type MoveSpaceL1ToL0MutationFn = Apollo.MutationFunction<
  SchemaTypes.MoveSpaceL1ToL0Mutation,
  SchemaTypes.MoveSpaceL1ToL0MutationVariables
>;

/**
 * __useMoveSpaceL1ToL0Mutation__
 *
 * To run a mutation, you first call `useMoveSpaceL1ToL0Mutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useMoveSpaceL1ToL0Mutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [moveSpaceL1ToL0Mutation, { data, loading, error }] = useMoveSpaceL1ToL0Mutation({
 *   variables: {
 *      spaceL1ID: // value for 'spaceL1ID'
 *      targetSpaceL0ID: // value for 'targetSpaceL0ID'
 *      autoInvite: // value for 'autoInvite'
 *      invitationMessage: // value for 'invitationMessage'
 *   },
 * });
 */
export function useMoveSpaceL1ToL0Mutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.MoveSpaceL1ToL0Mutation,
    SchemaTypes.MoveSpaceL1ToL0MutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.MoveSpaceL1ToL0Mutation, SchemaTypes.MoveSpaceL1ToL0MutationVariables>(
    MoveSpaceL1ToL0Document,
    options
  );
}
export type MoveSpaceL1ToL0MutationHookResult = ReturnType<typeof useMoveSpaceL1ToL0Mutation>;
export type MoveSpaceL1ToL0MutationResult = Apollo.MutationResult<SchemaTypes.MoveSpaceL1ToL0Mutation>;
export type MoveSpaceL1ToL0MutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.MoveSpaceL1ToL0Mutation,
  SchemaTypes.MoveSpaceL1ToL0MutationVariables
>;
export const MoveSpaceL1ToL2Document = gql`
    mutation MoveSpaceL1ToL2($spaceL1ID: UUID!, $targetSpaceL1ID: UUID!, $autoInvite: Boolean, $invitationMessage: String) {
  moveSpaceL1ToSpaceL2(
    moveData: {spaceL1ID: $spaceL1ID, targetSpaceL1ID: $targetSpaceL1ID, autoInvite: $autoInvite, invitationMessage: $invitationMessage}
  ) {
    id
    about {
      id
      profile {
        id
        url
      }
    }
  }
}
    `;
export type MoveSpaceL1ToL2MutationFn = Apollo.MutationFunction<
  SchemaTypes.MoveSpaceL1ToL2Mutation,
  SchemaTypes.MoveSpaceL1ToL2MutationVariables
>;

/**
 * __useMoveSpaceL1ToL2Mutation__
 *
 * To run a mutation, you first call `useMoveSpaceL1ToL2Mutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useMoveSpaceL1ToL2Mutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [moveSpaceL1ToL2Mutation, { data, loading, error }] = useMoveSpaceL1ToL2Mutation({
 *   variables: {
 *      spaceL1ID: // value for 'spaceL1ID'
 *      targetSpaceL1ID: // value for 'targetSpaceL1ID'
 *      autoInvite: // value for 'autoInvite'
 *      invitationMessage: // value for 'invitationMessage'
 *   },
 * });
 */
export function useMoveSpaceL1ToL2Mutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.MoveSpaceL1ToL2Mutation,
    SchemaTypes.MoveSpaceL1ToL2MutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.MoveSpaceL1ToL2Mutation, SchemaTypes.MoveSpaceL1ToL2MutationVariables>(
    MoveSpaceL1ToL2Document,
    options
  );
}
export type MoveSpaceL1ToL2MutationHookResult = ReturnType<typeof useMoveSpaceL1ToL2Mutation>;
export type MoveSpaceL1ToL2MutationResult = Apollo.MutationResult<SchemaTypes.MoveSpaceL1ToL2Mutation>;
export type MoveSpaceL1ToL2MutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.MoveSpaceL1ToL2Mutation,
  SchemaTypes.MoveSpaceL1ToL2MutationVariables
>;
export const SpaceMoveTargetL0SpacesDocument = gql`
    query SpaceMoveTargetL0Spaces($first: Int!) {
  spacesPaginated(first: $first) {
    spaces {
      id
      about {
        id
        profile {
          id
          displayName
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceMoveTargetL0SpacesQuery__
 *
 * To run a query within a React component, call `useSpaceMoveTargetL0SpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceMoveTargetL0SpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceMoveTargetL0SpacesQuery({
 *   variables: {
 *      first: // value for 'first'
 *   },
 * });
 */
export function useSpaceMoveTargetL0SpacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceMoveTargetL0SpacesQuery, SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables>(
    SpaceMoveTargetL0SpacesDocument,
    options
  );
}
export function useSpaceMoveTargetL0SpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables
  >(SpaceMoveTargetL0SpacesDocument, options);
}
export function useSpaceMoveTargetL0SpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceMoveTargetL0SpacesQuery,
        SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables
  >(SpaceMoveTargetL0SpacesDocument, options);
}
export type SpaceMoveTargetL0SpacesQueryHookResult = ReturnType<typeof useSpaceMoveTargetL0SpacesQuery>;
export type SpaceMoveTargetL0SpacesLazyQueryHookResult = ReturnType<typeof useSpaceMoveTargetL0SpacesLazyQuery>;
export type SpaceMoveTargetL0SpacesSuspenseQueryHookResult = ReturnType<typeof useSpaceMoveTargetL0SpacesSuspenseQuery>;
export type SpaceMoveTargetL0SpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceMoveTargetL0SpacesQuery,
  SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables
>;
export function refetchSpaceMoveTargetL0SpacesQuery(variables: SchemaTypes.SpaceMoveTargetL0SpacesQueryVariables) {
  return { query: SpaceMoveTargetL0SpacesDocument, variables: variables };
}
export const SpaceMoveTargetL1SubspacesDocument = gql`
    query SpaceMoveTargetL1Subspaces($targetL0SpaceId: UUID!) {
  lookup {
    space(ID: $targetL0SpaceId) {
      id
      subspaces {
        id
        about {
          id
          profile {
            id
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceMoveTargetL1SubspacesQuery__
 *
 * To run a query within a React component, call `useSpaceMoveTargetL1SubspacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceMoveTargetL1SubspacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceMoveTargetL1SubspacesQuery({
 *   variables: {
 *      targetL0SpaceId: // value for 'targetL0SpaceId'
 *   },
 * });
 */
export function useSpaceMoveTargetL1SubspacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
  >(SpaceMoveTargetL1SubspacesDocument, options);
}
export function useSpaceMoveTargetL1SubspacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
  >(SpaceMoveTargetL1SubspacesDocument, options);
}
export function useSpaceMoveTargetL1SubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
        SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
  >(SpaceMoveTargetL1SubspacesDocument, options);
}
export type SpaceMoveTargetL1SubspacesQueryHookResult = ReturnType<typeof useSpaceMoveTargetL1SubspacesQuery>;
export type SpaceMoveTargetL1SubspacesLazyQueryHookResult = ReturnType<typeof useSpaceMoveTargetL1SubspacesLazyQuery>;
export type SpaceMoveTargetL1SubspacesSuspenseQueryHookResult = ReturnType<
  typeof useSpaceMoveTargetL1SubspacesSuspenseQuery
>;
export type SpaceMoveTargetL1SubspacesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceMoveTargetL1SubspacesQuery,
  SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
>;
export function refetchSpaceMoveTargetL1SubspacesQuery(
  variables: SchemaTypes.SpaceMoveTargetL1SubspacesQueryVariables
) {
  return { query: SpaceMoveTargetL1SubspacesDocument, variables: variables };
}
export const MoveSpaceL2ToL1Document = gql`
    mutation MoveSpaceL2ToL1($spaceL2ID: UUID!, $targetSpaceL1ID: UUID!, $autoInvite: Boolean, $invitationMessage: String) {
  moveSpaceL2ToSpaceL1(
    moveData: {spaceL2ID: $spaceL2ID, targetSpaceL1ID: $targetSpaceL1ID, autoInvite: $autoInvite, invitationMessage: $invitationMessage}
  ) {
    id
    level
    about {
      id
      profile {
        id
        url
      }
    }
  }
}
    `;
export type MoveSpaceL2ToL1MutationFn = Apollo.MutationFunction<
  SchemaTypes.MoveSpaceL2ToL1Mutation,
  SchemaTypes.MoveSpaceL2ToL1MutationVariables
>;

/**
 * __useMoveSpaceL2ToL1Mutation__
 *
 * To run a mutation, you first call `useMoveSpaceL2ToL1Mutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useMoveSpaceL2ToL1Mutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [moveSpaceL2ToL1Mutation, { data, loading, error }] = useMoveSpaceL2ToL1Mutation({
 *   variables: {
 *      spaceL2ID: // value for 'spaceL2ID'
 *      targetSpaceL1ID: // value for 'targetSpaceL1ID'
 *      autoInvite: // value for 'autoInvite'
 *      invitationMessage: // value for 'invitationMessage'
 *   },
 * });
 */
export function useMoveSpaceL2ToL1Mutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.MoveSpaceL2ToL1Mutation,
    SchemaTypes.MoveSpaceL2ToL1MutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.MoveSpaceL2ToL1Mutation, SchemaTypes.MoveSpaceL2ToL1MutationVariables>(
    MoveSpaceL2ToL1Document,
    options
  );
}
export type MoveSpaceL2ToL1MutationHookResult = ReturnType<typeof useMoveSpaceL2ToL1Mutation>;
export type MoveSpaceL2ToL1MutationResult = Apollo.MutationResult<SchemaTypes.MoveSpaceL2ToL1Mutation>;
export type MoveSpaceL2ToL1MutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.MoveSpaceL2ToL1Mutation,
  SchemaTypes.MoveSpaceL2ToL1MutationVariables
>;
export const CalloutUrlResolveDocument = gql`
    query CalloutUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    space {
      id
      collaboration {
        calloutsSet {
          id
          calloutId
        }
      }
    }
  }
}
    `;

/**
 * __useCalloutUrlResolveQuery__
 *
 * To run a query within a React component, call `useCalloutUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useCalloutUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutUrlResolveQuery,
    SchemaTypes.CalloutUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutUrlResolveQuery, SchemaTypes.CalloutUrlResolveQueryVariables>(
    CalloutUrlResolveDocument,
    options
  );
}
export function useCalloutUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutUrlResolveQuery,
    SchemaTypes.CalloutUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutUrlResolveQuery, SchemaTypes.CalloutUrlResolveQueryVariables>(
    CalloutUrlResolveDocument,
    options
  );
}
export function useCalloutUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutUrlResolveQuery, SchemaTypes.CalloutUrlResolveQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutUrlResolveQuery, SchemaTypes.CalloutUrlResolveQueryVariables>(
    CalloutUrlResolveDocument,
    options
  );
}
export type CalloutUrlResolveQueryHookResult = ReturnType<typeof useCalloutUrlResolveQuery>;
export type CalloutUrlResolveLazyQueryHookResult = ReturnType<typeof useCalloutUrlResolveLazyQuery>;
export type CalloutUrlResolveSuspenseQueryHookResult = ReturnType<typeof useCalloutUrlResolveSuspenseQuery>;
export type CalloutUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutUrlResolveQuery,
  SchemaTypes.CalloutUrlResolveQueryVariables
>;
export function refetchCalloutUrlResolveQuery(variables: SchemaTypes.CalloutUrlResolveQueryVariables) {
  return { query: CalloutUrlResolveDocument, variables: variables };
}
export const CalloutLookupDocument = gql`
    query CalloutLookup($calloutId: UUID!, $sourceCalloutsSetId: UUID!) {
  lookup {
    callout(ID: $calloutId) {
      id
      framing {
        profile {
          id
          displayName
          description
        }
      }
      createdBy {
        id
        profile {
          id
          displayName
        }
      }
      contributionsCount {
        post
        whiteboard
        link
        memo
      }
    }
    calloutsSet(ID: $sourceCalloutsSetId) {
      id
      authorization {
        myPrivileges
      }
    }
  }
}
    `;

/**
 * __useCalloutLookupQuery__
 *
 * To run a query within a React component, call `useCalloutLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutLookupQuery({
 *   variables: {
 *      calloutId: // value for 'calloutId'
 *      sourceCalloutsSetId: // value for 'sourceCalloutsSetId'
 *   },
 * });
 */
export function useCalloutLookupQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.CalloutLookupQuery, SchemaTypes.CalloutLookupQueryVariables> &
    ({ variables: SchemaTypes.CalloutLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutLookupQuery, SchemaTypes.CalloutLookupQueryVariables>(
    CalloutLookupDocument,
    options
  );
}
export function useCalloutLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.CalloutLookupQuery, SchemaTypes.CalloutLookupQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutLookupQuery, SchemaTypes.CalloutLookupQueryVariables>(
    CalloutLookupDocument,
    options
  );
}
export function useCalloutLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutLookupQuery, SchemaTypes.CalloutLookupQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutLookupQuery, SchemaTypes.CalloutLookupQueryVariables>(
    CalloutLookupDocument,
    options
  );
}
export type CalloutLookupQueryHookResult = ReturnType<typeof useCalloutLookupQuery>;
export type CalloutLookupLazyQueryHookResult = ReturnType<typeof useCalloutLookupLazyQuery>;
export type CalloutLookupSuspenseQueryHookResult = ReturnType<typeof useCalloutLookupSuspenseQuery>;
export type CalloutLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutLookupQuery,
  SchemaTypes.CalloutLookupQueryVariables
>;
export function refetchCalloutLookupQuery(variables: SchemaTypes.CalloutLookupQueryVariables) {
  return { query: CalloutLookupDocument, variables: variables };
}
export const SpaceUrlResolveDocument = gql`
    query SpaceUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    space {
      id
      level
      collaboration {
        calloutsSet {
          id
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceUrlResolveQuery__
 *
 * To run a query within a React component, call `useSpaceUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useSpaceUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceUrlResolveQuery, SchemaTypes.SpaceUrlResolveQueryVariables> &
    ({ variables: SchemaTypes.SpaceUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceUrlResolveQuery, SchemaTypes.SpaceUrlResolveQueryVariables>(
    SpaceUrlResolveDocument,
    options
  );
}
export function useSpaceUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceUrlResolveQuery, SchemaTypes.SpaceUrlResolveQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceUrlResolveQuery, SchemaTypes.SpaceUrlResolveQueryVariables>(
    SpaceUrlResolveDocument,
    options
  );
}
export function useSpaceUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceUrlResolveQuery, SchemaTypes.SpaceUrlResolveQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceUrlResolveQuery, SchemaTypes.SpaceUrlResolveQueryVariables>(
    SpaceUrlResolveDocument,
    options
  );
}
export type SpaceUrlResolveQueryHookResult = ReturnType<typeof useSpaceUrlResolveQuery>;
export type SpaceUrlResolveLazyQueryHookResult = ReturnType<typeof useSpaceUrlResolveLazyQuery>;
export type SpaceUrlResolveSuspenseQueryHookResult = ReturnType<typeof useSpaceUrlResolveSuspenseQuery>;
export type SpaceUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceUrlResolveQuery,
  SchemaTypes.SpaceUrlResolveQueryVariables
>;
export function refetchSpaceUrlResolveQuery(variables: SchemaTypes.SpaceUrlResolveQueryVariables) {
  return { query: SpaceUrlResolveDocument, variables: variables };
}
export const SpaceCalloutsSetLookupDocument = gql`
    query SpaceCalloutsSetLookup($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      about {
        profile {
          id
          displayName
        }
      }
      level
      collaboration {
        calloutsSet {
          id
          authorization {
            myPrivileges
          }
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceCalloutsSetLookupQuery__
 *
 * To run a query within a React component, call `useSpaceCalloutsSetLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCalloutsSetLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCalloutsSetLookupQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceCalloutsSetLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceCalloutsSetLookupQuery,
    SchemaTypes.SpaceCalloutsSetLookupQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceCalloutsSetLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceCalloutsSetLookupQuery, SchemaTypes.SpaceCalloutsSetLookupQueryVariables>(
    SpaceCalloutsSetLookupDocument,
    options
  );
}
export function useSpaceCalloutsSetLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceCalloutsSetLookupQuery,
    SchemaTypes.SpaceCalloutsSetLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceCalloutsSetLookupQuery, SchemaTypes.SpaceCalloutsSetLookupQueryVariables>(
    SpaceCalloutsSetLookupDocument,
    options
  );
}
export function useSpaceCalloutsSetLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCalloutsSetLookupQuery,
        SchemaTypes.SpaceCalloutsSetLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceCalloutsSetLookupQuery,
    SchemaTypes.SpaceCalloutsSetLookupQueryVariables
  >(SpaceCalloutsSetLookupDocument, options);
}
export type SpaceCalloutsSetLookupQueryHookResult = ReturnType<typeof useSpaceCalloutsSetLookupQuery>;
export type SpaceCalloutsSetLookupLazyQueryHookResult = ReturnType<typeof useSpaceCalloutsSetLookupLazyQuery>;
export type SpaceCalloutsSetLookupSuspenseQueryHookResult = ReturnType<typeof useSpaceCalloutsSetLookupSuspenseQuery>;
export type SpaceCalloutsSetLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceCalloutsSetLookupQuery,
  SchemaTypes.SpaceCalloutsSetLookupQueryVariables
>;
export function refetchSpaceCalloutsSetLookupQuery(variables: SchemaTypes.SpaceCalloutsSetLookupQueryVariables) {
  return { query: SpaceCalloutsSetLookupDocument, variables: variables };
}
export const TransferCalloutDocument = gql`
    mutation TransferCallout($calloutId: UUID!, $targetCalloutsSetId: UUID!) {
  transferCallout(
    transferData: {calloutID: $calloutId, targetCalloutsSetID: $targetCalloutsSetId}
  ) {
    id
    nameID
  }
}
    `;
export type TransferCalloutMutationFn = Apollo.MutationFunction<
  SchemaTypes.TransferCalloutMutation,
  SchemaTypes.TransferCalloutMutationVariables
>;

/**
 * __useTransferCalloutMutation__
 *
 * To run a mutation, you first call `useTransferCalloutMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useTransferCalloutMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [transferCalloutMutation, { data, loading, error }] = useTransferCalloutMutation({
 *   variables: {
 *      calloutId: // value for 'calloutId'
 *      targetCalloutsSetId: // value for 'targetCalloutsSetId'
 *   },
 * });
 */
export function useTransferCalloutMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.TransferCalloutMutation,
    SchemaTypes.TransferCalloutMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.TransferCalloutMutation, SchemaTypes.TransferCalloutMutationVariables>(
    TransferCalloutDocument,
    options
  );
}
export type TransferCalloutMutationHookResult = ReturnType<typeof useTransferCalloutMutation>;
export type TransferCalloutMutationResult = Apollo.MutationResult<SchemaTypes.TransferCalloutMutation>;
export type TransferCalloutMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.TransferCalloutMutation,
  SchemaTypes.TransferCalloutMutationVariables
>;
export const InnovationHubTransferUrlResolveDocument = gql`
    query InnovationHubTransferUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    innovationHubId
  }
}
    `;

/**
 * __useInnovationHubTransferUrlResolveQuery__
 *
 * To run a query within a React component, call `useInnovationHubTransferUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationHubTransferUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationHubTransferUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useInnovationHubTransferUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationHubTransferUrlResolveQuery,
    SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationHubTransferUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.InnovationHubTransferUrlResolveQuery,
    SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
  >(InnovationHubTransferUrlResolveDocument, options);
}
export function useInnovationHubTransferUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationHubTransferUrlResolveQuery,
    SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.InnovationHubTransferUrlResolveQuery,
    SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
  >(InnovationHubTransferUrlResolveDocument, options);
}
export function useInnovationHubTransferUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationHubTransferUrlResolveQuery,
        SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationHubTransferUrlResolveQuery,
    SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
  >(InnovationHubTransferUrlResolveDocument, options);
}
export type InnovationHubTransferUrlResolveQueryHookResult = ReturnType<typeof useInnovationHubTransferUrlResolveQuery>;
export type InnovationHubTransferUrlResolveLazyQueryHookResult = ReturnType<
  typeof useInnovationHubTransferUrlResolveLazyQuery
>;
export type InnovationHubTransferUrlResolveSuspenseQueryHookResult = ReturnType<
  typeof useInnovationHubTransferUrlResolveSuspenseQuery
>;
export type InnovationHubTransferUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationHubTransferUrlResolveQuery,
  SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
>;
export function refetchInnovationHubTransferUrlResolveQuery(
  variables: SchemaTypes.InnovationHubTransferUrlResolveQueryVariables
) {
  return { query: InnovationHubTransferUrlResolveDocument, variables: variables };
}
export const InnovationHubTransferLookupDocument = gql`
    query InnovationHubTransferLookup($hubId: UUID!) {
  lookup {
    innovationHub(ID: $hubId) {
      id
      profile {
        id
        displayName
        url
      }
      account {
        id
        host {
          id
          profile {
            id
            displayName
          }
        }
      }
      authorization {
        id
        myPrivileges
      }
    }
  }
}
    `;

/**
 * __useInnovationHubTransferLookupQuery__
 *
 * To run a query within a React component, call `useInnovationHubTransferLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationHubTransferLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationHubTransferLookupQuery({
 *   variables: {
 *      hubId: // value for 'hubId'
 *   },
 * });
 */
export function useInnovationHubTransferLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationHubTransferLookupQuery,
    SchemaTypes.InnovationHubTransferLookupQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationHubTransferLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.InnovationHubTransferLookupQuery,
    SchemaTypes.InnovationHubTransferLookupQueryVariables
  >(InnovationHubTransferLookupDocument, options);
}
export function useInnovationHubTransferLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationHubTransferLookupQuery,
    SchemaTypes.InnovationHubTransferLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.InnovationHubTransferLookupQuery,
    SchemaTypes.InnovationHubTransferLookupQueryVariables
  >(InnovationHubTransferLookupDocument, options);
}
export function useInnovationHubTransferLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationHubTransferLookupQuery,
        SchemaTypes.InnovationHubTransferLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationHubTransferLookupQuery,
    SchemaTypes.InnovationHubTransferLookupQueryVariables
  >(InnovationHubTransferLookupDocument, options);
}
export type InnovationHubTransferLookupQueryHookResult = ReturnType<typeof useInnovationHubTransferLookupQuery>;
export type InnovationHubTransferLookupLazyQueryHookResult = ReturnType<typeof useInnovationHubTransferLookupLazyQuery>;
export type InnovationHubTransferLookupSuspenseQueryHookResult = ReturnType<
  typeof useInnovationHubTransferLookupSuspenseQuery
>;
export type InnovationHubTransferLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationHubTransferLookupQuery,
  SchemaTypes.InnovationHubTransferLookupQueryVariables
>;
export function refetchInnovationHubTransferLookupQuery(
  variables: SchemaTypes.InnovationHubTransferLookupQueryVariables
) {
  return { query: InnovationHubTransferLookupDocument, variables: variables };
}
export const TransferInnovationHubToAccountDocument = gql`
    mutation TransferInnovationHubToAccount($innovationHubID: UUID!, $targetAccountID: UUID!) {
  transferInnovationHubToAccount(
    transferData: {innovationHubID: $innovationHubID, targetAccountID: $targetAccountID}
  ) {
    id
  }
}
    `;
export type TransferInnovationHubToAccountMutationFn = Apollo.MutationFunction<
  SchemaTypes.TransferInnovationHubToAccountMutation,
  SchemaTypes.TransferInnovationHubToAccountMutationVariables
>;

/**
 * __useTransferInnovationHubToAccountMutation__
 *
 * To run a mutation, you first call `useTransferInnovationHubToAccountMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useTransferInnovationHubToAccountMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [transferInnovationHubToAccountMutation, { data, loading, error }] = useTransferInnovationHubToAccountMutation({
 *   variables: {
 *      innovationHubID: // value for 'innovationHubID'
 *      targetAccountID: // value for 'targetAccountID'
 *   },
 * });
 */
export function useTransferInnovationHubToAccountMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.TransferInnovationHubToAccountMutation,
    SchemaTypes.TransferInnovationHubToAccountMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.TransferInnovationHubToAccountMutation,
    SchemaTypes.TransferInnovationHubToAccountMutationVariables
  >(TransferInnovationHubToAccountDocument, options);
}
export type TransferInnovationHubToAccountMutationHookResult = ReturnType<
  typeof useTransferInnovationHubToAccountMutation
>;
export type TransferInnovationHubToAccountMutationResult =
  Apollo.MutationResult<SchemaTypes.TransferInnovationHubToAccountMutation>;
export type TransferInnovationHubToAccountMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.TransferInnovationHubToAccountMutation,
  SchemaTypes.TransferInnovationHubToAccountMutationVariables
>;
export const SpaceTransferUrlResolveDocument = gql`
    query SpaceTransferUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    space {
      id
      level
    }
  }
}
    `;

/**
 * __useSpaceTransferUrlResolveQuery__
 *
 * To run a query within a React component, call `useSpaceTransferUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceTransferUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceTransferUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useSpaceTransferUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceTransferUrlResolveQuery,
    SchemaTypes.SpaceTransferUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceTransferUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceTransferUrlResolveQuery, SchemaTypes.SpaceTransferUrlResolveQueryVariables>(
    SpaceTransferUrlResolveDocument,
    options
  );
}
export function useSpaceTransferUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceTransferUrlResolveQuery,
    SchemaTypes.SpaceTransferUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceTransferUrlResolveQuery,
    SchemaTypes.SpaceTransferUrlResolveQueryVariables
  >(SpaceTransferUrlResolveDocument, options);
}
export function useSpaceTransferUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceTransferUrlResolveQuery,
        SchemaTypes.SpaceTransferUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceTransferUrlResolveQuery,
    SchemaTypes.SpaceTransferUrlResolveQueryVariables
  >(SpaceTransferUrlResolveDocument, options);
}
export type SpaceTransferUrlResolveQueryHookResult = ReturnType<typeof useSpaceTransferUrlResolveQuery>;
export type SpaceTransferUrlResolveLazyQueryHookResult = ReturnType<typeof useSpaceTransferUrlResolveLazyQuery>;
export type SpaceTransferUrlResolveSuspenseQueryHookResult = ReturnType<typeof useSpaceTransferUrlResolveSuspenseQuery>;
export type SpaceTransferUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceTransferUrlResolveQuery,
  SchemaTypes.SpaceTransferUrlResolveQueryVariables
>;
export function refetchSpaceTransferUrlResolveQuery(variables: SchemaTypes.SpaceTransferUrlResolveQueryVariables) {
  return { query: SpaceTransferUrlResolveDocument, variables: variables };
}
export const SpaceTransferLookupDocument = gql`
    query SpaceTransferLookup($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      about {
        profile {
          id
          displayName
          description
        }
      }
      level
      account {
        id
        authorization {
          myPrivileges
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceTransferLookupQuery__
 *
 * To run a query within a React component, call `useSpaceTransferLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceTransferLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceTransferLookupQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceTransferLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceTransferLookupQuery,
    SchemaTypes.SpaceTransferLookupQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceTransferLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceTransferLookupQuery, SchemaTypes.SpaceTransferLookupQueryVariables>(
    SpaceTransferLookupDocument,
    options
  );
}
export function useSpaceTransferLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceTransferLookupQuery,
    SchemaTypes.SpaceTransferLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceTransferLookupQuery, SchemaTypes.SpaceTransferLookupQueryVariables>(
    SpaceTransferLookupDocument,
    options
  );
}
export function useSpaceTransferLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceTransferLookupQuery,
        SchemaTypes.SpaceTransferLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceTransferLookupQuery, SchemaTypes.SpaceTransferLookupQueryVariables>(
    SpaceTransferLookupDocument,
    options
  );
}
export type SpaceTransferLookupQueryHookResult = ReturnType<typeof useSpaceTransferLookupQuery>;
export type SpaceTransferLookupLazyQueryHookResult = ReturnType<typeof useSpaceTransferLookupLazyQuery>;
export type SpaceTransferLookupSuspenseQueryHookResult = ReturnType<typeof useSpaceTransferLookupSuspenseQuery>;
export type SpaceTransferLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceTransferLookupQuery,
  SchemaTypes.SpaceTransferLookupQueryVariables
>;
export function refetchSpaceTransferLookupQuery(variables: SchemaTypes.SpaceTransferLookupQueryVariables) {
  return { query: SpaceTransferLookupDocument, variables: variables };
}
export const AccountOwnerUrlResolveDocument = gql`
    query AccountOwnerUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    userId
    organizationId
  }
}
    `;

/**
 * __useAccountOwnerUrlResolveQuery__
 *
 * To run a query within a React component, call `useAccountOwnerUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountOwnerUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountOwnerUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useAccountOwnerUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AccountOwnerUrlResolveQuery,
    SchemaTypes.AccountOwnerUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.AccountOwnerUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AccountOwnerUrlResolveQuery, SchemaTypes.AccountOwnerUrlResolveQueryVariables>(
    AccountOwnerUrlResolveDocument,
    options
  );
}
export function useAccountOwnerUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountOwnerUrlResolveQuery,
    SchemaTypes.AccountOwnerUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AccountOwnerUrlResolveQuery, SchemaTypes.AccountOwnerUrlResolveQueryVariables>(
    AccountOwnerUrlResolveDocument,
    options
  );
}
export function useAccountOwnerUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AccountOwnerUrlResolveQuery,
        SchemaTypes.AccountOwnerUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.AccountOwnerUrlResolveQuery,
    SchemaTypes.AccountOwnerUrlResolveQueryVariables
  >(AccountOwnerUrlResolveDocument, options);
}
export type AccountOwnerUrlResolveQueryHookResult = ReturnType<typeof useAccountOwnerUrlResolveQuery>;
export type AccountOwnerUrlResolveLazyQueryHookResult = ReturnType<typeof useAccountOwnerUrlResolveLazyQuery>;
export type AccountOwnerUrlResolveSuspenseQueryHookResult = ReturnType<typeof useAccountOwnerUrlResolveSuspenseQuery>;
export type AccountOwnerUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountOwnerUrlResolveQuery,
  SchemaTypes.AccountOwnerUrlResolveQueryVariables
>;
export function refetchAccountOwnerUrlResolveQuery(variables: SchemaTypes.AccountOwnerUrlResolveQueryVariables) {
  return { query: AccountOwnerUrlResolveDocument, variables: variables };
}
export const UserAccountLookupDocument = gql`
    query UserAccountLookup($userId: UUID!) {
  lookup {
    user(ID: $userId) {
      id
      profile {
        id
        displayName
      }
      account {
        id
        authorization {
          myPrivileges
        }
      }
    }
  }
}
    `;

/**
 * __useUserAccountLookupQuery__
 *
 * To run a query within a React component, call `useUserAccountLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserAccountLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserAccountLookupQuery({
 *   variables: {
 *      userId: // value for 'userId'
 *   },
 * });
 */
export function useUserAccountLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.UserAccountLookupQuery,
    SchemaTypes.UserAccountLookupQueryVariables
  > &
    ({ variables: SchemaTypes.UserAccountLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserAccountLookupQuery, SchemaTypes.UserAccountLookupQueryVariables>(
    UserAccountLookupDocument,
    options
  );
}
export function useUserAccountLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.UserAccountLookupQuery,
    SchemaTypes.UserAccountLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserAccountLookupQuery, SchemaTypes.UserAccountLookupQueryVariables>(
    UserAccountLookupDocument,
    options
  );
}
export function useUserAccountLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UserAccountLookupQuery, SchemaTypes.UserAccountLookupQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UserAccountLookupQuery, SchemaTypes.UserAccountLookupQueryVariables>(
    UserAccountLookupDocument,
    options
  );
}
export type UserAccountLookupQueryHookResult = ReturnType<typeof useUserAccountLookupQuery>;
export type UserAccountLookupLazyQueryHookResult = ReturnType<typeof useUserAccountLookupLazyQuery>;
export type UserAccountLookupSuspenseQueryHookResult = ReturnType<typeof useUserAccountLookupSuspenseQuery>;
export type UserAccountLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.UserAccountLookupQuery,
  SchemaTypes.UserAccountLookupQueryVariables
>;
export function refetchUserAccountLookupQuery(variables: SchemaTypes.UserAccountLookupQueryVariables) {
  return { query: UserAccountLookupDocument, variables: variables };
}
export const OrganizationAccountLookupDocument = gql`
    query OrganizationAccountLookup($organizationId: UUID!) {
  lookup {
    organization(ID: $organizationId) {
      id
      profile {
        id
        displayName
      }
      account {
        id
        authorization {
          myPrivileges
        }
      }
    }
  }
}
    `;

/**
 * __useOrganizationAccountLookupQuery__
 *
 * To run a query within a React component, call `useOrganizationAccountLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useOrganizationAccountLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOrganizationAccountLookupQuery({
 *   variables: {
 *      organizationId: // value for 'organizationId'
 *   },
 * });
 */
export function useOrganizationAccountLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.OrganizationAccountLookupQuery,
    SchemaTypes.OrganizationAccountLookupQueryVariables
  > &
    ({ variables: SchemaTypes.OrganizationAccountLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.OrganizationAccountLookupQuery,
    SchemaTypes.OrganizationAccountLookupQueryVariables
  >(OrganizationAccountLookupDocument, options);
}
export function useOrganizationAccountLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.OrganizationAccountLookupQuery,
    SchemaTypes.OrganizationAccountLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.OrganizationAccountLookupQuery,
    SchemaTypes.OrganizationAccountLookupQueryVariables
  >(OrganizationAccountLookupDocument, options);
}
export function useOrganizationAccountLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.OrganizationAccountLookupQuery,
        SchemaTypes.OrganizationAccountLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.OrganizationAccountLookupQuery,
    SchemaTypes.OrganizationAccountLookupQueryVariables
  >(OrganizationAccountLookupDocument, options);
}
export type OrganizationAccountLookupQueryHookResult = ReturnType<typeof useOrganizationAccountLookupQuery>;
export type OrganizationAccountLookupLazyQueryHookResult = ReturnType<typeof useOrganizationAccountLookupLazyQuery>;
export type OrganizationAccountLookupSuspenseQueryHookResult = ReturnType<
  typeof useOrganizationAccountLookupSuspenseQuery
>;
export type OrganizationAccountLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.OrganizationAccountLookupQuery,
  SchemaTypes.OrganizationAccountLookupQueryVariables
>;
export function refetchOrganizationAccountLookupQuery(variables: SchemaTypes.OrganizationAccountLookupQueryVariables) {
  return { query: OrganizationAccountLookupDocument, variables: variables };
}
export const TransferSpaceToAccountDocument = gql`
    mutation TransferSpaceToAccount($spaceId: UUID!, $targetAccountId: UUID!) {
  transferSpaceToAccount(
    transferData: {spaceID: $spaceId, targetAccountID: $targetAccountId}
  ) {
    id
  }
}
    `;
export type TransferSpaceToAccountMutationFn = Apollo.MutationFunction<
  SchemaTypes.TransferSpaceToAccountMutation,
  SchemaTypes.TransferSpaceToAccountMutationVariables
>;

/**
 * __useTransferSpaceToAccountMutation__
 *
 * To run a mutation, you first call `useTransferSpaceToAccountMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useTransferSpaceToAccountMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [transferSpaceToAccountMutation, { data, loading, error }] = useTransferSpaceToAccountMutation({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *      targetAccountId: // value for 'targetAccountId'
 *   },
 * });
 */
export function useTransferSpaceToAccountMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.TransferSpaceToAccountMutation,
    SchemaTypes.TransferSpaceToAccountMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.TransferSpaceToAccountMutation,
    SchemaTypes.TransferSpaceToAccountMutationVariables
  >(TransferSpaceToAccountDocument, options);
}
export type TransferSpaceToAccountMutationHookResult = ReturnType<typeof useTransferSpaceToAccountMutation>;
export type TransferSpaceToAccountMutationResult = Apollo.MutationResult<SchemaTypes.TransferSpaceToAccountMutation>;
export type TransferSpaceToAccountMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.TransferSpaceToAccountMutation,
  SchemaTypes.TransferSpaceToAccountMutationVariables
>;
export const VcTransferUrlResolveDocument = gql`
    query VcTransferUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    virtualContributor {
      id
    }
  }
}
    `;

/**
 * __useVcTransferUrlResolveQuery__
 *
 * To run a query within a React component, call `useVcTransferUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useVcTransferUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVcTransferUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useVcTransferUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VcTransferUrlResolveQuery,
    SchemaTypes.VcTransferUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.VcTransferUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VcTransferUrlResolveQuery, SchemaTypes.VcTransferUrlResolveQueryVariables>(
    VcTransferUrlResolveDocument,
    options
  );
}
export function useVcTransferUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VcTransferUrlResolveQuery,
    SchemaTypes.VcTransferUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VcTransferUrlResolveQuery, SchemaTypes.VcTransferUrlResolveQueryVariables>(
    VcTransferUrlResolveDocument,
    options
  );
}
export function useVcTransferUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VcTransferUrlResolveQuery,
        SchemaTypes.VcTransferUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.VcTransferUrlResolveQuery, SchemaTypes.VcTransferUrlResolveQueryVariables>(
    VcTransferUrlResolveDocument,
    options
  );
}
export type VcTransferUrlResolveQueryHookResult = ReturnType<typeof useVcTransferUrlResolveQuery>;
export type VcTransferUrlResolveLazyQueryHookResult = ReturnType<typeof useVcTransferUrlResolveLazyQuery>;
export type VcTransferUrlResolveSuspenseQueryHookResult = ReturnType<typeof useVcTransferUrlResolveSuspenseQuery>;
export type VcTransferUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.VcTransferUrlResolveQuery,
  SchemaTypes.VcTransferUrlResolveQueryVariables
>;
export function refetchVcTransferUrlResolveQuery(variables: SchemaTypes.VcTransferUrlResolveQueryVariables) {
  return { query: VcTransferUrlResolveDocument, variables: variables };
}
export const VcTransferLookupDocument = gql`
    query VcTransferLookup($vcId: UUID!) {
  lookup {
    virtualContributor(ID: $vcId) {
      id
      profile {
        id
        displayName
        url
      }
      account {
        id
        host {
          id
          profile {
            id
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useVcTransferLookupQuery__
 *
 * To run a query within a React component, call `useVcTransferLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useVcTransferLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVcTransferLookupQuery({
 *   variables: {
 *      vcId: // value for 'vcId'
 *   },
 * });
 */
export function useVcTransferLookupQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.VcTransferLookupQuery, SchemaTypes.VcTransferLookupQueryVariables> &
    ({ variables: SchemaTypes.VcTransferLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VcTransferLookupQuery, SchemaTypes.VcTransferLookupQueryVariables>(
    VcTransferLookupDocument,
    options
  );
}
export function useVcTransferLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VcTransferLookupQuery,
    SchemaTypes.VcTransferLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VcTransferLookupQuery, SchemaTypes.VcTransferLookupQueryVariables>(
    VcTransferLookupDocument,
    options
  );
}
export function useVcTransferLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.VcTransferLookupQuery, SchemaTypes.VcTransferLookupQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.VcTransferLookupQuery, SchemaTypes.VcTransferLookupQueryVariables>(
    VcTransferLookupDocument,
    options
  );
}
export type VcTransferLookupQueryHookResult = ReturnType<typeof useVcTransferLookupQuery>;
export type VcTransferLookupLazyQueryHookResult = ReturnType<typeof useVcTransferLookupLazyQuery>;
export type VcTransferLookupSuspenseQueryHookResult = ReturnType<typeof useVcTransferLookupSuspenseQuery>;
export type VcTransferLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.VcTransferLookupQuery,
  SchemaTypes.VcTransferLookupQueryVariables
>;
export function refetchVcTransferLookupQuery(variables: SchemaTypes.VcTransferLookupQueryVariables) {
  return { query: VcTransferLookupDocument, variables: variables };
}
export const TransferVirtualContributorToAccountDocument = gql`
    mutation TransferVirtualContributorToAccount($virtualContributorID: UUID!, $targetAccountID: UUID!) {
  transferVirtualContributorToAccount(
    transferData: {virtualContributorID: $virtualContributorID, targetAccountID: $targetAccountID}
  ) {
    id
  }
}
    `;
export type TransferVirtualContributorToAccountMutationFn = Apollo.MutationFunction<
  SchemaTypes.TransferVirtualContributorToAccountMutation,
  SchemaTypes.TransferVirtualContributorToAccountMutationVariables
>;

/**
 * __useTransferVirtualContributorToAccountMutation__
 *
 * To run a mutation, you first call `useTransferVirtualContributorToAccountMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useTransferVirtualContributorToAccountMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [transferVirtualContributorToAccountMutation, { data, loading, error }] = useTransferVirtualContributorToAccountMutation({
 *   variables: {
 *      virtualContributorID: // value for 'virtualContributorID'
 *      targetAccountID: // value for 'targetAccountID'
 *   },
 * });
 */
export function useTransferVirtualContributorToAccountMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.TransferVirtualContributorToAccountMutation,
    SchemaTypes.TransferVirtualContributorToAccountMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.TransferVirtualContributorToAccountMutation,
    SchemaTypes.TransferVirtualContributorToAccountMutationVariables
  >(TransferVirtualContributorToAccountDocument, options);
}
export type TransferVirtualContributorToAccountMutationHookResult = ReturnType<
  typeof useTransferVirtualContributorToAccountMutation
>;
export type TransferVirtualContributorToAccountMutationResult =
  Apollo.MutationResult<SchemaTypes.TransferVirtualContributorToAccountMutation>;
export type TransferVirtualContributorToAccountMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.TransferVirtualContributorToAccountMutation,
  SchemaTypes.TransferVirtualContributorToAccountMutationVariables
>;
export const VcConversionUrlResolveDocument = gql`
    query VcConversionUrlResolve($url: String!) {
  urlResolver(url: $url) {
    state
    type
    virtualContributor {
      id
    }
  }
}
    `;

/**
 * __useVcConversionUrlResolveQuery__
 *
 * To run a query within a React component, call `useVcConversionUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useVcConversionUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVcConversionUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useVcConversionUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VcConversionUrlResolveQuery,
    SchemaTypes.VcConversionUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.VcConversionUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VcConversionUrlResolveQuery, SchemaTypes.VcConversionUrlResolveQueryVariables>(
    VcConversionUrlResolveDocument,
    options
  );
}
export function useVcConversionUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VcConversionUrlResolveQuery,
    SchemaTypes.VcConversionUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VcConversionUrlResolveQuery, SchemaTypes.VcConversionUrlResolveQueryVariables>(
    VcConversionUrlResolveDocument,
    options
  );
}
export function useVcConversionUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VcConversionUrlResolveQuery,
        SchemaTypes.VcConversionUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VcConversionUrlResolveQuery,
    SchemaTypes.VcConversionUrlResolveQueryVariables
  >(VcConversionUrlResolveDocument, options);
}
export type VcConversionUrlResolveQueryHookResult = ReturnType<typeof useVcConversionUrlResolveQuery>;
export type VcConversionUrlResolveLazyQueryHookResult = ReturnType<typeof useVcConversionUrlResolveLazyQuery>;
export type VcConversionUrlResolveSuspenseQueryHookResult = ReturnType<typeof useVcConversionUrlResolveSuspenseQuery>;
export type VcConversionUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.VcConversionUrlResolveQuery,
  SchemaTypes.VcConversionUrlResolveQueryVariables
>;
export function refetchVcConversionUrlResolveQuery(variables: SchemaTypes.VcConversionUrlResolveQueryVariables) {
  return { query: VcConversionUrlResolveDocument, variables: variables };
}
export const VcConversionLookupDocument = gql`
    query VcConversionLookup($vcId: UUID!) {
  lookup {
    virtualContributor(ID: $vcId) {
      id
      profile {
        id
        displayName
        url
      }
      bodyOfKnowledgeType
      bodyOfKnowledgeID
      account {
        id
        host {
          id
          profile {
            id
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useVcConversionLookupQuery__
 *
 * To run a query within a React component, call `useVcConversionLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useVcConversionLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVcConversionLookupQuery({
 *   variables: {
 *      vcId: // value for 'vcId'
 *   },
 * });
 */
export function useVcConversionLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VcConversionLookupQuery,
    SchemaTypes.VcConversionLookupQueryVariables
  > &
    ({ variables: SchemaTypes.VcConversionLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VcConversionLookupQuery, SchemaTypes.VcConversionLookupQueryVariables>(
    VcConversionLookupDocument,
    options
  );
}
export function useVcConversionLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VcConversionLookupQuery,
    SchemaTypes.VcConversionLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VcConversionLookupQuery, SchemaTypes.VcConversionLookupQueryVariables>(
    VcConversionLookupDocument,
    options
  );
}
export function useVcConversionLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.VcConversionLookupQuery, SchemaTypes.VcConversionLookupQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.VcConversionLookupQuery, SchemaTypes.VcConversionLookupQueryVariables>(
    VcConversionLookupDocument,
    options
  );
}
export type VcConversionLookupQueryHookResult = ReturnType<typeof useVcConversionLookupQuery>;
export type VcConversionLookupLazyQueryHookResult = ReturnType<typeof useVcConversionLookupLazyQuery>;
export type VcConversionLookupSuspenseQueryHookResult = ReturnType<typeof useVcConversionLookupSuspenseQuery>;
export type VcConversionLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.VcConversionLookupQuery,
  SchemaTypes.VcConversionLookupQueryVariables
>;
export function refetchVcConversionLookupQuery(variables: SchemaTypes.VcConversionLookupQueryVariables) {
  return { query: VcConversionLookupDocument, variables: variables };
}
export const VcConversionSourceSpaceCalloutsDocument = gql`
    query VcConversionSourceSpaceCallouts($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      about {
        id
        profile {
          id
          displayName
        }
      }
      collaboration {
        id
        calloutsSet {
          id
          callouts {
            id
          }
        }
      }
    }
  }
}
    `;

/**
 * __useVcConversionSourceSpaceCalloutsQuery__
 *
 * To run a query within a React component, call `useVcConversionSourceSpaceCalloutsQuery` and pass it any options that fit your needs.
 * When your component renders, `useVcConversionSourceSpaceCalloutsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVcConversionSourceSpaceCalloutsQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useVcConversionSourceSpaceCalloutsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
  > &
    ({ variables: SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
  >(VcConversionSourceSpaceCalloutsDocument, options);
}
export function useVcConversionSourceSpaceCalloutsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
  >(VcConversionSourceSpaceCalloutsDocument, options);
}
export function useVcConversionSourceSpaceCalloutsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
        SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
  >(VcConversionSourceSpaceCalloutsDocument, options);
}
export type VcConversionSourceSpaceCalloutsQueryHookResult = ReturnType<typeof useVcConversionSourceSpaceCalloutsQuery>;
export type VcConversionSourceSpaceCalloutsLazyQueryHookResult = ReturnType<
  typeof useVcConversionSourceSpaceCalloutsLazyQuery
>;
export type VcConversionSourceSpaceCalloutsSuspenseQueryHookResult = ReturnType<
  typeof useVcConversionSourceSpaceCalloutsSuspenseQuery
>;
export type VcConversionSourceSpaceCalloutsQueryResult = Apollo.QueryResult<
  SchemaTypes.VcConversionSourceSpaceCalloutsQuery,
  SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
>;
export function refetchVcConversionSourceSpaceCalloutsQuery(
  variables: SchemaTypes.VcConversionSourceSpaceCalloutsQueryVariables
) {
  return { query: VcConversionSourceSpaceCalloutsDocument, variables: variables };
}
export const ConvertVcToKnowledgeBaseDocument = gql`
    mutation ConvertVcToKnowledgeBase($virtualContributorID: UUID!) {
  convertVirtualContributorToUseKnowledgeBase(
    conversionData: {virtualContributorID: $virtualContributorID}
  ) {
    id
  }
}
    `;
export type ConvertVcToKnowledgeBaseMutationFn = Apollo.MutationFunction<
  SchemaTypes.ConvertVcToKnowledgeBaseMutation,
  SchemaTypes.ConvertVcToKnowledgeBaseMutationVariables
>;

/**
 * __useConvertVcToKnowledgeBaseMutation__
 *
 * To run a mutation, you first call `useConvertVcToKnowledgeBaseMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useConvertVcToKnowledgeBaseMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [convertVcToKnowledgeBaseMutation, { data, loading, error }] = useConvertVcToKnowledgeBaseMutation({
 *   variables: {
 *      virtualContributorID: // value for 'virtualContributorID'
 *   },
 * });
 */
export function useConvertVcToKnowledgeBaseMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ConvertVcToKnowledgeBaseMutation,
    SchemaTypes.ConvertVcToKnowledgeBaseMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ConvertVcToKnowledgeBaseMutation,
    SchemaTypes.ConvertVcToKnowledgeBaseMutationVariables
  >(ConvertVcToKnowledgeBaseDocument, options);
}
export type ConvertVcToKnowledgeBaseMutationHookResult = ReturnType<typeof useConvertVcToKnowledgeBaseMutation>;
export type ConvertVcToKnowledgeBaseMutationResult =
  Apollo.MutationResult<SchemaTypes.ConvertVcToKnowledgeBaseMutation>;
export type ConvertVcToKnowledgeBaseMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ConvertVcToKnowledgeBaseMutation,
  SchemaTypes.ConvertVcToKnowledgeBaseMutationVariables
>;
export const CreateSpaceDocument = gql`
    mutation CreateSpace($spaceData: CreateSpaceOnAccountInput!, $includeVisuals: Boolean = false) {
  createSpace(spaceData: $spaceData) {
    id
    about {
      ...SpaceAboutLight
      profile {
        id
        url
      }
      profile @include(if: $includeVisuals) {
        ...ProfileVisuals
      }
    }
  }
}
    ${SpaceAboutLightFragmentDoc}
${ProfileVisualsFragmentDoc}`;
export type CreateSpaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.CreateSpaceMutation,
  SchemaTypes.CreateSpaceMutationVariables
>;

/**
 * __useCreateSpaceMutation__
 *
 * To run a mutation, you first call `useCreateSpaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateSpaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createSpaceMutation, { data, loading, error }] = useCreateSpaceMutation({
 *   variables: {
 *      spaceData: // value for 'spaceData'
 *      includeVisuals: // value for 'includeVisuals'
 *   },
 * });
 */
export function useCreateSpaceMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.CreateSpaceMutation, SchemaTypes.CreateSpaceMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CreateSpaceMutation, SchemaTypes.CreateSpaceMutationVariables>(
    CreateSpaceDocument,
    options
  );
}
export type CreateSpaceMutationHookResult = ReturnType<typeof useCreateSpaceMutation>;
export type CreateSpaceMutationResult = Apollo.MutationResult<SchemaTypes.CreateSpaceMutation>;
export type CreateSpaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CreateSpaceMutation,
  SchemaTypes.CreateSpaceMutationVariables
>;
export const SpaceCardDocument = gql`
    query SpaceCard($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      id
      level
      about {
        profile {
          id
          url
          displayName
          avatar: visual(type: AVATAR) {
            ...VisualModel
          }
          cardBanner: visual(type: CARD) {
            ...VisualModel
          }
        }
      }
    }
  }
}
    ${VisualModelFragmentDoc}`;

/**
 * __useSpaceCardQuery__
 *
 * To run a query within a React component, call `useSpaceCardQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCardQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCardQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpaceCardQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables> &
    ({ variables: SchemaTypes.SpaceCardQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables>(SpaceCardDocument, options);
}
export function useSpaceCardLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables>(
    SpaceCardDocument,
    options
  );
}
export function useSpaceCardSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables>(
    SpaceCardDocument,
    options
  );
}
export type SpaceCardQueryHookResult = ReturnType<typeof useSpaceCardQuery>;
export type SpaceCardLazyQueryHookResult = ReturnType<typeof useSpaceCardLazyQuery>;
export type SpaceCardSuspenseQueryHookResult = ReturnType<typeof useSpaceCardSuspenseQuery>;
export type SpaceCardQueryResult = Apollo.QueryResult<SchemaTypes.SpaceCardQuery, SchemaTypes.SpaceCardQueryVariables>;
export function refetchSpaceCardQuery(variables: SchemaTypes.SpaceCardQueryVariables) {
  return { query: SpaceCardDocument, variables: variables };
}
export const SpacePageDocument = gql`
    query SpacePage($spaceId: UUID!) {
  lookup {
    space(ID: $spaceId) {
      ...SpacePage
    }
  }
}
    ${SpacePageFragmentDoc}`;

/**
 * __useSpacePageQuery__
 *
 * To run a query within a React component, call `useSpacePageQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpacePageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpacePageQuery({
 *   variables: {
 *      spaceId: // value for 'spaceId'
 *   },
 * });
 */
export function useSpacePageQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables> &
    ({ variables: SchemaTypes.SpacePageQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>(SpacePageDocument, options);
}
export function useSpacePageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>(
    SpacePageDocument,
    options
  );
}
export function useSpacePageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>(
    SpacePageDocument,
    options
  );
}
export type SpacePageQueryHookResult = ReturnType<typeof useSpacePageQuery>;
export type SpacePageLazyQueryHookResult = ReturnType<typeof useSpacePageLazyQuery>;
export type SpacePageSuspenseQueryHookResult = ReturnType<typeof useSpacePageSuspenseQuery>;
export type SpacePageQueryResult = Apollo.QueryResult<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>;
export function refetchSpacePageQuery(variables: SchemaTypes.SpacePageQueryVariables) {
  return { query: SpacePageDocument, variables: variables };
}
export const DeleteDocumentDocument = gql`
    mutation DeleteDocument($documentId: UUID!) {
  deleteDocument(deleteData: {ID: $documentId}) {
    id
  }
}
    `;
export type DeleteDocumentMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteDocumentMutation,
  SchemaTypes.DeleteDocumentMutationVariables
>;

/**
 * __useDeleteDocumentMutation__
 *
 * To run a mutation, you first call `useDeleteDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteDocumentMutation, { data, loading, error }] = useDeleteDocumentMutation({
 *   variables: {
 *      documentId: // value for 'documentId'
 *   },
 * });
 */
export function useDeleteDocumentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.DeleteDocumentMutation,
    SchemaTypes.DeleteDocumentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.DeleteDocumentMutation, SchemaTypes.DeleteDocumentMutationVariables>(
    DeleteDocumentDocument,
    options
  );
}
export type DeleteDocumentMutationHookResult = ReturnType<typeof useDeleteDocumentMutation>;
export type DeleteDocumentMutationResult = Apollo.MutationResult<SchemaTypes.DeleteDocumentMutation>;
export type DeleteDocumentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteDocumentMutation,
  SchemaTypes.DeleteDocumentMutationVariables
>;
export const CalloutStorageConfigDocument = gql`
    query CalloutStorageConfig($calloutId: UUID!) {
  lookup {
    callout(ID: $calloutId) {
      id
      framing {
        id
        profile {
          ...ProfileStorageConfig
        }
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useCalloutStorageConfigQuery__
 *
 * To run a query within a React component, call `useCalloutStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutStorageConfigQuery({
 *   variables: {
 *      calloutId: // value for 'calloutId'
 *   },
 * });
 */
export function useCalloutStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutStorageConfigQuery,
    SchemaTypes.CalloutStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutStorageConfigQuery, SchemaTypes.CalloutStorageConfigQueryVariables>(
    CalloutStorageConfigDocument,
    options
  );
}
export function useCalloutStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutStorageConfigQuery,
    SchemaTypes.CalloutStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutStorageConfigQuery, SchemaTypes.CalloutStorageConfigQueryVariables>(
    CalloutStorageConfigDocument,
    options
  );
}
export function useCalloutStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutStorageConfigQuery,
        SchemaTypes.CalloutStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutStorageConfigQuery, SchemaTypes.CalloutStorageConfigQueryVariables>(
    CalloutStorageConfigDocument,
    options
  );
}
export type CalloutStorageConfigQueryHookResult = ReturnType<typeof useCalloutStorageConfigQuery>;
export type CalloutStorageConfigLazyQueryHookResult = ReturnType<typeof useCalloutStorageConfigLazyQuery>;
export type CalloutStorageConfigSuspenseQueryHookResult = ReturnType<typeof useCalloutStorageConfigSuspenseQuery>;
export type CalloutStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutStorageConfigQuery,
  SchemaTypes.CalloutStorageConfigQueryVariables
>;
export function refetchCalloutStorageConfigQuery(variables: SchemaTypes.CalloutStorageConfigQueryVariables) {
  return { query: CalloutStorageConfigDocument, variables: variables };
}
export const CalloutPostStorageConfigDocument = gql`
    query CalloutPostStorageConfig($postId: UUID!) {
  lookup {
    post(ID: $postId) {
      id
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useCalloutPostStorageConfigQuery__
 *
 * To run a query within a React component, call `useCalloutPostStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutPostStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutPostStorageConfigQuery({
 *   variables: {
 *      postId: // value for 'postId'
 *   },
 * });
 */
export function useCalloutPostStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutPostStorageConfigQuery,
    SchemaTypes.CalloutPostStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutPostStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutPostStorageConfigQuery, SchemaTypes.CalloutPostStorageConfigQueryVariables>(
    CalloutPostStorageConfigDocument,
    options
  );
}
export function useCalloutPostStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutPostStorageConfigQuery,
    SchemaTypes.CalloutPostStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CalloutPostStorageConfigQuery,
    SchemaTypes.CalloutPostStorageConfigQueryVariables
  >(CalloutPostStorageConfigDocument, options);
}
export function useCalloutPostStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutPostStorageConfigQuery,
        SchemaTypes.CalloutPostStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CalloutPostStorageConfigQuery,
    SchemaTypes.CalloutPostStorageConfigQueryVariables
  >(CalloutPostStorageConfigDocument, options);
}
export type CalloutPostStorageConfigQueryHookResult = ReturnType<typeof useCalloutPostStorageConfigQuery>;
export type CalloutPostStorageConfigLazyQueryHookResult = ReturnType<typeof useCalloutPostStorageConfigLazyQuery>;
export type CalloutPostStorageConfigSuspenseQueryHookResult = ReturnType<
  typeof useCalloutPostStorageConfigSuspenseQuery
>;
export type CalloutPostStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutPostStorageConfigQuery,
  SchemaTypes.CalloutPostStorageConfigQueryVariables
>;
export function refetchCalloutPostStorageConfigQuery(variables: SchemaTypes.CalloutPostStorageConfigQueryVariables) {
  return { query: CalloutPostStorageConfigDocument, variables: variables };
}
export const UserStorageConfigDocument = gql`
    query UserStorageConfig($userId: UUID!) {
  lookup {
    user(ID: $userId) {
      id
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useUserStorageConfigQuery__
 *
 * To run a query within a React component, call `useUserStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserStorageConfigQuery({
 *   variables: {
 *      userId: // value for 'userId'
 *   },
 * });
 */
export function useUserStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.UserStorageConfigQuery,
    SchemaTypes.UserStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.UserStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserStorageConfigQuery, SchemaTypes.UserStorageConfigQueryVariables>(
    UserStorageConfigDocument,
    options
  );
}
export function useUserStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.UserStorageConfigQuery,
    SchemaTypes.UserStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserStorageConfigQuery, SchemaTypes.UserStorageConfigQueryVariables>(
    UserStorageConfigDocument,
    options
  );
}
export function useUserStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UserStorageConfigQuery, SchemaTypes.UserStorageConfigQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UserStorageConfigQuery, SchemaTypes.UserStorageConfigQueryVariables>(
    UserStorageConfigDocument,
    options
  );
}
export type UserStorageConfigQueryHookResult = ReturnType<typeof useUserStorageConfigQuery>;
export type UserStorageConfigLazyQueryHookResult = ReturnType<typeof useUserStorageConfigLazyQuery>;
export type UserStorageConfigSuspenseQueryHookResult = ReturnType<typeof useUserStorageConfigSuspenseQuery>;
export type UserStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.UserStorageConfigQuery,
  SchemaTypes.UserStorageConfigQueryVariables
>;
export function refetchUserStorageConfigQuery(variables: SchemaTypes.UserStorageConfigQueryVariables) {
  return { query: UserStorageConfigDocument, variables: variables };
}
export const VirtualContributorStorageConfigDocument = gql`
    query VirtualContributorStorageConfig($virtualContributorId: UUID!) {
  lookup {
    virtualContributor(ID: $virtualContributorId) {
      id
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useVirtualContributorStorageConfigQuery__
 *
 * To run a query within a React component, call `useVirtualContributorStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useVirtualContributorStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVirtualContributorStorageConfigQuery({
 *   variables: {
 *      virtualContributorId: // value for 'virtualContributorId'
 *   },
 * });
 */
export function useVirtualContributorStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.VirtualContributorStorageConfigQuery,
    SchemaTypes.VirtualContributorStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.VirtualContributorStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.VirtualContributorStorageConfigQuery,
    SchemaTypes.VirtualContributorStorageConfigQueryVariables
  >(VirtualContributorStorageConfigDocument, options);
}
export function useVirtualContributorStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.VirtualContributorStorageConfigQuery,
    SchemaTypes.VirtualContributorStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.VirtualContributorStorageConfigQuery,
    SchemaTypes.VirtualContributorStorageConfigQueryVariables
  >(VirtualContributorStorageConfigDocument, options);
}
export function useVirtualContributorStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.VirtualContributorStorageConfigQuery,
        SchemaTypes.VirtualContributorStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.VirtualContributorStorageConfigQuery,
    SchemaTypes.VirtualContributorStorageConfigQueryVariables
  >(VirtualContributorStorageConfigDocument, options);
}
export type VirtualContributorStorageConfigQueryHookResult = ReturnType<typeof useVirtualContributorStorageConfigQuery>;
export type VirtualContributorStorageConfigLazyQueryHookResult = ReturnType<
  typeof useVirtualContributorStorageConfigLazyQuery
>;
export type VirtualContributorStorageConfigSuspenseQueryHookResult = ReturnType<
  typeof useVirtualContributorStorageConfigSuspenseQuery
>;
export type VirtualContributorStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.VirtualContributorStorageConfigQuery,
  SchemaTypes.VirtualContributorStorageConfigQueryVariables
>;
export function refetchVirtualContributorStorageConfigQuery(
  variables: SchemaTypes.VirtualContributorStorageConfigQueryVariables
) {
  return { query: VirtualContributorStorageConfigDocument, variables: variables };
}
export const OrganizationStorageConfigDocument = gql`
    query OrganizationStorageConfig($organizationId: UUID!) {
  lookup {
    organization(ID: $organizationId) {
      id
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useOrganizationStorageConfigQuery__
 *
 * To run a query within a React component, call `useOrganizationStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useOrganizationStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOrganizationStorageConfigQuery({
 *   variables: {
 *      organizationId: // value for 'organizationId'
 *   },
 * });
 */
export function useOrganizationStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.OrganizationStorageConfigQuery,
    SchemaTypes.OrganizationStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.OrganizationStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.OrganizationStorageConfigQuery,
    SchemaTypes.OrganizationStorageConfigQueryVariables
  >(OrganizationStorageConfigDocument, options);
}
export function useOrganizationStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.OrganizationStorageConfigQuery,
    SchemaTypes.OrganizationStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.OrganizationStorageConfigQuery,
    SchemaTypes.OrganizationStorageConfigQueryVariables
  >(OrganizationStorageConfigDocument, options);
}
export function useOrganizationStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.OrganizationStorageConfigQuery,
        SchemaTypes.OrganizationStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.OrganizationStorageConfigQuery,
    SchemaTypes.OrganizationStorageConfigQueryVariables
  >(OrganizationStorageConfigDocument, options);
}
export type OrganizationStorageConfigQueryHookResult = ReturnType<typeof useOrganizationStorageConfigQuery>;
export type OrganizationStorageConfigLazyQueryHookResult = ReturnType<typeof useOrganizationStorageConfigLazyQuery>;
export type OrganizationStorageConfigSuspenseQueryHookResult = ReturnType<
  typeof useOrganizationStorageConfigSuspenseQuery
>;
export type OrganizationStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.OrganizationStorageConfigQuery,
  SchemaTypes.OrganizationStorageConfigQueryVariables
>;
export function refetchOrganizationStorageConfigQuery(variables: SchemaTypes.OrganizationStorageConfigQueryVariables) {
  return { query: OrganizationStorageConfigDocument, variables: variables };
}
export const InnovationPackStorageConfigDocument = gql`
    query InnovationPackStorageConfig($innovationPackId: UUID!) {
  lookup {
    innovationPack(ID: $innovationPackId) {
      id
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useInnovationPackStorageConfigQuery__
 *
 * To run a query within a React component, call `useInnovationPackStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationPackStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationPackStorageConfigQuery({
 *   variables: {
 *      innovationPackId: // value for 'innovationPackId'
 *   },
 * });
 */
export function useInnovationPackStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationPackStorageConfigQuery,
    SchemaTypes.InnovationPackStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationPackStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.InnovationPackStorageConfigQuery,
    SchemaTypes.InnovationPackStorageConfigQueryVariables
  >(InnovationPackStorageConfigDocument, options);
}
export function useInnovationPackStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationPackStorageConfigQuery,
    SchemaTypes.InnovationPackStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.InnovationPackStorageConfigQuery,
    SchemaTypes.InnovationPackStorageConfigQueryVariables
  >(InnovationPackStorageConfigDocument, options);
}
export function useInnovationPackStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationPackStorageConfigQuery,
        SchemaTypes.InnovationPackStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationPackStorageConfigQuery,
    SchemaTypes.InnovationPackStorageConfigQueryVariables
  >(InnovationPackStorageConfigDocument, options);
}
export type InnovationPackStorageConfigQueryHookResult = ReturnType<typeof useInnovationPackStorageConfigQuery>;
export type InnovationPackStorageConfigLazyQueryHookResult = ReturnType<typeof useInnovationPackStorageConfigLazyQuery>;
export type InnovationPackStorageConfigSuspenseQueryHookResult = ReturnType<
  typeof useInnovationPackStorageConfigSuspenseQuery
>;
export type InnovationPackStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationPackStorageConfigQuery,
  SchemaTypes.InnovationPackStorageConfigQueryVariables
>;
export function refetchInnovationPackStorageConfigQuery(
  variables: SchemaTypes.InnovationPackStorageConfigQueryVariables
) {
  return { query: InnovationPackStorageConfigDocument, variables: variables };
}
export const InnovationHubStorageConfigDocument = gql`
    query InnovationHubStorageConfig($innovationHubId: UUID!) {
  platform {
    id
    innovationHub(id: $innovationHubId) {
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useInnovationHubStorageConfigQuery__
 *
 * To run a query within a React component, call `useInnovationHubStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationHubStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationHubStorageConfigQuery({
 *   variables: {
 *      innovationHubId: // value for 'innovationHubId'
 *   },
 * });
 */
export function useInnovationHubStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationHubStorageConfigQuery,
    SchemaTypes.InnovationHubStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationHubStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.InnovationHubStorageConfigQuery,
    SchemaTypes.InnovationHubStorageConfigQueryVariables
  >(InnovationHubStorageConfigDocument, options);
}
export function useInnovationHubStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationHubStorageConfigQuery,
    SchemaTypes.InnovationHubStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.InnovationHubStorageConfigQuery,
    SchemaTypes.InnovationHubStorageConfigQueryVariables
  >(InnovationHubStorageConfigDocument, options);
}
export function useInnovationHubStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationHubStorageConfigQuery,
        SchemaTypes.InnovationHubStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationHubStorageConfigQuery,
    SchemaTypes.InnovationHubStorageConfigQueryVariables
  >(InnovationHubStorageConfigDocument, options);
}
export type InnovationHubStorageConfigQueryHookResult = ReturnType<typeof useInnovationHubStorageConfigQuery>;
export type InnovationHubStorageConfigLazyQueryHookResult = ReturnType<typeof useInnovationHubStorageConfigLazyQuery>;
export type InnovationHubStorageConfigSuspenseQueryHookResult = ReturnType<
  typeof useInnovationHubStorageConfigSuspenseQuery
>;
export type InnovationHubStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationHubStorageConfigQuery,
  SchemaTypes.InnovationHubStorageConfigQueryVariables
>;
export function refetchInnovationHubStorageConfigQuery(
  variables: SchemaTypes.InnovationHubStorageConfigQueryVariables
) {
  return { query: InnovationHubStorageConfigDocument, variables: variables };
}
export const TemplateStorageConfigDocument = gql`
    query TemplateStorageConfig($templateId: UUID!) {
  lookup {
    template(ID: $templateId) {
      id
      profile {
        ...ProfileStorageConfig
      }
    }
  }
}
    ${ProfileStorageConfigFragmentDoc}`;

/**
 * __useTemplateStorageConfigQuery__
 *
 * To run a query within a React component, call `useTemplateStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useTemplateStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useTemplateStorageConfigQuery({
 *   variables: {
 *      templateId: // value for 'templateId'
 *   },
 * });
 */
export function useTemplateStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.TemplateStorageConfigQuery,
    SchemaTypes.TemplateStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.TemplateStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.TemplateStorageConfigQuery, SchemaTypes.TemplateStorageConfigQueryVariables>(
    TemplateStorageConfigDocument,
    options
  );
}
export function useTemplateStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.TemplateStorageConfigQuery,
    SchemaTypes.TemplateStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.TemplateStorageConfigQuery, SchemaTypes.TemplateStorageConfigQueryVariables>(
    TemplateStorageConfigDocument,
    options
  );
}
export function useTemplateStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.TemplateStorageConfigQuery,
        SchemaTypes.TemplateStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.TemplateStorageConfigQuery,
    SchemaTypes.TemplateStorageConfigQueryVariables
  >(TemplateStorageConfigDocument, options);
}
export type TemplateStorageConfigQueryHookResult = ReturnType<typeof useTemplateStorageConfigQuery>;
export type TemplateStorageConfigLazyQueryHookResult = ReturnType<typeof useTemplateStorageConfigLazyQuery>;
export type TemplateStorageConfigSuspenseQueryHookResult = ReturnType<typeof useTemplateStorageConfigSuspenseQuery>;
export type TemplateStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.TemplateStorageConfigQuery,
  SchemaTypes.TemplateStorageConfigQueryVariables
>;
export function refetchTemplateStorageConfigQuery(variables: SchemaTypes.TemplateStorageConfigQueryVariables) {
  return { query: TemplateStorageConfigDocument, variables: variables };
}
export const PlatformStorageConfigDocument = gql`
    query PlatformStorageConfig {
  platform {
    id
    storageAggregator {
      id
      authorization {
        id
        myPrivileges
      }
      directStorageBucket {
        id
        allowedMimeTypes
        maxFileSize
        authorization {
          id
          myPrivileges
        }
      }
    }
  }
}
    `;

/**
 * __usePlatformStorageConfigQuery__
 *
 * To run a query within a React component, call `usePlatformStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `usePlatformStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePlatformStorageConfigQuery({
 *   variables: {
 *   },
 * });
 */
export function usePlatformStorageConfigQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.PlatformStorageConfigQuery,
    SchemaTypes.PlatformStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PlatformStorageConfigQuery, SchemaTypes.PlatformStorageConfigQueryVariables>(
    PlatformStorageConfigDocument,
    options
  );
}
export function usePlatformStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PlatformStorageConfigQuery,
    SchemaTypes.PlatformStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.PlatformStorageConfigQuery, SchemaTypes.PlatformStorageConfigQueryVariables>(
    PlatformStorageConfigDocument,
    options
  );
}
export function usePlatformStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformStorageConfigQuery,
        SchemaTypes.PlatformStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.PlatformStorageConfigQuery,
    SchemaTypes.PlatformStorageConfigQueryVariables
  >(PlatformStorageConfigDocument, options);
}
export type PlatformStorageConfigQueryHookResult = ReturnType<typeof usePlatformStorageConfigQuery>;
export type PlatformStorageConfigLazyQueryHookResult = ReturnType<typeof usePlatformStorageConfigLazyQuery>;
export type PlatformStorageConfigSuspenseQueryHookResult = ReturnType<typeof usePlatformStorageConfigSuspenseQuery>;
export type PlatformStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.PlatformStorageConfigQuery,
  SchemaTypes.PlatformStorageConfigQueryVariables
>;
export function refetchPlatformStorageConfigQuery(variables?: SchemaTypes.PlatformStorageConfigQueryVariables) {
  return { query: PlatformStorageConfigDocument, variables: variables };
}
export const AccountStorageConfigDocument = gql`
    query AccountStorageConfig($accountId: UUID!) {
  lookup {
    account(ID: $accountId) {
      id
      storageAggregator {
        id
        authorization {
          id
          myPrivileges
        }
        directStorageBucket {
          id
          allowedMimeTypes
          maxFileSize
          authorization {
            id
            myPrivileges
          }
        }
      }
    }
  }
}
    `;

/**
 * __useAccountStorageConfigQuery__
 *
 * To run a query within a React component, call `useAccountStorageConfigQuery` and pass it any options that fit your needs.
 * When your component renders, `useAccountStorageConfigQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAccountStorageConfigQuery({
 *   variables: {
 *      accountId: // value for 'accountId'
 *   },
 * });
 */
export function useAccountStorageConfigQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AccountStorageConfigQuery,
    SchemaTypes.AccountStorageConfigQueryVariables
  > &
    ({ variables: SchemaTypes.AccountStorageConfigQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AccountStorageConfigQuery, SchemaTypes.AccountStorageConfigQueryVariables>(
    AccountStorageConfigDocument,
    options
  );
}
export function useAccountStorageConfigLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AccountStorageConfigQuery,
    SchemaTypes.AccountStorageConfigQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AccountStorageConfigQuery, SchemaTypes.AccountStorageConfigQueryVariables>(
    AccountStorageConfigDocument,
    options
  );
}
export function useAccountStorageConfigSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AccountStorageConfigQuery,
        SchemaTypes.AccountStorageConfigQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.AccountStorageConfigQuery, SchemaTypes.AccountStorageConfigQueryVariables>(
    AccountStorageConfigDocument,
    options
  );
}
export type AccountStorageConfigQueryHookResult = ReturnType<typeof useAccountStorageConfigQuery>;
export type AccountStorageConfigLazyQueryHookResult = ReturnType<typeof useAccountStorageConfigLazyQuery>;
export type AccountStorageConfigSuspenseQueryHookResult = ReturnType<typeof useAccountStorageConfigSuspenseQuery>;
export type AccountStorageConfigQueryResult = Apollo.QueryResult<
  SchemaTypes.AccountStorageConfigQuery,
  SchemaTypes.AccountStorageConfigQueryVariables
>;
export function refetchAccountStorageConfigQuery(variables: SchemaTypes.AccountStorageConfigQueryVariables) {
  return { query: AccountStorageConfigDocument, variables: variables };
}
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
export const CalloutCommentsRevalidateDocument = gql`
    query CalloutCommentsRevalidate($calloutId: UUID!) {
  lookup {
    callout(ID: $calloutId) {
      id
      comments {
        ...CommentsWithMessages
      }
    }
  }
}
    ${CommentsWithMessagesFragmentDoc}`;

/**
 * __useCalloutCommentsRevalidateQuery__
 *
 * To run a query within a React component, call `useCalloutCommentsRevalidateQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutCommentsRevalidateQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutCommentsRevalidateQuery({
 *   variables: {
 *      calloutId: // value for 'calloutId'
 *   },
 * });
 */
export function useCalloutCommentsRevalidateQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutCommentsRevalidateQuery,
    SchemaTypes.CalloutCommentsRevalidateQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutCommentsRevalidateQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CalloutCommentsRevalidateQuery,
    SchemaTypes.CalloutCommentsRevalidateQueryVariables
  >(CalloutCommentsRevalidateDocument, options);
}
export function useCalloutCommentsRevalidateLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutCommentsRevalidateQuery,
    SchemaTypes.CalloutCommentsRevalidateQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CalloutCommentsRevalidateQuery,
    SchemaTypes.CalloutCommentsRevalidateQueryVariables
  >(CalloutCommentsRevalidateDocument, options);
}
export function useCalloutCommentsRevalidateSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutCommentsRevalidateQuery,
        SchemaTypes.CalloutCommentsRevalidateQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CalloutCommentsRevalidateQuery,
    SchemaTypes.CalloutCommentsRevalidateQueryVariables
  >(CalloutCommentsRevalidateDocument, options);
}
export type CalloutCommentsRevalidateQueryHookResult = ReturnType<typeof useCalloutCommentsRevalidateQuery>;
export type CalloutCommentsRevalidateLazyQueryHookResult = ReturnType<typeof useCalloutCommentsRevalidateLazyQuery>;
export type CalloutCommentsRevalidateSuspenseQueryHookResult = ReturnType<
  typeof useCalloutCommentsRevalidateSuspenseQuery
>;
export type CalloutCommentsRevalidateQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutCommentsRevalidateQuery,
  SchemaTypes.CalloutCommentsRevalidateQueryVariables
>;
export function refetchCalloutCommentsRevalidateQuery(variables: SchemaTypes.CalloutCommentsRevalidateQueryVariables) {
  return { query: CalloutCommentsRevalidateDocument, variables: variables };
}
export const CalloutsIndexListDocument = gql`
    query CalloutsIndexList($calloutsSetId: UUID!, $classificationTagsets: [TagsetArgs!] = []) {
  lookup {
    calloutsSet(ID: $calloutsSetId) {
      id
      callouts(classificationTagsets: $classificationTagsets) {
        id
        sortOrder
        activity
        framing {
          id
          type
          profile {
            id
            url
            displayName
          }
        }
        settings {
          contribution {
            allowedTypes
          }
        }
      }
    }
  }
}
    `;

/**
 * __useCalloutsIndexListQuery__
 *
 * To run a query within a React component, call `useCalloutsIndexListQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutsIndexListQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutsIndexListQuery({
 *   variables: {
 *      calloutsSetId: // value for 'calloutsSetId'
 *      classificationTagsets: // value for 'classificationTagsets'
 *   },
 * });
 */
export function useCalloutsIndexListQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutsIndexListQuery,
    SchemaTypes.CalloutsIndexListQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutsIndexListQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutsIndexListQuery, SchemaTypes.CalloutsIndexListQueryVariables>(
    CalloutsIndexListDocument,
    options
  );
}
export function useCalloutsIndexListLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutsIndexListQuery,
    SchemaTypes.CalloutsIndexListQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutsIndexListQuery, SchemaTypes.CalloutsIndexListQueryVariables>(
    CalloutsIndexListDocument,
    options
  );
}
export function useCalloutsIndexListSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutsIndexListQuery, SchemaTypes.CalloutsIndexListQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutsIndexListQuery, SchemaTypes.CalloutsIndexListQueryVariables>(
    CalloutsIndexListDocument,
    options
  );
}
export type CalloutsIndexListQueryHookResult = ReturnType<typeof useCalloutsIndexListQuery>;
export type CalloutsIndexListLazyQueryHookResult = ReturnType<typeof useCalloutsIndexListLazyQuery>;
export type CalloutsIndexListSuspenseQueryHookResult = ReturnType<typeof useCalloutsIndexListSuspenseQuery>;
export type CalloutsIndexListQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutsIndexListQuery,
  SchemaTypes.CalloutsIndexListQueryVariables
>;
export function refetchCalloutsIndexListQuery(variables: SchemaTypes.CalloutsIndexListQueryVariables) {
  return { query: CalloutsIndexListDocument, variables: variables };
}
export const UserSecurityAuthenticationMethodsDocument = gql`
    query UserSecurityAuthenticationMethods {
  me {
    user {
      id
      authentication {
        methods
      }
    }
  }
}
    `;

/**
 * __useUserSecurityAuthenticationMethodsQuery__
 *
 * To run a query within a React component, call `useUserSecurityAuthenticationMethodsQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserSecurityAuthenticationMethodsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserSecurityAuthenticationMethodsQuery({
 *   variables: {
 *   },
 * });
 */
export function useUserSecurityAuthenticationMethodsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.UserSecurityAuthenticationMethodsQuery,
    SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.UserSecurityAuthenticationMethodsQuery,
    SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
  >(UserSecurityAuthenticationMethodsDocument, options);
}
export function useUserSecurityAuthenticationMethodsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.UserSecurityAuthenticationMethodsQuery,
    SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.UserSecurityAuthenticationMethodsQuery,
    SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
  >(UserSecurityAuthenticationMethodsDocument, options);
}
export function useUserSecurityAuthenticationMethodsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.UserSecurityAuthenticationMethodsQuery,
        SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.UserSecurityAuthenticationMethodsQuery,
    SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
  >(UserSecurityAuthenticationMethodsDocument, options);
}
export type UserSecurityAuthenticationMethodsQueryHookResult = ReturnType<
  typeof useUserSecurityAuthenticationMethodsQuery
>;
export type UserSecurityAuthenticationMethodsLazyQueryHookResult = ReturnType<
  typeof useUserSecurityAuthenticationMethodsLazyQuery
>;
export type UserSecurityAuthenticationMethodsSuspenseQueryHookResult = ReturnType<
  typeof useUserSecurityAuthenticationMethodsSuspenseQuery
>;
export type UserSecurityAuthenticationMethodsQueryResult = Apollo.QueryResult<
  SchemaTypes.UserSecurityAuthenticationMethodsQuery,
  SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
>;
export function refetchUserSecurityAuthenticationMethodsQuery(
  variables?: SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
) {
  return { query: UserSecurityAuthenticationMethodsDocument, variables: variables };
}
export const ResetConversationVcDocument = gql`
    mutation resetConversationVc($input: ConversationVcResetInput!) {
  resetConversationVc(input: $input) {
    id
  }
}
    `;
export type ResetConversationVcMutationFn = Apollo.MutationFunction<
  SchemaTypes.ResetConversationVcMutation,
  SchemaTypes.ResetConversationVcMutationVariables
>;

/**
 * __useResetConversationVcMutation__
 *
 * To run a mutation, you first call `useResetConversationVcMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResetConversationVcMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resetConversationVcMutation, { data, loading, error }] = useResetConversationVcMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useResetConversationVcMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ResetConversationVcMutation,
    SchemaTypes.ResetConversationVcMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.ResetConversationVcMutation, SchemaTypes.ResetConversationVcMutationVariables>(
    ResetConversationVcDocument,
    options
  );
}
export type ResetConversationVcMutationHookResult = ReturnType<typeof useResetConversationVcMutation>;
export type ResetConversationVcMutationResult = Apollo.MutationResult<SchemaTypes.ResetConversationVcMutation>;
export type ResetConversationVcMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ResetConversationVcMutation,
  SchemaTypes.ResetConversationVcMutationVariables
>;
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
export const MyPushSubscriptionsDocument = gql`
    query MyPushSubscriptions {
  myPushSubscriptions {
    id
    createdDate
    status
    userAgent
    lastActiveDate
  }
}
    `;

/**
 * __useMyPushSubscriptionsQuery__
 *
 * To run a query within a React component, call `useMyPushSubscriptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useMyPushSubscriptionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMyPushSubscriptionsQuery({
 *   variables: {
 *   },
 * });
 */
export function useMyPushSubscriptionsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.MyPushSubscriptionsQuery,
    SchemaTypes.MyPushSubscriptionsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.MyPushSubscriptionsQuery, SchemaTypes.MyPushSubscriptionsQueryVariables>(
    MyPushSubscriptionsDocument,
    options
  );
}
export function useMyPushSubscriptionsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.MyPushSubscriptionsQuery,
    SchemaTypes.MyPushSubscriptionsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.MyPushSubscriptionsQuery, SchemaTypes.MyPushSubscriptionsQueryVariables>(
    MyPushSubscriptionsDocument,
    options
  );
}
export function useMyPushSubscriptionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.MyPushSubscriptionsQuery,
        SchemaTypes.MyPushSubscriptionsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.MyPushSubscriptionsQuery, SchemaTypes.MyPushSubscriptionsQueryVariables>(
    MyPushSubscriptionsDocument,
    options
  );
}
export type MyPushSubscriptionsQueryHookResult = ReturnType<typeof useMyPushSubscriptionsQuery>;
export type MyPushSubscriptionsLazyQueryHookResult = ReturnType<typeof useMyPushSubscriptionsLazyQuery>;
export type MyPushSubscriptionsSuspenseQueryHookResult = ReturnType<typeof useMyPushSubscriptionsSuspenseQuery>;
export type MyPushSubscriptionsQueryResult = Apollo.QueryResult<
  SchemaTypes.MyPushSubscriptionsQuery,
  SchemaTypes.MyPushSubscriptionsQueryVariables
>;
export function refetchMyPushSubscriptionsQuery(variables?: SchemaTypes.MyPushSubscriptionsQueryVariables) {
  return { query: MyPushSubscriptionsDocument, variables: variables };
}
export const SubscribeToPushNotificationsDocument = gql`
    mutation SubscribeToPushNotifications($subscriptionData: SubscribeToPushNotificationsInput!) {
  subscribeToPushNotifications(subscriptionData: $subscriptionData) {
    id
    createdDate
    status
    userAgent
    lastActiveDate
  }
}
    `;
export type SubscribeToPushNotificationsMutationFn = Apollo.MutationFunction<
  SchemaTypes.SubscribeToPushNotificationsMutation,
  SchemaTypes.SubscribeToPushNotificationsMutationVariables
>;

/**
 * __useSubscribeToPushNotificationsMutation__
 *
 * To run a mutation, you first call `useSubscribeToPushNotificationsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSubscribeToPushNotificationsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [subscribeToPushNotificationsMutation, { data, loading, error }] = useSubscribeToPushNotificationsMutation({
 *   variables: {
 *      subscriptionData: // value for 'subscriptionData'
 *   },
 * });
 */
export function useSubscribeToPushNotificationsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SubscribeToPushNotificationsMutation,
    SchemaTypes.SubscribeToPushNotificationsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SubscribeToPushNotificationsMutation,
    SchemaTypes.SubscribeToPushNotificationsMutationVariables
  >(SubscribeToPushNotificationsDocument, options);
}
export type SubscribeToPushNotificationsMutationHookResult = ReturnType<typeof useSubscribeToPushNotificationsMutation>;
export type SubscribeToPushNotificationsMutationResult =
  Apollo.MutationResult<SchemaTypes.SubscribeToPushNotificationsMutation>;
export type SubscribeToPushNotificationsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SubscribeToPushNotificationsMutation,
  SchemaTypes.SubscribeToPushNotificationsMutationVariables
>;
export const VapidPublicKeyDocument = gql`
    query VapidPublicKey {
  vapidPublicKey
}
    `;

/**
 * __useVapidPublicKeyQuery__
 *
 * To run a query within a React component, call `useVapidPublicKeyQuery` and pass it any options that fit your needs.
 * When your component renders, `useVapidPublicKeyQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useVapidPublicKeyQuery({
 *   variables: {
 *   },
 * });
 */
export function useVapidPublicKeyQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.VapidPublicKeyQuery, SchemaTypes.VapidPublicKeyQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.VapidPublicKeyQuery, SchemaTypes.VapidPublicKeyQueryVariables>(
    VapidPublicKeyDocument,
    options
  );
}
export function useVapidPublicKeyLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.VapidPublicKeyQuery, SchemaTypes.VapidPublicKeyQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.VapidPublicKeyQuery, SchemaTypes.VapidPublicKeyQueryVariables>(
    VapidPublicKeyDocument,
    options
  );
}
export function useVapidPublicKeySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.VapidPublicKeyQuery, SchemaTypes.VapidPublicKeyQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.VapidPublicKeyQuery, SchemaTypes.VapidPublicKeyQueryVariables>(
    VapidPublicKeyDocument,
    options
  );
}
export type VapidPublicKeyQueryHookResult = ReturnType<typeof useVapidPublicKeyQuery>;
export type VapidPublicKeyLazyQueryHookResult = ReturnType<typeof useVapidPublicKeyLazyQuery>;
export type VapidPublicKeySuspenseQueryHookResult = ReturnType<typeof useVapidPublicKeySuspenseQuery>;
export type VapidPublicKeyQueryResult = Apollo.QueryResult<
  SchemaTypes.VapidPublicKeyQuery,
  SchemaTypes.VapidPublicKeyQueryVariables
>;
export function refetchVapidPublicKeyQuery(variables?: SchemaTypes.VapidPublicKeyQueryVariables) {
  return { query: VapidPublicKeyDocument, variables: variables };
}
export const UrlResolverDocument = gql`
    query UrlResolver($url: String!) {
  urlResolver(url: $url) {
    state
    ...UrlResolverResult
    closestAncestor {
      ...UrlResolverResultClosestAncestor
      url
    }
  }
}
    ${UrlResolverResultFragmentDoc}
${UrlResolverResultClosestAncestorFragmentDoc}`;

/**
 * __useUrlResolverQuery__
 *
 * To run a query within a React component, call `useUrlResolverQuery` and pass it any options that fit your needs.
 * When your component renders, `useUrlResolverQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUrlResolverQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useUrlResolverQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.UrlResolverQuery, SchemaTypes.UrlResolverQueryVariables> &
    ({ variables: SchemaTypes.UrlResolverQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UrlResolverQuery, SchemaTypes.UrlResolverQueryVariables>(
    UrlResolverDocument,
    options
  );
}
export function useUrlResolverLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.UrlResolverQuery, SchemaTypes.UrlResolverQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UrlResolverQuery, SchemaTypes.UrlResolverQueryVariables>(
    UrlResolverDocument,
    options
  );
}
export function useUrlResolverSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UrlResolverQuery, SchemaTypes.UrlResolverQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UrlResolverQuery, SchemaTypes.UrlResolverQueryVariables>(
    UrlResolverDocument,
    options
  );
}
export type UrlResolverQueryHookResult = ReturnType<typeof useUrlResolverQuery>;
export type UrlResolverLazyQueryHookResult = ReturnType<typeof useUrlResolverLazyQuery>;
export type UrlResolverSuspenseQueryHookResult = ReturnType<typeof useUrlResolverSuspenseQuery>;
export type UrlResolverQueryResult = Apollo.QueryResult<
  SchemaTypes.UrlResolverQuery,
  SchemaTypes.UrlResolverQueryVariables
>;
export function refetchUrlResolverQuery(variables: SchemaTypes.UrlResolverQueryVariables) {
  return { query: UrlResolverDocument, variables: variables };
}
export const DashboardWithMembershipsDocument = gql`
    query DashboardWithMemberships($limit: Float! = 0) {
  me {
    user {
      id
      settings {
        homeSpace {
          spaceID
        }
      }
      profile {
        url
      }
    }
    spaceMembershipsHierarchical(limit: $limit) {
      id
      space {
        ...DashboardSpaceMembership
      }
      childMemberships {
        id
        space {
          ...DashboardSpaceMembership
        }
      }
    }
  }
}
    ${DashboardSpaceMembershipFragmentDoc}`;

/**
 * __useDashboardWithMembershipsQuery__
 *
 * To run a query within a React component, call `useDashboardWithMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useDashboardWithMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDashboardWithMembershipsQuery({
 *   variables: {
 *      limit: // value for 'limit'
 *   },
 * });
 */
export function useDashboardWithMembershipsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.DashboardWithMembershipsQuery,
    SchemaTypes.DashboardWithMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.DashboardWithMembershipsQuery, SchemaTypes.DashboardWithMembershipsQueryVariables>(
    DashboardWithMembershipsDocument,
    options
  );
}
export function useDashboardWithMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.DashboardWithMembershipsQuery,
    SchemaTypes.DashboardWithMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.DashboardWithMembershipsQuery,
    SchemaTypes.DashboardWithMembershipsQueryVariables
  >(DashboardWithMembershipsDocument, options);
}
export function useDashboardWithMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.DashboardWithMembershipsQuery,
        SchemaTypes.DashboardWithMembershipsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.DashboardWithMembershipsQuery,
    SchemaTypes.DashboardWithMembershipsQueryVariables
  >(DashboardWithMembershipsDocument, options);
}
export type DashboardWithMembershipsQueryHookResult = ReturnType<typeof useDashboardWithMembershipsQuery>;
export type DashboardWithMembershipsLazyQueryHookResult = ReturnType<typeof useDashboardWithMembershipsLazyQuery>;
export type DashboardWithMembershipsSuspenseQueryHookResult = ReturnType<
  typeof useDashboardWithMembershipsSuspenseQuery
>;
export type DashboardWithMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.DashboardWithMembershipsQuery,
  SchemaTypes.DashboardWithMembershipsQueryVariables
>;
export function refetchDashboardWithMembershipsQuery(variables?: SchemaTypes.DashboardWithMembershipsQueryVariables) {
  return { query: DashboardWithMembershipsDocument, variables: variables };
}
export const CreateVirtualContributorOnAccountDocument = gql`
    mutation CreateVirtualContributorOnAccount($virtualContributorData: CreateVirtualContributorOnAccountInput!) {
  createVirtualContributor(virtualContributorData: $virtualContributorData) {
    id
    profile {
      id
      url
      avatar: visual(type: AVATAR) {
        id
      }
    }
    knowledgeBase {
      id
      calloutsSet {
        id
        callouts {
          id
          framing {
            id
            profile {
              id
              displayName
              description
            }
          }
        }
      }
    }
  }
}
    `;
export type CreateVirtualContributorOnAccountMutationFn = Apollo.MutationFunction<
  SchemaTypes.CreateVirtualContributorOnAccountMutation,
  SchemaTypes.CreateVirtualContributorOnAccountMutationVariables
>;

/**
 * __useCreateVirtualContributorOnAccountMutation__
 *
 * To run a mutation, you first call `useCreateVirtualContributorOnAccountMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateVirtualContributorOnAccountMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createVirtualContributorOnAccountMutation, { data, loading, error }] = useCreateVirtualContributorOnAccountMutation({
 *   variables: {
 *      virtualContributorData: // value for 'virtualContributorData'
 *   },
 * });
 */
export function useCreateVirtualContributorOnAccountMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CreateVirtualContributorOnAccountMutation,
    SchemaTypes.CreateVirtualContributorOnAccountMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CreateVirtualContributorOnAccountMutation,
    SchemaTypes.CreateVirtualContributorOnAccountMutationVariables
  >(CreateVirtualContributorOnAccountDocument, options);
}
export type CreateVirtualContributorOnAccountMutationHookResult = ReturnType<
  typeof useCreateVirtualContributorOnAccountMutation
>;
export type CreateVirtualContributorOnAccountMutationResult =
  Apollo.MutationResult<SchemaTypes.CreateVirtualContributorOnAccountMutation>;
export type CreateVirtualContributorOnAccountMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CreateVirtualContributorOnAccountMutation,
  SchemaTypes.CreateVirtualContributorOnAccountMutationVariables
>;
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
export const AssignConversationMemberDocument = gql`
    mutation AssignConversationMember($memberData: AssignConversationMemberInput!) {
  assignConversationMember(memberData: $memberData)
}
    `;
export type AssignConversationMemberMutationFn = Apollo.MutationFunction<
  SchemaTypes.AssignConversationMemberMutation,
  SchemaTypes.AssignConversationMemberMutationVariables
>;

/**
 * __useAssignConversationMemberMutation__
 *
 * To run a mutation, you first call `useAssignConversationMemberMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAssignConversationMemberMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [assignConversationMemberMutation, { data, loading, error }] = useAssignConversationMemberMutation({
 *   variables: {
 *      memberData: // value for 'memberData'
 *   },
 * });
 */
export function useAssignConversationMemberMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AssignConversationMemberMutation,
    SchemaTypes.AssignConversationMemberMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.AssignConversationMemberMutation,
    SchemaTypes.AssignConversationMemberMutationVariables
  >(AssignConversationMemberDocument, options);
}
export type AssignConversationMemberMutationHookResult = ReturnType<typeof useAssignConversationMemberMutation>;
export type AssignConversationMemberMutationResult =
  Apollo.MutationResult<SchemaTypes.AssignConversationMemberMutation>;
export type AssignConversationMemberMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AssignConversationMemberMutation,
  SchemaTypes.AssignConversationMemberMutationVariables
>;
export const LeaveConversationDocument = gql`
    mutation LeaveConversation($leaveData: LeaveConversationInput!) {
  leaveConversation(leaveData: $leaveData)
}
    `;
export type LeaveConversationMutationFn = Apollo.MutationFunction<
  SchemaTypes.LeaveConversationMutation,
  SchemaTypes.LeaveConversationMutationVariables
>;

/**
 * __useLeaveConversationMutation__
 *
 * To run a mutation, you first call `useLeaveConversationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useLeaveConversationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [leaveConversationMutation, { data, loading, error }] = useLeaveConversationMutation({
 *   variables: {
 *      leaveData: // value for 'leaveData'
 *   },
 * });
 */
export function useLeaveConversationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.LeaveConversationMutation,
    SchemaTypes.LeaveConversationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.LeaveConversationMutation, SchemaTypes.LeaveConversationMutationVariables>(
    LeaveConversationDocument,
    options
  );
}
export type LeaveConversationMutationHookResult = ReturnType<typeof useLeaveConversationMutation>;
export type LeaveConversationMutationResult = Apollo.MutationResult<SchemaTypes.LeaveConversationMutation>;
export type LeaveConversationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.LeaveConversationMutation,
  SchemaTypes.LeaveConversationMutationVariables
>;
export const RemoveConversationMemberDocument = gql`
    mutation RemoveConversationMember($memberData: RemoveConversationMemberInput!) {
  removeConversationMember(memberData: $memberData)
}
    `;
export type RemoveConversationMemberMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemoveConversationMemberMutation,
  SchemaTypes.RemoveConversationMemberMutationVariables
>;

/**
 * __useRemoveConversationMemberMutation__
 *
 * To run a mutation, you first call `useRemoveConversationMemberMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveConversationMemberMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeConversationMemberMutation, { data, loading, error }] = useRemoveConversationMemberMutation({
 *   variables: {
 *      memberData: // value for 'memberData'
 *   },
 * });
 */
export function useRemoveConversationMemberMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemoveConversationMemberMutation,
    SchemaTypes.RemoveConversationMemberMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RemoveConversationMemberMutation,
    SchemaTypes.RemoveConversationMemberMutationVariables
  >(RemoveConversationMemberDocument, options);
}
export type RemoveConversationMemberMutationHookResult = ReturnType<typeof useRemoveConversationMemberMutation>;
export type RemoveConversationMemberMutationResult =
  Apollo.MutationResult<SchemaTypes.RemoveConversationMemberMutation>;
export type RemoveConversationMemberMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemoveConversationMemberMutation,
  SchemaTypes.RemoveConversationMemberMutationVariables
>;
export const UpdateConversationDocument = gql`
    mutation UpdateConversation($updateData: UpdateConversationInput!) {
  updateConversation(updateData: $updateData)
}
    `;
export type UpdateConversationMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateConversationMutation,
  SchemaTypes.UpdateConversationMutationVariables
>;

/**
 * __useUpdateConversationMutation__
 *
 * To run a mutation, you first call `useUpdateConversationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateConversationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateConversationMutation, { data, loading, error }] = useUpdateConversationMutation({
 *   variables: {
 *      updateData: // value for 'updateData'
 *   },
 * });
 */
export function useUpdateConversationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateConversationMutation,
    SchemaTypes.UpdateConversationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.UpdateConversationMutation, SchemaTypes.UpdateConversationMutationVariables>(
    UpdateConversationDocument,
    options
  );
}
export type UpdateConversationMutationHookResult = ReturnType<typeof useUpdateConversationMutation>;
export type UpdateConversationMutationResult = Apollo.MutationResult<SchemaTypes.UpdateConversationMutation>;
export type UpdateConversationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateConversationMutation,
  SchemaTypes.UpdateConversationMutationVariables
>;
export const UserConversationsDocument = gql`
    query UserConversations {
  me {
    conversations {
      conversations {
        id
        room {
          id
          attachmentBucketId
          type
          displayName
          avatarUrl
          createdDate
        }
        members {
          id
          type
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
      }
    }
  }
}
    `;

/**
 * __useUserConversationsQuery__
 *
 * To run a query within a React component, call `useUserConversationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserConversationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserConversationsQuery({
 *   variables: {
 *   },
 * });
 */
export function useUserConversationsQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.UserConversationsQuery, SchemaTypes.UserConversationsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.UserConversationsQuery, SchemaTypes.UserConversationsQueryVariables>(
    UserConversationsDocument,
    options
  );
}
export function useUserConversationsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.UserConversationsQuery,
    SchemaTypes.UserConversationsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.UserConversationsQuery, SchemaTypes.UserConversationsQueryVariables>(
    UserConversationsDocument,
    options
  );
}
export function useUserConversationsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.UserConversationsQuery, SchemaTypes.UserConversationsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.UserConversationsQuery, SchemaTypes.UserConversationsQueryVariables>(
    UserConversationsDocument,
    options
  );
}
export type UserConversationsQueryHookResult = ReturnType<typeof useUserConversationsQuery>;
export type UserConversationsLazyQueryHookResult = ReturnType<typeof useUserConversationsLazyQuery>;
export type UserConversationsSuspenseQueryHookResult = ReturnType<typeof useUserConversationsSuspenseQuery>;
export type UserConversationsQueryResult = Apollo.QueryResult<
  SchemaTypes.UserConversationsQuery,
  SchemaTypes.UserConversationsQueryVariables
>;
export function refetchUserConversationsQuery(variables?: SchemaTypes.UserConversationsQueryVariables) {
  return { query: UserConversationsDocument, variables: variables };
}

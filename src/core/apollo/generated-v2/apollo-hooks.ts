import * as Apollo from '@apollo/client';

import { gql } from '@apollo/client';
import type * as SchemaTypes from './graphql-schema';

const defaultOptions = {} as const;
export const NativeStartupConfigFragmentDoc = gql`
    fragment NativeStartupConfig on Config {
  platformId
  matrix {
    sessionBaseUrl
    serverName
  }
  languages
  defaultLanguage
  activityKinds {
    type
  }
  features
  authProviders
  vapidPublicKey
  pointers {
    forumSpace
    releasesCategory
    licensing
  }
  storage {
    maxFileSize
    allowedMime
  }
  visualConstraints {
    name
    minWidth
    maxWidth
    minHeight
    maxHeight
    aspectRatio
    minAspectRatio
    maxAspectRatio
    allowedTypes
  }
  authentication {
    kratosPublicUrl
  }
  links {
    key
    url
  }
  iframeAllowlist
  telemetry {
    environment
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
  geo {
    enabled
    endpoint
  }
  versions {
    server
  }
}
    `;
export const V2PendingMembershipRequestFragmentDoc = gql`
    fragment V2PendingMembershipRequest on MembershipRequest {
  id
  state
  createdAt
  message
  roles
  availableEvents
  wouldJoin {
    displayName
    url
  }
  resource {
    id
    entityType
    ... on Organization {
      url
      about {
        displayName
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
    }
  }
  space {
    id
    url
    depth
    tags
    about {
      displayName
      tagline
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
      card: facets(namespace: "profile", names: ["card"]) {
        namespace
        name
        value
      }
    }
  }
  actor {
    id
    actorType
    about {
      displayName
    }
  }
  createdBy {
    id
    about {
      displayName
    }
  }
}
    `;
export const NativeViewerStartupFragmentDoc = gql`
    fragment NativeViewerStartup on Query {
  config {
    ...NativeStartupConfig
  }
  viewer {
    id
    actor {
      id
      actorType
      url
      about {
        displayName
        tagline
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      settings
      notificationPrefs
      ... on User {
        firstName
        lastName
      }
    }
    session {
      authenticated
      issuedAt
      fresh
      authMethods
    }
    matrix {
      userId
      sessionBaseUrl
      expiresAt
    }
    language
    homeSpace {
      id
      url
    }
    account {
      id
      canCreate {
        kind
        allowed
        reason
      }
      entitlements {
        name
        limit
        usage
      }
    }
    pageStatus {
      unread {
        notifications
        byCategory {
          category
          count
        }
      }
      pendingInvitations {
        ...V2PendingMembershipRequest
        language
      }
      pendingApplications {
        ...V2PendingMembershipRequest
      }
      secondFactorRequirement {
        covered
        deadline
        satisfied
        secondWayNeeded
      }
    }
    platformRoles
    platformPrivileges
  }
}
    ${NativeStartupConfigFragmentDoc}
${V2PendingMembershipRequestFragmentDoc}`;
export const MembershipRequestRowFragmentDoc = gql`
    fragment MembershipRequestRow on MembershipRequest {
  id
  direction
  state
  roles
  email
  message
  answers
  createdAt
  decidedAt
  availableEvents
  actor {
    id
    actorType
    url
    about {
      displayName
      location
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
}
    `;
export const OrganizationProfileSpaceFragmentDoc = gql`
    fragment OrganizationProfileSpace on Space {
  id
  url
  isContentPublic
  status
  about {
    displayName
    tagline
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
  }
}
    `;
export const OrganizationHostedItemFragmentDoc = gql`
    fragment OrganizationHostedItem on Actor {
  id
  url
  about {
    displayName
    tagline
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
  }
}
    `;
export const PublicProfileHostedResourcesFragmentDoc = gql`
    fragment PublicProfileHostedResources on HostedResources {
  agents {
    ...OrganizationHostedItem
  }
  packs {
    id
    url
    about {
      displayName
      tagline
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
  homepages {
    id
    url
    about {
      displayName
      tagline
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
}
    ${OrganizationHostedItemFragmentDoc}`;
export const NativeSpaceCardFragmentDoc = gql`
    fragment NativeSpaceCard on Space {
  id
  url
  status
  isContentPublic
  tags
  about {
    displayName
    tagline
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
  }
  leads {
    id
    actorType
    about {
      displayName
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
}
    `;
export const NativeInnovationPackCardFragmentDoc = gql`
    fragment NativeInnovationPackCard on InnovationPack {
  id
  url
  tags
  templateCount
  about {
    displayName
    description
  }
  host {
    id
    url
    about {
      displayName
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
}
    `;
export const NativeHubDetailsFragmentDoc = gql`
    fragment NativeHubDetails on InnovationHub {
  id
  url
  subdomain
  can {
    update
  }
  tags
  about {
    displayName
    description
    tagline
    banner: facets(namespace: "profile", names: ["banner"]) {
      namespace
      name
      value
    }
  }
  host {
    id
  }
  selection {
    mode
    statusFilter
  }
  curated {
    role
    sortOrder
    node {
      id
      entityType
      ... on Space {
        ...NativeSpaceCard
        host {
          about {
            displayName
          }
        }
      }
      ... on InnovationPack {
        ...NativeInnovationPackCard
      }
      ... on Agent {
        url
        account {
          host {
            about {
              displayName
            }
          }
        }
        about {
          displayName
          tagline
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
      }
    }
  }
}
    ${NativeSpaceCardFragmentDoc}
${NativeInnovationPackCardFragmentDoc}`;
export const NativeHubCandidateAboutFragmentDoc = gql`
    fragment NativeHubCandidateAbout on About {
  displayName
  tagline
  avatar: facets(namespace: "profile", names: ["avatar"]) {
    namespace
    name
    value
  }
}
    `;
export const LicensingAccountAssignmentsFragmentDoc = gql`
    fragment LicensingAccountAssignments on AccountSummary {
  id
  planAssignments {
    id
    plan {
      id
    }
  }
}
    `;
export const PlatformRoleActorFragmentDoc = gql`
    fragment PlatformRoleActor on Actor {
  id
  actorType
  about {
    displayName
  }
  ... on User {
    email
  }
}
    `;
export const CreateSpaceAccountFragmentDoc = gql`
    fragment CreateSpaceAccount on AccountSummary {
  id
  canCreate {
    kind
    allowed
    reason
    byEntitlement {
      name
      allowed
    }
  }
}
    `;
export const SpaceLayoutAfterStageWriteFragmentDoc = gql`
    fragment SpaceLayoutAfterStageWrite on Space {
  id
  entityType
  settings
  stages {
    id
    name
    description
    sortOrder
    settings
  }
  currentStage {
    id
  }
}
    `;
export const NativeSubspaceCardFragmentDoc = gql`
    fragment NativeSubspaceCard on Space {
  ...NativeSpaceCard
  pinned
  membership {
    roles
  }
  can {
    read
  }
}
    ${NativeSpaceCardFragmentDoc}`;
export const SpaceNavigationRowsFragmentDoc = gql`
    fragment SpaceNavigationRows on NodeConnection {
  edges {
    cursor
    node {
      id
      entityType
      ...NativeSubspaceCard
      ... on Space {
        subspaceSortOrder: sortOrder
      }
      ... on Room {
        kind
        messageCount
      }
    }
  }
  pageInfo {
    hasNextPage
    endCursor
  }
  totalCount
}
    ${NativeSubspaceCardFragmentDoc}`;
export const ActorIdentityFragmentDoc = gql`
    fragment ActorIdentity on Actor {
  id
  actorType
  url
  about {
    displayName
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
  }
}
    `;
export const SpaceVirtualContributorWindowFragmentDoc = gql`
    fragment SpaceVirtualContributorWindow on MemberConnection {
  edges {
    cursor
    node {
      id
      actor {
        ...ActorIdentity
      }
    }
  }
  pageInfo {
    hasNextPage
    endCursor
  }
}
    ${ActorIdentityFragmentDoc}`;
export const SpaceUploadSettingsFragmentDoc = gql`
    fragment SpaceUploadSettings on Space {
  storage {
    maxFileSize
    allowedMimeTypes
    can {
      upload
    }
  }
}
    `;
export const LeadFaceFragmentDoc = gql`
    fragment LeadFace on Actor {
  ...ActorIdentity
  about {
    location
  }
  can {
    message
  }
}
    ${ActorIdentityFragmentDoc}`;
export const CalendarSpaceCanFragmentDoc = gql`
    fragment CalendarSpaceCan on Space {
  can {
    createEvent
    update
    delete
  }
}
    `;
export const SpaceDocumentFragmentDoc = gql`
    fragment SpaceDocument on Space {
  id
  handle
  url
  depth
  status
  createdAt
  tags
  isContentPublic
  settings
  videoCallUrl
  memberCount
  ...SpaceUploadSettings
  about {
    displayName
    tagline
    description
    location
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
    banner: facets(namespace: "profile", names: ["banner"]) {
      namespace
      name
      value
    }
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
    facets(namespace: "core") {
      namespace
      name
      value
    }
  }
  guidelines
  applicationForm
  host {
    ...LeadFace
    account {
      id
    }
  }
  leads {
    ...LeadFace
  }
  stages {
    id
    name
    description
    sortOrder
    settings
  }
  currentStage {
    id
  }
  membership {
    roles
    status
    request {
      id
      state
      direction
      message
      createdAt
      createdBy {
        ...ActorIdentity
      }
    }
  }
  parent {
    id
    url
    can {
      join
      apply
    }
    membership {
      status
    }
  }
  entitlements {
    name
  }
  ...CalendarSpaceCan
  can {
    read
    archive
    createPost
    createSubspace
    createDocument
    invite
    manageMembers
    manageTemplates
    upload
    readActivity
    saveAsTemplate
    join
    apply
  }
}
    ${SpaceUploadSettingsFragmentDoc}
${LeadFaceFragmentDoc}
${ActorIdentityFragmentDoc}
${CalendarSpaceCanFragmentDoc}`;
export const SpacePageRootsFragmentDoc = gql`
    fragment SpacePageRoots on Query {
  node(id: $space) @include(if: $withSpace) {
    id
    entityType
    ...SpaceDocument
  }
}
    ${SpaceDocumentFragmentDoc}`;
export const ContributorCardFragmentDoc = gql`
    fragment ContributorCard on Actor {
  ...ActorIdentity
  about {
    tagline
    location
  }
  ... on User {
    skills
    keywords
  }
  ... on Organization {
    tags
    associateCount
    website
  }
}
    ${ActorIdentityFragmentDoc}`;
export const ResponseCardFragmentDoc = gql`
    fragment ResponseCard on Post {
  id
  url
  contentKind
  createdAt
  tags
  sortOrder
  stage {
    id
  }
  about {
    displayName
    description
  }
  links {
    id
    title
    description
    uri
    file {
      id
      url
    }
    sortOrder
  }
  author {
    ...ActorIdentity
  }
  room {
    id
    messageCount
    can {
      react
      deleteAny
    }
  }
  can {
    update
    delete
    moveTask
    comment
  }
  content {
    __typename
    ... on DocumentContent {
      document {
        id
        docType
        preview {
          url
        }
        about {
          displayName
        }
        attestations {
          id
          status
        }
      }
    }
    ... on LinkContent {
      link {
        id
        uri
        title
        description
        file {
          id
          url
        }
      }
    }
  }
}
    ${ActorIdentityFragmentDoc}`;
export const PostBodyFragmentDoc = gql`
    fragment PostBody on Post {
  id
  url
  handle
  sortOrder
  postStatus: status
  contentKind
  createdAt
  publishedAt
  tags
  commentsEnabled
  responseKind
  responsePolicy
  responseDefaults
  responseCount
  stage {
    id
  }
  about {
    displayName
    description
  }
  links {
    id
    title
    description
    uri
    file {
      id
      url
    }
    sortOrder
  }
  author {
    ...ActorIdentity
  }
  publishedBy {
    ...ActorIdentity
  }
  room {
    id
    messageCount
    can {
      react
      deleteAny
    }
  }
  reactions {
    total
    emojis
    myReactionEmoji
    allowed
  }
  can {
    read
    update
    delete
    respond
    comment
    move
    moveTask
    manageColumns
  }
  content {
    __typename
    ... on DocumentContent {
      document {
        id
        docType
        url
        preview {
          url
        }
        about {
          displayName
        }
        can {
          read
          edit
          share
        }
        attestations {
          id
          status
        }
      }
    }
    ... on LinkContent {
      link {
        id
        uri
        title
        description
        file {
          id
          url
        }
      }
    }
    ... on GalleryContent {
      images {
        alt
        file {
          id
          url
          mime
        }
      }
    }
    ... on PollContent {
      question
      status
      deadline
      settings
      totalVotes
      myVotes
      options {
        id
        value
        sortOrder
        votes
        percentage
        mine
        voters {
          ...ActorIdentity
        }
      }
    }
    ... on EventContent {
      startsAt
      endsAt
      startsOn
      endsOn
      allDay
      timezone
      location
      type
      rollUp
      calendarLinks {
        provider
        url
      }
    }
    ... on ContributorsContent {
      settings
      counts {
        type
        count
      }
      contributors {
        id
      }
    }
    ... on SpacesContent {
      settings
      hasHiddenSpaces
      spaces {
        id
        url
        pinned
        status
        isContentPublic
        tags
        membership {
          status
        }
        about {
          displayName
          tagline
          description
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
          card: facets(namespace: "profile", names: ["card"]) {
            namespace
            name
            value
          }
        }
        leads {
          ...ActorIdentity
        }
      }
    }
    ... on FormContent {
      questions
      responseCount
      myResponseCount
    }
    ... on FormResponseContent {
      answers
    }
    ... on TaskBoardContent {
      columns {
        id
        name
        sortOrder
      }
      tasks {
        ...ResponseCard
      }
    }
  }
}
    ${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;
export const PostCardFragmentDoc = gql`
    fragment PostCard on Post {
  ...PostBody
  parentPost {
    id
  }
}
    ${PostBodyFragmentDoc}`;
export const PostDetailFragmentDoc = gql`
    fragment PostDetail on Post {
  ...PostBody
  parentPost {
    id
    url
  }
}
    ${PostBodyFragmentDoc}`;
export const SpaceCommunityActorFragmentDoc = gql`
    fragment SpaceCommunityActor on Actor {
  id
  actorType
  url
  about {
    displayName
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
  }
  ... on User {
    firstName
    email
  }
}
    `;
export const NativeCalendarEventFragmentDoc = gql`
    fragment NativeCalendarEvent on Post {
  id
  handle
  about {
    displayName
    description
    location
  }
  tags
  content {
    ... on EventContent {
      allDay
      startsAt
      endsAt
      startsOn
      endsOn
      type
      rollUp
    }
  }
  room {
    id
    messageCount
    can {
      react
      deleteAny
    }
  }
  can {
    comment
  }
}
    `;
export const NativeCalendarWindowFragmentDoc = gql`
    fragment NativeCalendarWindow on PostConnection {
  edges {
    cursor
    node {
      ...NativeCalendarEvent
      space {
        id
        url
        about {
          displayName
        }
      }
    }
  }
  pageInfo {
    hasNextPage
    endCursor
  }
}
    ${NativeCalendarEventFragmentDoc}`;
export const NativeActivityFeedItemFragmentDoc = gql`
    fragment NativeActivityFeedItem on Activity {
  id
  type
  createdAt
  actor {
    id
    about {
      displayName
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
  space {
    id
    url
    about {
      displayName
    }
  }
  subject {
    id
    entityType
    ... on Post {
      url
      about {
        displayName
      }
      parentPost {
        id
        url
        about {
          displayName
        }
      }
    }
    ... on Document {
      url
      documentAbout: about {
        displayName
      }
    }
    ... on Space {
      url
      about {
        displayName
      }
    }
    ... on Actor {
      url
      actorAbout: about {
        displayName
      }
    }
  }
}
    `;
export const CreateSpacePickerCardFragmentDoc = gql`
    fragment CreateSpacePickerCard on Template {
  id
  kind
  url
  tags
  about {
    displayName
    description
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
  }
  body {
    id
    ... on Space {
      about {
        card: facets(namespace: "profile", names: ["card"]) {
          namespace
          name
          value
        }
      }
    }
  }
}
    `;
export const InnovationLibraryTemplateCardFragmentDoc = gql`
    fragment InnovationLibraryTemplateCard on Template {
  ...CreateSpacePickerCard
  about {
    classification: facets(namespace: "core", names: ["classification"]) {
      namespace
      name
      value
    }
  }
  scope {
    id
    ... on InnovationPack {
      url
      about {
        displayName
      }
    }
  }
  provider {
    id
    url
    about {
      displayName
    }
  }
}
    ${CreateSpacePickerCardFragmentDoc}`;
export const NativePackReferencesFragmentDoc = gql`
    fragment NativePackReferences on InnovationPack {
  links {
    id
    role
    uri
    title
    description
    file {
      id
    }
  }
}
    `;
export const MemoSignedCopyFragmentDoc = gql`
    fragment MemoSignedCopy on Attestation {
  id
  status
  issuedAt
  issuer {
    id
    url
    about {
      displayName
    }
  }
  payloadFile {
    id
    url
  }
}
    `;
export const SettingsPostTemplateCardFragmentDoc = gql`
    fragment SettingsPostTemplateCard on Template {
  id
  kind
  url
  tags
  about {
    displayName
    description
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
  }
}
    `;
export const ForumDiscussionCardFragmentDoc = gql`
    fragment ForumDiscussionCard on Post {
  id
  handle
  url
  createdAt
  about {
    displayName
  }
  author {
    ...ActorIdentity
  }
  room {
    id
    messageCount
  }
}
    ${ActorIdentityFragmentDoc}`;
export const ClassificationPickerTemplateFragmentDoc = gql`
    fragment ClassificationPickerTemplate on Template {
  id
  about {
    displayName
    description
  }
  body {
    __typename
    id
    ... on Classification {
      settings
      values {
        id
        value
      }
    }
  }
}
    `;
export const AccountTabSummaryFragmentDoc = gql`
    fragment AccountTabSummary on AccountSummary {
  id
  canCreate {
    kind
    allowed
    reason
  }
  entitlements {
    name
    limit
    usage
  }
  hosted {
    spaces {
      id
      can {
        delete
      }
      url
      about {
        displayName
        tagline
        card: facets(namespace: "profile", names: ["card"]) {
          namespace
          name
          value
        }
      }
    }
    agents {
      id
      can {
        delete
      }
      url
      about {
        displayName
        tagline
        description
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
    }
    packs {
      id
      can {
        delete
      }
      url
      about {
        displayName
        description
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
    }
    homepages {
      id
      can {
        delete
      }
      url
      about {
        displayName
        description
        banner: facets(namespace: "profile", names: ["banner"]) {
          namespace
          name
          value
        }
      }
    }
  }
}
    `;
export const V2DashboardSpaceCardFragmentDoc = gql`
    fragment V2DashboardSpaceCard on Space {
  id
  url
  depth
  isContentPublic
  about {
    displayName
    tagline
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
  }
}
    `;
export const SettingsMembershipSpaceFragmentDoc = gql`
    fragment SettingsMembershipSpace on Space {
  ...V2DashboardSpaceCard
  parent {
    id
    parent {
      id
    }
  }
  leads {
    id
    url
    about {
      displayName
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
}
    ${V2DashboardSpaceCardFragmentDoc}`;
export const NativeMcpApiKeyMetadataFragmentDoc = gql`
    fragment NativeMcpApiKeyMetadata on ApiKey {
  id
  name
  description
  scopes
  status
  createdAt
  expiresAt
  lastUsedAt
  lastUsedFromIp
}
    `;
export const SpaceInputsFragmentDoc = gql`
    fragment SpaceInputs on Space {
  depth
  url
  settings
  stages {
    id
    sortOrder
  }
}
    `;
export const SpaceShellFieldsFragmentDoc = gql`
    fragment SpaceShellFields on Space {
  handle
  url
  depth
  status
  isContentPublic
  tags
  settings
  videoCallUrl
  about {
    displayName
    tagline
    description
    avatar: facets(namespace: "profile", names: ["avatar"]) {
      namespace
      name
      value
    }
    banner: facets(namespace: "profile", names: ["banner"]) {
      namespace
      name
      value
    }
    card: facets(namespace: "profile", names: ["card"]) {
      namespace
      name
      value
    }
  }
  can {
    read
    update
    createSubspace
    manageTemplates
    saveAsTemplate
  }
  membership {
    status
  }
  entitlements {
    name
  }
  host {
    id
    account {
      id
    }
  }
}
    `;
export const NativeResolvedRouteFragmentDoc = gql`
    fragment NativeResolvedRoute on ResolveResult {
  matchedPrefix
  remainder
  state
  node {
    id
    entityType
    __typename
    ... on Space {
      kind
      ...SpaceInputs
    }
    ... on Post {
      url
      contentKind
      parentPost {
        id
      }
    }
  }
  ancestors {
    id
    entityType
    __typename
    ... on Post {
      url
      contentKind
      parentPost {
        id
      }
    }
    ... on Space {
      kind
      depth
      url
      about {
        displayName
        tagline
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
        banner: facets(namespace: "profile", names: ["banner"]) {
          namespace
          name
          value
        }
        card: facets(namespace: "profile", names: ["card"]) {
          namespace
          name
          value
        }
      }
    }
  }
  shellAncestors: ancestors @include(if: $withSpacePage) {
    id
    entityType
    ...SpaceShellFields
  }
  closestReadable {
    id
    entityType
    __typename
    ... on Space {
      url
    }
  }
  space {
    id
    entityType
    kind
    ...SpaceInputs
  }
  spacePage: space @include(if: $withSpacePage) {
    id
    entityType
    ...SpaceDocument
  }
  homepage {
    id
  }
}
    ${SpaceInputsFragmentDoc}
${SpaceShellFieldsFragmentDoc}
${SpaceDocumentFragmentDoc}`;
export const V2FoundationDocument = gql`
    query V2Foundation($origin: String!, $resolveHomepage: Boolean!) {
  resolve(url: $origin) @include(if: $resolveHomepage) {
    homepage {
      id
      about {
        displayName
      }
    }
  }
  ...NativeViewerStartup
}
    ${NativeViewerStartupFragmentDoc}
${NativeStartupConfigFragmentDoc}
${V2PendingMembershipRequestFragmentDoc}`;

/**
 * __useV2FoundationQuery__
 *
 * To run a query within a React component, call `useV2FoundationQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2FoundationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2FoundationQuery({
 *   variables: {
 *      origin: // value for 'origin'
 *      resolveHomepage: // value for 'resolveHomepage'
 *   },
 * });
 */
export function useV2FoundationQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables> &
    ({ variables: SchemaTypes.V2FoundationQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>(
    V2FoundationDocument,
    options
  );
}
export function useV2FoundationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>(
    V2FoundationDocument,
    options
  );
}
// @ts-expect-error
export function useV2FoundationSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>;
export function useV2FoundationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2FoundationQuery | undefined, SchemaTypes.V2FoundationQueryVariables>;
export function useV2FoundationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2FoundationQuery, SchemaTypes.V2FoundationQueryVariables>(
    V2FoundationDocument,
    options
  );
}
export type V2FoundationQueryHookResult = ReturnType<typeof useV2FoundationQuery>;
export type V2FoundationLazyQueryHookResult = ReturnType<typeof useV2FoundationLazyQuery>;
export type V2FoundationSuspenseQueryHookResult = ReturnType<typeof useV2FoundationSuspenseQuery>;
export type V2FoundationQueryResult = Apollo.QueryResult<
  SchemaTypes.V2FoundationQuery,
  SchemaTypes.V2FoundationQueryVariables
>;
export function refetchV2FoundationQuery(variables: SchemaTypes.V2FoundationQueryVariables) {
  return { query: V2FoundationDocument, variables: variables };
}
export const V2SpaceStartupDocument = gql`
    query V2SpaceStartup($url: String!, $withSpacePage: Boolean! = true) {
  resolve(url: $url) {
    ...NativeResolvedRoute
  }
  ...NativeViewerStartup
}
    ${NativeResolvedRouteFragmentDoc}
${SpaceInputsFragmentDoc}
${SpaceShellFieldsFragmentDoc}
${SpaceDocumentFragmentDoc}
${SpaceUploadSettingsFragmentDoc}
${LeadFaceFragmentDoc}
${ActorIdentityFragmentDoc}
${CalendarSpaceCanFragmentDoc}
${NativeViewerStartupFragmentDoc}
${NativeStartupConfigFragmentDoc}
${V2PendingMembershipRequestFragmentDoc}`;

/**
 * __useV2SpaceStartupQuery__
 *
 * To run a query within a React component, call `useV2SpaceStartupQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SpaceStartupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SpaceStartupQuery({
 *   variables: {
 *      url: // value for 'url'
 *      withSpacePage: // value for 'withSpacePage'
 *   },
 * });
 */
export function useV2SpaceStartupQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables> &
    ({ variables: SchemaTypes.V2SpaceStartupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>(
    V2SpaceStartupDocument,
    options
  );
}
export function useV2SpaceStartupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>(
    V2SpaceStartupDocument,
    options
  );
}
// @ts-expect-error
export function useV2SpaceStartupSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SpaceStartupQuery,
    SchemaTypes.V2SpaceStartupQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>;
export function useV2SpaceStartupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2SpaceStartupQuery | undefined, SchemaTypes.V2SpaceStartupQueryVariables>;
export function useV2SpaceStartupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2SpaceStartupQuery, SchemaTypes.V2SpaceStartupQueryVariables>(
    V2SpaceStartupDocument,
    options
  );
}
export type V2SpaceStartupQueryHookResult = ReturnType<typeof useV2SpaceStartupQuery>;
export type V2SpaceStartupLazyQueryHookResult = ReturnType<typeof useV2SpaceStartupLazyQuery>;
export type V2SpaceStartupSuspenseQueryHookResult = ReturnType<typeof useV2SpaceStartupSuspenseQuery>;
export type V2SpaceStartupQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SpaceStartupQuery,
  SchemaTypes.V2SpaceStartupQueryVariables
>;
export function refetchV2SpaceStartupQuery(variables: SchemaTypes.V2SpaceStartupQueryVariables) {
  return { query: V2SpaceStartupDocument, variables: variables };
}
export const NativeInnovationPackProfileDocument = gql`
    query NativeInnovationPackProfile($id: UUID!) {
  node(id: $id) {
    id
    ...NativeInnovationPackCard
    ... on InnovationPack {
      about {
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      links {
        id
        uri
        title
      }
    }
  }
}
    ${NativeInnovationPackCardFragmentDoc}`;

/**
 * __useNativeInnovationPackProfileQuery__
 *
 * To run a query within a React component, call `useNativeInnovationPackProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeInnovationPackProfileQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeInnovationPackProfileQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeInnovationPackProfileQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeInnovationPackProfileQuery,
    SchemaTypes.NativeInnovationPackProfileQueryVariables
  > &
    ({ variables: SchemaTypes.NativeInnovationPackProfileQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeInnovationPackProfileQuery,
    SchemaTypes.NativeInnovationPackProfileQueryVariables
  >(NativeInnovationPackProfileDocument, options);
}
export function useNativeInnovationPackProfileLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeInnovationPackProfileQuery,
    SchemaTypes.NativeInnovationPackProfileQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeInnovationPackProfileQuery,
    SchemaTypes.NativeInnovationPackProfileQueryVariables
  >(NativeInnovationPackProfileDocument, options);
}
// @ts-expect-error
export function useNativeInnovationPackProfileSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeInnovationPackProfileQuery,
    SchemaTypes.NativeInnovationPackProfileQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeInnovationPackProfileQuery,
  SchemaTypes.NativeInnovationPackProfileQueryVariables
>;
export function useNativeInnovationPackProfileSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeInnovationPackProfileQuery,
        SchemaTypes.NativeInnovationPackProfileQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeInnovationPackProfileQuery | undefined,
  SchemaTypes.NativeInnovationPackProfileQueryVariables
>;
export function useNativeInnovationPackProfileSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeInnovationPackProfileQuery,
        SchemaTypes.NativeInnovationPackProfileQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeInnovationPackProfileQuery,
    SchemaTypes.NativeInnovationPackProfileQueryVariables
  >(NativeInnovationPackProfileDocument, options);
}
export type NativeInnovationPackProfileQueryHookResult = ReturnType<typeof useNativeInnovationPackProfileQuery>;
export type NativeInnovationPackProfileLazyQueryHookResult = ReturnType<typeof useNativeInnovationPackProfileLazyQuery>;
export type NativeInnovationPackProfileSuspenseQueryHookResult = ReturnType<
  typeof useNativeInnovationPackProfileSuspenseQuery
>;
export type NativeInnovationPackProfileQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeInnovationPackProfileQuery,
  SchemaTypes.NativeInnovationPackProfileQueryVariables
>;
export function refetchNativeInnovationPackProfileQuery(
  variables: SchemaTypes.NativeInnovationPackProfileQueryVariables
) {
  return { query: NativeInnovationPackProfileDocument, variables: variables };
}
export const NativeInnovationPackManageDocument = gql`
    query NativeInnovationPackManage($id: UUID!) {
  node(id: $id) {
    id
    ... on InnovationPack {
      can {
        update
      }
    }
  }
}
    `;

/**
 * __useNativeInnovationPackManageQuery__
 *
 * To run a query within a React component, call `useNativeInnovationPackManageQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeInnovationPackManageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeInnovationPackManageQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeInnovationPackManageQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeInnovationPackManageQuery,
    SchemaTypes.NativeInnovationPackManageQueryVariables
  > &
    ({ variables: SchemaTypes.NativeInnovationPackManageQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeInnovationPackManageQuery,
    SchemaTypes.NativeInnovationPackManageQueryVariables
  >(NativeInnovationPackManageDocument, options);
}
export function useNativeInnovationPackManageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeInnovationPackManageQuery,
    SchemaTypes.NativeInnovationPackManageQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeInnovationPackManageQuery,
    SchemaTypes.NativeInnovationPackManageQueryVariables
  >(NativeInnovationPackManageDocument, options);
}
// @ts-expect-error
export function useNativeInnovationPackManageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeInnovationPackManageQuery,
    SchemaTypes.NativeInnovationPackManageQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeInnovationPackManageQuery,
  SchemaTypes.NativeInnovationPackManageQueryVariables
>;
export function useNativeInnovationPackManageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeInnovationPackManageQuery,
        SchemaTypes.NativeInnovationPackManageQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeInnovationPackManageQuery | undefined,
  SchemaTypes.NativeInnovationPackManageQueryVariables
>;
export function useNativeInnovationPackManageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeInnovationPackManageQuery,
        SchemaTypes.NativeInnovationPackManageQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeInnovationPackManageQuery,
    SchemaTypes.NativeInnovationPackManageQueryVariables
  >(NativeInnovationPackManageDocument, options);
}
export type NativeInnovationPackManageQueryHookResult = ReturnType<typeof useNativeInnovationPackManageQuery>;
export type NativeInnovationPackManageLazyQueryHookResult = ReturnType<typeof useNativeInnovationPackManageLazyQuery>;
export type NativeInnovationPackManageSuspenseQueryHookResult = ReturnType<
  typeof useNativeInnovationPackManageSuspenseQuery
>;
export type NativeInnovationPackManageQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeInnovationPackManageQuery,
  SchemaTypes.NativeInnovationPackManageQueryVariables
>;
export function refetchNativeInnovationPackManageQuery(
  variables: SchemaTypes.NativeInnovationPackManageQueryVariables
) {
  return { query: NativeInnovationPackManageDocument, variables: variables };
}
export const NativeInnovationPackTemplatesDocument = gql`
    query NativeInnovationPackTemplates($id: UUID!) {
  templates(scope: $id) {
    ...InnovationLibraryTemplateCard
  }
}
    ${InnovationLibraryTemplateCardFragmentDoc}
${CreateSpacePickerCardFragmentDoc}`;

/**
 * __useNativeInnovationPackTemplatesQuery__
 *
 * To run a query within a React component, call `useNativeInnovationPackTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeInnovationPackTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeInnovationPackTemplatesQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeInnovationPackTemplatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeInnovationPackTemplatesQuery,
    SchemaTypes.NativeInnovationPackTemplatesQueryVariables
  > &
    ({ variables: SchemaTypes.NativeInnovationPackTemplatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeInnovationPackTemplatesQuery,
    SchemaTypes.NativeInnovationPackTemplatesQueryVariables
  >(NativeInnovationPackTemplatesDocument, options);
}
export function useNativeInnovationPackTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeInnovationPackTemplatesQuery,
    SchemaTypes.NativeInnovationPackTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeInnovationPackTemplatesQuery,
    SchemaTypes.NativeInnovationPackTemplatesQueryVariables
  >(NativeInnovationPackTemplatesDocument, options);
}
// @ts-expect-error
export function useNativeInnovationPackTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeInnovationPackTemplatesQuery,
    SchemaTypes.NativeInnovationPackTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeInnovationPackTemplatesQuery,
  SchemaTypes.NativeInnovationPackTemplatesQueryVariables
>;
export function useNativeInnovationPackTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeInnovationPackTemplatesQuery,
        SchemaTypes.NativeInnovationPackTemplatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeInnovationPackTemplatesQuery | undefined,
  SchemaTypes.NativeInnovationPackTemplatesQueryVariables
>;
export function useNativeInnovationPackTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeInnovationPackTemplatesQuery,
        SchemaTypes.NativeInnovationPackTemplatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeInnovationPackTemplatesQuery,
    SchemaTypes.NativeInnovationPackTemplatesQueryVariables
  >(NativeInnovationPackTemplatesDocument, options);
}
export type NativeInnovationPackTemplatesQueryHookResult = ReturnType<typeof useNativeInnovationPackTemplatesQuery>;
export type NativeInnovationPackTemplatesLazyQueryHookResult = ReturnType<
  typeof useNativeInnovationPackTemplatesLazyQuery
>;
export type NativeInnovationPackTemplatesSuspenseQueryHookResult = ReturnType<
  typeof useNativeInnovationPackTemplatesSuspenseQuery
>;
export type NativeInnovationPackTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeInnovationPackTemplatesQuery,
  SchemaTypes.NativeInnovationPackTemplatesQueryVariables
>;
export function refetchNativeInnovationPackTemplatesQuery(
  variables: SchemaTypes.NativeInnovationPackTemplatesQueryVariables
) {
  return { query: NativeInnovationPackTemplatesDocument, variables: variables };
}
export const JoinSpaceDocument = gql`
    mutation JoinSpace($actor: UUID!, $space: UUID!) {
  joinSpace(actor: $actor, space: $space) {
    node {
      id
    }
  }
}
    `;
export type JoinSpaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.JoinSpaceMutation,
  SchemaTypes.JoinSpaceMutationVariables
>;

/**
 * __useJoinSpaceMutation__
 *
 * To run a mutation, you first call `useJoinSpaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useJoinSpaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [joinSpaceMutation, { data, loading, error }] = useJoinSpaceMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      space: // value for 'space'
 *   },
 * });
 */
export function useJoinSpaceMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.JoinSpaceMutation, SchemaTypes.JoinSpaceMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.JoinSpaceMutation, SchemaTypes.JoinSpaceMutationVariables>(
    JoinSpaceDocument,
    options
  );
}
export type JoinSpaceMutationHookResult = ReturnType<typeof useJoinSpaceMutation>;
export type JoinSpaceMutationResult = Apollo.MutationResult<SchemaTypes.JoinSpaceMutation>;
export type JoinSpaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.JoinSpaceMutation,
  SchemaTypes.JoinSpaceMutationVariables
>;
export const JoinOrganizationDocument = gql`
    mutation JoinOrganization($actor: UUID!, $organization: UUID!) {
  joinOrganization(actor: $actor, organization: $organization) {
    node {
      id
    }
  }
}
    `;
export type JoinOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.JoinOrganizationMutation,
  SchemaTypes.JoinOrganizationMutationVariables
>;

/**
 * __useJoinOrganizationMutation__
 *
 * To run a mutation, you first call `useJoinOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useJoinOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [joinOrganizationMutation, { data, loading, error }] = useJoinOrganizationMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      organization: // value for 'organization'
 *   },
 * });
 */
export function useJoinOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.JoinOrganizationMutation,
    SchemaTypes.JoinOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.JoinOrganizationMutation, SchemaTypes.JoinOrganizationMutationVariables>(
    JoinOrganizationDocument,
    options
  );
}
export type JoinOrganizationMutationHookResult = ReturnType<typeof useJoinOrganizationMutation>;
export type JoinOrganizationMutationResult = Apollo.MutationResult<SchemaTypes.JoinOrganizationMutation>;
export type JoinOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.JoinOrganizationMutation,
  SchemaTypes.JoinOrganizationMutationVariables
>;
export const SubmitMembershipApplicationDocument = gql`
    mutation SubmitMembershipApplication($actor: UUID!, $target: UUID!, $answers: JSON!) {
  apply(actor: $actor, target: $target, answers: $answers) {
    request {
      id
      state
    }
  }
}
    `;
export type SubmitMembershipApplicationMutationFn = Apollo.MutationFunction<
  SchemaTypes.SubmitMembershipApplicationMutation,
  SchemaTypes.SubmitMembershipApplicationMutationVariables
>;

/**
 * __useSubmitMembershipApplicationMutation__
 *
 * To run a mutation, you first call `useSubmitMembershipApplicationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSubmitMembershipApplicationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [submitMembershipApplicationMutation, { data, loading, error }] = useSubmitMembershipApplicationMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      target: // value for 'target'
 *      answers: // value for 'answers'
 *   },
 * });
 */
export function useSubmitMembershipApplicationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SubmitMembershipApplicationMutation,
    SchemaTypes.SubmitMembershipApplicationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SubmitMembershipApplicationMutation,
    SchemaTypes.SubmitMembershipApplicationMutationVariables
  >(SubmitMembershipApplicationDocument, options);
}
export type SubmitMembershipApplicationMutationHookResult = ReturnType<typeof useSubmitMembershipApplicationMutation>;
export type SubmitMembershipApplicationMutationResult =
  Apollo.MutationResult<SchemaTypes.SubmitMembershipApplicationMutation>;
export type SubmitMembershipApplicationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SubmitMembershipApplicationMutation,
  SchemaTypes.SubmitMembershipApplicationMutationVariables
>;
export const SetPlatformRolesDocument = gql`
    mutation SetPlatformRoles($actor: UUID!, $roles: [String!]!) {
  setPlatformRoles(actor: $actor, roles: $roles) {
    id
    about {
      displayName
    }
  }
}
    `;
export type SetPlatformRolesMutationFn = Apollo.MutationFunction<
  SchemaTypes.SetPlatformRolesMutation,
  SchemaTypes.SetPlatformRolesMutationVariables
>;

/**
 * __useSetPlatformRolesMutation__
 *
 * To run a mutation, you first call `useSetPlatformRolesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetPlatformRolesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setPlatformRolesMutation, { data, loading, error }] = useSetPlatformRolesMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      roles: // value for 'roles'
 *   },
 * });
 */
export function useSetPlatformRolesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SetPlatformRolesMutation,
    SchemaTypes.SetPlatformRolesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SetPlatformRolesMutation, SchemaTypes.SetPlatformRolesMutationVariables>(
    SetPlatformRolesDocument,
    options
  );
}
export type SetPlatformRolesMutationHookResult = ReturnType<typeof useSetPlatformRolesMutation>;
export type SetPlatformRolesMutationResult = Apollo.MutationResult<SchemaTypes.SetPlatformRolesMutation>;
export type SetPlatformRolesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SetPlatformRolesMutation,
  SchemaTypes.SetPlatformRolesMutationVariables
>;
export const MembershipRequestsDocument = gql`
    query MembershipRequests($resource: UUID!, $first: Int!, $after: String) {
  requests(resource: $resource, first: $first, after: $after) {
    edges {
      node {
        ...MembershipRequestRow
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${MembershipRequestRowFragmentDoc}`;

/**
 * __useMembershipRequestsQuery__
 *
 * To run a query within a React component, call `useMembershipRequestsQuery` and pass it any options that fit your needs.
 * When your component renders, `useMembershipRequestsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMembershipRequestsQuery({
 *   variables: {
 *      resource: // value for 'resource'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useMembershipRequestsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.MembershipRequestsQuery,
    SchemaTypes.MembershipRequestsQueryVariables
  > &
    ({ variables: SchemaTypes.MembershipRequestsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.MembershipRequestsQuery, SchemaTypes.MembershipRequestsQueryVariables>(
    MembershipRequestsDocument,
    options
  );
}
export function useMembershipRequestsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.MembershipRequestsQuery,
    SchemaTypes.MembershipRequestsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.MembershipRequestsQuery, SchemaTypes.MembershipRequestsQueryVariables>(
    MembershipRequestsDocument,
    options
  );
}
// @ts-expect-error
export function useMembershipRequestsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.MembershipRequestsQuery,
    SchemaTypes.MembershipRequestsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.MembershipRequestsQuery, SchemaTypes.MembershipRequestsQueryVariables>;
export function useMembershipRequestsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MembershipRequestsQuery, SchemaTypes.MembershipRequestsQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.MembershipRequestsQuery | undefined,
  SchemaTypes.MembershipRequestsQueryVariables
>;
export function useMembershipRequestsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MembershipRequestsQuery, SchemaTypes.MembershipRequestsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.MembershipRequestsQuery, SchemaTypes.MembershipRequestsQueryVariables>(
    MembershipRequestsDocument,
    options
  );
}
export type MembershipRequestsQueryHookResult = ReturnType<typeof useMembershipRequestsQuery>;
export type MembershipRequestsLazyQueryHookResult = ReturnType<typeof useMembershipRequestsLazyQuery>;
export type MembershipRequestsSuspenseQueryHookResult = ReturnType<typeof useMembershipRequestsSuspenseQuery>;
export type MembershipRequestsQueryResult = Apollo.QueryResult<
  SchemaTypes.MembershipRequestsQuery,
  SchemaTypes.MembershipRequestsQueryVariables
>;
export function refetchMembershipRequestsQuery(variables: SchemaTypes.MembershipRequestsQueryVariables) {
  return { query: MembershipRequestsDocument, variables: variables };
}
export const RespondToMembershipRequestDocument = gql`
    mutation RespondToMembershipRequest($id: UUID!, $event: String!) {
  respondToRequest(id: $id, event: $event) {
    request {
      id
      state
      availableEvents
    }
  }
}
    `;
export type RespondToMembershipRequestMutationFn = Apollo.MutationFunction<
  SchemaTypes.RespondToMembershipRequestMutation,
  SchemaTypes.RespondToMembershipRequestMutationVariables
>;

/**
 * __useRespondToMembershipRequestMutation__
 *
 * To run a mutation, you first call `useRespondToMembershipRequestMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRespondToMembershipRequestMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [respondToMembershipRequestMutation, { data, loading, error }] = useRespondToMembershipRequestMutation({
 *   variables: {
 *      id: // value for 'id'
 *      event: // value for 'event'
 *   },
 * });
 */
export function useRespondToMembershipRequestMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RespondToMembershipRequestMutation,
    SchemaTypes.RespondToMembershipRequestMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RespondToMembershipRequestMutation,
    SchemaTypes.RespondToMembershipRequestMutationVariables
  >(RespondToMembershipRequestDocument, options);
}
export type RespondToMembershipRequestMutationHookResult = ReturnType<typeof useRespondToMembershipRequestMutation>;
export type RespondToMembershipRequestMutationResult =
  Apollo.MutationResult<SchemaTypes.RespondToMembershipRequestMutation>;
export type RespondToMembershipRequestMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RespondToMembershipRequestMutation,
  SchemaTypes.RespondToMembershipRequestMutationVariables
>;
export const ResendMembershipInvitationDocument = gql`
    mutation ResendMembershipInvitation($id: UUID!) {
  resendInvitation(id: $id) {
    id
  }
}
    `;
export type ResendMembershipInvitationMutationFn = Apollo.MutationFunction<
  SchemaTypes.ResendMembershipInvitationMutation,
  SchemaTypes.ResendMembershipInvitationMutationVariables
>;

/**
 * __useResendMembershipInvitationMutation__
 *
 * To run a mutation, you first call `useResendMembershipInvitationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResendMembershipInvitationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resendMembershipInvitationMutation, { data, loading, error }] = useResendMembershipInvitationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useResendMembershipInvitationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ResendMembershipInvitationMutation,
    SchemaTypes.ResendMembershipInvitationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ResendMembershipInvitationMutation,
    SchemaTypes.ResendMembershipInvitationMutationVariables
  >(ResendMembershipInvitationDocument, options);
}
export type ResendMembershipInvitationMutationHookResult = ReturnType<typeof useResendMembershipInvitationMutation>;
export type ResendMembershipInvitationMutationResult =
  Apollo.MutationResult<SchemaTypes.ResendMembershipInvitationMutation>;
export type ResendMembershipInvitationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ResendMembershipInvitationMutation,
  SchemaTypes.ResendMembershipInvitationMutationVariables
>;
export const V2CreateHostedCatalogueDocument = gql`
    mutation V2CreateHostedCatalogue($input: CreateCatalogueInput!) {
  createCatalogue(input: $input) {
    id
    ... on InnovationPack {
      url
    }
  }
}
    `;
export type V2CreateHostedCatalogueMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2CreateHostedCatalogueMutation,
  SchemaTypes.V2CreateHostedCatalogueMutationVariables
>;

/**
 * __useV2CreateHostedCatalogueMutation__
 *
 * To run a mutation, you first call `useV2CreateHostedCatalogueMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2CreateHostedCatalogueMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2CreateHostedCatalogueMutation, { data, loading, error }] = useV2CreateHostedCatalogueMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useV2CreateHostedCatalogueMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2CreateHostedCatalogueMutation,
    SchemaTypes.V2CreateHostedCatalogueMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2CreateHostedCatalogueMutation,
    SchemaTypes.V2CreateHostedCatalogueMutationVariables
  >(V2CreateHostedCatalogueDocument, options);
}
export type V2CreateHostedCatalogueMutationHookResult = ReturnType<typeof useV2CreateHostedCatalogueMutation>;
export type V2CreateHostedCatalogueMutationResult = Apollo.MutationResult<SchemaTypes.V2CreateHostedCatalogueMutation>;
export type V2CreateHostedCatalogueMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2CreateHostedCatalogueMutation,
  SchemaTypes.V2CreateHostedCatalogueMutationVariables
>;
export const V2DeleteHostedCatalogueDocument = gql`
    mutation V2DeleteHostedCatalogue($id: UUID!) {
  deleteCatalogue(id: $id) {
    deletedId
  }
}
    `;
export type V2DeleteHostedCatalogueMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2DeleteHostedCatalogueMutation,
  SchemaTypes.V2DeleteHostedCatalogueMutationVariables
>;

/**
 * __useV2DeleteHostedCatalogueMutation__
 *
 * To run a mutation, you first call `useV2DeleteHostedCatalogueMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2DeleteHostedCatalogueMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2DeleteHostedCatalogueMutation, { data, loading, error }] = useV2DeleteHostedCatalogueMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2DeleteHostedCatalogueMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2DeleteHostedCatalogueMutation,
    SchemaTypes.V2DeleteHostedCatalogueMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2DeleteHostedCatalogueMutation,
    SchemaTypes.V2DeleteHostedCatalogueMutationVariables
  >(V2DeleteHostedCatalogueDocument, options);
}
export type V2DeleteHostedCatalogueMutationHookResult = ReturnType<typeof useV2DeleteHostedCatalogueMutation>;
export type V2DeleteHostedCatalogueMutationResult = Apollo.MutationResult<SchemaTypes.V2DeleteHostedCatalogueMutation>;
export type V2DeleteHostedCatalogueMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2DeleteHostedCatalogueMutation,
  SchemaTypes.V2DeleteHostedCatalogueMutationVariables
>;
export const ActivityCreatedDocument = gql`
    subscription ActivityCreated($scope: UUID!, $types: [String!]) {
  activityCreated(scope: $scope, types: $types) {
    ...NativeActivityFeedItem
  }
}
    ${NativeActivityFeedItemFragmentDoc}`;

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
 *      scope: // value for 'scope'
 *      types: // value for 'types'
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
export const CalloutFormSummaryDocument = gql`
    query CalloutFormSummary($id: UUID!) {
  post(id: $id) {
    id
    can {
      readAllResponses
      moderateResponses
    }
    content {
      __typename
      ... on FormContent {
        questions
        responseCount
        myResponseCount
      }
    }
  }
}
    `;

/**
 * __useCalloutFormSummaryQuery__
 *
 * To run a query within a React component, call `useCalloutFormSummaryQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutFormSummaryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutFormSummaryQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCalloutFormSummaryQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutFormSummaryQuery,
    SchemaTypes.CalloutFormSummaryQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutFormSummaryQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutFormSummaryQuery, SchemaTypes.CalloutFormSummaryQueryVariables>(
    CalloutFormSummaryDocument,
    options
  );
}
export function useCalloutFormSummaryLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutFormSummaryQuery,
    SchemaTypes.CalloutFormSummaryQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutFormSummaryQuery, SchemaTypes.CalloutFormSummaryQueryVariables>(
    CalloutFormSummaryDocument,
    options
  );
}
// @ts-expect-error
export function useCalloutFormSummarySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CalloutFormSummaryQuery,
    SchemaTypes.CalloutFormSummaryQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.CalloutFormSummaryQuery, SchemaTypes.CalloutFormSummaryQueryVariables>;
export function useCalloutFormSummarySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutFormSummaryQuery, SchemaTypes.CalloutFormSummaryQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CalloutFormSummaryQuery | undefined,
  SchemaTypes.CalloutFormSummaryQueryVariables
>;
export function useCalloutFormSummarySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutFormSummaryQuery, SchemaTypes.CalloutFormSummaryQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutFormSummaryQuery, SchemaTypes.CalloutFormSummaryQueryVariables>(
    CalloutFormSummaryDocument,
    options
  );
}
export type CalloutFormSummaryQueryHookResult = ReturnType<typeof useCalloutFormSummaryQuery>;
export type CalloutFormSummaryLazyQueryHookResult = ReturnType<typeof useCalloutFormSummaryLazyQuery>;
export type CalloutFormSummarySuspenseQueryHookResult = ReturnType<typeof useCalloutFormSummarySuspenseQuery>;
export type CalloutFormSummaryQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutFormSummaryQuery,
  SchemaTypes.CalloutFormSummaryQueryVariables
>;
export function refetchCalloutFormSummaryQuery(variables: SchemaTypes.CalloutFormSummaryQueryVariables) {
  return { query: CalloutFormSummaryDocument, variables: variables };
}
export const CalloutFormResponsePageDocument = gql`
    query CalloutFormResponsePage($id: UUID!, $first: Int!, $after: String) {
  post(id: $id) {
    id
    responses(first: $first, after: $after, order: NEWEST) {
      edges {
        node {
          id
          createdAt
          author {
            ...ActorIdentity
          }
          content {
            __typename
            ... on FormResponseContent {
              answers
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
}
    ${ActorIdentityFragmentDoc}`;

/**
 * __useCalloutFormResponsePageQuery__
 *
 * To run a query within a React component, call `useCalloutFormResponsePageQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutFormResponsePageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutFormResponsePageQuery({
 *   variables: {
 *      id: // value for 'id'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useCalloutFormResponsePageQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutFormResponsePageQuery,
    SchemaTypes.CalloutFormResponsePageQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutFormResponsePageQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutFormResponsePageQuery, SchemaTypes.CalloutFormResponsePageQueryVariables>(
    CalloutFormResponsePageDocument,
    options
  );
}
export function useCalloutFormResponsePageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutFormResponsePageQuery,
    SchemaTypes.CalloutFormResponsePageQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CalloutFormResponsePageQuery,
    SchemaTypes.CalloutFormResponsePageQueryVariables
  >(CalloutFormResponsePageDocument, options);
}
// @ts-expect-error
export function useCalloutFormResponsePageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CalloutFormResponsePageQuery,
    SchemaTypes.CalloutFormResponsePageQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CalloutFormResponsePageQuery,
  SchemaTypes.CalloutFormResponsePageQueryVariables
>;
export function useCalloutFormResponsePageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutFormResponsePageQuery,
        SchemaTypes.CalloutFormResponsePageQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CalloutFormResponsePageQuery | undefined,
  SchemaTypes.CalloutFormResponsePageQueryVariables
>;
export function useCalloutFormResponsePageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutFormResponsePageQuery,
        SchemaTypes.CalloutFormResponsePageQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CalloutFormResponsePageQuery,
    SchemaTypes.CalloutFormResponsePageQueryVariables
  >(CalloutFormResponsePageDocument, options);
}
export type CalloutFormResponsePageQueryHookResult = ReturnType<typeof useCalloutFormResponsePageQuery>;
export type CalloutFormResponsePageLazyQueryHookResult = ReturnType<typeof useCalloutFormResponsePageLazyQuery>;
export type CalloutFormResponsePageSuspenseQueryHookResult = ReturnType<typeof useCalloutFormResponsePageSuspenseQuery>;
export type CalloutFormResponsePageQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutFormResponsePageQuery,
  SchemaTypes.CalloutFormResponsePageQueryVariables
>;
export function refetchCalloutFormResponsePageQuery(variables: SchemaTypes.CalloutFormResponsePageQueryVariables) {
  return { query: CalloutFormResponsePageDocument, variables: variables };
}
export const CalloutFormSubmitResponseDocument = gql`
    mutation CalloutFormSubmitResponse($input: CreatePostInput!) {
  createPost(input: $input) {
    node {
      id
      entityType
    }
  }
}
    `;
export type CalloutFormSubmitResponseMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutFormSubmitResponseMutation,
  SchemaTypes.CalloutFormSubmitResponseMutationVariables
>;

/**
 * __useCalloutFormSubmitResponseMutation__
 *
 * To run a mutation, you first call `useCalloutFormSubmitResponseMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutFormSubmitResponseMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutFormSubmitResponseMutation, { data, loading, error }] = useCalloutFormSubmitResponseMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCalloutFormSubmitResponseMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutFormSubmitResponseMutation,
    SchemaTypes.CalloutFormSubmitResponseMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalloutFormSubmitResponseMutation,
    SchemaTypes.CalloutFormSubmitResponseMutationVariables
  >(CalloutFormSubmitResponseDocument, options);
}
export type CalloutFormSubmitResponseMutationHookResult = ReturnType<typeof useCalloutFormSubmitResponseMutation>;
export type CalloutFormSubmitResponseMutationResult =
  Apollo.MutationResult<SchemaTypes.CalloutFormSubmitResponseMutation>;
export type CalloutFormSubmitResponseMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutFormSubmitResponseMutation,
  SchemaTypes.CalloutFormSubmitResponseMutationVariables
>;
export const CalloutCreateResponseDocument = gql`
    mutation CalloutCreateResponse($input: CreatePostInput!) {
  createPost(input: $input) {
    node {
      id
      entityType
      ... on Post {
        id
        content {
          ... on DocumentContent {
            document {
              id
              url
              preview {
                url
              }
              can {
                edit
                share
              }
            }
          }
        }
      }
    }
  }
}
    `;
export type CalloutCreateResponseMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutCreateResponseMutation,
  SchemaTypes.CalloutCreateResponseMutationVariables
>;

/**
 * __useCalloutCreateResponseMutation__
 *
 * To run a mutation, you first call `useCalloutCreateResponseMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutCreateResponseMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutCreateResponseMutation, { data, loading, error }] = useCalloutCreateResponseMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCalloutCreateResponseMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutCreateResponseMutation,
    SchemaTypes.CalloutCreateResponseMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalloutCreateResponseMutation,
    SchemaTypes.CalloutCreateResponseMutationVariables
  >(CalloutCreateResponseDocument, options);
}
export type CalloutCreateResponseMutationHookResult = ReturnType<typeof useCalloutCreateResponseMutation>;
export type CalloutCreateResponseMutationResult = Apollo.MutationResult<SchemaTypes.CalloutCreateResponseMutation>;
export type CalloutCreateResponseMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutCreateResponseMutation,
  SchemaTypes.CalloutCreateResponseMutationVariables
>;
export const OpenCollaboraDocumentDocument = gql`
    mutation OpenCollaboraDocument($id: UUID!) {
  openDocument(id: $id) {
    editorUrl
    expiresAt
  }
}
    `;
export type OpenCollaboraDocumentMutationFn = Apollo.MutationFunction<
  SchemaTypes.OpenCollaboraDocumentMutation,
  SchemaTypes.OpenCollaboraDocumentMutationVariables
>;

/**
 * __useOpenCollaboraDocumentMutation__
 *
 * To run a mutation, you first call `useOpenCollaboraDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useOpenCollaboraDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [openCollaboraDocumentMutation, { data, loading, error }] = useOpenCollaboraDocumentMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useOpenCollaboraDocumentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.OpenCollaboraDocumentMutation,
    SchemaTypes.OpenCollaboraDocumentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.OpenCollaboraDocumentMutation,
    SchemaTypes.OpenCollaboraDocumentMutationVariables
  >(OpenCollaboraDocumentDocument, options);
}
export type OpenCollaboraDocumentMutationHookResult = ReturnType<typeof useOpenCollaboraDocumentMutation>;
export type OpenCollaboraDocumentMutationResult = Apollo.MutationResult<SchemaTypes.OpenCollaboraDocumentMutation>;
export type OpenCollaboraDocumentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.OpenCollaboraDocumentMutation,
  SchemaTypes.OpenCollaboraDocumentMutationVariables
>;
export const CollaboraSaveHealthDocument = gql`
    query CollaboraSaveHealth($id: UUID!) {
  node(id: $id) {
    id
    ... on Document {
      saveServiceAvailable
    }
  }
}
    `;

/**
 * __useCollaboraSaveHealthQuery__
 *
 * To run a query within a React component, call `useCollaboraSaveHealthQuery` and pass it any options that fit your needs.
 * When your component renders, `useCollaboraSaveHealthQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCollaboraSaveHealthQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCollaboraSaveHealthQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CollaboraSaveHealthQuery,
    SchemaTypes.CollaboraSaveHealthQueryVariables
  > &
    ({ variables: SchemaTypes.CollaboraSaveHealthQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CollaboraSaveHealthQuery, SchemaTypes.CollaboraSaveHealthQueryVariables>(
    CollaboraSaveHealthDocument,
    options
  );
}
export function useCollaboraSaveHealthLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CollaboraSaveHealthQuery,
    SchemaTypes.CollaboraSaveHealthQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CollaboraSaveHealthQuery, SchemaTypes.CollaboraSaveHealthQueryVariables>(
    CollaboraSaveHealthDocument,
    options
  );
}
// @ts-expect-error
export function useCollaboraSaveHealthSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CollaboraSaveHealthQuery,
    SchemaTypes.CollaboraSaveHealthQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.CollaboraSaveHealthQuery, SchemaTypes.CollaboraSaveHealthQueryVariables>;
export function useCollaboraSaveHealthSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CollaboraSaveHealthQuery,
        SchemaTypes.CollaboraSaveHealthQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CollaboraSaveHealthQuery | undefined,
  SchemaTypes.CollaboraSaveHealthQueryVariables
>;
export function useCollaboraSaveHealthSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CollaboraSaveHealthQuery,
        SchemaTypes.CollaboraSaveHealthQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CollaboraSaveHealthQuery, SchemaTypes.CollaboraSaveHealthQueryVariables>(
    CollaboraSaveHealthDocument,
    options
  );
}
export type CollaboraSaveHealthQueryHookResult = ReturnType<typeof useCollaboraSaveHealthQuery>;
export type CollaboraSaveHealthLazyQueryHookResult = ReturnType<typeof useCollaboraSaveHealthLazyQuery>;
export type CollaboraSaveHealthSuspenseQueryHookResult = ReturnType<typeof useCollaboraSaveHealthSuspenseQuery>;
export type CollaboraSaveHealthQueryResult = Apollo.QueryResult<
  SchemaTypes.CollaboraSaveHealthQuery,
  SchemaTypes.CollaboraSaveHealthQueryVariables
>;
export function refetchCollaboraSaveHealthQuery(variables: SchemaTypes.CollaboraSaveHealthQueryVariables) {
  return { query: CollaboraSaveHealthDocument, variables: variables };
}
export const ResponseCreatedDocument = gql`
    subscription ResponseCreated($post: UUID!) {
  responseCreated(post: $post) {
    id
    entityType
    ...PostCard
  }
}
    ${PostCardFragmentDoc}
${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;

/**
 * __useResponseCreatedSubscription__
 *
 * To run a query within a React component, call `useResponseCreatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useResponseCreatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useResponseCreatedSubscription({
 *   variables: {
 *      post: // value for 'post'
 *   },
 * });
 */
export function useResponseCreatedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.ResponseCreatedSubscription,
    SchemaTypes.ResponseCreatedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.ResponseCreatedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.ResponseCreatedSubscription,
    SchemaTypes.ResponseCreatedSubscriptionVariables
  >(ResponseCreatedDocument, options);
}
export type ResponseCreatedSubscriptionHookResult = ReturnType<typeof useResponseCreatedSubscription>;
export type ResponseCreatedSubscriptionResult = Apollo.SubscriptionResult<SchemaTypes.ResponseCreatedSubscription>;
export const CalloutCreatePostDocument = gql`
    mutation CalloutCreatePost($input: CreatePostInput!) {
  createPost(input: $input) {
    node {
      id
      ... on Post {
        id
        content {
          ... on DocumentContent {
            document {
              id
            }
          }
        }
      }
    }
  }
}
    `;
export type CalloutCreatePostMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutCreatePostMutation,
  SchemaTypes.CalloutCreatePostMutationVariables
>;

/**
 * __useCalloutCreatePostMutation__
 *
 * To run a mutation, you first call `useCalloutCreatePostMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutCreatePostMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutCreatePostMutation, { data, loading, error }] = useCalloutCreatePostMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCalloutCreatePostMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutCreatePostMutation,
    SchemaTypes.CalloutCreatePostMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CalloutCreatePostMutation, SchemaTypes.CalloutCreatePostMutationVariables>(
    CalloutCreatePostDocument,
    options
  );
}
export type CalloutCreatePostMutationHookResult = ReturnType<typeof useCalloutCreatePostMutation>;
export type CalloutCreatePostMutationResult = Apollo.MutationResult<SchemaTypes.CalloutCreatePostMutation>;
export type CalloutCreatePostMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutCreatePostMutation,
  SchemaTypes.CalloutCreatePostMutationVariables
>;
export const CalloutCopyDocumentDraftDocument = gql`
    mutation CalloutCopyDocumentDraft($input: CreateDocumentInput!) {
  createDocument(input: $input) {
    node {
      id
    }
  }
}
    `;
export type CalloutCopyDocumentDraftMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutCopyDocumentDraftMutation,
  SchemaTypes.CalloutCopyDocumentDraftMutationVariables
>;

/**
 * __useCalloutCopyDocumentDraftMutation__
 *
 * To run a mutation, you first call `useCalloutCopyDocumentDraftMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutCopyDocumentDraftMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutCopyDocumentDraftMutation, { data, loading, error }] = useCalloutCopyDocumentDraftMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCalloutCopyDocumentDraftMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutCopyDocumentDraftMutation,
    SchemaTypes.CalloutCopyDocumentDraftMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalloutCopyDocumentDraftMutation,
    SchemaTypes.CalloutCopyDocumentDraftMutationVariables
  >(CalloutCopyDocumentDraftDocument, options);
}
export type CalloutCopyDocumentDraftMutationHookResult = ReturnType<typeof useCalloutCopyDocumentDraftMutation>;
export type CalloutCopyDocumentDraftMutationResult =
  Apollo.MutationResult<SchemaTypes.CalloutCopyDocumentDraftMutation>;
export type CalloutCopyDocumentDraftMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutCopyDocumentDraftMutation,
  SchemaTypes.CalloutCopyDocumentDraftMutationVariables
>;
export const GalleryDetachFileDocument = gql`
    mutation GalleryDetachFile($owner: UUID!, $file: UUID!) {
  detachFile(owner: $owner, file: $file, destination: "gallery") {
    id
  }
}
    `;
export type GalleryDetachFileMutationFn = Apollo.MutationFunction<
  SchemaTypes.GalleryDetachFileMutation,
  SchemaTypes.GalleryDetachFileMutationVariables
>;

/**
 * __useGalleryDetachFileMutation__
 *
 * To run a mutation, you first call `useGalleryDetachFileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useGalleryDetachFileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [galleryDetachFileMutation, { data, loading, error }] = useGalleryDetachFileMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      file: // value for 'file'
 *   },
 * });
 */
export function useGalleryDetachFileMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.GalleryDetachFileMutation,
    SchemaTypes.GalleryDetachFileMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.GalleryDetachFileMutation, SchemaTypes.GalleryDetachFileMutationVariables>(
    GalleryDetachFileDocument,
    options
  );
}
export type GalleryDetachFileMutationHookResult = ReturnType<typeof useGalleryDetachFileMutation>;
export type GalleryDetachFileMutationResult = Apollo.MutationResult<SchemaTypes.GalleryDetachFileMutation>;
export type GalleryDetachFileMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.GalleryDetachFileMutation,
  SchemaTypes.GalleryDetachFileMutationVariables
>;
export const GalleryReorderFileDocument = gql`
    mutation GalleryReorderFile($owner: UUID!, $file: UUID!, $displayName: String!, $sortOrder: Int!, $alt: String) {
  attachFile(
    owner: $owner
    file: $file
    destination: "gallery"
    displayName: $displayName
    sortOrder: $sortOrder
    alt: $alt
  ) {
    id
  }
}
    `;
export type GalleryReorderFileMutationFn = Apollo.MutationFunction<
  SchemaTypes.GalleryReorderFileMutation,
  SchemaTypes.GalleryReorderFileMutationVariables
>;

/**
 * __useGalleryReorderFileMutation__
 *
 * To run a mutation, you first call `useGalleryReorderFileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useGalleryReorderFileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [galleryReorderFileMutation, { data, loading, error }] = useGalleryReorderFileMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      file: // value for 'file'
 *      displayName: // value for 'displayName'
 *      sortOrder: // value for 'sortOrder'
 *      alt: // value for 'alt'
 *   },
 * });
 */
export function useGalleryReorderFileMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.GalleryReorderFileMutation,
    SchemaTypes.GalleryReorderFileMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.GalleryReorderFileMutation, SchemaTypes.GalleryReorderFileMutationVariables>(
    GalleryReorderFileDocument,
    options
  );
}
export type GalleryReorderFileMutationHookResult = ReturnType<typeof useGalleryReorderFileMutation>;
export type GalleryReorderFileMutationResult = Apollo.MutationResult<SchemaTypes.GalleryReorderFileMutation>;
export type GalleryReorderFileMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.GalleryReorderFileMutation,
  SchemaTypes.GalleryReorderFileMutationVariables
>;
export const MemoDocumentDocument = gql`
    query MemoDocument($id: UUID!) {
  node(id: $id) {
    id
    ... on Document {
      url
      about {
        displayName
      }
      can {
        edit
        rename
        delete
        sign
      }
    }
  }
}
    `;

/**
 * __useMemoDocumentQuery__
 *
 * To run a query within a React component, call `useMemoDocumentQuery` and pass it any options that fit your needs.
 * When your component renders, `useMemoDocumentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMemoDocumentQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useMemoDocumentQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables> &
    ({ variables: SchemaTypes.MemoDocumentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>(
    MemoDocumentDocument,
    options
  );
}
export function useMemoDocumentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>(
    MemoDocumentDocument,
    options
  );
}
// @ts-expect-error
export function useMemoDocumentSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>;
export function useMemoDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.MemoDocumentQuery | undefined, SchemaTypes.MemoDocumentQueryVariables>;
export function useMemoDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.MemoDocumentQuery, SchemaTypes.MemoDocumentQueryVariables>(
    MemoDocumentDocument,
    options
  );
}
export type MemoDocumentQueryHookResult = ReturnType<typeof useMemoDocumentQuery>;
export type MemoDocumentLazyQueryHookResult = ReturnType<typeof useMemoDocumentLazyQuery>;
export type MemoDocumentSuspenseQueryHookResult = ReturnType<typeof useMemoDocumentSuspenseQuery>;
export type MemoDocumentQueryResult = Apollo.QueryResult<
  SchemaTypes.MemoDocumentQuery,
  SchemaTypes.MemoDocumentQueryVariables
>;
export function refetchMemoDocumentQuery(variables: SchemaTypes.MemoDocumentQueryVariables) {
  return { query: MemoDocumentDocument, variables: variables };
}
export const RenameMemoDocumentDocument = gql`
    mutation RenameMemoDocument($id: UUID!, $displayName: String!) {
  updateDocument(id: $id, about: {displayName: $displayName}) {
    id
    about {
      displayName
    }
  }
}
    `;
export type RenameMemoDocumentMutationFn = Apollo.MutationFunction<
  SchemaTypes.RenameMemoDocumentMutation,
  SchemaTypes.RenameMemoDocumentMutationVariables
>;

/**
 * __useRenameMemoDocumentMutation__
 *
 * To run a mutation, you first call `useRenameMemoDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRenameMemoDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [renameMemoDocumentMutation, { data, loading, error }] = useRenameMemoDocumentMutation({
 *   variables: {
 *      id: // value for 'id'
 *      displayName: // value for 'displayName'
 *   },
 * });
 */
export function useRenameMemoDocumentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RenameMemoDocumentMutation,
    SchemaTypes.RenameMemoDocumentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.RenameMemoDocumentMutation, SchemaTypes.RenameMemoDocumentMutationVariables>(
    RenameMemoDocumentDocument,
    options
  );
}
export type RenameMemoDocumentMutationHookResult = ReturnType<typeof useRenameMemoDocumentMutation>;
export type RenameMemoDocumentMutationResult = Apollo.MutationResult<SchemaTypes.RenameMemoDocumentMutation>;
export type RenameMemoDocumentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RenameMemoDocumentMutation,
  SchemaTypes.RenameMemoDocumentMutationVariables
>;
export const AttachInlineImageDocument = gql`
    mutation AttachInlineImage($owner: UUID!, $file: UUID!) {
  attachInlineImage(owner: $owner, file: $file)
}
    `;
export type AttachInlineImageMutationFn = Apollo.MutationFunction<
  SchemaTypes.AttachInlineImageMutation,
  SchemaTypes.AttachInlineImageMutationVariables
>;

/**
 * __useAttachInlineImageMutation__
 *
 * To run a mutation, you first call `useAttachInlineImageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAttachInlineImageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [attachInlineImageMutation, { data, loading, error }] = useAttachInlineImageMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      file: // value for 'file'
 *   },
 * });
 */
export function useAttachInlineImageMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.AttachInlineImageMutation,
    SchemaTypes.AttachInlineImageMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.AttachInlineImageMutation, SchemaTypes.AttachInlineImageMutationVariables>(
    AttachInlineImageDocument,
    options
  );
}
export type AttachInlineImageMutationHookResult = ReturnType<typeof useAttachInlineImageMutation>;
export type AttachInlineImageMutationResult = Apollo.MutationResult<SchemaTypes.AttachInlineImageMutation>;
export type AttachInlineImageMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.AttachInlineImageMutation,
  SchemaTypes.AttachInlineImageMutationVariables
>;
export const PollVoteDocument = gql`
    mutation PollVote($post: UUID!, $options: [UUID!]!) {
  vote(post: $post, options: $options) {
    ...PostBody
  }
}
    ${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;
export type PollVoteMutationFn = Apollo.MutationFunction<
  SchemaTypes.PollVoteMutation,
  SchemaTypes.PollVoteMutationVariables
>;

/**
 * __usePollVoteMutation__
 *
 * To run a mutation, you first call `usePollVoteMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePollVoteMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [pollVoteMutation, { data, loading, error }] = usePollVoteMutation({
 *   variables: {
 *      post: // value for 'post'
 *      options: // value for 'options'
 *   },
 * });
 */
export function usePollVoteMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.PollVoteMutation, SchemaTypes.PollVoteMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.PollVoteMutation, SchemaTypes.PollVoteMutationVariables>(
    PollVoteDocument,
    options
  );
}
export type PollVoteMutationHookResult = ReturnType<typeof usePollVoteMutation>;
export type PollVoteMutationResult = Apollo.MutationResult<SchemaTypes.PollVoteMutation>;
export type PollVoteMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PollVoteMutation,
  SchemaTypes.PollVoteMutationVariables
>;
export const PollAddOptionDocument = gql`
    mutation PollAddOption($post: UUID!, $value: String!) {
  addPollOption(post: $post, value: $value) {
    ...PostBody
  }
}
    ${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;
export type PollAddOptionMutationFn = Apollo.MutationFunction<
  SchemaTypes.PollAddOptionMutation,
  SchemaTypes.PollAddOptionMutationVariables
>;

/**
 * __usePollAddOptionMutation__
 *
 * To run a mutation, you first call `usePollAddOptionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePollAddOptionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [pollAddOptionMutation, { data, loading, error }] = usePollAddOptionMutation({
 *   variables: {
 *      post: // value for 'post'
 *      value: // value for 'value'
 *   },
 * });
 */
export function usePollAddOptionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PollAddOptionMutation,
    SchemaTypes.PollAddOptionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.PollAddOptionMutation, SchemaTypes.PollAddOptionMutationVariables>(
    PollAddOptionDocument,
    options
  );
}
export type PollAddOptionMutationHookResult = ReturnType<typeof usePollAddOptionMutation>;
export type PollAddOptionMutationResult = Apollo.MutationResult<SchemaTypes.PollAddOptionMutation>;
export type PollAddOptionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PollAddOptionMutation,
  SchemaTypes.PollAddOptionMutationVariables
>;
export const PollUpdateOptionsDocument = gql`
    mutation PollUpdateOptions($post: UUID!, $options: [PollOptionInput!]!) {
  updatePollOptions(post: $post, options: $options) {
    ...PostBody
  }
}
    ${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;
export type PollUpdateOptionsMutationFn = Apollo.MutationFunction<
  SchemaTypes.PollUpdateOptionsMutation,
  SchemaTypes.PollUpdateOptionsMutationVariables
>;

/**
 * __usePollUpdateOptionsMutation__
 *
 * To run a mutation, you first call `usePollUpdateOptionsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePollUpdateOptionsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [pollUpdateOptionsMutation, { data, loading, error }] = usePollUpdateOptionsMutation({
 *   variables: {
 *      post: // value for 'post'
 *      options: // value for 'options'
 *   },
 * });
 */
export function usePollUpdateOptionsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PollUpdateOptionsMutation,
    SchemaTypes.PollUpdateOptionsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.PollUpdateOptionsMutation, SchemaTypes.PollUpdateOptionsMutationVariables>(
    PollUpdateOptionsDocument,
    options
  );
}
export type PollUpdateOptionsMutationHookResult = ReturnType<typeof usePollUpdateOptionsMutation>;
export type PollUpdateOptionsMutationResult = Apollo.MutationResult<SchemaTypes.PollUpdateOptionsMutation>;
export type PollUpdateOptionsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PollUpdateOptionsMutation,
  SchemaTypes.PollUpdateOptionsMutationVariables
>;
export const PollPostChangedDocument = gql`
    subscription PollPostChanged($post: UUID!) {
  postChanged(post: $post) {
    ...PostBody
  }
}
    ${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;

/**
 * __usePollPostChangedSubscription__
 *
 * To run a query within a React component, call `usePollPostChangedSubscription` and pass it any options that fit your needs.
 * When your component renders, `usePollPostChangedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePollPostChangedSubscription({
 *   variables: {
 *      post: // value for 'post'
 *   },
 * });
 */
export function usePollPostChangedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.PollPostChangedSubscription,
    SchemaTypes.PollPostChangedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.PollPostChangedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.PollPostChangedSubscription,
    SchemaTypes.PollPostChangedSubscriptionVariables
  >(PollPostChangedDocument, options);
}
export type PollPostChangedSubscriptionHookResult = ReturnType<typeof usePollPostChangedSubscription>;
export type PollPostChangedSubscriptionResult = Apollo.SubscriptionResult<SchemaTypes.PollPostChangedSubscription>;
export const PostDetailDocument = gql`
    query PostDetail($id: UUID!) {
  post: node(id: $id) {
    id
    entityType
    ...PostDetail
  }
}
    ${PostDetailFragmentDoc}
${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;

/**
 * __usePostDetailQuery__
 *
 * To run a query within a React component, call `usePostDetailQuery` and pass it any options that fit your needs.
 * When your component renders, `usePostDetailQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePostDetailQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePostDetailQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables> &
    ({ variables: SchemaTypes.PostDetailQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>(
    PostDetailDocument,
    options
  );
}
export function usePostDetailLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>(
    PostDetailDocument,
    options
  );
}
// @ts-expect-error
export function usePostDetailSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>;
export function usePostDetailSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.PostDetailQuery | undefined, SchemaTypes.PostDetailQueryVariables>;
export function usePostDetailSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.PostDetailQuery, SchemaTypes.PostDetailQueryVariables>(
    PostDetailDocument,
    options
  );
}
export type PostDetailQueryHookResult = ReturnType<typeof usePostDetailQuery>;
export type PostDetailLazyQueryHookResult = ReturnType<typeof usePostDetailLazyQuery>;
export type PostDetailSuspenseQueryHookResult = ReturnType<typeof usePostDetailSuspenseQuery>;
export type PostDetailQueryResult = Apollo.QueryResult<
  SchemaTypes.PostDetailQuery,
  SchemaTypes.PostDetailQueryVariables
>;
export function refetchPostDetailQuery(variables: SchemaTypes.PostDetailQueryVariables) {
  return { query: PostDetailDocument, variables: variables };
}
export const CalloutResponseDocumentDocument = gql`
    query CalloutResponseDocument($id: UUID!) {
  post: node(id: $id) {
    id
    ... on Post {
      parentPost {
        id
      }
      about {
        displayName
      }
      url
      can {
        delete
      }
      content {
        ... on DocumentContent {
          document {
            id
            docType
            url
            preview {
              url
            }
            can {
              edit
              rename
              share
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useCalloutResponseDocumentQuery__
 *
 * To run a query within a React component, call `useCalloutResponseDocumentQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutResponseDocumentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutResponseDocumentQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCalloutResponseDocumentQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CalloutResponseDocumentQuery,
    SchemaTypes.CalloutResponseDocumentQueryVariables
  > &
    ({ variables: SchemaTypes.CalloutResponseDocumentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutResponseDocumentQuery, SchemaTypes.CalloutResponseDocumentQueryVariables>(
    CalloutResponseDocumentDocument,
    options
  );
}
export function useCalloutResponseDocumentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CalloutResponseDocumentQuery,
    SchemaTypes.CalloutResponseDocumentQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CalloutResponseDocumentQuery,
    SchemaTypes.CalloutResponseDocumentQueryVariables
  >(CalloutResponseDocumentDocument, options);
}
// @ts-expect-error
export function useCalloutResponseDocumentSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CalloutResponseDocumentQuery,
    SchemaTypes.CalloutResponseDocumentQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CalloutResponseDocumentQuery,
  SchemaTypes.CalloutResponseDocumentQueryVariables
>;
export function useCalloutResponseDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutResponseDocumentQuery,
        SchemaTypes.CalloutResponseDocumentQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CalloutResponseDocumentQuery | undefined,
  SchemaTypes.CalloutResponseDocumentQueryVariables
>;
export function useCalloutResponseDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CalloutResponseDocumentQuery,
        SchemaTypes.CalloutResponseDocumentQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CalloutResponseDocumentQuery,
    SchemaTypes.CalloutResponseDocumentQueryVariables
  >(CalloutResponseDocumentDocument, options);
}
export type CalloutResponseDocumentQueryHookResult = ReturnType<typeof useCalloutResponseDocumentQuery>;
export type CalloutResponseDocumentLazyQueryHookResult = ReturnType<typeof useCalloutResponseDocumentLazyQuery>;
export type CalloutResponseDocumentSuspenseQueryHookResult = ReturnType<typeof useCalloutResponseDocumentSuspenseQuery>;
export type CalloutResponseDocumentQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutResponseDocumentQuery,
  SchemaTypes.CalloutResponseDocumentQueryVariables
>;
export function refetchCalloutResponseDocumentQuery(variables: SchemaTypes.CalloutResponseDocumentQueryVariables) {
  return { query: CalloutResponseDocumentDocument, variables: variables };
}
export const DocumentCollaborationMetadataDocument = gql`
    query DocumentCollaborationMetadata($id: UUID!, $withUpdatedAt: Boolean!) {
  node(id: $id) {
    id
    ... on Document {
      updatePolicy
      updatedAt @include(if: $withUpdatedAt)
    }
  }
}
    `;

/**
 * __useDocumentCollaborationMetadataQuery__
 *
 * To run a query within a React component, call `useDocumentCollaborationMetadataQuery` and pass it any options that fit your needs.
 * When your component renders, `useDocumentCollaborationMetadataQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDocumentCollaborationMetadataQuery({
 *   variables: {
 *      id: // value for 'id'
 *      withUpdatedAt: // value for 'withUpdatedAt'
 *   },
 * });
 */
export function useDocumentCollaborationMetadataQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.DocumentCollaborationMetadataQuery,
    SchemaTypes.DocumentCollaborationMetadataQueryVariables
  > &
    ({ variables: SchemaTypes.DocumentCollaborationMetadataQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.DocumentCollaborationMetadataQuery,
    SchemaTypes.DocumentCollaborationMetadataQueryVariables
  >(DocumentCollaborationMetadataDocument, options);
}
export function useDocumentCollaborationMetadataLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.DocumentCollaborationMetadataQuery,
    SchemaTypes.DocumentCollaborationMetadataQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.DocumentCollaborationMetadataQuery,
    SchemaTypes.DocumentCollaborationMetadataQueryVariables
  >(DocumentCollaborationMetadataDocument, options);
}
// @ts-expect-error
export function useDocumentCollaborationMetadataSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.DocumentCollaborationMetadataQuery,
    SchemaTypes.DocumentCollaborationMetadataQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.DocumentCollaborationMetadataQuery,
  SchemaTypes.DocumentCollaborationMetadataQueryVariables
>;
export function useDocumentCollaborationMetadataSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.DocumentCollaborationMetadataQuery,
        SchemaTypes.DocumentCollaborationMetadataQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.DocumentCollaborationMetadataQuery | undefined,
  SchemaTypes.DocumentCollaborationMetadataQueryVariables
>;
export function useDocumentCollaborationMetadataSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.DocumentCollaborationMetadataQuery,
        SchemaTypes.DocumentCollaborationMetadataQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.DocumentCollaborationMetadataQuery,
    SchemaTypes.DocumentCollaborationMetadataQueryVariables
  >(DocumentCollaborationMetadataDocument, options);
}
export type DocumentCollaborationMetadataQueryHookResult = ReturnType<typeof useDocumentCollaborationMetadataQuery>;
export type DocumentCollaborationMetadataLazyQueryHookResult = ReturnType<
  typeof useDocumentCollaborationMetadataLazyQuery
>;
export type DocumentCollaborationMetadataSuspenseQueryHookResult = ReturnType<
  typeof useDocumentCollaborationMetadataSuspenseQuery
>;
export type DocumentCollaborationMetadataQueryResult = Apollo.QueryResult<
  SchemaTypes.DocumentCollaborationMetadataQuery,
  SchemaTypes.DocumentCollaborationMetadataQueryVariables
>;
export function refetchDocumentCollaborationMetadataQuery(
  variables: SchemaTypes.DocumentCollaborationMetadataQueryVariables
) {
  return { query: DocumentCollaborationMetadataDocument, variables: variables };
}
export const UpdateDocumentCollaborationPolicyDocument = gql`
    mutation UpdateDocumentCollaborationPolicy($id: UUID!, $policy: UpdatePolicy!) {
  updateDocument(id: $id, updatePolicy: $policy) {
    id
    updatePolicy
  }
}
    `;
export type UpdateDocumentCollaborationPolicyMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateDocumentCollaborationPolicyMutation,
  SchemaTypes.UpdateDocumentCollaborationPolicyMutationVariables
>;

/**
 * __useUpdateDocumentCollaborationPolicyMutation__
 *
 * To run a mutation, you first call `useUpdateDocumentCollaborationPolicyMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateDocumentCollaborationPolicyMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateDocumentCollaborationPolicyMutation, { data, loading, error }] = useUpdateDocumentCollaborationPolicyMutation({
 *   variables: {
 *      id: // value for 'id'
 *      policy: // value for 'policy'
 *   },
 * });
 */
export function useUpdateDocumentCollaborationPolicyMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateDocumentCollaborationPolicyMutation,
    SchemaTypes.UpdateDocumentCollaborationPolicyMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.UpdateDocumentCollaborationPolicyMutation,
    SchemaTypes.UpdateDocumentCollaborationPolicyMutationVariables
  >(UpdateDocumentCollaborationPolicyDocument, options);
}
export type UpdateDocumentCollaborationPolicyMutationHookResult = ReturnType<
  typeof useUpdateDocumentCollaborationPolicyMutation
>;
export type UpdateDocumentCollaborationPolicyMutationResult =
  Apollo.MutationResult<SchemaTypes.UpdateDocumentCollaborationPolicyMutation>;
export type UpdateDocumentCollaborationPolicyMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateDocumentCollaborationPolicyMutation,
  SchemaTypes.UpdateDocumentCollaborationPolicyMutationVariables
>;
export const WhiteboardCreateDraftDocument = gql`
    mutation WhiteboardCreateDraft($parent: UUID!, $displayName: String!, $sourceDocument: UUID, $draftPurpose: DocDraftPurpose!) {
  createDocument(
    input: {parent: $parent, displayName: $displayName, docType: EXCALIDRAW, draft: true, draftPurpose: $draftPurpose, sourceDocument: $sourceDocument}
  ) {
    node {
      id
    }
  }
}
    `;
export type WhiteboardCreateDraftMutationFn = Apollo.MutationFunction<
  SchemaTypes.WhiteboardCreateDraftMutation,
  SchemaTypes.WhiteboardCreateDraftMutationVariables
>;

/**
 * __useWhiteboardCreateDraftMutation__
 *
 * To run a mutation, you first call `useWhiteboardCreateDraftMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useWhiteboardCreateDraftMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [whiteboardCreateDraftMutation, { data, loading, error }] = useWhiteboardCreateDraftMutation({
 *   variables: {
 *      parent: // value for 'parent'
 *      displayName: // value for 'displayName'
 *      sourceDocument: // value for 'sourceDocument'
 *      draftPurpose: // value for 'draftPurpose'
 *   },
 * });
 */
export function useWhiteboardCreateDraftMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.WhiteboardCreateDraftMutation,
    SchemaTypes.WhiteboardCreateDraftMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.WhiteboardCreateDraftMutation,
    SchemaTypes.WhiteboardCreateDraftMutationVariables
  >(WhiteboardCreateDraftDocument, options);
}
export type WhiteboardCreateDraftMutationHookResult = ReturnType<typeof useWhiteboardCreateDraftMutation>;
export type WhiteboardCreateDraftMutationResult = Apollo.MutationResult<SchemaTypes.WhiteboardCreateDraftMutation>;
export type WhiteboardCreateDraftMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.WhiteboardCreateDraftMutation,
  SchemaTypes.WhiteboardCreateDraftMutationVariables
>;
export const WhiteboardDraftSourceDefaultDocument = gql`
    query WhiteboardDraftSourceDefault($post: UUID!) {
  subtree(root: $post, maxDepth: 1, types: ["document"]) {
    edges {
      node {
        id
        ... on Document {
          role
          docType
        }
      }
    }
  }
}
    `;

/**
 * __useWhiteboardDraftSourceDefaultQuery__
 *
 * To run a query within a React component, call `useWhiteboardDraftSourceDefaultQuery` and pass it any options that fit your needs.
 * When your component renders, `useWhiteboardDraftSourceDefaultQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useWhiteboardDraftSourceDefaultQuery({
 *   variables: {
 *      post: // value for 'post'
 *   },
 * });
 */
export function useWhiteboardDraftSourceDefaultQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.WhiteboardDraftSourceDefaultQuery,
    SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
  > &
    ({ variables: SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.WhiteboardDraftSourceDefaultQuery,
    SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
  >(WhiteboardDraftSourceDefaultDocument, options);
}
export function useWhiteboardDraftSourceDefaultLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.WhiteboardDraftSourceDefaultQuery,
    SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.WhiteboardDraftSourceDefaultQuery,
    SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
  >(WhiteboardDraftSourceDefaultDocument, options);
}
// @ts-expect-error
export function useWhiteboardDraftSourceDefaultSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.WhiteboardDraftSourceDefaultQuery,
    SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.WhiteboardDraftSourceDefaultQuery,
  SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
>;
export function useWhiteboardDraftSourceDefaultSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.WhiteboardDraftSourceDefaultQuery,
        SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.WhiteboardDraftSourceDefaultQuery | undefined,
  SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
>;
export function useWhiteboardDraftSourceDefaultSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.WhiteboardDraftSourceDefaultQuery,
        SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.WhiteboardDraftSourceDefaultQuery,
    SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
  >(WhiteboardDraftSourceDefaultDocument, options);
}
export type WhiteboardDraftSourceDefaultQueryHookResult = ReturnType<typeof useWhiteboardDraftSourceDefaultQuery>;
export type WhiteboardDraftSourceDefaultLazyQueryHookResult = ReturnType<
  typeof useWhiteboardDraftSourceDefaultLazyQuery
>;
export type WhiteboardDraftSourceDefaultSuspenseQueryHookResult = ReturnType<
  typeof useWhiteboardDraftSourceDefaultSuspenseQuery
>;
export type WhiteboardDraftSourceDefaultQueryResult = Apollo.QueryResult<
  SchemaTypes.WhiteboardDraftSourceDefaultQuery,
  SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
>;
export function refetchWhiteboardDraftSourceDefaultQuery(
  variables: SchemaTypes.WhiteboardDraftSourceDefaultQueryVariables
) {
  return { query: WhiteboardDraftSourceDefaultDocument, variables: variables };
}
export const WhiteboardDraftDocumentDocument = gql`
    query WhiteboardDraftDocument($id: UUID!) {
  node(id: $id) {
    id
    ... on Document {
      url
      preview {
        url
      }
      about {
        displayName
      }
      can {
        edit
        share
        rename
      }
    }
  }
}
    `;

/**
 * __useWhiteboardDraftDocumentQuery__
 *
 * To run a query within a React component, call `useWhiteboardDraftDocumentQuery` and pass it any options that fit your needs.
 * When your component renders, `useWhiteboardDraftDocumentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useWhiteboardDraftDocumentQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useWhiteboardDraftDocumentQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.WhiteboardDraftDocumentQuery,
    SchemaTypes.WhiteboardDraftDocumentQueryVariables
  > &
    ({ variables: SchemaTypes.WhiteboardDraftDocumentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.WhiteboardDraftDocumentQuery, SchemaTypes.WhiteboardDraftDocumentQueryVariables>(
    WhiteboardDraftDocumentDocument,
    options
  );
}
export function useWhiteboardDraftDocumentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.WhiteboardDraftDocumentQuery,
    SchemaTypes.WhiteboardDraftDocumentQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.WhiteboardDraftDocumentQuery,
    SchemaTypes.WhiteboardDraftDocumentQueryVariables
  >(WhiteboardDraftDocumentDocument, options);
}
// @ts-expect-error
export function useWhiteboardDraftDocumentSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.WhiteboardDraftDocumentQuery,
    SchemaTypes.WhiteboardDraftDocumentQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.WhiteboardDraftDocumentQuery,
  SchemaTypes.WhiteboardDraftDocumentQueryVariables
>;
export function useWhiteboardDraftDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.WhiteboardDraftDocumentQuery,
        SchemaTypes.WhiteboardDraftDocumentQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.WhiteboardDraftDocumentQuery | undefined,
  SchemaTypes.WhiteboardDraftDocumentQueryVariables
>;
export function useWhiteboardDraftDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.WhiteboardDraftDocumentQuery,
        SchemaTypes.WhiteboardDraftDocumentQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.WhiteboardDraftDocumentQuery,
    SchemaTypes.WhiteboardDraftDocumentQueryVariables
  >(WhiteboardDraftDocumentDocument, options);
}
export type WhiteboardDraftDocumentQueryHookResult = ReturnType<typeof useWhiteboardDraftDocumentQuery>;
export type WhiteboardDraftDocumentLazyQueryHookResult = ReturnType<typeof useWhiteboardDraftDocumentLazyQuery>;
export type WhiteboardDraftDocumentSuspenseQueryHookResult = ReturnType<typeof useWhiteboardDraftDocumentSuspenseQuery>;
export type WhiteboardDraftDocumentQueryResult = Apollo.QueryResult<
  SchemaTypes.WhiteboardDraftDocumentQuery,
  SchemaTypes.WhiteboardDraftDocumentQueryVariables
>;
export function refetchWhiteboardDraftDocumentQuery(variables: SchemaTypes.WhiteboardDraftDocumentQueryVariables) {
  return { query: WhiteboardDraftDocumentDocument, variables: variables };
}
export const WhiteboardDeleteDocumentDocument = gql`
    mutation WhiteboardDeleteDocument($id: UUID!) {
  deleteDocument(id: $id) {
    deletedId
  }
}
    `;
export type WhiteboardDeleteDocumentMutationFn = Apollo.MutationFunction<
  SchemaTypes.WhiteboardDeleteDocumentMutation,
  SchemaTypes.WhiteboardDeleteDocumentMutationVariables
>;

/**
 * __useWhiteboardDeleteDocumentMutation__
 *
 * To run a mutation, you first call `useWhiteboardDeleteDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useWhiteboardDeleteDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [whiteboardDeleteDocumentMutation, { data, loading, error }] = useWhiteboardDeleteDocumentMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useWhiteboardDeleteDocumentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.WhiteboardDeleteDocumentMutation,
    SchemaTypes.WhiteboardDeleteDocumentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.WhiteboardDeleteDocumentMutation,
    SchemaTypes.WhiteboardDeleteDocumentMutationVariables
  >(WhiteboardDeleteDocumentDocument, options);
}
export type WhiteboardDeleteDocumentMutationHookResult = ReturnType<typeof useWhiteboardDeleteDocumentMutation>;
export type WhiteboardDeleteDocumentMutationResult =
  Apollo.MutationResult<SchemaTypes.WhiteboardDeleteDocumentMutation>;
export type WhiteboardDeleteDocumentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.WhiteboardDeleteDocumentMutation,
  SchemaTypes.WhiteboardDeleteDocumentMutationVariables
>;
export const WhiteboardRenameDocumentDocument = gql`
    mutation WhiteboardRenameDocument($id: UUID!, $displayName: String!) {
  updateDocument(id: $id, about: {displayName: $displayName}) {
    id
    about {
      displayName
    }
  }
}
    `;
export type WhiteboardRenameDocumentMutationFn = Apollo.MutationFunction<
  SchemaTypes.WhiteboardRenameDocumentMutation,
  SchemaTypes.WhiteboardRenameDocumentMutationVariables
>;

/**
 * __useWhiteboardRenameDocumentMutation__
 *
 * To run a mutation, you first call `useWhiteboardRenameDocumentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useWhiteboardRenameDocumentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [whiteboardRenameDocumentMutation, { data, loading, error }] = useWhiteboardRenameDocumentMutation({
 *   variables: {
 *      id: // value for 'id'
 *      displayName: // value for 'displayName'
 *   },
 * });
 */
export function useWhiteboardRenameDocumentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.WhiteboardRenameDocumentMutation,
    SchemaTypes.WhiteboardRenameDocumentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.WhiteboardRenameDocumentMutation,
    SchemaTypes.WhiteboardRenameDocumentMutationVariables
  >(WhiteboardRenameDocumentDocument, options);
}
export type WhiteboardRenameDocumentMutationHookResult = ReturnType<typeof useWhiteboardRenameDocumentMutation>;
export type WhiteboardRenameDocumentMutationResult =
  Apollo.MutationResult<SchemaTypes.WhiteboardRenameDocumentMutation>;
export type WhiteboardRenameDocumentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.WhiteboardRenameDocumentMutation,
  SchemaTypes.WhiteboardRenameDocumentMutationVariables
>;
export const PublicWhiteboardDocumentDocument = gql`
    query PublicWhiteboardDocument($id: UUID!) {
  node(id: $id) {
    id
    ... on Document {
      url
      preview {
        url
      }
      about {
        displayName
      }
      can {
        edit
        share
      }
    }
  }
}
    `;

/**
 * __usePublicWhiteboardDocumentQuery__
 *
 * To run a query within a React component, call `usePublicWhiteboardDocumentQuery` and pass it any options that fit your needs.
 * When your component renders, `usePublicWhiteboardDocumentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePublicWhiteboardDocumentQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePublicWhiteboardDocumentQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.PublicWhiteboardDocumentQuery,
    SchemaTypes.PublicWhiteboardDocumentQueryVariables
  > &
    ({ variables: SchemaTypes.PublicWhiteboardDocumentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PublicWhiteboardDocumentQuery, SchemaTypes.PublicWhiteboardDocumentQueryVariables>(
    PublicWhiteboardDocumentDocument,
    options
  );
}
export function usePublicWhiteboardDocumentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PublicWhiteboardDocumentQuery,
    SchemaTypes.PublicWhiteboardDocumentQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.PublicWhiteboardDocumentQuery,
    SchemaTypes.PublicWhiteboardDocumentQueryVariables
  >(PublicWhiteboardDocumentDocument, options);
}
// @ts-expect-error
export function usePublicWhiteboardDocumentSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.PublicWhiteboardDocumentQuery,
    SchemaTypes.PublicWhiteboardDocumentQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PublicWhiteboardDocumentQuery,
  SchemaTypes.PublicWhiteboardDocumentQueryVariables
>;
export function usePublicWhiteboardDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PublicWhiteboardDocumentQuery,
        SchemaTypes.PublicWhiteboardDocumentQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PublicWhiteboardDocumentQuery | undefined,
  SchemaTypes.PublicWhiteboardDocumentQueryVariables
>;
export function usePublicWhiteboardDocumentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PublicWhiteboardDocumentQuery,
        SchemaTypes.PublicWhiteboardDocumentQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.PublicWhiteboardDocumentQuery,
    SchemaTypes.PublicWhiteboardDocumentQueryVariables
  >(PublicWhiteboardDocumentDocument, options);
}
export type PublicWhiteboardDocumentQueryHookResult = ReturnType<typeof usePublicWhiteboardDocumentQuery>;
export type PublicWhiteboardDocumentLazyQueryHookResult = ReturnType<typeof usePublicWhiteboardDocumentLazyQuery>;
export type PublicWhiteboardDocumentSuspenseQueryHookResult = ReturnType<
  typeof usePublicWhiteboardDocumentSuspenseQuery
>;
export type PublicWhiteboardDocumentQueryResult = Apollo.QueryResult<
  SchemaTypes.PublicWhiteboardDocumentQuery,
  SchemaTypes.PublicWhiteboardDocumentQueryVariables
>;
export function refetchPublicWhiteboardDocumentQuery(variables: SchemaTypes.PublicWhiteboardDocumentQueryVariables) {
  return { query: PublicWhiteboardDocumentDocument, variables: variables };
}
export const WhiteboardGuestOffersDocument = gql`
    query WhiteboardGuestOffers($id: UUID!) {
  node(id: $id) {
    id
    ... on Document {
      offers {
        id
      }
    }
  }
}
    `;

/**
 * __useWhiteboardGuestOffersQuery__
 *
 * To run a query within a React component, call `useWhiteboardGuestOffersQuery` and pass it any options that fit your needs.
 * When your component renders, `useWhiteboardGuestOffersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useWhiteboardGuestOffersQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useWhiteboardGuestOffersQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.WhiteboardGuestOffersQuery,
    SchemaTypes.WhiteboardGuestOffersQueryVariables
  > &
    ({ variables: SchemaTypes.WhiteboardGuestOffersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.WhiteboardGuestOffersQuery, SchemaTypes.WhiteboardGuestOffersQueryVariables>(
    WhiteboardGuestOffersDocument,
    options
  );
}
export function useWhiteboardGuestOffersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.WhiteboardGuestOffersQuery,
    SchemaTypes.WhiteboardGuestOffersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.WhiteboardGuestOffersQuery, SchemaTypes.WhiteboardGuestOffersQueryVariables>(
    WhiteboardGuestOffersDocument,
    options
  );
}
// @ts-expect-error
export function useWhiteboardGuestOffersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.WhiteboardGuestOffersQuery,
    SchemaTypes.WhiteboardGuestOffersQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.WhiteboardGuestOffersQuery,
  SchemaTypes.WhiteboardGuestOffersQueryVariables
>;
export function useWhiteboardGuestOffersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.WhiteboardGuestOffersQuery,
        SchemaTypes.WhiteboardGuestOffersQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.WhiteboardGuestOffersQuery | undefined,
  SchemaTypes.WhiteboardGuestOffersQueryVariables
>;
export function useWhiteboardGuestOffersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.WhiteboardGuestOffersQuery,
        SchemaTypes.WhiteboardGuestOffersQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.WhiteboardGuestOffersQuery,
    SchemaTypes.WhiteboardGuestOffersQueryVariables
  >(WhiteboardGuestOffersDocument, options);
}
export type WhiteboardGuestOffersQueryHookResult = ReturnType<typeof useWhiteboardGuestOffersQuery>;
export type WhiteboardGuestOffersLazyQueryHookResult = ReturnType<typeof useWhiteboardGuestOffersLazyQuery>;
export type WhiteboardGuestOffersSuspenseQueryHookResult = ReturnType<typeof useWhiteboardGuestOffersSuspenseQuery>;
export type WhiteboardGuestOffersQueryResult = Apollo.QueryResult<
  SchemaTypes.WhiteboardGuestOffersQuery,
  SchemaTypes.WhiteboardGuestOffersQueryVariables
>;
export function refetchWhiteboardGuestOffersQuery(variables: SchemaTypes.WhiteboardGuestOffersQueryVariables) {
  return { query: WhiteboardGuestOffersDocument, variables: variables };
}
export const CreateWhiteboardGuestOfferDocument = gql`
    mutation CreateWhiteboardGuestOffer($target: UUID!) {
  createOffer(target: $target, role: "guest-contributor") {
    id
    offerToken
  }
}
    `;
export type CreateWhiteboardGuestOfferMutationFn = Apollo.MutationFunction<
  SchemaTypes.CreateWhiteboardGuestOfferMutation,
  SchemaTypes.CreateWhiteboardGuestOfferMutationVariables
>;

/**
 * __useCreateWhiteboardGuestOfferMutation__
 *
 * To run a mutation, you first call `useCreateWhiteboardGuestOfferMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateWhiteboardGuestOfferMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createWhiteboardGuestOfferMutation, { data, loading, error }] = useCreateWhiteboardGuestOfferMutation({
 *   variables: {
 *      target: // value for 'target'
 *   },
 * });
 */
export function useCreateWhiteboardGuestOfferMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CreateWhiteboardGuestOfferMutation,
    SchemaTypes.CreateWhiteboardGuestOfferMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CreateWhiteboardGuestOfferMutation,
    SchemaTypes.CreateWhiteboardGuestOfferMutationVariables
  >(CreateWhiteboardGuestOfferDocument, options);
}
export type CreateWhiteboardGuestOfferMutationHookResult = ReturnType<typeof useCreateWhiteboardGuestOfferMutation>;
export type CreateWhiteboardGuestOfferMutationResult =
  Apollo.MutationResult<SchemaTypes.CreateWhiteboardGuestOfferMutation>;
export type CreateWhiteboardGuestOfferMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CreateWhiteboardGuestOfferMutation,
  SchemaTypes.CreateWhiteboardGuestOfferMutationVariables
>;
export const RevokeWhiteboardGuestOfferDocument = gql`
    mutation RevokeWhiteboardGuestOffer($id: UUID!) {
  revokeOffer(id: $id) {
    request {
      id
    }
  }
}
    `;
export type RevokeWhiteboardGuestOfferMutationFn = Apollo.MutationFunction<
  SchemaTypes.RevokeWhiteboardGuestOfferMutation,
  SchemaTypes.RevokeWhiteboardGuestOfferMutationVariables
>;

/**
 * __useRevokeWhiteboardGuestOfferMutation__
 *
 * To run a mutation, you first call `useRevokeWhiteboardGuestOfferMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRevokeWhiteboardGuestOfferMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [revokeWhiteboardGuestOfferMutation, { data, loading, error }] = useRevokeWhiteboardGuestOfferMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useRevokeWhiteboardGuestOfferMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RevokeWhiteboardGuestOfferMutation,
    SchemaTypes.RevokeWhiteboardGuestOfferMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RevokeWhiteboardGuestOfferMutation,
    SchemaTypes.RevokeWhiteboardGuestOfferMutationVariables
  >(RevokeWhiteboardGuestOfferDocument, options);
}
export type RevokeWhiteboardGuestOfferMutationHookResult = ReturnType<typeof useRevokeWhiteboardGuestOfferMutation>;
export type RevokeWhiteboardGuestOfferMutationResult =
  Apollo.MutationResult<SchemaTypes.RevokeWhiteboardGuestOfferMutation>;
export type RevokeWhiteboardGuestOfferMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RevokeWhiteboardGuestOfferMutation,
  SchemaTypes.RevokeWhiteboardGuestOfferMutationVariables
>;
export const SendContactMessageDocument = gql`
    mutation SendContactMessage($actor: UUID!, $message: String!, $onBehalfOf: UUID) {
  sendContactMessage(actor: $actor, message: $message, onBehalfOf: $onBehalfOf)
}
    `;
export type SendContactMessageMutationFn = Apollo.MutationFunction<
  SchemaTypes.SendContactMessageMutation,
  SchemaTypes.SendContactMessageMutationVariables
>;

/**
 * __useSendContactMessageMutation__
 *
 * To run a mutation, you first call `useSendContactMessageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSendContactMessageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [sendContactMessageMutation, { data, loading, error }] = useSendContactMessageMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      message: // value for 'message'
 *      onBehalfOf: // value for 'onBehalfOf'
 *   },
 * });
 */
export function useSendContactMessageMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SendContactMessageMutation,
    SchemaTypes.SendContactMessageMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SendContactMessageMutation, SchemaTypes.SendContactMessageMutationVariables>(
    SendContactMessageDocument,
    options
  );
}
export type SendContactMessageMutationHookResult = ReturnType<typeof useSendContactMessageMutation>;
export type SendContactMessageMutationResult = Apollo.MutationResult<SchemaTypes.SendContactMessageMutation>;
export type SendContactMessageMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SendContactMessageMutation,
  SchemaTypes.SendContactMessageMutationVariables
>;
export const V2RespondToRequestDocument = gql`
    mutation V2RespondToRequest($id: UUID!, $event: String!) {
  respondToRequest(id: $id, event: $event) {
    request {
      id
      state
      availableEvents
      withheldRoles {
        role
        reason
      }
    }
  }
}
    `;
export type V2RespondToRequestMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2RespondToRequestMutation,
  SchemaTypes.V2RespondToRequestMutationVariables
>;

/**
 * __useV2RespondToRequestMutation__
 *
 * To run a mutation, you first call `useV2RespondToRequestMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2RespondToRequestMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2RespondToRequestMutation, { data, loading, error }] = useV2RespondToRequestMutation({
 *   variables: {
 *      id: // value for 'id'
 *      event: // value for 'event'
 *   },
 * });
 */
export function useV2RespondToRequestMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2RespondToRequestMutation,
    SchemaTypes.V2RespondToRequestMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2RespondToRequestMutation, SchemaTypes.V2RespondToRequestMutationVariables>(
    V2RespondToRequestDocument,
    options
  );
}
export type V2RespondToRequestMutationHookResult = ReturnType<typeof useV2RespondToRequestMutation>;
export type V2RespondToRequestMutationResult = Apollo.MutationResult<SchemaTypes.V2RespondToRequestMutation>;
export type V2RespondToRequestMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2RespondToRequestMutation,
  SchemaTypes.V2RespondToRequestMutationVariables
>;
export const ContributorRosterDocument = gql`
    query ContributorRoster($space: UUID!, $after: String) {
  members(
    resource: $space
    role: "member"
    actorType: "user"
    first: 100
    after: $after
  ) {
    edges {
      node {
        actor {
          id
          about {
            displayName
            description
            location
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useContributorRosterQuery__
 *
 * To run a query within a React component, call `useContributorRosterQuery` and pass it any options that fit your needs.
 * When your component renders, `useContributorRosterQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useContributorRosterQuery({
 *   variables: {
 *      space: // value for 'space'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useContributorRosterQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.ContributorRosterQuery,
    SchemaTypes.ContributorRosterQueryVariables
  > &
    ({ variables: SchemaTypes.ContributorRosterQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ContributorRosterQuery, SchemaTypes.ContributorRosterQueryVariables>(
    ContributorRosterDocument,
    options
  );
}
export function useContributorRosterLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ContributorRosterQuery,
    SchemaTypes.ContributorRosterQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ContributorRosterQuery, SchemaTypes.ContributorRosterQueryVariables>(
    ContributorRosterDocument,
    options
  );
}
// @ts-expect-error
export function useContributorRosterSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ContributorRosterQuery,
    SchemaTypes.ContributorRosterQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.ContributorRosterQuery, SchemaTypes.ContributorRosterQueryVariables>;
export function useContributorRosterSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ContributorRosterQuery, SchemaTypes.ContributorRosterQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ContributorRosterQuery | undefined,
  SchemaTypes.ContributorRosterQueryVariables
>;
export function useContributorRosterSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ContributorRosterQuery, SchemaTypes.ContributorRosterQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ContributorRosterQuery, SchemaTypes.ContributorRosterQueryVariables>(
    ContributorRosterDocument,
    options
  );
}
export type ContributorRosterQueryHookResult = ReturnType<typeof useContributorRosterQuery>;
export type ContributorRosterLazyQueryHookResult = ReturnType<typeof useContributorRosterLazyQuery>;
export type ContributorRosterSuspenseQueryHookResult = ReturnType<typeof useContributorRosterSuspenseQuery>;
export type ContributorRosterQueryResult = Apollo.QueryResult<
  SchemaTypes.ContributorRosterQuery,
  SchemaTypes.ContributorRosterQueryVariables
>;
export function refetchContributorRosterQuery(variables: SchemaTypes.ContributorRosterQueryVariables) {
  return { query: ContributorRosterDocument, variables: variables };
}
export const RemoveVcCommunityMembershipDocument = gql`
    mutation RemoveVcCommunityMembership($space: UUID!, $actor: UUID!) {
  leave(resource: $space, actor: $actor, role: "member") {
    node {
      id
    }
  }
}
    `;
export type RemoveVcCommunityMembershipMutationFn = Apollo.MutationFunction<
  SchemaTypes.RemoveVcCommunityMembershipMutation,
  SchemaTypes.RemoveVcCommunityMembershipMutationVariables
>;

/**
 * __useRemoveVcCommunityMembershipMutation__
 *
 * To run a mutation, you first call `useRemoveVcCommunityMembershipMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRemoveVcCommunityMembershipMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [removeVcCommunityMembershipMutation, { data, loading, error }] = useRemoveVcCommunityMembershipMutation({
 *   variables: {
 *      space: // value for 'space'
 *      actor: // value for 'actor'
 *   },
 * });
 */
export function useRemoveVcCommunityMembershipMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RemoveVcCommunityMembershipMutation,
    SchemaTypes.RemoveVcCommunityMembershipMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RemoveVcCommunityMembershipMutation,
    SchemaTypes.RemoveVcCommunityMembershipMutationVariables
  >(RemoveVcCommunityMembershipDocument, options);
}
export type RemoveVcCommunityMembershipMutationHookResult = ReturnType<typeof useRemoveVcCommunityMembershipMutation>;
export type RemoveVcCommunityMembershipMutationResult =
  Apollo.MutationResult<SchemaTypes.RemoveVcCommunityMembershipMutation>;
export type RemoveVcCommunityMembershipMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RemoveVcCommunityMembershipMutation,
  SchemaTypes.RemoveVcCommunityMembershipMutationVariables
>;
export const NativeOrganizationProfileDocument = gql`
    query NativeOrganizationProfile($id: UUID!, $signedIn: Boolean!, $withRf3: Boolean! = false) {
  node(id: $id) {
    id
    ... on Organization {
      url
      website @include(if: $withRf3)
      contactEmail @include(if: $withRf3)
      tags
      capabilities @include(if: $withRf3)
      verification @include(if: $withRf3)
      associateCount @include(if: $withRf3)
      about {
        displayName
        tagline
        description
        location
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
        references: facets(namespace: "core") {
          namespace
          name
          value
        }
      }
      can {
        privileges
        join
        apply
        invite
        message
      }
      applicationForm @include(if: $signedIn)
      membership @include(if: $signedIn) {
        status
        request {
          id
          direction
          state
          message
          roles
          createdBy {
            about {
              displayName
            }
          }
        }
      }
      associates @include(if: $withRf3) {
        id
        url
        about {
          displayName
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
      }
      spacesLed @include(if: $withRf3) {
        ...OrganizationProfileSpace
      }
      spacesMemberOf @include(if: $withRf3) {
        ...OrganizationProfileSpace
      }
    }
  }
}
    ${OrganizationProfileSpaceFragmentDoc}`;

/**
 * __useNativeOrganizationProfileQuery__
 *
 * To run a query within a React component, call `useNativeOrganizationProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeOrganizationProfileQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeOrganizationProfileQuery({
 *   variables: {
 *      id: // value for 'id'
 *      signedIn: // value for 'signedIn'
 *      withRf3: // value for 'withRf3'
 *   },
 * });
 */
export function useNativeOrganizationProfileQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeOrganizationProfileQuery,
    SchemaTypes.NativeOrganizationProfileQueryVariables
  > &
    ({ variables: SchemaTypes.NativeOrganizationProfileQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeOrganizationProfileQuery,
    SchemaTypes.NativeOrganizationProfileQueryVariables
  >(NativeOrganizationProfileDocument, options);
}
export function useNativeOrganizationProfileLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeOrganizationProfileQuery,
    SchemaTypes.NativeOrganizationProfileQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeOrganizationProfileQuery,
    SchemaTypes.NativeOrganizationProfileQueryVariables
  >(NativeOrganizationProfileDocument, options);
}
// @ts-expect-error
export function useNativeOrganizationProfileSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeOrganizationProfileQuery,
    SchemaTypes.NativeOrganizationProfileQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeOrganizationProfileQuery,
  SchemaTypes.NativeOrganizationProfileQueryVariables
>;
export function useNativeOrganizationProfileSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeOrganizationProfileQuery,
        SchemaTypes.NativeOrganizationProfileQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeOrganizationProfileQuery | undefined,
  SchemaTypes.NativeOrganizationProfileQueryVariables
>;
export function useNativeOrganizationProfileSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeOrganizationProfileQuery,
        SchemaTypes.NativeOrganizationProfileQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeOrganizationProfileQuery,
    SchemaTypes.NativeOrganizationProfileQueryVariables
  >(NativeOrganizationProfileDocument, options);
}
export type NativeOrganizationProfileQueryHookResult = ReturnType<typeof useNativeOrganizationProfileQuery>;
export type NativeOrganizationProfileLazyQueryHookResult = ReturnType<typeof useNativeOrganizationProfileLazyQuery>;
export type NativeOrganizationProfileSuspenseQueryHookResult = ReturnType<
  typeof useNativeOrganizationProfileSuspenseQuery
>;
export type NativeOrganizationProfileQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeOrganizationProfileQuery,
  SchemaTypes.NativeOrganizationProfileQueryVariables
>;
export function refetchNativeOrganizationProfileQuery(variables: SchemaTypes.NativeOrganizationProfileQueryVariables) {
  return { query: NativeOrganizationProfileDocument, variables: variables };
}
export const NativePublicProfileHostedDocument = gql`
    query NativePublicProfileHosted($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      hosted {
        ...PublicProfileHostedResources
      }
    }
    ... on Organization {
      hosted {
        ...PublicProfileHostedResources
      }
    }
  }
}
    ${PublicProfileHostedResourcesFragmentDoc}
${OrganizationHostedItemFragmentDoc}`;

/**
 * __useNativePublicProfileHostedQuery__
 *
 * To run a query within a React component, call `useNativePublicProfileHostedQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativePublicProfileHostedQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativePublicProfileHostedQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativePublicProfileHostedQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativePublicProfileHostedQuery,
    SchemaTypes.NativePublicProfileHostedQueryVariables
  > &
    ({ variables: SchemaTypes.NativePublicProfileHostedQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativePublicProfileHostedQuery,
    SchemaTypes.NativePublicProfileHostedQueryVariables
  >(NativePublicProfileHostedDocument, options);
}
export function useNativePublicProfileHostedLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativePublicProfileHostedQuery,
    SchemaTypes.NativePublicProfileHostedQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativePublicProfileHostedQuery,
    SchemaTypes.NativePublicProfileHostedQueryVariables
  >(NativePublicProfileHostedDocument, options);
}
// @ts-expect-error
export function useNativePublicProfileHostedSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativePublicProfileHostedQuery,
    SchemaTypes.NativePublicProfileHostedQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativePublicProfileHostedQuery,
  SchemaTypes.NativePublicProfileHostedQueryVariables
>;
export function useNativePublicProfileHostedSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativePublicProfileHostedQuery,
        SchemaTypes.NativePublicProfileHostedQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativePublicProfileHostedQuery | undefined,
  SchemaTypes.NativePublicProfileHostedQueryVariables
>;
export function useNativePublicProfileHostedSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativePublicProfileHostedQuery,
        SchemaTypes.NativePublicProfileHostedQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativePublicProfileHostedQuery,
    SchemaTypes.NativePublicProfileHostedQueryVariables
  >(NativePublicProfileHostedDocument, options);
}
export type NativePublicProfileHostedQueryHookResult = ReturnType<typeof useNativePublicProfileHostedQuery>;
export type NativePublicProfileHostedLazyQueryHookResult = ReturnType<typeof useNativePublicProfileHostedLazyQuery>;
export type NativePublicProfileHostedSuspenseQueryHookResult = ReturnType<
  typeof useNativePublicProfileHostedSuspenseQuery
>;
export type NativePublicProfileHostedQueryResult = Apollo.QueryResult<
  SchemaTypes.NativePublicProfileHostedQuery,
  SchemaTypes.NativePublicProfileHostedQueryVariables
>;
export function refetchNativePublicProfileHostedQuery(variables: SchemaTypes.NativePublicProfileHostedQueryVariables) {
  return { query: NativePublicProfileHostedDocument, variables: variables };
}
export const NativeCreateOrganizationDocument = gql`
    mutation NativeCreateOrganization($blueprint: JSON!, $handle: String) {
  createOrganization(blueprint: $blueprint, handle: $handle) {
    node {
      __typename
      id
      ... on Organization {
        url
      }
    }
  }
}
    `;
export type NativeCreateOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeCreateOrganizationMutation,
  SchemaTypes.NativeCreateOrganizationMutationVariables
>;

/**
 * __useNativeCreateOrganizationMutation__
 *
 * To run a mutation, you first call `useNativeCreateOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeCreateOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeCreateOrganizationMutation, { data, loading, error }] = useNativeCreateOrganizationMutation({
 *   variables: {
 *      blueprint: // value for 'blueprint'
 *      handle: // value for 'handle'
 *   },
 * });
 */
export function useNativeCreateOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeCreateOrganizationMutation,
    SchemaTypes.NativeCreateOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeCreateOrganizationMutation,
    SchemaTypes.NativeCreateOrganizationMutationVariables
  >(NativeCreateOrganizationDocument, options);
}
export type NativeCreateOrganizationMutationHookResult = ReturnType<typeof useNativeCreateOrganizationMutation>;
export type NativeCreateOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeCreateOrganizationMutation>;
export type NativeCreateOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeCreateOrganizationMutation,
  SchemaTypes.NativeCreateOrganizationMutationVariables
>;
export const V2PendingMembershipsDocument = gql`
    query V2PendingMemberships {
  viewer {
    id
    pendingInvitations {
      ...V2PendingMembershipRequest
      language
    }
    pendingApplications {
      ...V2PendingMembershipRequest
    }
  }
}
    ${V2PendingMembershipRequestFragmentDoc}`;

/**
 * __useV2PendingMembershipsQuery__
 *
 * To run a query within a React component, call `useV2PendingMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2PendingMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2PendingMembershipsQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2PendingMembershipsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2PendingMembershipsQuery,
    SchemaTypes.V2PendingMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2PendingMembershipsQuery, SchemaTypes.V2PendingMembershipsQueryVariables>(
    V2PendingMembershipsDocument,
    options
  );
}
export function useV2PendingMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2PendingMembershipsQuery,
    SchemaTypes.V2PendingMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2PendingMembershipsQuery, SchemaTypes.V2PendingMembershipsQueryVariables>(
    V2PendingMembershipsDocument,
    options
  );
}
// @ts-expect-error
export function useV2PendingMembershipsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2PendingMembershipsQuery,
    SchemaTypes.V2PendingMembershipsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2PendingMembershipsQuery, SchemaTypes.V2PendingMembershipsQueryVariables>;
export function useV2PendingMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2PendingMembershipsQuery,
        SchemaTypes.V2PendingMembershipsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2PendingMembershipsQuery | undefined,
  SchemaTypes.V2PendingMembershipsQueryVariables
>;
export function useV2PendingMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2PendingMembershipsQuery,
        SchemaTypes.V2PendingMembershipsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2PendingMembershipsQuery, SchemaTypes.V2PendingMembershipsQueryVariables>(
    V2PendingMembershipsDocument,
    options
  );
}
export type V2PendingMembershipsQueryHookResult = ReturnType<typeof useV2PendingMembershipsQuery>;
export type V2PendingMembershipsLazyQueryHookResult = ReturnType<typeof useV2PendingMembershipsLazyQuery>;
export type V2PendingMembershipsSuspenseQueryHookResult = ReturnType<typeof useV2PendingMembershipsSuspenseQuery>;
export type V2PendingMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2PendingMembershipsQuery,
  SchemaTypes.V2PendingMembershipsQueryVariables
>;
export function refetchV2PendingMembershipsQuery(variables?: SchemaTypes.V2PendingMembershipsQueryVariables) {
  return { query: V2PendingMembershipsDocument, variables: variables };
}
export const V2MembershipSnapshotDocument = gql`
    query V2MembershipSnapshot {
  viewer {
    id
    actor {
      id
      ... on User {
        memberships {
          roles
          space {
            id
          }
        }
      }
    }
    pendingInvitations {
      id
    }
  }
}
    `;

/**
 * __useV2MembershipSnapshotQuery__
 *
 * To run a query within a React component, call `useV2MembershipSnapshotQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2MembershipSnapshotQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2MembershipSnapshotQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2MembershipSnapshotQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2MembershipSnapshotQuery,
    SchemaTypes.V2MembershipSnapshotQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2MembershipSnapshotQuery, SchemaTypes.V2MembershipSnapshotQueryVariables>(
    V2MembershipSnapshotDocument,
    options
  );
}
export function useV2MembershipSnapshotLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2MembershipSnapshotQuery,
    SchemaTypes.V2MembershipSnapshotQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2MembershipSnapshotQuery, SchemaTypes.V2MembershipSnapshotQueryVariables>(
    V2MembershipSnapshotDocument,
    options
  );
}
// @ts-expect-error
export function useV2MembershipSnapshotSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2MembershipSnapshotQuery,
    SchemaTypes.V2MembershipSnapshotQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2MembershipSnapshotQuery, SchemaTypes.V2MembershipSnapshotQueryVariables>;
export function useV2MembershipSnapshotSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2MembershipSnapshotQuery,
        SchemaTypes.V2MembershipSnapshotQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2MembershipSnapshotQuery | undefined,
  SchemaTypes.V2MembershipSnapshotQueryVariables
>;
export function useV2MembershipSnapshotSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2MembershipSnapshotQuery,
        SchemaTypes.V2MembershipSnapshotQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2MembershipSnapshotQuery, SchemaTypes.V2MembershipSnapshotQueryVariables>(
    V2MembershipSnapshotDocument,
    options
  );
}
export type V2MembershipSnapshotQueryHookResult = ReturnType<typeof useV2MembershipSnapshotQuery>;
export type V2MembershipSnapshotLazyQueryHookResult = ReturnType<typeof useV2MembershipSnapshotLazyQuery>;
export type V2MembershipSnapshotSuspenseQueryHookResult = ReturnType<typeof useV2MembershipSnapshotSuspenseQuery>;
export type V2MembershipSnapshotQueryResult = Apollo.QueryResult<
  SchemaTypes.V2MembershipSnapshotQuery,
  SchemaTypes.V2MembershipSnapshotQueryVariables
>;
export function refetchV2MembershipSnapshotQuery(variables?: SchemaTypes.V2MembershipSnapshotQueryVariables) {
  return { query: V2MembershipSnapshotDocument, variables: variables };
}
export const V2UserSettingsFaceDocument = gql`
    query V2UserSettingsFace($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      settings
      notificationPrefs
    }
  }
}
    `;

/**
 * __useV2UserSettingsFaceQuery__
 *
 * To run a query within a React component, call `useV2UserSettingsFaceQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2UserSettingsFaceQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2UserSettingsFaceQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserSettingsFaceQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2UserSettingsFaceQuery,
    SchemaTypes.V2UserSettingsFaceQueryVariables
  > &
    ({ variables: SchemaTypes.V2UserSettingsFaceQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2UserSettingsFaceQuery, SchemaTypes.V2UserSettingsFaceQueryVariables>(
    V2UserSettingsFaceDocument,
    options
  );
}
export function useV2UserSettingsFaceLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2UserSettingsFaceQuery,
    SchemaTypes.V2UserSettingsFaceQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2UserSettingsFaceQuery, SchemaTypes.V2UserSettingsFaceQueryVariables>(
    V2UserSettingsFaceDocument,
    options
  );
}
// @ts-expect-error
export function useV2UserSettingsFaceSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2UserSettingsFaceQuery,
    SchemaTypes.V2UserSettingsFaceQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2UserSettingsFaceQuery, SchemaTypes.V2UserSettingsFaceQueryVariables>;
export function useV2UserSettingsFaceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2UserSettingsFaceQuery, SchemaTypes.V2UserSettingsFaceQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserSettingsFaceQuery | undefined,
  SchemaTypes.V2UserSettingsFaceQueryVariables
>;
export function useV2UserSettingsFaceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2UserSettingsFaceQuery, SchemaTypes.V2UserSettingsFaceQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2UserSettingsFaceQuery, SchemaTypes.V2UserSettingsFaceQueryVariables>(
    V2UserSettingsFaceDocument,
    options
  );
}
export type V2UserSettingsFaceQueryHookResult = ReturnType<typeof useV2UserSettingsFaceQuery>;
export type V2UserSettingsFaceLazyQueryHookResult = ReturnType<typeof useV2UserSettingsFaceLazyQuery>;
export type V2UserSettingsFaceSuspenseQueryHookResult = ReturnType<typeof useV2UserSettingsFaceSuspenseQuery>;
export type V2UserSettingsFaceQueryResult = Apollo.QueryResult<
  SchemaTypes.V2UserSettingsFaceQuery,
  SchemaTypes.V2UserSettingsFaceQueryVariables
>;
export function refetchV2UserSettingsFaceQuery(variables: SchemaTypes.V2UserSettingsFaceQueryVariables) {
  return { query: V2UserSettingsFaceDocument, variables: variables };
}
export const V2SaveNotificationPrefsDocument = gql`
    mutation V2SaveNotificationPrefs($id: UUID!, $value: JSON!) {
  setSettings(
    id: $id
    namespace: "core"
    name: "notification_prefs"
    value: $value
  ) {
    id
    notificationPrefs
  }
}
    `;
export type V2SaveNotificationPrefsMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SaveNotificationPrefsMutation,
  SchemaTypes.V2SaveNotificationPrefsMutationVariables
>;

/**
 * __useV2SaveNotificationPrefsMutation__
 *
 * To run a mutation, you first call `useV2SaveNotificationPrefsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SaveNotificationPrefsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SaveNotificationPrefsMutation, { data, loading, error }] = useV2SaveNotificationPrefsMutation({
 *   variables: {
 *      id: // value for 'id'
 *      value: // value for 'value'
 *   },
 * });
 */
export function useV2SaveNotificationPrefsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SaveNotificationPrefsMutation,
    SchemaTypes.V2SaveNotificationPrefsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2SaveNotificationPrefsMutation,
    SchemaTypes.V2SaveNotificationPrefsMutationVariables
  >(V2SaveNotificationPrefsDocument, options);
}
export type V2SaveNotificationPrefsMutationHookResult = ReturnType<typeof useV2SaveNotificationPrefsMutation>;
export type V2SaveNotificationPrefsMutationResult = Apollo.MutationResult<SchemaTypes.V2SaveNotificationPrefsMutation>;
export type V2SaveNotificationPrefsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SaveNotificationPrefsMutation,
  SchemaTypes.V2SaveNotificationPrefsMutationVariables
>;
export const V2VcIdentityDocument = gql`
    query V2VcIdentity($id: UUID!) {
  node(id: $id) {
    entityType
    ... on Agent {
      id
      url
      about {
        displayName
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      can {
        privileges
      }
    }
  }
}
    `;

/**
 * __useV2VcIdentityQuery__
 *
 * To run a query within a React component, call `useV2VcIdentityQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcIdentityQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcIdentityQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2VcIdentityQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables> &
    ({ variables: SchemaTypes.V2VcIdentityQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>(
    V2VcIdentityDocument,
    options
  );
}
export function useV2VcIdentityLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>(
    V2VcIdentityDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcIdentitySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>;
export function useV2VcIdentitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcIdentityQuery | undefined, SchemaTypes.V2VcIdentityQueryVariables>;
export function useV2VcIdentitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VcIdentityQuery, SchemaTypes.V2VcIdentityQueryVariables>(
    V2VcIdentityDocument,
    options
  );
}
export type V2VcIdentityQueryHookResult = ReturnType<typeof useV2VcIdentityQuery>;
export type V2VcIdentityLazyQueryHookResult = ReturnType<typeof useV2VcIdentityLazyQuery>;
export type V2VcIdentitySuspenseQueryHookResult = ReturnType<typeof useV2VcIdentitySuspenseQuery>;
export type V2VcIdentityQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcIdentityQuery,
  SchemaTypes.V2VcIdentityQueryVariables
>;
export function refetchV2VcIdentityQuery(variables: SchemaTypes.V2VcIdentityQueryVariables) {
  return { query: V2VcIdentityDocument, variables: variables };
}
export const V2VcProfileDocument = gql`
    query V2VcProfile($id: UUID!) {
  node(id: $id) {
    entityType
    ... on Agent {
      id
      url
      handle
      about {
        displayName
        tagline
        description
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      keywords
      links {
        id
        role
        uri
        title
        description
      }
      account {
        host {
          id
          url
          actorType
          about {
            displayName
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
      }
      knowledgeDescription
      knowledgeKind
      knowledge {
        id
        url
        about {
          displayName
        }
      }
      engine {
        name
      }
      modelCard {
        spaceUsage {
          modelCardEntry
          flags {
            name
            enabled
          }
        }
        monitoring {
          isUsageMonitoredByAlkemio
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
      }
      can {
        privileges
      }
    }
  }
  config {
    storage {
      maxFileSize
      allowedMime
    }
    visualConstraints {
      name
      aspectRatio
      minWidth
      maxWidth
      minHeight
      maxHeight
    }
  }
}
    `;

/**
 * __useV2VcProfileQuery__
 *
 * To run a query within a React component, call `useV2VcProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcProfileQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcProfileQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2VcProfileQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables> &
    ({ variables: SchemaTypes.V2VcProfileQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>(
    V2VcProfileDocument,
    options
  );
}
export function useV2VcProfileLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>(
    V2VcProfileDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcProfileSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>;
export function useV2VcProfileSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcProfileQuery | undefined, SchemaTypes.V2VcProfileQueryVariables>;
export function useV2VcProfileSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VcProfileQuery, SchemaTypes.V2VcProfileQueryVariables>(
    V2VcProfileDocument,
    options
  );
}
export type V2VcProfileQueryHookResult = ReturnType<typeof useV2VcProfileQuery>;
export type V2VcProfileLazyQueryHookResult = ReturnType<typeof useV2VcProfileLazyQuery>;
export type V2VcProfileSuspenseQueryHookResult = ReturnType<typeof useV2VcProfileSuspenseQuery>;
export type V2VcProfileQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcProfileQuery,
  SchemaTypes.V2VcProfileQueryVariables
>;
export function refetchV2VcProfileQuery(variables: SchemaTypes.V2VcProfileQueryVariables) {
  return { query: V2VcProfileDocument, variables: variables };
}
export const V2VcMembershipsDocument = gql`
    query V2VcMemberships($id: UUID!) {
  node(id: $id) {
    entityType
    ... on Agent {
      memberships {
        space {
          id
          url
          depth
          about {
            displayName
            tagline
            card: facets(namespace: "profile", names: ["card"]) {
              namespace
              name
              value
            }
          }
        }
      }
    }
  }
  viewer {
    pendingInvitations {
      ...V2PendingMembershipRequest
    }
  }
}
    ${V2PendingMembershipRequestFragmentDoc}`;

/**
 * __useV2VcMembershipsQuery__
 *
 * To run a query within a React component, call `useV2VcMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcMembershipsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2VcMembershipsQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables> &
    ({ variables: SchemaTypes.V2VcMembershipsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>(
    V2VcMembershipsDocument,
    options
  );
}
export function useV2VcMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>(
    V2VcMembershipsDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcMembershipsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcMembershipsQuery,
    SchemaTypes.V2VcMembershipsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>;
export function useV2VcMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcMembershipsQuery | undefined,
  SchemaTypes.V2VcMembershipsQueryVariables
>;
export function useV2VcMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VcMembershipsQuery, SchemaTypes.V2VcMembershipsQueryVariables>(
    V2VcMembershipsDocument,
    options
  );
}
export type V2VcMembershipsQueryHookResult = ReturnType<typeof useV2VcMembershipsQuery>;
export type V2VcMembershipsLazyQueryHookResult = ReturnType<typeof useV2VcMembershipsLazyQuery>;
export type V2VcMembershipsSuspenseQueryHookResult = ReturnType<typeof useV2VcMembershipsSuspenseQuery>;
export type V2VcMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcMembershipsQuery,
  SchemaTypes.V2VcMembershipsQueryVariables
>;
export function refetchV2VcMembershipsQuery(variables: SchemaTypes.V2VcMembershipsQueryVariables) {
  return { query: V2VcMembershipsDocument, variables: variables };
}
export const V2VcDiscoverySettingsDocument = gql`
    query V2VcDiscoverySettings($id: UUID!) {
  node(id: $id) {
    entityType
    ... on Agent {
      id
      listed
      searchVisibility
      knowledgeKind
      engine {
        name
      }
      config
      settings
    }
  }
}
    `;

/**
 * __useV2VcDiscoverySettingsQuery__
 *
 * To run a query within a React component, call `useV2VcDiscoverySettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcDiscoverySettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcDiscoverySettingsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2VcDiscoverySettingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2VcDiscoverySettingsQuery,
    SchemaTypes.V2VcDiscoverySettingsQueryVariables
  > &
    ({ variables: SchemaTypes.V2VcDiscoverySettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcDiscoverySettingsQuery, SchemaTypes.V2VcDiscoverySettingsQueryVariables>(
    V2VcDiscoverySettingsDocument,
    options
  );
}
export function useV2VcDiscoverySettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VcDiscoverySettingsQuery,
    SchemaTypes.V2VcDiscoverySettingsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcDiscoverySettingsQuery, SchemaTypes.V2VcDiscoverySettingsQueryVariables>(
    V2VcDiscoverySettingsDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcDiscoverySettingsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcDiscoverySettingsQuery,
    SchemaTypes.V2VcDiscoverySettingsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcDiscoverySettingsQuery,
  SchemaTypes.V2VcDiscoverySettingsQueryVariables
>;
export function useV2VcDiscoverySettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcDiscoverySettingsQuery,
        SchemaTypes.V2VcDiscoverySettingsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcDiscoverySettingsQuery | undefined,
  SchemaTypes.V2VcDiscoverySettingsQueryVariables
>;
export function useV2VcDiscoverySettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcDiscoverySettingsQuery,
        SchemaTypes.V2VcDiscoverySettingsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2VcDiscoverySettingsQuery,
    SchemaTypes.V2VcDiscoverySettingsQueryVariables
  >(V2VcDiscoverySettingsDocument, options);
}
export type V2VcDiscoverySettingsQueryHookResult = ReturnType<typeof useV2VcDiscoverySettingsQuery>;
export type V2VcDiscoverySettingsLazyQueryHookResult = ReturnType<typeof useV2VcDiscoverySettingsLazyQuery>;
export type V2VcDiscoverySettingsSuspenseQueryHookResult = ReturnType<typeof useV2VcDiscoverySettingsSuspenseQuery>;
export type V2VcDiscoverySettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcDiscoverySettingsQuery,
  SchemaTypes.V2VcDiscoverySettingsQueryVariables
>;
export function refetchV2VcDiscoverySettingsQuery(variables: SchemaTypes.V2VcDiscoverySettingsQueryVariables) {
  return { query: V2VcDiscoverySettingsDocument, variables: variables };
}
export const V2VcSavePromptGraphPolicyDocument = gql`
    mutation V2VcSavePromptGraphPolicy($id: UUID!, $value: JSON!) {
  setSettings(
    id: $id
    namespace: "core"
    name: "vc_platform_settings"
    value: $value
  ) {
    id
  }
}
    `;
export type V2VcSavePromptGraphPolicyMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2VcSavePromptGraphPolicyMutation,
  SchemaTypes.V2VcSavePromptGraphPolicyMutationVariables
>;

/**
 * __useV2VcSavePromptGraphPolicyMutation__
 *
 * To run a mutation, you first call `useV2VcSavePromptGraphPolicyMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2VcSavePromptGraphPolicyMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2VcSavePromptGraphPolicyMutation, { data, loading, error }] = useV2VcSavePromptGraphPolicyMutation({
 *   variables: {
 *      id: // value for 'id'
 *      value: // value for 'value'
 *   },
 * });
 */
export function useV2VcSavePromptGraphPolicyMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2VcSavePromptGraphPolicyMutation,
    SchemaTypes.V2VcSavePromptGraphPolicyMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2VcSavePromptGraphPolicyMutation,
    SchemaTypes.V2VcSavePromptGraphPolicyMutationVariables
  >(V2VcSavePromptGraphPolicyDocument, options);
}
export type V2VcSavePromptGraphPolicyMutationHookResult = ReturnType<typeof useV2VcSavePromptGraphPolicyMutation>;
export type V2VcSavePromptGraphPolicyMutationResult =
  Apollo.MutationResult<SchemaTypes.V2VcSavePromptGraphPolicyMutation>;
export type V2VcSavePromptGraphPolicyMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2VcSavePromptGraphPolicyMutation,
  SchemaTypes.V2VcSavePromptGraphPolicyMutationVariables
>;
export const V2VcUpdateAgentDocument = gql`
    mutation V2VcUpdateAgent($id: UUID!, $config: JSON, $knowledge: UUID, $listed: Boolean, $searchVisibility: SearchVisibility) {
  updateAgent(
    id: $id
    config: $config
    knowledge: $knowledge
    listed: $listed
    searchVisibility: $searchVisibility
  ) {
    id
  }
}
    `;
export type V2VcUpdateAgentMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2VcUpdateAgentMutation,
  SchemaTypes.V2VcUpdateAgentMutationVariables
>;

/**
 * __useV2VcUpdateAgentMutation__
 *
 * To run a mutation, you first call `useV2VcUpdateAgentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2VcUpdateAgentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2VcUpdateAgentMutation, { data, loading, error }] = useV2VcUpdateAgentMutation({
 *   variables: {
 *      id: // value for 'id'
 *      config: // value for 'config'
 *      knowledge: // value for 'knowledge'
 *      listed: // value for 'listed'
 *      searchVisibility: // value for 'searchVisibility'
 *   },
 * });
 */
export function useV2VcUpdateAgentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2VcUpdateAgentMutation,
    SchemaTypes.V2VcUpdateAgentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2VcUpdateAgentMutation, SchemaTypes.V2VcUpdateAgentMutationVariables>(
    V2VcUpdateAgentDocument,
    options
  );
}
export type V2VcUpdateAgentMutationHookResult = ReturnType<typeof useV2VcUpdateAgentMutation>;
export type V2VcUpdateAgentMutationResult = Apollo.MutationResult<SchemaTypes.V2VcUpdateAgentMutation>;
export type V2VcUpdateAgentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2VcUpdateAgentMutation,
  SchemaTypes.V2VcUpdateAgentMutationVariables
>;
export const V2VcCreateAgentDocument = gql`
    mutation V2VcCreateAgent($account: UUID!, $blueprint: JSON!) {
  createAgent(account: $account, blueprint: $blueprint) {
    node {
      id
      entityType
      ... on Agent {
        url
      }
    }
  }
}
    `;
export type V2VcCreateAgentMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2VcCreateAgentMutation,
  SchemaTypes.V2VcCreateAgentMutationVariables
>;

/**
 * __useV2VcCreateAgentMutation__
 *
 * To run a mutation, you first call `useV2VcCreateAgentMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2VcCreateAgentMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2VcCreateAgentMutation, { data, loading, error }] = useV2VcCreateAgentMutation({
 *   variables: {
 *      account: // value for 'account'
 *      blueprint: // value for 'blueprint'
 *   },
 * });
 */
export function useV2VcCreateAgentMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2VcCreateAgentMutation,
    SchemaTypes.V2VcCreateAgentMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2VcCreateAgentMutation, SchemaTypes.V2VcCreateAgentMutationVariables>(
    V2VcCreateAgentDocument,
    options
  );
}
export type V2VcCreateAgentMutationHookResult = ReturnType<typeof useV2VcCreateAgentMutation>;
export type V2VcCreateAgentMutationResult = Apollo.MutationResult<SchemaTypes.V2VcCreateAgentMutation>;
export type V2VcCreateAgentMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2VcCreateAgentMutation,
  SchemaTypes.V2VcCreateAgentMutationVariables
>;
export const V2VcOwnedKnowledgeDocument = gql`
    query V2VcOwnedKnowledge($id: UUID!) {
  subtree(root: $id, maxDepth: 1, types: ["knowledge_base"], first: 1) {
    edges {
      node {
        id
        entityType
        ... on GenericNode {
          about {
            description
          }
          privileges
        }
      }
    }
  }
}
    `;

/**
 * __useV2VcOwnedKnowledgeQuery__
 *
 * To run a query within a React component, call `useV2VcOwnedKnowledgeQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcOwnedKnowledgeQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcOwnedKnowledgeQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2VcOwnedKnowledgeQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2VcOwnedKnowledgeQuery,
    SchemaTypes.V2VcOwnedKnowledgeQueryVariables
  > &
    ({ variables: SchemaTypes.V2VcOwnedKnowledgeQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcOwnedKnowledgeQuery, SchemaTypes.V2VcOwnedKnowledgeQueryVariables>(
    V2VcOwnedKnowledgeDocument,
    options
  );
}
export function useV2VcOwnedKnowledgeLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VcOwnedKnowledgeQuery,
    SchemaTypes.V2VcOwnedKnowledgeQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcOwnedKnowledgeQuery, SchemaTypes.V2VcOwnedKnowledgeQueryVariables>(
    V2VcOwnedKnowledgeDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcOwnedKnowledgeSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcOwnedKnowledgeQuery,
    SchemaTypes.V2VcOwnedKnowledgeQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcOwnedKnowledgeQuery, SchemaTypes.V2VcOwnedKnowledgeQueryVariables>;
export function useV2VcOwnedKnowledgeSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcOwnedKnowledgeQuery, SchemaTypes.V2VcOwnedKnowledgeQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcOwnedKnowledgeQuery | undefined,
  SchemaTypes.V2VcOwnedKnowledgeQueryVariables
>;
export function useV2VcOwnedKnowledgeSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcOwnedKnowledgeQuery, SchemaTypes.V2VcOwnedKnowledgeQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VcOwnedKnowledgeQuery, SchemaTypes.V2VcOwnedKnowledgeQueryVariables>(
    V2VcOwnedKnowledgeDocument,
    options
  );
}
export type V2VcOwnedKnowledgeQueryHookResult = ReturnType<typeof useV2VcOwnedKnowledgeQuery>;
export type V2VcOwnedKnowledgeLazyQueryHookResult = ReturnType<typeof useV2VcOwnedKnowledgeLazyQuery>;
export type V2VcOwnedKnowledgeSuspenseQueryHookResult = ReturnType<typeof useV2VcOwnedKnowledgeSuspenseQuery>;
export type V2VcOwnedKnowledgeQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcOwnedKnowledgeQuery,
  SchemaTypes.V2VcOwnedKnowledgeQueryVariables
>;
export function refetchV2VcOwnedKnowledgeQuery(variables: SchemaTypes.V2VcOwnedKnowledgeQueryVariables) {
  return { query: V2VcOwnedKnowledgeDocument, variables: variables };
}
export const NativeHubByIdDocument = gql`
    query NativeHubById($id: UUID!) {
  node(id: $id) {
    id
    ...NativeHubDetails
  }
}
    ${NativeHubDetailsFragmentDoc}
${NativeSpaceCardFragmentDoc}
${NativeInnovationPackCardFragmentDoc}`;

/**
 * __useNativeHubByIdQuery__
 *
 * To run a query within a React component, call `useNativeHubByIdQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeHubByIdQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeHubByIdQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeHubByIdQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables> &
    ({ variables: SchemaTypes.NativeHubByIdQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>(
    NativeHubByIdDocument,
    options
  );
}
export function useNativeHubByIdLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>(
    NativeHubByIdDocument,
    options
  );
}
// @ts-expect-error
export function useNativeHubByIdSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>;
export function useNativeHubByIdSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeHubByIdQuery | undefined, SchemaTypes.NativeHubByIdQueryVariables>;
export function useNativeHubByIdSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeHubByIdQuery, SchemaTypes.NativeHubByIdQueryVariables>(
    NativeHubByIdDocument,
    options
  );
}
export type NativeHubByIdQueryHookResult = ReturnType<typeof useNativeHubByIdQuery>;
export type NativeHubByIdLazyQueryHookResult = ReturnType<typeof useNativeHubByIdLazyQuery>;
export type NativeHubByIdSuspenseQueryHookResult = ReturnType<typeof useNativeHubByIdSuspenseQuery>;
export type NativeHubByIdQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeHubByIdQuery,
  SchemaTypes.NativeHubByIdQueryVariables
>;
export function refetchNativeHubByIdQuery(variables: SchemaTypes.NativeHubByIdQueryVariables) {
  return { query: NativeHubByIdDocument, variables: variables };
}
export const NativeHubRibbonDocument = gql`
    query NativeHubRibbon($origin: String!) {
  resolve(url: $origin) {
    homepage {
      id
      about {
        displayName
      }
    }
  }
}
    `;

/**
 * __useNativeHubRibbonQuery__
 *
 * To run a query within a React component, call `useNativeHubRibbonQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeHubRibbonQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeHubRibbonQuery({
 *   variables: {
 *      origin: // value for 'origin'
 *   },
 * });
 */
export function useNativeHubRibbonQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables> &
    ({ variables: SchemaTypes.NativeHubRibbonQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>(
    NativeHubRibbonDocument,
    options
  );
}
export function useNativeHubRibbonLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>(
    NativeHubRibbonDocument,
    options
  );
}
// @ts-expect-error
export function useNativeHubRibbonSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeHubRibbonQuery,
    SchemaTypes.NativeHubRibbonQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>;
export function useNativeHubRibbonSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeHubRibbonQuery | undefined,
  SchemaTypes.NativeHubRibbonQueryVariables
>;
export function useNativeHubRibbonSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeHubRibbonQuery, SchemaTypes.NativeHubRibbonQueryVariables>(
    NativeHubRibbonDocument,
    options
  );
}
export type NativeHubRibbonQueryHookResult = ReturnType<typeof useNativeHubRibbonQuery>;
export type NativeHubRibbonLazyQueryHookResult = ReturnType<typeof useNativeHubRibbonLazyQuery>;
export type NativeHubRibbonSuspenseQueryHookResult = ReturnType<typeof useNativeHubRibbonSuspenseQuery>;
export type NativeHubRibbonQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeHubRibbonQuery,
  SchemaTypes.NativeHubRibbonQueryVariables
>;
export function refetchNativeHubRibbonQuery(variables: SchemaTypes.NativeHubRibbonQueryVariables) {
  return { query: NativeHubRibbonDocument, variables: variables };
}
export const NativeHubSpacesDocument = gql`
    query NativeHubSpaces($status: [SpaceStatus!], $after: String) {
  spaces(filter: {depths: [0], status: $status}, first: 100, after: $after) {
    edges {
      node {
        ...NativeSpaceCard
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${NativeSpaceCardFragmentDoc}`;

/**
 * __useNativeHubSpacesQuery__
 *
 * To run a query within a React component, call `useNativeHubSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeHubSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeHubSpacesQuery({
 *   variables: {
 *      status: // value for 'status'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useNativeHubSpacesQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>(
    NativeHubSpacesDocument,
    options
  );
}
export function useNativeHubSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>(
    NativeHubSpacesDocument,
    options
  );
}
// @ts-expect-error
export function useNativeHubSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeHubSpacesQuery,
    SchemaTypes.NativeHubSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>;
export function useNativeHubSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeHubSpacesQuery | undefined,
  SchemaTypes.NativeHubSpacesQueryVariables
>;
export function useNativeHubSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeHubSpacesQuery, SchemaTypes.NativeHubSpacesQueryVariables>(
    NativeHubSpacesDocument,
    options
  );
}
export type NativeHubSpacesQueryHookResult = ReturnType<typeof useNativeHubSpacesQuery>;
export type NativeHubSpacesLazyQueryHookResult = ReturnType<typeof useNativeHubSpacesLazyQuery>;
export type NativeHubSpacesSuspenseQueryHookResult = ReturnType<typeof useNativeHubSpacesSuspenseQuery>;
export type NativeHubSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeHubSpacesQuery,
  SchemaTypes.NativeHubSpacesQueryVariables
>;
export function refetchNativeHubSpacesQuery(variables?: SchemaTypes.NativeHubSpacesQueryVariables) {
  return { query: NativeHubSpacesDocument, variables: variables };
}
export const NativeHubAccountResourcesDocument = gql`
    query NativeHubAccountResources($host: UUID!) {
  node(id: $host) {
    id
    ... on Actor {
      account {
        id
        hosted {
          spaces {
            id
            about {
              ...NativeHubCandidateAbout
            }
          }
          packs {
            id
            about {
              ...NativeHubCandidateAbout
            }
          }
          agents {
            id
            about {
              ...NativeHubCandidateAbout
            }
          }
        }
      }
    }
  }
}
    ${NativeHubCandidateAboutFragmentDoc}`;

/**
 * __useNativeHubAccountResourcesQuery__
 *
 * To run a query within a React component, call `useNativeHubAccountResourcesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeHubAccountResourcesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeHubAccountResourcesQuery({
 *   variables: {
 *      host: // value for 'host'
 *   },
 * });
 */
export function useNativeHubAccountResourcesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeHubAccountResourcesQuery,
    SchemaTypes.NativeHubAccountResourcesQueryVariables
  > &
    ({ variables: SchemaTypes.NativeHubAccountResourcesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeHubAccountResourcesQuery,
    SchemaTypes.NativeHubAccountResourcesQueryVariables
  >(NativeHubAccountResourcesDocument, options);
}
export function useNativeHubAccountResourcesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeHubAccountResourcesQuery,
    SchemaTypes.NativeHubAccountResourcesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeHubAccountResourcesQuery,
    SchemaTypes.NativeHubAccountResourcesQueryVariables
  >(NativeHubAccountResourcesDocument, options);
}
// @ts-expect-error
export function useNativeHubAccountResourcesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeHubAccountResourcesQuery,
    SchemaTypes.NativeHubAccountResourcesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeHubAccountResourcesQuery,
  SchemaTypes.NativeHubAccountResourcesQueryVariables
>;
export function useNativeHubAccountResourcesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeHubAccountResourcesQuery,
        SchemaTypes.NativeHubAccountResourcesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeHubAccountResourcesQuery | undefined,
  SchemaTypes.NativeHubAccountResourcesQueryVariables
>;
export function useNativeHubAccountResourcesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeHubAccountResourcesQuery,
        SchemaTypes.NativeHubAccountResourcesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeHubAccountResourcesQuery,
    SchemaTypes.NativeHubAccountResourcesQueryVariables
  >(NativeHubAccountResourcesDocument, options);
}
export type NativeHubAccountResourcesQueryHookResult = ReturnType<typeof useNativeHubAccountResourcesQuery>;
export type NativeHubAccountResourcesLazyQueryHookResult = ReturnType<typeof useNativeHubAccountResourcesLazyQuery>;
export type NativeHubAccountResourcesSuspenseQueryHookResult = ReturnType<
  typeof useNativeHubAccountResourcesSuspenseQuery
>;
export type NativeHubAccountResourcesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeHubAccountResourcesQuery,
  SchemaTypes.NativeHubAccountResourcesQueryVariables
>;
export function refetchNativeHubAccountResourcesQuery(variables: SchemaTypes.NativeHubAccountResourcesQueryVariables) {
  return { query: NativeHubAccountResourcesDocument, variables: variables };
}
export const NativeHubSetCuratedDocument = gql`
    mutation NativeHubSetCurated($owner: UUID!, $targets: [UUID!]!) {
  setReferences(owner: $owner, role: "item", targets: $targets) {
    id
    ...NativeHubDetails
  }
}
    ${NativeHubDetailsFragmentDoc}
${NativeSpaceCardFragmentDoc}
${NativeInnovationPackCardFragmentDoc}`;
export type NativeHubSetCuratedMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeHubSetCuratedMutation,
  SchemaTypes.NativeHubSetCuratedMutationVariables
>;

/**
 * __useNativeHubSetCuratedMutation__
 *
 * To run a mutation, you first call `useNativeHubSetCuratedMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeHubSetCuratedMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeHubSetCuratedMutation, { data, loading, error }] = useNativeHubSetCuratedMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      targets: // value for 'targets'
 *   },
 * });
 */
export function useNativeHubSetCuratedMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeHubSetCuratedMutation,
    SchemaTypes.NativeHubSetCuratedMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.NativeHubSetCuratedMutation, SchemaTypes.NativeHubSetCuratedMutationVariables>(
    NativeHubSetCuratedDocument,
    options
  );
}
export type NativeHubSetCuratedMutationHookResult = ReturnType<typeof useNativeHubSetCuratedMutation>;
export type NativeHubSetCuratedMutationResult = Apollo.MutationResult<SchemaTypes.NativeHubSetCuratedMutation>;
export type NativeHubSetCuratedMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeHubSetCuratedMutation,
  SchemaTypes.NativeHubSetCuratedMutationVariables
>;
export const NativeHubResourceUrlDocument = gql`
    query NativeHubResourceUrl($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      entityType
      ... on Space {
        depth
      }
    }
  }
}
    `;

/**
 * __useNativeHubResourceUrlQuery__
 *
 * To run a query within a React component, call `useNativeHubResourceUrlQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeHubResourceUrlQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeHubResourceUrlQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useNativeHubResourceUrlQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeHubResourceUrlQuery,
    SchemaTypes.NativeHubResourceUrlQueryVariables
  > &
    ({ variables: SchemaTypes.NativeHubResourceUrlQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeHubResourceUrlQuery, SchemaTypes.NativeHubResourceUrlQueryVariables>(
    NativeHubResourceUrlDocument,
    options
  );
}
export function useNativeHubResourceUrlLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeHubResourceUrlQuery,
    SchemaTypes.NativeHubResourceUrlQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeHubResourceUrlQuery, SchemaTypes.NativeHubResourceUrlQueryVariables>(
    NativeHubResourceUrlDocument,
    options
  );
}
// @ts-expect-error
export function useNativeHubResourceUrlSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeHubResourceUrlQuery,
    SchemaTypes.NativeHubResourceUrlQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeHubResourceUrlQuery, SchemaTypes.NativeHubResourceUrlQueryVariables>;
export function useNativeHubResourceUrlSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeHubResourceUrlQuery,
        SchemaTypes.NativeHubResourceUrlQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeHubResourceUrlQuery | undefined,
  SchemaTypes.NativeHubResourceUrlQueryVariables
>;
export function useNativeHubResourceUrlSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeHubResourceUrlQuery,
        SchemaTypes.NativeHubResourceUrlQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeHubResourceUrlQuery, SchemaTypes.NativeHubResourceUrlQueryVariables>(
    NativeHubResourceUrlDocument,
    options
  );
}
export type NativeHubResourceUrlQueryHookResult = ReturnType<typeof useNativeHubResourceUrlQuery>;
export type NativeHubResourceUrlLazyQueryHookResult = ReturnType<typeof useNativeHubResourceUrlLazyQuery>;
export type NativeHubResourceUrlSuspenseQueryHookResult = ReturnType<typeof useNativeHubResourceUrlSuspenseQuery>;
export type NativeHubResourceUrlQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeHubResourceUrlQuery,
  SchemaTypes.NativeHubResourceUrlQueryVariables
>;
export function refetchNativeHubResourceUrlQuery(variables: SchemaTypes.NativeHubResourceUrlQueryVariables) {
  return { query: NativeHubResourceUrlDocument, variables: variables };
}
export const NativeConfigurationDocument = gql`
    query NativeConfiguration {
  config {
    ...NativeStartupConfig
  }
}
    ${NativeStartupConfigFragmentDoc}`;

/**
 * __useNativeConfigurationQuery__
 *
 * To run a query within a React component, call `useNativeConfigurationQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeConfigurationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeConfigurationQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeConfigurationQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativeConfigurationQuery,
    SchemaTypes.NativeConfigurationQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeConfigurationQuery, SchemaTypes.NativeConfigurationQueryVariables>(
    NativeConfigurationDocument,
    options
  );
}
export function useNativeConfigurationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeConfigurationQuery,
    SchemaTypes.NativeConfigurationQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeConfigurationQuery, SchemaTypes.NativeConfigurationQueryVariables>(
    NativeConfigurationDocument,
    options
  );
}
// @ts-expect-error
export function useNativeConfigurationSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeConfigurationQuery,
    SchemaTypes.NativeConfigurationQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeConfigurationQuery, SchemaTypes.NativeConfigurationQueryVariables>;
export function useNativeConfigurationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeConfigurationQuery,
        SchemaTypes.NativeConfigurationQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeConfigurationQuery | undefined,
  SchemaTypes.NativeConfigurationQueryVariables
>;
export function useNativeConfigurationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeConfigurationQuery,
        SchemaTypes.NativeConfigurationQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeConfigurationQuery, SchemaTypes.NativeConfigurationQueryVariables>(
    NativeConfigurationDocument,
    options
  );
}
export type NativeConfigurationQueryHookResult = ReturnType<typeof useNativeConfigurationQuery>;
export type NativeConfigurationLazyQueryHookResult = ReturnType<typeof useNativeConfigurationLazyQuery>;
export type NativeConfigurationSuspenseQueryHookResult = ReturnType<typeof useNativeConfigurationSuspenseQuery>;
export type NativeConfigurationQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeConfigurationQuery,
  SchemaTypes.NativeConfigurationQueryVariables
>;
export function refetchNativeConfigurationQuery(variables?: SchemaTypes.NativeConfigurationQueryVariables) {
  return { query: NativeConfigurationDocument, variables: variables };
}
export const NativeGuidancePointerDocument = gql`
    query NativeGuidancePointer {
  config {
    pointers {
      guidanceVirtualContributor
    }
  }
}
    `;

/**
 * __useNativeGuidancePointerQuery__
 *
 * To run a query within a React component, call `useNativeGuidancePointerQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeGuidancePointerQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeGuidancePointerQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeGuidancePointerQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativeGuidancePointerQuery,
    SchemaTypes.NativeGuidancePointerQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeGuidancePointerQuery, SchemaTypes.NativeGuidancePointerQueryVariables>(
    NativeGuidancePointerDocument,
    options
  );
}
export function useNativeGuidancePointerLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeGuidancePointerQuery,
    SchemaTypes.NativeGuidancePointerQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeGuidancePointerQuery, SchemaTypes.NativeGuidancePointerQueryVariables>(
    NativeGuidancePointerDocument,
    options
  );
}
// @ts-expect-error
export function useNativeGuidancePointerSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeGuidancePointerQuery,
    SchemaTypes.NativeGuidancePointerQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeGuidancePointerQuery,
  SchemaTypes.NativeGuidancePointerQueryVariables
>;
export function useNativeGuidancePointerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeGuidancePointerQuery,
        SchemaTypes.NativeGuidancePointerQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeGuidancePointerQuery | undefined,
  SchemaTypes.NativeGuidancePointerQueryVariables
>;
export function useNativeGuidancePointerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeGuidancePointerQuery,
        SchemaTypes.NativeGuidancePointerQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeGuidancePointerQuery,
    SchemaTypes.NativeGuidancePointerQueryVariables
  >(NativeGuidancePointerDocument, options);
}
export type NativeGuidancePointerQueryHookResult = ReturnType<typeof useNativeGuidancePointerQuery>;
export type NativeGuidancePointerLazyQueryHookResult = ReturnType<typeof useNativeGuidancePointerLazyQuery>;
export type NativeGuidancePointerSuspenseQueryHookResult = ReturnType<typeof useNativeGuidancePointerSuspenseQuery>;
export type NativeGuidancePointerQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeGuidancePointerQuery,
  SchemaTypes.NativeGuidancePointerQueryVariables
>;
export function refetchNativeGuidancePointerQuery(variables?: SchemaTypes.NativeGuidancePointerQueryVariables) {
  return { query: NativeGuidancePointerDocument, variables: variables };
}
export const HomeRedirectMembershipsDocument = gql`
    query HomeRedirectMemberships {
  viewer {
    id
    actor {
      id
      ... on User {
        memberships {
          space {
            id
            depth
            url
          }
        }
      }
    }
  }
}
    `;

/**
 * __useHomeRedirectMembershipsQuery__
 *
 * To run a query within a React component, call `useHomeRedirectMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useHomeRedirectMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useHomeRedirectMembershipsQuery({
 *   variables: {
 *   },
 * });
 */
export function useHomeRedirectMembershipsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.HomeRedirectMembershipsQuery,
    SchemaTypes.HomeRedirectMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.HomeRedirectMembershipsQuery, SchemaTypes.HomeRedirectMembershipsQueryVariables>(
    HomeRedirectMembershipsDocument,
    options
  );
}
export function useHomeRedirectMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.HomeRedirectMembershipsQuery,
    SchemaTypes.HomeRedirectMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.HomeRedirectMembershipsQuery,
    SchemaTypes.HomeRedirectMembershipsQueryVariables
  >(HomeRedirectMembershipsDocument, options);
}
// @ts-expect-error
export function useHomeRedirectMembershipsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.HomeRedirectMembershipsQuery,
    SchemaTypes.HomeRedirectMembershipsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.HomeRedirectMembershipsQuery,
  SchemaTypes.HomeRedirectMembershipsQueryVariables
>;
export function useHomeRedirectMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.HomeRedirectMembershipsQuery,
        SchemaTypes.HomeRedirectMembershipsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.HomeRedirectMembershipsQuery | undefined,
  SchemaTypes.HomeRedirectMembershipsQueryVariables
>;
export function useHomeRedirectMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.HomeRedirectMembershipsQuery,
        SchemaTypes.HomeRedirectMembershipsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.HomeRedirectMembershipsQuery,
    SchemaTypes.HomeRedirectMembershipsQueryVariables
  >(HomeRedirectMembershipsDocument, options);
}
export type HomeRedirectMembershipsQueryHookResult = ReturnType<typeof useHomeRedirectMembershipsQuery>;
export type HomeRedirectMembershipsLazyQueryHookResult = ReturnType<typeof useHomeRedirectMembershipsLazyQuery>;
export type HomeRedirectMembershipsSuspenseQueryHookResult = ReturnType<typeof useHomeRedirectMembershipsSuspenseQuery>;
export type HomeRedirectMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.HomeRedirectMembershipsQuery,
  SchemaTypes.HomeRedirectMembershipsQueryVariables
>;
export function refetchHomeRedirectMembershipsQuery(variables?: SchemaTypes.HomeRedirectMembershipsQueryVariables) {
  return { query: HomeRedirectMembershipsDocument, variables: variables };
}
export const NativeAdminCataloguesDocument = gql`
    query NativeAdminCatalogues($filter: LibraryFilter!, $first: Int!, $after: String) {
  library(filter: $filter, first: $first, after: $after) {
    edges {
      node {
        __typename
        id
        ... on InnovationPack {
          url
          about {
            displayName
          }
          host {
            about {
              displayName
            }
          }
          listed
          searchVisibility
          can {
            delete
          }
          promote
        }
        ... on InnovationHub {
          url
          about {
            displayName
          }
          host {
            about {
              displayName
            }
          }
          listed
          searchVisibility
          can {
            delete
          }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}
    `;

/**
 * __useNativeAdminCataloguesQuery__
 *
 * To run a query within a React component, call `useNativeAdminCataloguesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminCataloguesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminCataloguesQuery({
 *   variables: {
 *      filter: // value for 'filter'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useNativeAdminCataloguesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeAdminCataloguesQuery,
    SchemaTypes.NativeAdminCataloguesQueryVariables
  > &
    ({ variables: SchemaTypes.NativeAdminCataloguesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminCataloguesQuery, SchemaTypes.NativeAdminCataloguesQueryVariables>(
    NativeAdminCataloguesDocument,
    options
  );
}
export function useNativeAdminCataloguesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminCataloguesQuery,
    SchemaTypes.NativeAdminCataloguesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeAdminCataloguesQuery, SchemaTypes.NativeAdminCataloguesQueryVariables>(
    NativeAdminCataloguesDocument,
    options
  );
}
// @ts-expect-error
export function useNativeAdminCataloguesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminCataloguesQuery,
    SchemaTypes.NativeAdminCataloguesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminCataloguesQuery,
  SchemaTypes.NativeAdminCataloguesQueryVariables
>;
export function useNativeAdminCataloguesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminCataloguesQuery,
        SchemaTypes.NativeAdminCataloguesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminCataloguesQuery | undefined,
  SchemaTypes.NativeAdminCataloguesQueryVariables
>;
export function useNativeAdminCataloguesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminCataloguesQuery,
        SchemaTypes.NativeAdminCataloguesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAdminCataloguesQuery,
    SchemaTypes.NativeAdminCataloguesQueryVariables
  >(NativeAdminCataloguesDocument, options);
}
export type NativeAdminCataloguesQueryHookResult = ReturnType<typeof useNativeAdminCataloguesQuery>;
export type NativeAdminCataloguesLazyQueryHookResult = ReturnType<typeof useNativeAdminCataloguesLazyQuery>;
export type NativeAdminCataloguesSuspenseQueryHookResult = ReturnType<typeof useNativeAdminCataloguesSuspenseQuery>;
export type NativeAdminCataloguesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminCataloguesQuery,
  SchemaTypes.NativeAdminCataloguesQueryVariables
>;
export function refetchNativeAdminCataloguesQuery(variables: SchemaTypes.NativeAdminCataloguesQueryVariables) {
  return { query: NativeAdminCataloguesDocument, variables: variables };
}
export const SetPromotionDocument = gql`
    mutation SetPromotion($id: UUID!, $promote: Boolean!) {
  setPromotion(id: $id, promote: $promote) {
    id
    promote
  }
}
    `;
export type SetPromotionMutationFn = Apollo.MutationFunction<
  SchemaTypes.SetPromotionMutation,
  SchemaTypes.SetPromotionMutationVariables
>;

/**
 * __useSetPromotionMutation__
 *
 * To run a mutation, you first call `useSetPromotionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetPromotionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setPromotionMutation, { data, loading, error }] = useSetPromotionMutation({
 *   variables: {
 *      id: // value for 'id'
 *      promote: // value for 'promote'
 *   },
 * });
 */
export function useSetPromotionMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.SetPromotionMutation, SchemaTypes.SetPromotionMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SetPromotionMutation, SchemaTypes.SetPromotionMutationVariables>(
    SetPromotionDocument,
    options
  );
}
export type SetPromotionMutationHookResult = ReturnType<typeof useSetPromotionMutation>;
export type SetPromotionMutationResult = Apollo.MutationResult<SchemaTypes.SetPromotionMutation>;
export type SetPromotionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SetPromotionMutation,
  SchemaTypes.SetPromotionMutationVariables
>;
export const LicensingAdminSpacesDocument = gql`
    query licensingAdminSpaces($after: String) {
  spaces(
    filter: {depths: [0], status: [ACTIVE, DEMO, INACTIVE, ARCHIVED]}
    order: NEWEST
    first: 500
    after: $after
  ) {
    edges {
      node {
        id
        url
        status
        promote
        about {
          displayName
        }
        host {
          id
          about {
            displayName
          }
        }
        planAssignments {
          id
          plan {
            id
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useLicensingAdminSpacesQuery__
 *
 * To run a query within a React component, call `useLicensingAdminSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useLicensingAdminSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useLicensingAdminSpacesQuery({
 *   variables: {
 *      after: // value for 'after'
 *   },
 * });
 */
export function useLicensingAdminSpacesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.LicensingAdminSpacesQuery,
    SchemaTypes.LicensingAdminSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.LicensingAdminSpacesQuery, SchemaTypes.LicensingAdminSpacesQueryVariables>(
    LicensingAdminSpacesDocument,
    options
  );
}
export function useLicensingAdminSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.LicensingAdminSpacesQuery,
    SchemaTypes.LicensingAdminSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.LicensingAdminSpacesQuery, SchemaTypes.LicensingAdminSpacesQueryVariables>(
    LicensingAdminSpacesDocument,
    options
  );
}
// @ts-expect-error
export function useLicensingAdminSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.LicensingAdminSpacesQuery,
    SchemaTypes.LicensingAdminSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.LicensingAdminSpacesQuery, SchemaTypes.LicensingAdminSpacesQueryVariables>;
export function useLicensingAdminSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.LicensingAdminSpacesQuery,
        SchemaTypes.LicensingAdminSpacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.LicensingAdminSpacesQuery | undefined,
  SchemaTypes.LicensingAdminSpacesQueryVariables
>;
export function useLicensingAdminSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.LicensingAdminSpacesQuery,
        SchemaTypes.LicensingAdminSpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.LicensingAdminSpacesQuery, SchemaTypes.LicensingAdminSpacesQueryVariables>(
    LicensingAdminSpacesDocument,
    options
  );
}
export type LicensingAdminSpacesQueryHookResult = ReturnType<typeof useLicensingAdminSpacesQuery>;
export type LicensingAdminSpacesLazyQueryHookResult = ReturnType<typeof useLicensingAdminSpacesLazyQuery>;
export type LicensingAdminSpacesSuspenseQueryHookResult = ReturnType<typeof useLicensingAdminSpacesSuspenseQuery>;
export type LicensingAdminSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.LicensingAdminSpacesQuery,
  SchemaTypes.LicensingAdminSpacesQueryVariables
>;
export function refetchLicensingAdminSpacesQuery(variables?: SchemaTypes.LicensingAdminSpacesQueryVariables) {
  return { query: LicensingAdminSpacesDocument, variables: variables };
}
export const NativeAdminPlansDocument = gql`
    query NativeAdminPlans {
  plans {
    id
    name
    scope
    tier
    sortOrder
  }
}
    `;

/**
 * __useNativeAdminPlansQuery__
 *
 * To run a query within a React component, call `useNativeAdminPlansQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminPlansQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminPlansQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeAdminPlansQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>(
    NativeAdminPlansDocument,
    options
  );
}
export function useNativeAdminPlansLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminPlansQuery,
    SchemaTypes.NativeAdminPlansQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>(
    NativeAdminPlansDocument,
    options
  );
}
// @ts-expect-error
export function useNativeAdminPlansSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminPlansQuery,
    SchemaTypes.NativeAdminPlansQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>;
export function useNativeAdminPlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminPlansQuery | undefined,
  SchemaTypes.NativeAdminPlansQueryVariables
>;
export function useNativeAdminPlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeAdminPlansQuery, SchemaTypes.NativeAdminPlansQueryVariables>(
    NativeAdminPlansDocument,
    options
  );
}
export type NativeAdminPlansQueryHookResult = ReturnType<typeof useNativeAdminPlansQuery>;
export type NativeAdminPlansLazyQueryHookResult = ReturnType<typeof useNativeAdminPlansLazyQuery>;
export type NativeAdminPlansSuspenseQueryHookResult = ReturnType<typeof useNativeAdminPlansSuspenseQuery>;
export type NativeAdminPlansQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminPlansQuery,
  SchemaTypes.NativeAdminPlansQueryVariables
>;
export function refetchNativeAdminPlansQuery(variables?: SchemaTypes.NativeAdminPlansQueryVariables) {
  return { query: NativeAdminPlansDocument, variables: variables };
}
export const NativeLicensingAccountsDocument = gql`
    query NativeLicensingAccounts($type: String!, $first: Int!, $after: String, $search: String) {
  actors(
    filter: {admin: true, types: [$type], terms: $search}
    first: $first
    after: $after
  ) {
    totalCount
    pageInfo {
      endCursor
      hasNextPage
    }
    edges {
      cursor
      node {
        id
        url
        about {
          displayName
        }
        ... on User {
          account {
            ...LicensingAccountAssignments
          }
        }
        ... on Organization {
          account {
            ...LicensingAccountAssignments
          }
        }
      }
    }
  }
}
    ${LicensingAccountAssignmentsFragmentDoc}`;

/**
 * __useNativeLicensingAccountsQuery__
 *
 * To run a query within a React component, call `useNativeLicensingAccountsQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeLicensingAccountsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeLicensingAccountsQuery({
 *   variables: {
 *      type: // value for 'type'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *      search: // value for 'search'
 *   },
 * });
 */
export function useNativeLicensingAccountsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeLicensingAccountsQuery,
    SchemaTypes.NativeLicensingAccountsQueryVariables
  > &
    ({ variables: SchemaTypes.NativeLicensingAccountsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeLicensingAccountsQuery, SchemaTypes.NativeLicensingAccountsQueryVariables>(
    NativeLicensingAccountsDocument,
    options
  );
}
export function useNativeLicensingAccountsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeLicensingAccountsQuery,
    SchemaTypes.NativeLicensingAccountsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeLicensingAccountsQuery,
    SchemaTypes.NativeLicensingAccountsQueryVariables
  >(NativeLicensingAccountsDocument, options);
}
// @ts-expect-error
export function useNativeLicensingAccountsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeLicensingAccountsQuery,
    SchemaTypes.NativeLicensingAccountsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLicensingAccountsQuery,
  SchemaTypes.NativeLicensingAccountsQueryVariables
>;
export function useNativeLicensingAccountsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLicensingAccountsQuery,
        SchemaTypes.NativeLicensingAccountsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLicensingAccountsQuery | undefined,
  SchemaTypes.NativeLicensingAccountsQueryVariables
>;
export function useNativeLicensingAccountsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLicensingAccountsQuery,
        SchemaTypes.NativeLicensingAccountsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeLicensingAccountsQuery,
    SchemaTypes.NativeLicensingAccountsQueryVariables
  >(NativeLicensingAccountsDocument, options);
}
export type NativeLicensingAccountsQueryHookResult = ReturnType<typeof useNativeLicensingAccountsQuery>;
export type NativeLicensingAccountsLazyQueryHookResult = ReturnType<typeof useNativeLicensingAccountsLazyQuery>;
export type NativeLicensingAccountsSuspenseQueryHookResult = ReturnType<typeof useNativeLicensingAccountsSuspenseQuery>;
export type NativeLicensingAccountsQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeLicensingAccountsQuery,
  SchemaTypes.NativeLicensingAccountsQueryVariables
>;
export function refetchNativeLicensingAccountsQuery(variables: SchemaTypes.NativeLicensingAccountsQueryVariables) {
  return { query: NativeLicensingAccountsDocument, variables: variables };
}
export const NativeLicensingPointerDocument = gql`
    query NativeLicensingPointer {
  config {
    pointers {
      licensing
    }
  }
}
    `;

/**
 * __useNativeLicensingPointerQuery__
 *
 * To run a query within a React component, call `useNativeLicensingPointerQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeLicensingPointerQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeLicensingPointerQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeLicensingPointerQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativeLicensingPointerQuery,
    SchemaTypes.NativeLicensingPointerQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeLicensingPointerQuery, SchemaTypes.NativeLicensingPointerQueryVariables>(
    NativeLicensingPointerDocument,
    options
  );
}
export function useNativeLicensingPointerLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeLicensingPointerQuery,
    SchemaTypes.NativeLicensingPointerQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeLicensingPointerQuery, SchemaTypes.NativeLicensingPointerQueryVariables>(
    NativeLicensingPointerDocument,
    options
  );
}
// @ts-expect-error
export function useNativeLicensingPointerSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeLicensingPointerQuery,
    SchemaTypes.NativeLicensingPointerQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLicensingPointerQuery,
  SchemaTypes.NativeLicensingPointerQueryVariables
>;
export function useNativeLicensingPointerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLicensingPointerQuery,
        SchemaTypes.NativeLicensingPointerQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLicensingPointerQuery | undefined,
  SchemaTypes.NativeLicensingPointerQueryVariables
>;
export function useNativeLicensingPointerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLicensingPointerQuery,
        SchemaTypes.NativeLicensingPointerQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeLicensingPointerQuery,
    SchemaTypes.NativeLicensingPointerQueryVariables
  >(NativeLicensingPointerDocument, options);
}
export type NativeLicensingPointerQueryHookResult = ReturnType<typeof useNativeLicensingPointerQuery>;
export type NativeLicensingPointerLazyQueryHookResult = ReturnType<typeof useNativeLicensingPointerLazyQuery>;
export type NativeLicensingPointerSuspenseQueryHookResult = ReturnType<typeof useNativeLicensingPointerSuspenseQuery>;
export type NativeLicensingPointerQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeLicensingPointerQuery,
  SchemaTypes.NativeLicensingPointerQueryVariables
>;
export function refetchNativeLicensingPointerQuery(variables?: SchemaTypes.NativeLicensingPointerQueryVariables) {
  return { query: NativeLicensingPointerDocument, variables: variables };
}
export const NativeLicensingPrivilegesDocument = gql`
    query NativeLicensingPrivileges($id: UUID!) {
  node(id: $id) {
    ... on GenericNode {
      privileges
    }
  }
}
    `;

/**
 * __useNativeLicensingPrivilegesQuery__
 *
 * To run a query within a React component, call `useNativeLicensingPrivilegesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeLicensingPrivilegesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeLicensingPrivilegesQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeLicensingPrivilegesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeLicensingPrivilegesQuery,
    SchemaTypes.NativeLicensingPrivilegesQueryVariables
  > &
    ({ variables: SchemaTypes.NativeLicensingPrivilegesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeLicensingPrivilegesQuery,
    SchemaTypes.NativeLicensingPrivilegesQueryVariables
  >(NativeLicensingPrivilegesDocument, options);
}
export function useNativeLicensingPrivilegesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeLicensingPrivilegesQuery,
    SchemaTypes.NativeLicensingPrivilegesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeLicensingPrivilegesQuery,
    SchemaTypes.NativeLicensingPrivilegesQueryVariables
  >(NativeLicensingPrivilegesDocument, options);
}
// @ts-expect-error
export function useNativeLicensingPrivilegesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeLicensingPrivilegesQuery,
    SchemaTypes.NativeLicensingPrivilegesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLicensingPrivilegesQuery,
  SchemaTypes.NativeLicensingPrivilegesQueryVariables
>;
export function useNativeLicensingPrivilegesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLicensingPrivilegesQuery,
        SchemaTypes.NativeLicensingPrivilegesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLicensingPrivilegesQuery | undefined,
  SchemaTypes.NativeLicensingPrivilegesQueryVariables
>;
export function useNativeLicensingPrivilegesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLicensingPrivilegesQuery,
        SchemaTypes.NativeLicensingPrivilegesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeLicensingPrivilegesQuery,
    SchemaTypes.NativeLicensingPrivilegesQueryVariables
  >(NativeLicensingPrivilegesDocument, options);
}
export type NativeLicensingPrivilegesQueryHookResult = ReturnType<typeof useNativeLicensingPrivilegesQuery>;
export type NativeLicensingPrivilegesLazyQueryHookResult = ReturnType<typeof useNativeLicensingPrivilegesLazyQuery>;
export type NativeLicensingPrivilegesSuspenseQueryHookResult = ReturnType<
  typeof useNativeLicensingPrivilegesSuspenseQuery
>;
export type NativeLicensingPrivilegesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeLicensingPrivilegesQuery,
  SchemaTypes.NativeLicensingPrivilegesQueryVariables
>;
export function refetchNativeLicensingPrivilegesQuery(variables: SchemaTypes.NativeLicensingPrivilegesQueryVariables) {
  return { query: NativeLicensingPrivilegesDocument, variables: variables };
}
export const NativeAdminOrganizationsDocument = gql`
    query NativeAdminOrganizations($first: Int!, $after: String, $search: String) {
  actors(
    filter: {admin: true, types: ["organization"], terms: $search}
    first: $first
    after: $after
  ) {
    edges {
      node {
        id
        url
        about {
          displayName
        }
        can {
          privileges
        }
        ... on Organization {
          verification
          account {
            id
            planAssignments {
              id
              plan {
                id
              }
            }
          }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
    totalCount
  }
}
    `;

/**
 * __useNativeAdminOrganizationsQuery__
 *
 * To run a query within a React component, call `useNativeAdminOrganizationsQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminOrganizationsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminOrganizationsQuery({
 *   variables: {
 *      first: // value for 'first'
 *      after: // value for 'after'
 *      search: // value for 'search'
 *   },
 * });
 */
export function useNativeAdminOrganizationsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeAdminOrganizationsQuery,
    SchemaTypes.NativeAdminOrganizationsQueryVariables
  > &
    ({ variables: SchemaTypes.NativeAdminOrganizationsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminOrganizationsQuery, SchemaTypes.NativeAdminOrganizationsQueryVariables>(
    NativeAdminOrganizationsDocument,
    options
  );
}
export function useNativeAdminOrganizationsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminOrganizationsQuery,
    SchemaTypes.NativeAdminOrganizationsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeAdminOrganizationsQuery,
    SchemaTypes.NativeAdminOrganizationsQueryVariables
  >(NativeAdminOrganizationsDocument, options);
}
// @ts-expect-error
export function useNativeAdminOrganizationsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminOrganizationsQuery,
    SchemaTypes.NativeAdminOrganizationsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminOrganizationsQuery,
  SchemaTypes.NativeAdminOrganizationsQueryVariables
>;
export function useNativeAdminOrganizationsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminOrganizationsQuery,
        SchemaTypes.NativeAdminOrganizationsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminOrganizationsQuery | undefined,
  SchemaTypes.NativeAdminOrganizationsQueryVariables
>;
export function useNativeAdminOrganizationsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminOrganizationsQuery,
        SchemaTypes.NativeAdminOrganizationsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAdminOrganizationsQuery,
    SchemaTypes.NativeAdminOrganizationsQueryVariables
  >(NativeAdminOrganizationsDocument, options);
}
export type NativeAdminOrganizationsQueryHookResult = ReturnType<typeof useNativeAdminOrganizationsQuery>;
export type NativeAdminOrganizationsLazyQueryHookResult = ReturnType<typeof useNativeAdminOrganizationsLazyQuery>;
export type NativeAdminOrganizationsSuspenseQueryHookResult = ReturnType<
  typeof useNativeAdminOrganizationsSuspenseQuery
>;
export type NativeAdminOrganizationsQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminOrganizationsQuery,
  SchemaTypes.NativeAdminOrganizationsQueryVariables
>;
export function refetchNativeAdminOrganizationsQuery(variables: SchemaTypes.NativeAdminOrganizationsQueryVariables) {
  return { query: NativeAdminOrganizationsDocument, variables: variables };
}
export const NativeAdminParkOrganizationDocument = gql`
    mutation NativeAdminParkOrganization($id: UUID!) {
  parkActor(id: $id, mode: SCRUB) {
    id
  }
}
    `;
export type NativeAdminParkOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminParkOrganizationMutation,
  SchemaTypes.NativeAdminParkOrganizationMutationVariables
>;

/**
 * __useNativeAdminParkOrganizationMutation__
 *
 * To run a mutation, you first call `useNativeAdminParkOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminParkOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminParkOrganizationMutation, { data, loading, error }] = useNativeAdminParkOrganizationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeAdminParkOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminParkOrganizationMutation,
    SchemaTypes.NativeAdminParkOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAdminParkOrganizationMutation,
    SchemaTypes.NativeAdminParkOrganizationMutationVariables
  >(NativeAdminParkOrganizationDocument, options);
}
export type NativeAdminParkOrganizationMutationHookResult = ReturnType<typeof useNativeAdminParkOrganizationMutation>;
export type NativeAdminParkOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeAdminParkOrganizationMutation>;
export type NativeAdminParkOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminParkOrganizationMutation,
  SchemaTypes.NativeAdminParkOrganizationMutationVariables
>;
export const NativeAdminVerifyOrganizationDocument = gql`
    mutation NativeAdminVerifyOrganization($id: UUID!, $event: String!) {
  setOrganizationVerification(id: $id, event: $event) {
    id
    verification
  }
}
    `;
export type NativeAdminVerifyOrganizationMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminVerifyOrganizationMutation,
  SchemaTypes.NativeAdminVerifyOrganizationMutationVariables
>;

/**
 * __useNativeAdminVerifyOrganizationMutation__
 *
 * To run a mutation, you first call `useNativeAdminVerifyOrganizationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminVerifyOrganizationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminVerifyOrganizationMutation, { data, loading, error }] = useNativeAdminVerifyOrganizationMutation({
 *   variables: {
 *      id: // value for 'id'
 *      event: // value for 'event'
 *   },
 * });
 */
export function useNativeAdminVerifyOrganizationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminVerifyOrganizationMutation,
    SchemaTypes.NativeAdminVerifyOrganizationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAdminVerifyOrganizationMutation,
    SchemaTypes.NativeAdminVerifyOrganizationMutationVariables
  >(NativeAdminVerifyOrganizationDocument, options);
}
export type NativeAdminVerifyOrganizationMutationHookResult = ReturnType<
  typeof useNativeAdminVerifyOrganizationMutation
>;
export type NativeAdminVerifyOrganizationMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeAdminVerifyOrganizationMutation>;
export type NativeAdminVerifyOrganizationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminVerifyOrganizationMutation,
  SchemaTypes.NativeAdminVerifyOrganizationMutationVariables
>;
export const NativeAdminUpdateSpaceHandleDocument = gql`
    mutation NativeAdminUpdateSpaceHandle($id: UUID!, $handle: String!) {
  updateSpace(id: $id, handle: $handle) {
    id
  }
}
    `;
export type NativeAdminUpdateSpaceHandleMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminUpdateSpaceHandleMutation,
  SchemaTypes.NativeAdminUpdateSpaceHandleMutationVariables
>;

/**
 * __useNativeAdminUpdateSpaceHandleMutation__
 *
 * To run a mutation, you first call `useNativeAdminUpdateSpaceHandleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminUpdateSpaceHandleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminUpdateSpaceHandleMutation, { data, loading, error }] = useNativeAdminUpdateSpaceHandleMutation({
 *   variables: {
 *      id: // value for 'id'
 *      handle: // value for 'handle'
 *   },
 * });
 */
export function useNativeAdminUpdateSpaceHandleMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminUpdateSpaceHandleMutation,
    SchemaTypes.NativeAdminUpdateSpaceHandleMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAdminUpdateSpaceHandleMutation,
    SchemaTypes.NativeAdminUpdateSpaceHandleMutationVariables
  >(NativeAdminUpdateSpaceHandleDocument, options);
}
export type NativeAdminUpdateSpaceHandleMutationHookResult = ReturnType<typeof useNativeAdminUpdateSpaceHandleMutation>;
export type NativeAdminUpdateSpaceHandleMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeAdminUpdateSpaceHandleMutation>;
export type NativeAdminUpdateSpaceHandleMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminUpdateSpaceHandleMutation,
  SchemaTypes.NativeAdminUpdateSpaceHandleMutationVariables
>;
export const NativeAdminSpacePlansDocument = gql`
    query NativeAdminSpacePlans {
  plans(scope: SPACE) {
    id
    name
    sortOrder
  }
}
    `;

/**
 * __useNativeAdminSpacePlansQuery__
 *
 * To run a query within a React component, call `useNativeAdminSpacePlansQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminSpacePlansQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminSpacePlansQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeAdminSpacePlansQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativeAdminSpacePlansQuery,
    SchemaTypes.NativeAdminSpacePlansQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminSpacePlansQuery, SchemaTypes.NativeAdminSpacePlansQueryVariables>(
    NativeAdminSpacePlansDocument,
    options
  );
}
export function useNativeAdminSpacePlansLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminSpacePlansQuery,
    SchemaTypes.NativeAdminSpacePlansQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeAdminSpacePlansQuery, SchemaTypes.NativeAdminSpacePlansQueryVariables>(
    NativeAdminSpacePlansDocument,
    options
  );
}
// @ts-expect-error
export function useNativeAdminSpacePlansSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminSpacePlansQuery,
    SchemaTypes.NativeAdminSpacePlansQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminSpacePlansQuery,
  SchemaTypes.NativeAdminSpacePlansQueryVariables
>;
export function useNativeAdminSpacePlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminSpacePlansQuery,
        SchemaTypes.NativeAdminSpacePlansQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminSpacePlansQuery | undefined,
  SchemaTypes.NativeAdminSpacePlansQueryVariables
>;
export function useNativeAdminSpacePlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminSpacePlansQuery,
        SchemaTypes.NativeAdminSpacePlansQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAdminSpacePlansQuery,
    SchemaTypes.NativeAdminSpacePlansQueryVariables
  >(NativeAdminSpacePlansDocument, options);
}
export type NativeAdminSpacePlansQueryHookResult = ReturnType<typeof useNativeAdminSpacePlansQuery>;
export type NativeAdminSpacePlansLazyQueryHookResult = ReturnType<typeof useNativeAdminSpacePlansLazyQuery>;
export type NativeAdminSpacePlansSuspenseQueryHookResult = ReturnType<typeof useNativeAdminSpacePlansSuspenseQuery>;
export type NativeAdminSpacePlansQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminSpacePlansQuery,
  SchemaTypes.NativeAdminSpacePlansQueryVariables
>;
export function refetchNativeAdminSpacePlansQuery(variables?: SchemaTypes.NativeAdminSpacePlansQueryVariables) {
  return { query: NativeAdminSpacePlansDocument, variables: variables };
}
export const NativeAdminSpacePlanAssignmentsDocument = gql`
    query NativeAdminSpacePlanAssignments($id: UUID!) {
  node(id: $id) {
    id
    ... on Space {
      planAssignments {
        id
        plan {
          id
        }
      }
    }
  }
}
    `;

/**
 * __useNativeAdminSpacePlanAssignmentsQuery__
 *
 * To run a query within a React component, call `useNativeAdminSpacePlanAssignmentsQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminSpacePlanAssignmentsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminSpacePlanAssignmentsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeAdminSpacePlanAssignmentsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
    SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
  > &
    ({ variables: SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
    SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
  >(NativeAdminSpacePlanAssignmentsDocument, options);
}
export function useNativeAdminSpacePlanAssignmentsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
    SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
    SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
  >(NativeAdminSpacePlanAssignmentsDocument, options);
}
// @ts-expect-error
export function useNativeAdminSpacePlanAssignmentsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
    SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
  SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
>;
export function useNativeAdminSpacePlanAssignmentsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
        SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminSpacePlanAssignmentsQuery | undefined,
  SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
>;
export function useNativeAdminSpacePlanAssignmentsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
        SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
    SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
  >(NativeAdminSpacePlanAssignmentsDocument, options);
}
export type NativeAdminSpacePlanAssignmentsQueryHookResult = ReturnType<typeof useNativeAdminSpacePlanAssignmentsQuery>;
export type NativeAdminSpacePlanAssignmentsLazyQueryHookResult = ReturnType<
  typeof useNativeAdminSpacePlanAssignmentsLazyQuery
>;
export type NativeAdminSpacePlanAssignmentsSuspenseQueryHookResult = ReturnType<
  typeof useNativeAdminSpacePlanAssignmentsSuspenseQuery
>;
export type NativeAdminSpacePlanAssignmentsQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminSpacePlanAssignmentsQuery,
  SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
>;
export function refetchNativeAdminSpacePlanAssignmentsQuery(
  variables: SchemaTypes.NativeAdminSpacePlanAssignmentsQueryVariables
) {
  return { query: NativeAdminSpacePlanAssignmentsDocument, variables: variables };
}
export const V2SetSpaceStatusDocument = gql`
    mutation V2SetSpaceStatus($id: UUID!, $event: String!) {
  setSpaceStatus(id: $id, event: $event) {
    id
    status
  }
}
    `;
export type V2SetSpaceStatusMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SetSpaceStatusMutation,
  SchemaTypes.V2SetSpaceStatusMutationVariables
>;

/**
 * __useV2SetSpaceStatusMutation__
 *
 * To run a mutation, you first call `useV2SetSpaceStatusMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SetSpaceStatusMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SetSpaceStatusMutation, { data, loading, error }] = useV2SetSpaceStatusMutation({
 *   variables: {
 *      id: // value for 'id'
 *      event: // value for 'event'
 *   },
 * });
 */
export function useV2SetSpaceStatusMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SetSpaceStatusMutation,
    SchemaTypes.V2SetSpaceStatusMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2SetSpaceStatusMutation, SchemaTypes.V2SetSpaceStatusMutationVariables>(
    V2SetSpaceStatusDocument,
    options
  );
}
export type V2SetSpaceStatusMutationHookResult = ReturnType<typeof useV2SetSpaceStatusMutation>;
export type V2SetSpaceStatusMutationResult = Apollo.MutationResult<SchemaTypes.V2SetSpaceStatusMutation>;
export type V2SetSpaceStatusMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SetSpaceStatusMutation,
  SchemaTypes.V2SetSpaceStatusMutationVariables
>;
export const PlatformAdminSpacesListDocument = gql`
    query platformAdminSpacesList($after: String) {
  spaces(
    filter: {depths: [0], status: [ACTIVE, DEMO, INACTIVE]}
    order: NEWEST
    first: 500
    after: $after
  ) {
    edges {
      node {
        id
        handle
        url
        status
        promote
        about {
          displayName
        }
        host {
          id
          about {
            displayName
          }
        }
        can {
          delete
          privileges
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __usePlatformAdminSpacesListQuery__
 *
 * To run a query within a React component, call `usePlatformAdminSpacesListQuery` and pass it any options that fit your needs.
 * When your component renders, `usePlatformAdminSpacesListQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePlatformAdminSpacesListQuery({
 *   variables: {
 *      after: // value for 'after'
 *   },
 * });
 */
export function usePlatformAdminSpacesListQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.PlatformAdminSpacesListQuery,
    SchemaTypes.PlatformAdminSpacesListQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PlatformAdminSpacesListQuery, SchemaTypes.PlatformAdminSpacesListQueryVariables>(
    PlatformAdminSpacesListDocument,
    options
  );
}
export function usePlatformAdminSpacesListLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PlatformAdminSpacesListQuery,
    SchemaTypes.PlatformAdminSpacesListQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.PlatformAdminSpacesListQuery,
    SchemaTypes.PlatformAdminSpacesListQueryVariables
  >(PlatformAdminSpacesListDocument, options);
}
// @ts-expect-error
export function usePlatformAdminSpacesListSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.PlatformAdminSpacesListQuery,
    SchemaTypes.PlatformAdminSpacesListQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformAdminSpacesListQuery,
  SchemaTypes.PlatformAdminSpacesListQueryVariables
>;
export function usePlatformAdminSpacesListSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformAdminSpacesListQuery,
        SchemaTypes.PlatformAdminSpacesListQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformAdminSpacesListQuery | undefined,
  SchemaTypes.PlatformAdminSpacesListQueryVariables
>;
export function usePlatformAdminSpacesListSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformAdminSpacesListQuery,
        SchemaTypes.PlatformAdminSpacesListQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.PlatformAdminSpacesListQuery,
    SchemaTypes.PlatformAdminSpacesListQueryVariables
  >(PlatformAdminSpacesListDocument, options);
}
export type PlatformAdminSpacesListQueryHookResult = ReturnType<typeof usePlatformAdminSpacesListQuery>;
export type PlatformAdminSpacesListLazyQueryHookResult = ReturnType<typeof usePlatformAdminSpacesListLazyQuery>;
export type PlatformAdminSpacesListSuspenseQueryHookResult = ReturnType<typeof usePlatformAdminSpacesListSuspenseQuery>;
export type PlatformAdminSpacesListQueryResult = Apollo.QueryResult<
  SchemaTypes.PlatformAdminSpacesListQuery,
  SchemaTypes.PlatformAdminSpacesListQueryVariables
>;
export function refetchPlatformAdminSpacesListQuery(variables?: SchemaTypes.PlatformAdminSpacesListQueryVariables) {
  return { query: PlatformAdminSpacesListDocument, variables: variables };
}
export const NativeAdminUserDocument = gql`
    query NativeAdminUser($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      firstName
      lastName
      email
      phone
      about {
        displayName
        tagline
        description
        location
      }
      links {
        id
        role
        uri
        title
        description
      }
      can {
        update
      }
    }
  }
}
    `;

/**
 * __useNativeAdminUserQuery__
 *
 * To run a query within a React component, call `useNativeAdminUserQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminUserQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminUserQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeAdminUserQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables> &
    ({ variables: SchemaTypes.NativeAdminUserQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>(
    NativeAdminUserDocument,
    options
  );
}
export function useNativeAdminUserLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>(
    NativeAdminUserDocument,
    options
  );
}
// @ts-expect-error
export function useNativeAdminUserSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminUserQuery,
    SchemaTypes.NativeAdminUserQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>;
export function useNativeAdminUserSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminUserQuery | undefined,
  SchemaTypes.NativeAdminUserQueryVariables
>;
export function useNativeAdminUserSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeAdminUserQuery, SchemaTypes.NativeAdminUserQueryVariables>(
    NativeAdminUserDocument,
    options
  );
}
export type NativeAdminUserQueryHookResult = ReturnType<typeof useNativeAdminUserQuery>;
export type NativeAdminUserLazyQueryHookResult = ReturnType<typeof useNativeAdminUserLazyQuery>;
export type NativeAdminUserSuspenseQueryHookResult = ReturnType<typeof useNativeAdminUserSuspenseQuery>;
export type NativeAdminUserQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminUserQuery,
  SchemaTypes.NativeAdminUserQueryVariables
>;
export function refetchNativeAdminUserQuery(variables: SchemaTypes.NativeAdminUserQueryVariables) {
  return { query: NativeAdminUserDocument, variables: variables };
}
export const NativeAdminUsersDocument = gql`
    query NativeAdminUsers($first: Int!, $after: String, $search: String) {
  actors(
    filter: {admin: true, types: ["user"], nameOrEmail: $search}
    first: $first
    after: $after
  ) {
    edges {
      node {
        id
        url
        about {
          displayName
        }
        ... on User {
          email
          account {
            id
            planAssignments {
              id
              plan {
                id
              }
            }
          }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
    totalCount
  }
}
    `;

/**
 * __useNativeAdminUsersQuery__
 *
 * To run a query within a React component, call `useNativeAdminUsersQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminUsersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminUsersQuery({
 *   variables: {
 *      first: // value for 'first'
 *      after: // value for 'after'
 *      search: // value for 'search'
 *   },
 * });
 */
export function useNativeAdminUsersQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables> &
    ({ variables: SchemaTypes.NativeAdminUsersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables>(
    NativeAdminUsersDocument,
    options
  );
}
export function useNativeAdminUsersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminUsersQuery,
    SchemaTypes.NativeAdminUsersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables>(
    NativeAdminUsersDocument,
    options
  );
}
// @ts-expect-error
export function useNativeAdminUsersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminUsersQuery,
    SchemaTypes.NativeAdminUsersQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables>;
export function useNativeAdminUsersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminUsersQuery | undefined,
  SchemaTypes.NativeAdminUsersQueryVariables
>;
export function useNativeAdminUsersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeAdminUsersQuery, SchemaTypes.NativeAdminUsersQueryVariables>(
    NativeAdminUsersDocument,
    options
  );
}
export type NativeAdminUsersQueryHookResult = ReturnType<typeof useNativeAdminUsersQuery>;
export type NativeAdminUsersLazyQueryHookResult = ReturnType<typeof useNativeAdminUsersLazyQuery>;
export type NativeAdminUsersSuspenseQueryHookResult = ReturnType<typeof useNativeAdminUsersSuspenseQuery>;
export type NativeAdminUsersQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminUsersQuery,
  SchemaTypes.NativeAdminUsersQueryVariables
>;
export function refetchNativeAdminUsersQuery(variables: SchemaTypes.NativeAdminUsersQueryVariables) {
  return { query: NativeAdminUsersDocument, variables: variables };
}
export const NativeAdminAccountPlansDocument = gql`
    query NativeAdminAccountPlans {
  plans(scope: ACCOUNT) {
    id
    name
    sortOrder
  }
}
    `;

/**
 * __useNativeAdminAccountPlansQuery__
 *
 * To run a query within a React component, call `useNativeAdminAccountPlansQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminAccountPlansQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminAccountPlansQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeAdminAccountPlansQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativeAdminAccountPlansQuery,
    SchemaTypes.NativeAdminAccountPlansQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeAdminAccountPlansQuery, SchemaTypes.NativeAdminAccountPlansQueryVariables>(
    NativeAdminAccountPlansDocument,
    options
  );
}
export function useNativeAdminAccountPlansLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminAccountPlansQuery,
    SchemaTypes.NativeAdminAccountPlansQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeAdminAccountPlansQuery,
    SchemaTypes.NativeAdminAccountPlansQueryVariables
  >(NativeAdminAccountPlansDocument, options);
}
// @ts-expect-error
export function useNativeAdminAccountPlansSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminAccountPlansQuery,
    SchemaTypes.NativeAdminAccountPlansQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminAccountPlansQuery,
  SchemaTypes.NativeAdminAccountPlansQueryVariables
>;
export function useNativeAdminAccountPlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminAccountPlansQuery,
        SchemaTypes.NativeAdminAccountPlansQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminAccountPlansQuery | undefined,
  SchemaTypes.NativeAdminAccountPlansQueryVariables
>;
export function useNativeAdminAccountPlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminAccountPlansQuery,
        SchemaTypes.NativeAdminAccountPlansQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAdminAccountPlansQuery,
    SchemaTypes.NativeAdminAccountPlansQueryVariables
  >(NativeAdminAccountPlansDocument, options);
}
export type NativeAdminAccountPlansQueryHookResult = ReturnType<typeof useNativeAdminAccountPlansQuery>;
export type NativeAdminAccountPlansLazyQueryHookResult = ReturnType<typeof useNativeAdminAccountPlansLazyQuery>;
export type NativeAdminAccountPlansSuspenseQueryHookResult = ReturnType<typeof useNativeAdminAccountPlansSuspenseQuery>;
export type NativeAdminAccountPlansQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminAccountPlansQuery,
  SchemaTypes.NativeAdminAccountPlansQueryVariables
>;
export function refetchNativeAdminAccountPlansQuery(variables?: SchemaTypes.NativeAdminAccountPlansQueryVariables) {
  return { query: NativeAdminAccountPlansDocument, variables: variables };
}
export const NativeAdminAssignAccountPlanDocument = gql`
    mutation NativeAdminAssignAccountPlan($target: UUID!, $plan: UUID!) {
  assignPlan(input: {target: $target, plan: $plan}) {
    id
  }
}
    `;
export type NativeAdminAssignAccountPlanMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminAssignAccountPlanMutation,
  SchemaTypes.NativeAdminAssignAccountPlanMutationVariables
>;

/**
 * __useNativeAdminAssignAccountPlanMutation__
 *
 * To run a mutation, you first call `useNativeAdminAssignAccountPlanMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminAssignAccountPlanMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminAssignAccountPlanMutation, { data, loading, error }] = useNativeAdminAssignAccountPlanMutation({
 *   variables: {
 *      target: // value for 'target'
 *      plan: // value for 'plan'
 *   },
 * });
 */
export function useNativeAdminAssignAccountPlanMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminAssignAccountPlanMutation,
    SchemaTypes.NativeAdminAssignAccountPlanMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAdminAssignAccountPlanMutation,
    SchemaTypes.NativeAdminAssignAccountPlanMutationVariables
  >(NativeAdminAssignAccountPlanDocument, options);
}
export type NativeAdminAssignAccountPlanMutationHookResult = ReturnType<typeof useNativeAdminAssignAccountPlanMutation>;
export type NativeAdminAssignAccountPlanMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeAdminAssignAccountPlanMutation>;
export type NativeAdminAssignAccountPlanMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminAssignAccountPlanMutation,
  SchemaTypes.NativeAdminAssignAccountPlanMutationVariables
>;
export const NativeAdminRevokeAccountPlanDocument = gql`
    mutation NativeAdminRevokeAccountPlan($id: UUID!) {
  revokePlan(id: $id)
}
    `;
export type NativeAdminRevokeAccountPlanMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminRevokeAccountPlanMutation,
  SchemaTypes.NativeAdminRevokeAccountPlanMutationVariables
>;

/**
 * __useNativeAdminRevokeAccountPlanMutation__
 *
 * To run a mutation, you first call `useNativeAdminRevokeAccountPlanMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminRevokeAccountPlanMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminRevokeAccountPlanMutation, { data, loading, error }] = useNativeAdminRevokeAccountPlanMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeAdminRevokeAccountPlanMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminRevokeAccountPlanMutation,
    SchemaTypes.NativeAdminRevokeAccountPlanMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAdminRevokeAccountPlanMutation,
    SchemaTypes.NativeAdminRevokeAccountPlanMutationVariables
  >(NativeAdminRevokeAccountPlanDocument, options);
}
export type NativeAdminRevokeAccountPlanMutationHookResult = ReturnType<typeof useNativeAdminRevokeAccountPlanMutation>;
export type NativeAdminRevokeAccountPlanMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeAdminRevokeAccountPlanMutation>;
export type NativeAdminRevokeAccountPlanMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminRevokeAccountPlanMutation,
  SchemaTypes.NativeAdminRevokeAccountPlanMutationVariables
>;
export const NativeAdminParkUserDocument = gql`
    mutation NativeAdminParkUser($id: UUID!) {
  parkActor(id: $id, mode: SCRUB) {
    id
  }
}
    `;
export type NativeAdminParkUserMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminParkUserMutation,
  SchemaTypes.NativeAdminParkUserMutationVariables
>;

/**
 * __useNativeAdminParkUserMutation__
 *
 * To run a mutation, you first call `useNativeAdminParkUserMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminParkUserMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminParkUserMutation, { data, loading, error }] = useNativeAdminParkUserMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeAdminParkUserMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminParkUserMutation,
    SchemaTypes.NativeAdminParkUserMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.NativeAdminParkUserMutation, SchemaTypes.NativeAdminParkUserMutationVariables>(
    NativeAdminParkUserDocument,
    options
  );
}
export type NativeAdminParkUserMutationHookResult = ReturnType<typeof useNativeAdminParkUserMutation>;
export type NativeAdminParkUserMutationResult = Apollo.MutationResult<SchemaTypes.NativeAdminParkUserMutation>;
export type NativeAdminParkUserMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminParkUserMutation,
  SchemaTypes.NativeAdminParkUserMutationVariables
>;
export const AdminUserEmailHistoryDocument = gql`
    query AdminUserEmailHistory($userId: UUID!, $first: Int!, $after: String) {
  auditEntries(
    subject: $userId
    category: "email_change"
    first: $first
    after: $after
  ) {
    totalCount
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      node {
        id
        createdAt
        action
        outcome
        payload
        initiator {
          id
          about {
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useAdminUserEmailHistoryQuery__
 *
 * To run a query within a React component, call `useAdminUserEmailHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useAdminUserEmailHistoryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useAdminUserEmailHistoryQuery({
 *   variables: {
 *      userId: // value for 'userId'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useAdminUserEmailHistoryQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.AdminUserEmailHistoryQuery,
    SchemaTypes.AdminUserEmailHistoryQueryVariables
  > &
    ({ variables: SchemaTypes.AdminUserEmailHistoryQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.AdminUserEmailHistoryQuery, SchemaTypes.AdminUserEmailHistoryQueryVariables>(
    AdminUserEmailHistoryDocument,
    options
  );
}
export function useAdminUserEmailHistoryLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.AdminUserEmailHistoryQuery,
    SchemaTypes.AdminUserEmailHistoryQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.AdminUserEmailHistoryQuery, SchemaTypes.AdminUserEmailHistoryQueryVariables>(
    AdminUserEmailHistoryDocument,
    options
  );
}
// @ts-expect-error
export function useAdminUserEmailHistorySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.AdminUserEmailHistoryQuery,
    SchemaTypes.AdminUserEmailHistoryQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.AdminUserEmailHistoryQuery,
  SchemaTypes.AdminUserEmailHistoryQueryVariables
>;
export function useAdminUserEmailHistorySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AdminUserEmailHistoryQuery,
        SchemaTypes.AdminUserEmailHistoryQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.AdminUserEmailHistoryQuery | undefined,
  SchemaTypes.AdminUserEmailHistoryQueryVariables
>;
export function useAdminUserEmailHistorySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.AdminUserEmailHistoryQuery,
        SchemaTypes.AdminUserEmailHistoryQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.AdminUserEmailHistoryQuery,
    SchemaTypes.AdminUserEmailHistoryQueryVariables
  >(AdminUserEmailHistoryDocument, options);
}
export type AdminUserEmailHistoryQueryHookResult = ReturnType<typeof useAdminUserEmailHistoryQuery>;
export type AdminUserEmailHistoryLazyQueryHookResult = ReturnType<typeof useAdminUserEmailHistoryLazyQuery>;
export type AdminUserEmailHistorySuspenseQueryHookResult = ReturnType<typeof useAdminUserEmailHistorySuspenseQuery>;
export type AdminUserEmailHistoryQueryResult = Apollo.QueryResult<
  SchemaTypes.AdminUserEmailHistoryQuery,
  SchemaTypes.AdminUserEmailHistoryQueryVariables
>;
export function refetchAdminUserEmailHistoryQuery(variables: SchemaTypes.AdminUserEmailHistoryQueryVariables) {
  return { query: AdminUserEmailHistoryDocument, variables: variables };
}
export const NativeAdminChangeEmailDocument = gql`
    mutation NativeAdminChangeEmail($user: UUID!, $email: String!, $reason: String!, $approver: ApproverInput!) {
  adminChangeEmail(
    user: $user
    email: $email
    reason: $reason
    approver: $approver
  ) {
    status
    user {
      id
      email
    }
  }
}
    `;
export type NativeAdminChangeEmailMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAdminChangeEmailMutation,
  SchemaTypes.NativeAdminChangeEmailMutationVariables
>;

/**
 * __useNativeAdminChangeEmailMutation__
 *
 * To run a mutation, you first call `useNativeAdminChangeEmailMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminChangeEmailMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAdminChangeEmailMutation, { data, loading, error }] = useNativeAdminChangeEmailMutation({
 *   variables: {
 *      user: // value for 'user'
 *      email: // value for 'email'
 *      reason: // value for 'reason'
 *      approver: // value for 'approver'
 *   },
 * });
 */
export function useNativeAdminChangeEmailMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAdminChangeEmailMutation,
    SchemaTypes.NativeAdminChangeEmailMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAdminChangeEmailMutation,
    SchemaTypes.NativeAdminChangeEmailMutationVariables
  >(NativeAdminChangeEmailDocument, options);
}
export type NativeAdminChangeEmailMutationHookResult = ReturnType<typeof useNativeAdminChangeEmailMutation>;
export type NativeAdminChangeEmailMutationResult = Apollo.MutationResult<SchemaTypes.NativeAdminChangeEmailMutation>;
export type NativeAdminChangeEmailMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAdminChangeEmailMutation,
  SchemaTypes.NativeAdminChangeEmailMutationVariables
>;
export const NativeAdminVirtualContributorsDocument = gql`
    query NativeAdminVirtualContributors($first: Int!, $after: String) {
  actors(
    filter: {admin: true, types: ["virtual_contributor"]}
    first: $first
    after: $after
  ) {
    pageInfo {
      hasNextPage
      endCursor
    }
    edges {
      cursor
      node {
        id
        ... on Agent {
          url
          about {
            displayName
          }
          promote
          listed
          searchVisibility
          account {
            id
            host {
              id
              about {
                displayName
              }
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useNativeAdminVirtualContributorsQuery__
 *
 * To run a query within a React component, call `useNativeAdminVirtualContributorsQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAdminVirtualContributorsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAdminVirtualContributorsQuery({
 *   variables: {
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useNativeAdminVirtualContributorsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeAdminVirtualContributorsQuery,
    SchemaTypes.NativeAdminVirtualContributorsQueryVariables
  > &
    ({ variables: SchemaTypes.NativeAdminVirtualContributorsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeAdminVirtualContributorsQuery,
    SchemaTypes.NativeAdminVirtualContributorsQueryVariables
  >(NativeAdminVirtualContributorsDocument, options);
}
export function useNativeAdminVirtualContributorsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAdminVirtualContributorsQuery,
    SchemaTypes.NativeAdminVirtualContributorsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeAdminVirtualContributorsQuery,
    SchemaTypes.NativeAdminVirtualContributorsQueryVariables
  >(NativeAdminVirtualContributorsDocument, options);
}
// @ts-expect-error
export function useNativeAdminVirtualContributorsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAdminVirtualContributorsQuery,
    SchemaTypes.NativeAdminVirtualContributorsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminVirtualContributorsQuery,
  SchemaTypes.NativeAdminVirtualContributorsQueryVariables
>;
export function useNativeAdminVirtualContributorsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminVirtualContributorsQuery,
        SchemaTypes.NativeAdminVirtualContributorsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAdminVirtualContributorsQuery | undefined,
  SchemaTypes.NativeAdminVirtualContributorsQueryVariables
>;
export function useNativeAdminVirtualContributorsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAdminVirtualContributorsQuery,
        SchemaTypes.NativeAdminVirtualContributorsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAdminVirtualContributorsQuery,
    SchemaTypes.NativeAdminVirtualContributorsQueryVariables
  >(NativeAdminVirtualContributorsDocument, options);
}
export type NativeAdminVirtualContributorsQueryHookResult = ReturnType<typeof useNativeAdminVirtualContributorsQuery>;
export type NativeAdminVirtualContributorsLazyQueryHookResult = ReturnType<
  typeof useNativeAdminVirtualContributorsLazyQuery
>;
export type NativeAdminVirtualContributorsSuspenseQueryHookResult = ReturnType<
  typeof useNativeAdminVirtualContributorsSuspenseQuery
>;
export type NativeAdminVirtualContributorsQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAdminVirtualContributorsQuery,
  SchemaTypes.NativeAdminVirtualContributorsQueryVariables
>;
export function refetchNativeAdminVirtualContributorsQuery(
  variables: SchemaTypes.NativeAdminVirtualContributorsQueryVariables
) {
  return { query: NativeAdminVirtualContributorsDocument, variables: variables };
}
export const PlatformRoleRosterDocument = gql`
    query PlatformRoleRoster($platform: UUID!, $role: String!, $after: String) {
  members(resource: $platform, role: $role, first: 500, after: $after) {
    edges {
      node {
        actor {
          ...PlatformRoleActor
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${PlatformRoleActorFragmentDoc}`;

/**
 * __usePlatformRoleRosterQuery__
 *
 * To run a query within a React component, call `usePlatformRoleRosterQuery` and pass it any options that fit your needs.
 * When your component renders, `usePlatformRoleRosterQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePlatformRoleRosterQuery({
 *   variables: {
 *      platform: // value for 'platform'
 *      role: // value for 'role'
 *      after: // value for 'after'
 *   },
 * });
 */
export function usePlatformRoleRosterQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.PlatformRoleRosterQuery,
    SchemaTypes.PlatformRoleRosterQueryVariables
  > &
    ({ variables: SchemaTypes.PlatformRoleRosterQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PlatformRoleRosterQuery, SchemaTypes.PlatformRoleRosterQueryVariables>(
    PlatformRoleRosterDocument,
    options
  );
}
export function usePlatformRoleRosterLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PlatformRoleRosterQuery,
    SchemaTypes.PlatformRoleRosterQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.PlatformRoleRosterQuery, SchemaTypes.PlatformRoleRosterQueryVariables>(
    PlatformRoleRosterDocument,
    options
  );
}
// @ts-expect-error
export function usePlatformRoleRosterSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.PlatformRoleRosterQuery,
    SchemaTypes.PlatformRoleRosterQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.PlatformRoleRosterQuery, SchemaTypes.PlatformRoleRosterQueryVariables>;
export function usePlatformRoleRosterSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.PlatformRoleRosterQuery, SchemaTypes.PlatformRoleRosterQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformRoleRosterQuery | undefined,
  SchemaTypes.PlatformRoleRosterQueryVariables
>;
export function usePlatformRoleRosterSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.PlatformRoleRosterQuery, SchemaTypes.PlatformRoleRosterQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.PlatformRoleRosterQuery, SchemaTypes.PlatformRoleRosterQueryVariables>(
    PlatformRoleRosterDocument,
    options
  );
}
export type PlatformRoleRosterQueryHookResult = ReturnType<typeof usePlatformRoleRosterQuery>;
export type PlatformRoleRosterLazyQueryHookResult = ReturnType<typeof usePlatformRoleRosterLazyQuery>;
export type PlatformRoleRosterSuspenseQueryHookResult = ReturnType<typeof usePlatformRoleRosterSuspenseQuery>;
export type PlatformRoleRosterQueryResult = Apollo.QueryResult<
  SchemaTypes.PlatformRoleRosterQuery,
  SchemaTypes.PlatformRoleRosterQueryVariables
>;
export function refetchPlatformRoleRosterQuery(variables: SchemaTypes.PlatformRoleRosterQueryVariables) {
  return { query: PlatformRoleRosterDocument, variables: variables };
}
export const PlatformRoleCandidatesDocument = gql`
    query PlatformRoleCandidates($type: String!, $search: String, $first: Int!, $after: String) {
  actors(filter: {types: [$type], terms: $search}, first: $first, after: $after) {
    edges {
      node {
        ...PlatformRoleActor
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${PlatformRoleActorFragmentDoc}`;

/**
 * __usePlatformRoleCandidatesQuery__
 *
 * To run a query within a React component, call `usePlatformRoleCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `usePlatformRoleCandidatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePlatformRoleCandidatesQuery({
 *   variables: {
 *      type: // value for 'type'
 *      search: // value for 'search'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function usePlatformRoleCandidatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.PlatformRoleCandidatesQuery,
    SchemaTypes.PlatformRoleCandidatesQueryVariables
  > &
    ({ variables: SchemaTypes.PlatformRoleCandidatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PlatformRoleCandidatesQuery, SchemaTypes.PlatformRoleCandidatesQueryVariables>(
    PlatformRoleCandidatesDocument,
    options
  );
}
export function usePlatformRoleCandidatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PlatformRoleCandidatesQuery,
    SchemaTypes.PlatformRoleCandidatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.PlatformRoleCandidatesQuery, SchemaTypes.PlatformRoleCandidatesQueryVariables>(
    PlatformRoleCandidatesDocument,
    options
  );
}
// @ts-expect-error
export function usePlatformRoleCandidatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.PlatformRoleCandidatesQuery,
    SchemaTypes.PlatformRoleCandidatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformRoleCandidatesQuery,
  SchemaTypes.PlatformRoleCandidatesQueryVariables
>;
export function usePlatformRoleCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformRoleCandidatesQuery,
        SchemaTypes.PlatformRoleCandidatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PlatformRoleCandidatesQuery | undefined,
  SchemaTypes.PlatformRoleCandidatesQueryVariables
>;
export function usePlatformRoleCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PlatformRoleCandidatesQuery,
        SchemaTypes.PlatformRoleCandidatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.PlatformRoleCandidatesQuery,
    SchemaTypes.PlatformRoleCandidatesQueryVariables
  >(PlatformRoleCandidatesDocument, options);
}
export type PlatformRoleCandidatesQueryHookResult = ReturnType<typeof usePlatformRoleCandidatesQuery>;
export type PlatformRoleCandidatesLazyQueryHookResult = ReturnType<typeof usePlatformRoleCandidatesLazyQuery>;
export type PlatformRoleCandidatesSuspenseQueryHookResult = ReturnType<typeof usePlatformRoleCandidatesSuspenseQuery>;
export type PlatformRoleCandidatesQueryResult = Apollo.QueryResult<
  SchemaTypes.PlatformRoleCandidatesQuery,
  SchemaTypes.PlatformRoleCandidatesQueryVariables
>;
export function refetchPlatformRoleCandidatesQuery(variables: SchemaTypes.PlatformRoleCandidatesQueryVariables) {
  return { query: PlatformRoleCandidatesDocument, variables: variables };
}
export const SetPlatformRoleDocument = gql`
    mutation SetPlatformRole($actor: UUID!, $role: String!, $held: Boolean!) {
  setPlatformRole(actor: $actor, role: $role, held: $held)
}
    `;
export type SetPlatformRoleMutationFn = Apollo.MutationFunction<
  SchemaTypes.SetPlatformRoleMutation,
  SchemaTypes.SetPlatformRoleMutationVariables
>;

/**
 * __useSetPlatformRoleMutation__
 *
 * To run a mutation, you first call `useSetPlatformRoleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetPlatformRoleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setPlatformRoleMutation, { data, loading, error }] = useSetPlatformRoleMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      role: // value for 'role'
 *      held: // value for 'held'
 *   },
 * });
 */
export function useSetPlatformRoleMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SetPlatformRoleMutation,
    SchemaTypes.SetPlatformRoleMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SetPlatformRoleMutation, SchemaTypes.SetPlatformRoleMutationVariables>(
    SetPlatformRoleDocument,
    options
  );
}
export type SetPlatformRoleMutationHookResult = ReturnType<typeof useSetPlatformRoleMutation>;
export type SetPlatformRoleMutationResult = Apollo.MutationResult<SchemaTypes.SetPlatformRoleMutation>;
export type SetPlatformRoleMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SetPlatformRoleMutation,
  SchemaTypes.SetPlatformRoleMutationVariables
>;
export const NativeTransferSourceDocument = gql`
    query NativeTransferSource($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      ... on Space {
        depth
      }
      ... on InnovationPack {
        host {
          about {
            displayName
          }
        }
      }
      ... on InnovationHub {
        host {
          about {
            displayName
          }
        }
      }
      ... on Agent {
        account {
          host {
            about {
              displayName
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useNativeTransferSourceQuery__
 *
 * To run a query within a React component, call `useNativeTransferSourceQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeTransferSourceQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeTransferSourceQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useNativeTransferSourceQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeTransferSourceQuery,
    SchemaTypes.NativeTransferSourceQueryVariables
  > &
    ({ variables: SchemaTypes.NativeTransferSourceQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeTransferSourceQuery, SchemaTypes.NativeTransferSourceQueryVariables>(
    NativeTransferSourceDocument,
    options
  );
}
export function useNativeTransferSourceLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeTransferSourceQuery,
    SchemaTypes.NativeTransferSourceQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeTransferSourceQuery, SchemaTypes.NativeTransferSourceQueryVariables>(
    NativeTransferSourceDocument,
    options
  );
}
// @ts-expect-error
export function useNativeTransferSourceSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeTransferSourceQuery,
    SchemaTypes.NativeTransferSourceQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeTransferSourceQuery, SchemaTypes.NativeTransferSourceQueryVariables>;
export function useNativeTransferSourceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeTransferSourceQuery,
        SchemaTypes.NativeTransferSourceQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeTransferSourceQuery | undefined,
  SchemaTypes.NativeTransferSourceQueryVariables
>;
export function useNativeTransferSourceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeTransferSourceQuery,
        SchemaTypes.NativeTransferSourceQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeTransferSourceQuery, SchemaTypes.NativeTransferSourceQueryVariables>(
    NativeTransferSourceDocument,
    options
  );
}
export type NativeTransferSourceQueryHookResult = ReturnType<typeof useNativeTransferSourceQuery>;
export type NativeTransferSourceLazyQueryHookResult = ReturnType<typeof useNativeTransferSourceLazyQuery>;
export type NativeTransferSourceSuspenseQueryHookResult = ReturnType<typeof useNativeTransferSourceSuspenseQuery>;
export type NativeTransferSourceQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeTransferSourceQuery,
  SchemaTypes.NativeTransferSourceQueryVariables
>;
export function refetchNativeTransferSourceQuery(variables: SchemaTypes.NativeTransferSourceQueryVariables) {
  return { query: NativeTransferSourceDocument, variables: variables };
}
export const NativeTransferOwnerDocument = gql`
    query NativeTransferOwner($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      ... on User {
        about {
          displayName
        }
        account {
          id
          canAcceptTransfer
        }
      }
      ... on Organization {
        about {
          displayName
        }
        account {
          id
          canAcceptTransfer
        }
      }
    }
  }
}
    `;

/**
 * __useNativeTransferOwnerQuery__
 *
 * To run a query within a React component, call `useNativeTransferOwnerQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeTransferOwnerQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeTransferOwnerQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useNativeTransferOwnerQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeTransferOwnerQuery,
    SchemaTypes.NativeTransferOwnerQueryVariables
  > &
    ({ variables: SchemaTypes.NativeTransferOwnerQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeTransferOwnerQuery, SchemaTypes.NativeTransferOwnerQueryVariables>(
    NativeTransferOwnerDocument,
    options
  );
}
export function useNativeTransferOwnerLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeTransferOwnerQuery,
    SchemaTypes.NativeTransferOwnerQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeTransferOwnerQuery, SchemaTypes.NativeTransferOwnerQueryVariables>(
    NativeTransferOwnerDocument,
    options
  );
}
// @ts-expect-error
export function useNativeTransferOwnerSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeTransferOwnerQuery,
    SchemaTypes.NativeTransferOwnerQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeTransferOwnerQuery, SchemaTypes.NativeTransferOwnerQueryVariables>;
export function useNativeTransferOwnerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeTransferOwnerQuery,
        SchemaTypes.NativeTransferOwnerQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeTransferOwnerQuery | undefined,
  SchemaTypes.NativeTransferOwnerQueryVariables
>;
export function useNativeTransferOwnerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeTransferOwnerQuery,
        SchemaTypes.NativeTransferOwnerQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeTransferOwnerQuery, SchemaTypes.NativeTransferOwnerQueryVariables>(
    NativeTransferOwnerDocument,
    options
  );
}
export type NativeTransferOwnerQueryHookResult = ReturnType<typeof useNativeTransferOwnerQuery>;
export type NativeTransferOwnerLazyQueryHookResult = ReturnType<typeof useNativeTransferOwnerLazyQuery>;
export type NativeTransferOwnerSuspenseQueryHookResult = ReturnType<typeof useNativeTransferOwnerSuspenseQuery>;
export type NativeTransferOwnerQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeTransferOwnerQuery,
  SchemaTypes.NativeTransferOwnerQueryVariables
>;
export function refetchNativeTransferOwnerQuery(variables: SchemaTypes.NativeTransferOwnerQueryVariables) {
  return { query: NativeTransferOwnerDocument, variables: variables };
}
export const NativeTransferAccountsDocument = gql`
    query NativeTransferAccounts($filter: ActorFilter!) {
  actors(filter: $filter, first: 20) {
    edges {
      node {
        about {
          displayName
        }
        ... on User {
          account {
            id
            canAcceptTransfer
          }
        }
        ... on Organization {
          account {
            id
            canAcceptTransfer
          }
        }
      }
    }
  }
}
    `;

/**
 * __useNativeTransferAccountsQuery__
 *
 * To run a query within a React component, call `useNativeTransferAccountsQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeTransferAccountsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeTransferAccountsQuery({
 *   variables: {
 *      filter: // value for 'filter'
 *   },
 * });
 */
export function useNativeTransferAccountsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeTransferAccountsQuery,
    SchemaTypes.NativeTransferAccountsQueryVariables
  > &
    ({ variables: SchemaTypes.NativeTransferAccountsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeTransferAccountsQuery, SchemaTypes.NativeTransferAccountsQueryVariables>(
    NativeTransferAccountsDocument,
    options
  );
}
export function useNativeTransferAccountsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeTransferAccountsQuery,
    SchemaTypes.NativeTransferAccountsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeTransferAccountsQuery, SchemaTypes.NativeTransferAccountsQueryVariables>(
    NativeTransferAccountsDocument,
    options
  );
}
// @ts-expect-error
export function useNativeTransferAccountsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeTransferAccountsQuery,
    SchemaTypes.NativeTransferAccountsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeTransferAccountsQuery,
  SchemaTypes.NativeTransferAccountsQueryVariables
>;
export function useNativeTransferAccountsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeTransferAccountsQuery,
        SchemaTypes.NativeTransferAccountsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeTransferAccountsQuery | undefined,
  SchemaTypes.NativeTransferAccountsQueryVariables
>;
export function useNativeTransferAccountsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeTransferAccountsQuery,
        SchemaTypes.NativeTransferAccountsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeTransferAccountsQuery,
    SchemaTypes.NativeTransferAccountsQueryVariables
  >(NativeTransferAccountsDocument, options);
}
export type NativeTransferAccountsQueryHookResult = ReturnType<typeof useNativeTransferAccountsQuery>;
export type NativeTransferAccountsLazyQueryHookResult = ReturnType<typeof useNativeTransferAccountsLazyQuery>;
export type NativeTransferAccountsSuspenseQueryHookResult = ReturnType<typeof useNativeTransferAccountsSuspenseQuery>;
export type NativeTransferAccountsQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeTransferAccountsQuery,
  SchemaTypes.NativeTransferAccountsQueryVariables
>;
export function refetchNativeTransferAccountsQuery(variables: SchemaTypes.NativeTransferAccountsQueryVariables) {
  return { query: NativeTransferAccountsDocument, variables: variables };
}
export const NativeTransferResourceDocument = gql`
    mutation NativeTransferResource($id: UUID!, $account: UUID!) {
  transfer(id: $id, account: $account) {
    id
  }
}
    `;
export type NativeTransferResourceMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeTransferResourceMutation,
  SchemaTypes.NativeTransferResourceMutationVariables
>;

/**
 * __useNativeTransferResourceMutation__
 *
 * To run a mutation, you first call `useNativeTransferResourceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeTransferResourceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeTransferResourceMutation, { data, loading, error }] = useNativeTransferResourceMutation({
 *   variables: {
 *      id: // value for 'id'
 *      account: // value for 'account'
 *   },
 * });
 */
export function useNativeTransferResourceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeTransferResourceMutation,
    SchemaTypes.NativeTransferResourceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeTransferResourceMutation,
    SchemaTypes.NativeTransferResourceMutationVariables
  >(NativeTransferResourceDocument, options);
}
export type NativeTransferResourceMutationHookResult = ReturnType<typeof useNativeTransferResourceMutation>;
export type NativeTransferResourceMutationResult = Apollo.MutationResult<SchemaTypes.NativeTransferResourceMutation>;
export type NativeTransferResourceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeTransferResourceMutation,
  SchemaTypes.NativeTransferResourceMutationVariables
>;
export const V2SpaceConversionUrlResolveDocument = gql`
    query V2SpaceConversionUrlResolve($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      entityType
      ... on Space {
        depth
      }
    }
    ancestors {
      id
      ... on Space {
        depth
      }
    }
  }
}
    `;

/**
 * __useV2SpaceConversionUrlResolveQuery__
 *
 * To run a query within a React component, call `useV2SpaceConversionUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SpaceConversionUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SpaceConversionUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useV2SpaceConversionUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2SpaceConversionUrlResolveQuery,
    SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.V2SpaceConversionUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2SpaceConversionUrlResolveQuery,
    SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
  >(V2SpaceConversionUrlResolveDocument, options);
}
export function useV2SpaceConversionUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2SpaceConversionUrlResolveQuery,
    SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2SpaceConversionUrlResolveQuery,
    SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
  >(V2SpaceConversionUrlResolveDocument, options);
}
// @ts-expect-error
export function useV2SpaceConversionUrlResolveSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SpaceConversionUrlResolveQuery,
    SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceConversionUrlResolveQuery,
  SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
>;
export function useV2SpaceConversionUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceConversionUrlResolveQuery,
        SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceConversionUrlResolveQuery | undefined,
  SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
>;
export function useV2SpaceConversionUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceConversionUrlResolveQuery,
        SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2SpaceConversionUrlResolveQuery,
    SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
  >(V2SpaceConversionUrlResolveDocument, options);
}
export type V2SpaceConversionUrlResolveQueryHookResult = ReturnType<typeof useV2SpaceConversionUrlResolveQuery>;
export type V2SpaceConversionUrlResolveLazyQueryHookResult = ReturnType<typeof useV2SpaceConversionUrlResolveLazyQuery>;
export type V2SpaceConversionUrlResolveSuspenseQueryHookResult = ReturnType<
  typeof useV2SpaceConversionUrlResolveSuspenseQuery
>;
export type V2SpaceConversionUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SpaceConversionUrlResolveQuery,
  SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
>;
export function refetchV2SpaceConversionUrlResolveQuery(
  variables: SchemaTypes.V2SpaceConversionUrlResolveQueryVariables
) {
  return { query: V2SpaceConversionUrlResolveDocument, variables: variables };
}
export const V2SpaceConversionLookupDocument = gql`
    query V2SpaceConversionLookup($space: UUID!, $root: UUID!, $withCounts: Boolean!) {
  node(id: $space) {
    ... on Space {
      id
      about {
        displayName
      }
    }
  }
  root: node(id: $root) {
    ... on Space {
      host {
        about {
          displayName
        }
        account {
          id
        }
      }
    }
  }
  memberUsers: members(
    resource: $space
    role: "member"
    actorType: "user"
    first: 1
  ) @include(if: $withCounts) {
    totalCount
  }
  leadUsers: members(resource: $space, role: "lead", actorType: "user", first: 1) @include(if: $withCounts) {
    totalCount
  }
  memberOrganizations: members(
    resource: $space
    role: "member"
    actorType: "organization"
    first: 1
  ) @include(if: $withCounts) {
    totalCount
  }
  leadOrganizations: members(
    resource: $space
    role: "lead"
    actorType: "organization"
    first: 1
  ) @include(if: $withCounts) {
    totalCount
  }
  virtualContributors: members(
    resource: $space
    role: "member"
    actorType: "virtual_contributor"
    first: 1
  ) @include(if: $withCounts) {
    totalCount
  }
}
    `;

/**
 * __useV2SpaceConversionLookupQuery__
 *
 * To run a query within a React component, call `useV2SpaceConversionLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SpaceConversionLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SpaceConversionLookupQuery({
 *   variables: {
 *      space: // value for 'space'
 *      root: // value for 'root'
 *      withCounts: // value for 'withCounts'
 *   },
 * });
 */
export function useV2SpaceConversionLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2SpaceConversionLookupQuery,
    SchemaTypes.V2SpaceConversionLookupQueryVariables
  > &
    ({ variables: SchemaTypes.V2SpaceConversionLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2SpaceConversionLookupQuery, SchemaTypes.V2SpaceConversionLookupQueryVariables>(
    V2SpaceConversionLookupDocument,
    options
  );
}
export function useV2SpaceConversionLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2SpaceConversionLookupQuery,
    SchemaTypes.V2SpaceConversionLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2SpaceConversionLookupQuery,
    SchemaTypes.V2SpaceConversionLookupQueryVariables
  >(V2SpaceConversionLookupDocument, options);
}
// @ts-expect-error
export function useV2SpaceConversionLookupSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SpaceConversionLookupQuery,
    SchemaTypes.V2SpaceConversionLookupQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceConversionLookupQuery,
  SchemaTypes.V2SpaceConversionLookupQueryVariables
>;
export function useV2SpaceConversionLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceConversionLookupQuery,
        SchemaTypes.V2SpaceConversionLookupQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceConversionLookupQuery | undefined,
  SchemaTypes.V2SpaceConversionLookupQueryVariables
>;
export function useV2SpaceConversionLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceConversionLookupQuery,
        SchemaTypes.V2SpaceConversionLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2SpaceConversionLookupQuery,
    SchemaTypes.V2SpaceConversionLookupQueryVariables
  >(V2SpaceConversionLookupDocument, options);
}
export type V2SpaceConversionLookupQueryHookResult = ReturnType<typeof useV2SpaceConversionLookupQuery>;
export type V2SpaceConversionLookupLazyQueryHookResult = ReturnType<typeof useV2SpaceConversionLookupLazyQuery>;
export type V2SpaceConversionLookupSuspenseQueryHookResult = ReturnType<typeof useV2SpaceConversionLookupSuspenseQuery>;
export type V2SpaceConversionLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SpaceConversionLookupQuery,
  SchemaTypes.V2SpaceConversionLookupQueryVariables
>;
export function refetchV2SpaceConversionLookupQuery(variables: SchemaTypes.V2SpaceConversionLookupQueryVariables) {
  return { query: V2SpaceConversionLookupDocument, variables: variables };
}
export const V2SpaceConversionSiblingSubspacesDocument = gql`
    query V2SpaceConversionSiblingSubspaces($root: UUID!) {
  spaces(filter: {parent: $root, kind: SPACE}, first: 500) {
    edges {
      node {
        id
        handle
        about {
          displayName
        }
      }
    }
  }
}
    `;

/**
 * __useV2SpaceConversionSiblingSubspacesQuery__
 *
 * To run a query within a React component, call `useV2SpaceConversionSiblingSubspacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SpaceConversionSiblingSubspacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SpaceConversionSiblingSubspacesQuery({
 *   variables: {
 *      root: // value for 'root'
 *   },
 * });
 */
export function useV2SpaceConversionSiblingSubspacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
  > &
    ({ variables: SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
  >(V2SpaceConversionSiblingSubspacesDocument, options);
}
export function useV2SpaceConversionSiblingSubspacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
  >(V2SpaceConversionSiblingSubspacesDocument, options);
}
// @ts-expect-error
export function useV2SpaceConversionSiblingSubspacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
  SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
>;
export function useV2SpaceConversionSiblingSubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
        SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceConversionSiblingSubspacesQuery | undefined,
  SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
>;
export function useV2SpaceConversionSiblingSubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
        SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
    SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
  >(V2SpaceConversionSiblingSubspacesDocument, options);
}
export type V2SpaceConversionSiblingSubspacesQueryHookResult = ReturnType<
  typeof useV2SpaceConversionSiblingSubspacesQuery
>;
export type V2SpaceConversionSiblingSubspacesLazyQueryHookResult = ReturnType<
  typeof useV2SpaceConversionSiblingSubspacesLazyQuery
>;
export type V2SpaceConversionSiblingSubspacesSuspenseQueryHookResult = ReturnType<
  typeof useV2SpaceConversionSiblingSubspacesSuspenseQuery
>;
export type V2SpaceConversionSiblingSubspacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SpaceConversionSiblingSubspacesQuery,
  SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
>;
export function refetchV2SpaceConversionSiblingSubspacesQuery(
  variables: SchemaTypes.V2SpaceConversionSiblingSubspacesQueryVariables
) {
  return { query: V2SpaceConversionSiblingSubspacesDocument, variables: variables };
}
export const V2SpaceMoveTargetL0SpacesDocument = gql`
    query V2SpaceMoveTargetL0Spaces {
  spaces(
    filter: {depths: [0], status: [ACTIVE, DEMO, INACTIVE, ARCHIVED]}
    first: 100
  ) {
    edges {
      node {
        id
        handle
        about {
          displayName
        }
      }
    }
  }
}
    `;

/**
 * __useV2SpaceMoveTargetL0SpacesQuery__
 *
 * To run a query within a React component, call `useV2SpaceMoveTargetL0SpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SpaceMoveTargetL0SpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SpaceMoveTargetL0SpacesQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2SpaceMoveTargetL0SpacesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
  >(V2SpaceMoveTargetL0SpacesDocument, options);
}
export function useV2SpaceMoveTargetL0SpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
  >(V2SpaceMoveTargetL0SpacesDocument, options);
}
// @ts-expect-error
export function useV2SpaceMoveTargetL0SpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
  SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
>;
export function useV2SpaceMoveTargetL0SpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
        SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceMoveTargetL0SpacesQuery | undefined,
  SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
>;
export function useV2SpaceMoveTargetL0SpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
        SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
    SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
  >(V2SpaceMoveTargetL0SpacesDocument, options);
}
export type V2SpaceMoveTargetL0SpacesQueryHookResult = ReturnType<typeof useV2SpaceMoveTargetL0SpacesQuery>;
export type V2SpaceMoveTargetL0SpacesLazyQueryHookResult = ReturnType<typeof useV2SpaceMoveTargetL0SpacesLazyQuery>;
export type V2SpaceMoveTargetL0SpacesSuspenseQueryHookResult = ReturnType<
  typeof useV2SpaceMoveTargetL0SpacesSuspenseQuery
>;
export type V2SpaceMoveTargetL0SpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SpaceMoveTargetL0SpacesQuery,
  SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables
>;
export function refetchV2SpaceMoveTargetL0SpacesQuery(variables?: SchemaTypes.V2SpaceMoveTargetL0SpacesQueryVariables) {
  return { query: V2SpaceMoveTargetL0SpacesDocument, variables: variables };
}
export const V2SpaceMoveTargetL1SubspacesDocument = gql`
    query V2SpaceMoveTargetL1Subspaces($root: UUID!) {
  spaces(filter: {parent: $root, kind: SPACE}, first: 500) {
    edges {
      node {
        id
        handle
        about {
          displayName
        }
      }
    }
  }
}
    `;

/**
 * __useV2SpaceMoveTargetL1SubspacesQuery__
 *
 * To run a query within a React component, call `useV2SpaceMoveTargetL1SubspacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SpaceMoveTargetL1SubspacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SpaceMoveTargetL1SubspacesQuery({
 *   variables: {
 *      root: // value for 'root'
 *   },
 * });
 */
export function useV2SpaceMoveTargetL1SubspacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
  > &
    ({ variables: SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
  >(V2SpaceMoveTargetL1SubspacesDocument, options);
}
export function useV2SpaceMoveTargetL1SubspacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
  >(V2SpaceMoveTargetL1SubspacesDocument, options);
}
// @ts-expect-error
export function useV2SpaceMoveTargetL1SubspacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
  SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
>;
export function useV2SpaceMoveTargetL1SubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
        SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery | undefined,
  SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
>;
export function useV2SpaceMoveTargetL1SubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
        SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
    SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
  >(V2SpaceMoveTargetL1SubspacesDocument, options);
}
export type V2SpaceMoveTargetL1SubspacesQueryHookResult = ReturnType<typeof useV2SpaceMoveTargetL1SubspacesQuery>;
export type V2SpaceMoveTargetL1SubspacesLazyQueryHookResult = ReturnType<
  typeof useV2SpaceMoveTargetL1SubspacesLazyQuery
>;
export type V2SpaceMoveTargetL1SubspacesSuspenseQueryHookResult = ReturnType<
  typeof useV2SpaceMoveTargetL1SubspacesSuspenseQuery
>;
export type V2SpaceMoveTargetL1SubspacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SpaceMoveTargetL1SubspacesQuery,
  SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
>;
export function refetchV2SpaceMoveTargetL1SubspacesQuery(
  variables: SchemaTypes.V2SpaceMoveTargetL1SubspacesQueryVariables
) {
  return { query: V2SpaceMoveTargetL1SubspacesDocument, variables: variables };
}
export const V2MoveSpaceDocument = gql`
    mutation V2MoveSpace($id: UUID!, $parent: UUID!, $account: UUID, $autoInvite: Boolean, $message: String) {
  moveSpace(
    id: $id
    parent: $parent
    account: $account
    autoInvite: $autoInvite
    message: $message
  ) {
    id
    url
  }
}
    `;
export type V2MoveSpaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2MoveSpaceMutation,
  SchemaTypes.V2MoveSpaceMutationVariables
>;

/**
 * __useV2MoveSpaceMutation__
 *
 * To run a mutation, you first call `useV2MoveSpaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2MoveSpaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2MoveSpaceMutation, { data, loading, error }] = useV2MoveSpaceMutation({
 *   variables: {
 *      id: // value for 'id'
 *      parent: // value for 'parent'
 *      account: // value for 'account'
 *      autoInvite: // value for 'autoInvite'
 *      message: // value for 'message'
 *   },
 * });
 */
export function useV2MoveSpaceMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.V2MoveSpaceMutation, SchemaTypes.V2MoveSpaceMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2MoveSpaceMutation, SchemaTypes.V2MoveSpaceMutationVariables>(
    V2MoveSpaceDocument,
    options
  );
}
export type V2MoveSpaceMutationHookResult = ReturnType<typeof useV2MoveSpaceMutation>;
export type V2MoveSpaceMutationResult = Apollo.MutationResult<SchemaTypes.V2MoveSpaceMutation>;
export type V2MoveSpaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2MoveSpaceMutation,
  SchemaTypes.V2MoveSpaceMutationVariables
>;
export const V2VcConversionUrlResolveDocument = gql`
    query V2VcConversionUrlResolve($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      entityType
    }
  }
}
    `;

/**
 * __useV2VcConversionUrlResolveQuery__
 *
 * To run a query within a React component, call `useV2VcConversionUrlResolveQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcConversionUrlResolveQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcConversionUrlResolveQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useV2VcConversionUrlResolveQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2VcConversionUrlResolveQuery,
    SchemaTypes.V2VcConversionUrlResolveQueryVariables
  > &
    ({ variables: SchemaTypes.V2VcConversionUrlResolveQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcConversionUrlResolveQuery, SchemaTypes.V2VcConversionUrlResolveQueryVariables>(
    V2VcConversionUrlResolveDocument,
    options
  );
}
export function useV2VcConversionUrlResolveLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VcConversionUrlResolveQuery,
    SchemaTypes.V2VcConversionUrlResolveQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2VcConversionUrlResolveQuery,
    SchemaTypes.V2VcConversionUrlResolveQueryVariables
  >(V2VcConversionUrlResolveDocument, options);
}
// @ts-expect-error
export function useV2VcConversionUrlResolveSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcConversionUrlResolveQuery,
    SchemaTypes.V2VcConversionUrlResolveQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcConversionUrlResolveQuery,
  SchemaTypes.V2VcConversionUrlResolveQueryVariables
>;
export function useV2VcConversionUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcConversionUrlResolveQuery,
        SchemaTypes.V2VcConversionUrlResolveQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcConversionUrlResolveQuery | undefined,
  SchemaTypes.V2VcConversionUrlResolveQueryVariables
>;
export function useV2VcConversionUrlResolveSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcConversionUrlResolveQuery,
        SchemaTypes.V2VcConversionUrlResolveQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2VcConversionUrlResolveQuery,
    SchemaTypes.V2VcConversionUrlResolveQueryVariables
  >(V2VcConversionUrlResolveDocument, options);
}
export type V2VcConversionUrlResolveQueryHookResult = ReturnType<typeof useV2VcConversionUrlResolveQuery>;
export type V2VcConversionUrlResolveLazyQueryHookResult = ReturnType<typeof useV2VcConversionUrlResolveLazyQuery>;
export type V2VcConversionUrlResolveSuspenseQueryHookResult = ReturnType<
  typeof useV2VcConversionUrlResolveSuspenseQuery
>;
export type V2VcConversionUrlResolveQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcConversionUrlResolveQuery,
  SchemaTypes.V2VcConversionUrlResolveQueryVariables
>;
export function refetchV2VcConversionUrlResolveQuery(variables: SchemaTypes.V2VcConversionUrlResolveQueryVariables) {
  return { query: V2VcConversionUrlResolveDocument, variables: variables };
}
export const V2VcConversionLookupDocument = gql`
    query V2VcConversionLookup($agent: UUID!) {
  node(id: $agent) {
    ... on Agent {
      id
      knowledgeKind
      knowledge {
        id
        about {
          displayName
        }
      }
      account {
        host {
          about {
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useV2VcConversionLookupQuery__
 *
 * To run a query within a React component, call `useV2VcConversionLookupQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcConversionLookupQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcConversionLookupQuery({
 *   variables: {
 *      agent: // value for 'agent'
 *   },
 * });
 */
export function useV2VcConversionLookupQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2VcConversionLookupQuery,
    SchemaTypes.V2VcConversionLookupQueryVariables
  > &
    ({ variables: SchemaTypes.V2VcConversionLookupQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcConversionLookupQuery, SchemaTypes.V2VcConversionLookupQueryVariables>(
    V2VcConversionLookupDocument,
    options
  );
}
export function useV2VcConversionLookupLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VcConversionLookupQuery,
    SchemaTypes.V2VcConversionLookupQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcConversionLookupQuery, SchemaTypes.V2VcConversionLookupQueryVariables>(
    V2VcConversionLookupDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcConversionLookupSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcConversionLookupQuery,
    SchemaTypes.V2VcConversionLookupQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcConversionLookupQuery, SchemaTypes.V2VcConversionLookupQueryVariables>;
export function useV2VcConversionLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcConversionLookupQuery,
        SchemaTypes.V2VcConversionLookupQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcConversionLookupQuery | undefined,
  SchemaTypes.V2VcConversionLookupQueryVariables
>;
export function useV2VcConversionLookupSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcConversionLookupQuery,
        SchemaTypes.V2VcConversionLookupQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VcConversionLookupQuery, SchemaTypes.V2VcConversionLookupQueryVariables>(
    V2VcConversionLookupDocument,
    options
  );
}
export type V2VcConversionLookupQueryHookResult = ReturnType<typeof useV2VcConversionLookupQuery>;
export type V2VcConversionLookupLazyQueryHookResult = ReturnType<typeof useV2VcConversionLookupLazyQuery>;
export type V2VcConversionLookupSuspenseQueryHookResult = ReturnType<typeof useV2VcConversionLookupSuspenseQuery>;
export type V2VcConversionLookupQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcConversionLookupQuery,
  SchemaTypes.V2VcConversionLookupQueryVariables
>;
export function refetchV2VcConversionLookupQuery(variables: SchemaTypes.V2VcConversionLookupQueryVariables) {
  return { query: V2VcConversionLookupDocument, variables: variables };
}
export const V2VcConversionSourceSpaceCalloutsDocument = gql`
    query V2VcConversionSourceSpaceCallouts($space: UUID!) {
  spacePosts(
    space: $space
    kinds: ["contributors", "cta", "document", "form", "gallery", "poll", "spaces", "task_board", "text"]
    first: 1
  ) {
    totalCount
  }
}
    `;

/**
 * __useV2VcConversionSourceSpaceCalloutsQuery__
 *
 * To run a query within a React component, call `useV2VcConversionSourceSpaceCalloutsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcConversionSourceSpaceCalloutsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcConversionSourceSpaceCalloutsQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useV2VcConversionSourceSpaceCalloutsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
  > &
    ({ variables: SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
  >(V2VcConversionSourceSpaceCalloutsDocument, options);
}
export function useV2VcConversionSourceSpaceCalloutsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
  >(V2VcConversionSourceSpaceCalloutsDocument, options);
}
// @ts-expect-error
export function useV2VcConversionSourceSpaceCalloutsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
  SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
>;
export function useV2VcConversionSourceSpaceCalloutsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
        SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery | undefined,
  SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
>;
export function useV2VcConversionSourceSpaceCalloutsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
        SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
    SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
  >(V2VcConversionSourceSpaceCalloutsDocument, options);
}
export type V2VcConversionSourceSpaceCalloutsQueryHookResult = ReturnType<
  typeof useV2VcConversionSourceSpaceCalloutsQuery
>;
export type V2VcConversionSourceSpaceCalloutsLazyQueryHookResult = ReturnType<
  typeof useV2VcConversionSourceSpaceCalloutsLazyQuery
>;
export type V2VcConversionSourceSpaceCalloutsSuspenseQueryHookResult = ReturnType<
  typeof useV2VcConversionSourceSpaceCalloutsSuspenseQuery
>;
export type V2VcConversionSourceSpaceCalloutsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcConversionSourceSpaceCalloutsQuery,
  SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
>;
export function refetchV2VcConversionSourceSpaceCalloutsQuery(
  variables: SchemaTypes.V2VcConversionSourceSpaceCalloutsQueryVariables
) {
  return { query: V2VcConversionSourceSpaceCalloutsDocument, variables: variables };
}
export const V2ConvertAgentKnowledgeDocument = gql`
    mutation V2ConvertAgentKnowledge($agent: UUID!) {
  convertAgentKnowledge(agent: $agent) {
    id
    knowledgeKind
  }
}
    `;
export type V2ConvertAgentKnowledgeMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2ConvertAgentKnowledgeMutation,
  SchemaTypes.V2ConvertAgentKnowledgeMutationVariables
>;

/**
 * __useV2ConvertAgentKnowledgeMutation__
 *
 * To run a mutation, you first call `useV2ConvertAgentKnowledgeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2ConvertAgentKnowledgeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2ConvertAgentKnowledgeMutation, { data, loading, error }] = useV2ConvertAgentKnowledgeMutation({
 *   variables: {
 *      agent: // value for 'agent'
 *   },
 * });
 */
export function useV2ConvertAgentKnowledgeMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2ConvertAgentKnowledgeMutation,
    SchemaTypes.V2ConvertAgentKnowledgeMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2ConvertAgentKnowledgeMutation,
    SchemaTypes.V2ConvertAgentKnowledgeMutationVariables
  >(V2ConvertAgentKnowledgeDocument, options);
}
export type V2ConvertAgentKnowledgeMutationHookResult = ReturnType<typeof useV2ConvertAgentKnowledgeMutation>;
export type V2ConvertAgentKnowledgeMutationResult = Apollo.MutationResult<SchemaTypes.V2ConvertAgentKnowledgeMutation>;
export type V2ConvertAgentKnowledgeMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2ConvertAgentKnowledgeMutation,
  SchemaTypes.V2ConvertAgentKnowledgeMutationVariables
>;
export const CreateSpaceVisualConstraintsDocument = gql`
    query CreateSpaceVisualConstraints {
  config {
    visualConstraints {
      name
      minWidth
      maxWidth
      minHeight
      maxHeight
      aspectRatio
      minAspectRatio
      maxAspectRatio
      allowedTypes
    }
  }
}
    `;

/**
 * __useCreateSpaceVisualConstraintsQuery__
 *
 * To run a query within a React component, call `useCreateSpaceVisualConstraintsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpaceVisualConstraintsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpaceVisualConstraintsQuery({
 *   variables: {
 *   },
 * });
 */
export function useCreateSpaceVisualConstraintsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.CreateSpaceVisualConstraintsQuery,
    SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CreateSpaceVisualConstraintsQuery,
    SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
  >(CreateSpaceVisualConstraintsDocument, options);
}
export function useCreateSpaceVisualConstraintsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpaceVisualConstraintsQuery,
    SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSpaceVisualConstraintsQuery,
    SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
  >(CreateSpaceVisualConstraintsDocument, options);
}
// @ts-expect-error
export function useCreateSpaceVisualConstraintsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpaceVisualConstraintsQuery,
    SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceVisualConstraintsQuery,
  SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
>;
export function useCreateSpaceVisualConstraintsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceVisualConstraintsQuery,
        SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceVisualConstraintsQuery | undefined,
  SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
>;
export function useCreateSpaceVisualConstraintsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceVisualConstraintsQuery,
        SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSpaceVisualConstraintsQuery,
    SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
  >(CreateSpaceVisualConstraintsDocument, options);
}
export type CreateSpaceVisualConstraintsQueryHookResult = ReturnType<typeof useCreateSpaceVisualConstraintsQuery>;
export type CreateSpaceVisualConstraintsLazyQueryHookResult = ReturnType<
  typeof useCreateSpaceVisualConstraintsLazyQuery
>;
export type CreateSpaceVisualConstraintsSuspenseQueryHookResult = ReturnType<
  typeof useCreateSpaceVisualConstraintsSuspenseQuery
>;
export type CreateSpaceVisualConstraintsQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpaceVisualConstraintsQuery,
  SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
>;
export function refetchCreateSpaceVisualConstraintsQuery(
  variables?: SchemaTypes.CreateSpaceVisualConstraintsQueryVariables
) {
  return { query: CreateSpaceVisualConstraintsDocument, variables: variables };
}
export const CreateSpaceViewerAccountDocument = gql`
    query CreateSpaceViewerAccount {
  viewer {
    id
    account {
      ...CreateSpaceAccount
    }
  }
}
    ${CreateSpaceAccountFragmentDoc}`;

/**
 * __useCreateSpaceViewerAccountQuery__
 *
 * To run a query within a React component, call `useCreateSpaceViewerAccountQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpaceViewerAccountQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpaceViewerAccountQuery({
 *   variables: {
 *   },
 * });
 */
export function useCreateSpaceViewerAccountQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.CreateSpaceViewerAccountQuery,
    SchemaTypes.CreateSpaceViewerAccountQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CreateSpaceViewerAccountQuery, SchemaTypes.CreateSpaceViewerAccountQueryVariables>(
    CreateSpaceViewerAccountDocument,
    options
  );
}
export function useCreateSpaceViewerAccountLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpaceViewerAccountQuery,
    SchemaTypes.CreateSpaceViewerAccountQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSpaceViewerAccountQuery,
    SchemaTypes.CreateSpaceViewerAccountQueryVariables
  >(CreateSpaceViewerAccountDocument, options);
}
// @ts-expect-error
export function useCreateSpaceViewerAccountSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpaceViewerAccountQuery,
    SchemaTypes.CreateSpaceViewerAccountQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceViewerAccountQuery,
  SchemaTypes.CreateSpaceViewerAccountQueryVariables
>;
export function useCreateSpaceViewerAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceViewerAccountQuery,
        SchemaTypes.CreateSpaceViewerAccountQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceViewerAccountQuery | undefined,
  SchemaTypes.CreateSpaceViewerAccountQueryVariables
>;
export function useCreateSpaceViewerAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceViewerAccountQuery,
        SchemaTypes.CreateSpaceViewerAccountQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSpaceViewerAccountQuery,
    SchemaTypes.CreateSpaceViewerAccountQueryVariables
  >(CreateSpaceViewerAccountDocument, options);
}
export type CreateSpaceViewerAccountQueryHookResult = ReturnType<typeof useCreateSpaceViewerAccountQuery>;
export type CreateSpaceViewerAccountLazyQueryHookResult = ReturnType<typeof useCreateSpaceViewerAccountLazyQuery>;
export type CreateSpaceViewerAccountSuspenseQueryHookResult = ReturnType<
  typeof useCreateSpaceViewerAccountSuspenseQuery
>;
export type CreateSpaceViewerAccountQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpaceViewerAccountQuery,
  SchemaTypes.CreateSpaceViewerAccountQueryVariables
>;
export function refetchCreateSpaceViewerAccountQuery(variables?: SchemaTypes.CreateSpaceViewerAccountQueryVariables) {
  return { query: CreateSpaceViewerAccountDocument, variables: variables };
}
export const CreateSpaceOrganizationAccountDocument = gql`
    query CreateSpaceOrganizationAccount($organization: UUID!) {
  node(id: $organization) {
    id
    ... on Organization {
      account {
        ...CreateSpaceAccount
      }
    }
  }
}
    ${CreateSpaceAccountFragmentDoc}`;

/**
 * __useCreateSpaceOrganizationAccountQuery__
 *
 * To run a query within a React component, call `useCreateSpaceOrganizationAccountQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpaceOrganizationAccountQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpaceOrganizationAccountQuery({
 *   variables: {
 *      organization: // value for 'organization'
 *   },
 * });
 */
export function useCreateSpaceOrganizationAccountQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CreateSpaceOrganizationAccountQuery,
    SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
  > &
    ({ variables: SchemaTypes.CreateSpaceOrganizationAccountQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CreateSpaceOrganizationAccountQuery,
    SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
  >(CreateSpaceOrganizationAccountDocument, options);
}
export function useCreateSpaceOrganizationAccountLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpaceOrganizationAccountQuery,
    SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSpaceOrganizationAccountQuery,
    SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
  >(CreateSpaceOrganizationAccountDocument, options);
}
// @ts-expect-error
export function useCreateSpaceOrganizationAccountSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpaceOrganizationAccountQuery,
    SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceOrganizationAccountQuery,
  SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
>;
export function useCreateSpaceOrganizationAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceOrganizationAccountQuery,
        SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceOrganizationAccountQuery | undefined,
  SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
>;
export function useCreateSpaceOrganizationAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceOrganizationAccountQuery,
        SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSpaceOrganizationAccountQuery,
    SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
  >(CreateSpaceOrganizationAccountDocument, options);
}
export type CreateSpaceOrganizationAccountQueryHookResult = ReturnType<typeof useCreateSpaceOrganizationAccountQuery>;
export type CreateSpaceOrganizationAccountLazyQueryHookResult = ReturnType<
  typeof useCreateSpaceOrganizationAccountLazyQuery
>;
export type CreateSpaceOrganizationAccountSuspenseQueryHookResult = ReturnType<
  typeof useCreateSpaceOrganizationAccountSuspenseQuery
>;
export type CreateSpaceOrganizationAccountQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpaceOrganizationAccountQuery,
  SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
>;
export function refetchCreateSpaceOrganizationAccountQuery(
  variables: SchemaTypes.CreateSpaceOrganizationAccountQueryVariables
) {
  return { query: CreateSpaceOrganizationAccountDocument, variables: variables };
}
export const CreateSpacePlansDocument = gql`
    query CreateSpacePlans {
  plans(scope: SPACE) {
    id
    name
    sortOrder
    enabled
    entitlements {
      name
    }
  }
  config {
    entitlementCatalog {
      name
      effectiveEntitlement
      creationKinds {
        entityType
        kind
      }
    }
  }
}
    `;

/**
 * __useCreateSpacePlansQuery__
 *
 * To run a query within a React component, call `useCreateSpacePlansQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpacePlansQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpacePlansQuery({
 *   variables: {
 *   },
 * });
 */
export function useCreateSpacePlansQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>(
    CreateSpacePlansDocument,
    options
  );
}
export function useCreateSpacePlansLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpacePlansQuery,
    SchemaTypes.CreateSpacePlansQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>(
    CreateSpacePlansDocument,
    options
  );
}
// @ts-expect-error
export function useCreateSpacePlansSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpacePlansQuery,
    SchemaTypes.CreateSpacePlansQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>;
export function useCreateSpacePlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpacePlansQuery | undefined,
  SchemaTypes.CreateSpacePlansQueryVariables
>;
export function useCreateSpacePlansSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CreateSpacePlansQuery, SchemaTypes.CreateSpacePlansQueryVariables>(
    CreateSpacePlansDocument,
    options
  );
}
export type CreateSpacePlansQueryHookResult = ReturnType<typeof useCreateSpacePlansQuery>;
export type CreateSpacePlansLazyQueryHookResult = ReturnType<typeof useCreateSpacePlansLazyQuery>;
export type CreateSpacePlansSuspenseQueryHookResult = ReturnType<typeof useCreateSpacePlansSuspenseQuery>;
export type CreateSpacePlansQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpacePlansQuery,
  SchemaTypes.CreateSpacePlansQueryVariables
>;
export function refetchCreateSpacePlansQuery(variables?: SchemaTypes.CreateSpacePlansQueryVariables) {
  return { query: CreateSpacePlansDocument, variables: variables };
}
export const CreateSpaceDocument = gql`
    mutation CreateSpace($input: CreateSpaceInput!) {
  createSpace(input: $input) {
    node {
      id
      ... on Space {
        url
      }
    }
    omissions {
      path
      code
    }
  }
}
    `;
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
 *      input: // value for 'input'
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
export const CreateSubspaceDocument = gql`
    mutation CreateSubspace($input: CreateSpaceInput!) {
  createSpace(input: $input) {
    node {
      id
      ... on Space {
        url
      }
    }
    omissions {
      path
      code
    }
  }
}
    `;
export type CreateSubspaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.CreateSubspaceMutation,
  SchemaTypes.CreateSubspaceMutationVariables
>;

/**
 * __useCreateSubspaceMutation__
 *
 * To run a mutation, you first call `useCreateSubspaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateSubspaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createSubspaceMutation, { data, loading, error }] = useCreateSubspaceMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCreateSubspaceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CreateSubspaceMutation,
    SchemaTypes.CreateSubspaceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CreateSubspaceMutation, SchemaTypes.CreateSubspaceMutationVariables>(
    CreateSubspaceDocument,
    options
  );
}
export type CreateSubspaceMutationHookResult = ReturnType<typeof useCreateSubspaceMutation>;
export type CreateSubspaceMutationResult = Apollo.MutationResult<SchemaTypes.CreateSubspaceMutation>;
export type CreateSubspaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CreateSubspaceMutation,
  SchemaTypes.CreateSubspaceMutationVariables
>;
export const RequestVisualUploadDocument = gql`
    mutation RequestVisualUpload($owner: UUID!, $mime: String!, $size: Long!, $destination: String!, $displayName: String, $alt: String, $sortOrder: Int) {
  requestUpload(
    owner: $owner
    mime: $mime
    size: $size
    action: "CREATE_AND_ATTACH"
    destination: $destination
    displayName: $displayName
    alt: $alt
    sortOrder: $sortOrder
  ) {
    token
    url
  }
}
    `;
export type RequestVisualUploadMutationFn = Apollo.MutationFunction<
  SchemaTypes.RequestVisualUploadMutation,
  SchemaTypes.RequestVisualUploadMutationVariables
>;

/**
 * __useRequestVisualUploadMutation__
 *
 * To run a mutation, you first call `useRequestVisualUploadMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestVisualUploadMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestVisualUploadMutation, { data, loading, error }] = useRequestVisualUploadMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      mime: // value for 'mime'
 *      size: // value for 'size'
 *      destination: // value for 'destination'
 *      displayName: // value for 'displayName'
 *      alt: // value for 'alt'
 *      sortOrder: // value for 'sortOrder'
 *   },
 * });
 */
export function useRequestVisualUploadMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RequestVisualUploadMutation,
    SchemaTypes.RequestVisualUploadMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.RequestVisualUploadMutation, SchemaTypes.RequestVisualUploadMutationVariables>(
    RequestVisualUploadDocument,
    options
  );
}
export type RequestVisualUploadMutationHookResult = ReturnType<typeof useRequestVisualUploadMutation>;
export type RequestVisualUploadMutationResult = Apollo.MutationResult<SchemaTypes.RequestVisualUploadMutation>;
export type RequestVisualUploadMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RequestVisualUploadMutation,
  SchemaTypes.RequestVisualUploadMutationVariables
>;
export const SpacePageShellDocument = gql`
    query SpacePageShell($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ...SpaceShellFields
  }
}
    ${SpaceShellFieldsFragmentDoc}`;

/**
 * __useSpacePageShellQuery__
 *
 * To run a query within a React component, call `useSpacePageShellQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpacePageShellQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpacePageShellQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpacePageShellQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables> &
    ({ variables: SchemaTypes.SpacePageShellQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>(
    SpacePageShellDocument,
    options
  );
}
export function useSpacePageShellLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>(
    SpacePageShellDocument,
    options
  );
}
// @ts-expect-error
export function useSpacePageShellSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpacePageShellQuery,
    SchemaTypes.SpacePageShellQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>;
export function useSpacePageShellSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpacePageShellQuery | undefined, SchemaTypes.SpacePageShellQueryVariables>;
export function useSpacePageShellSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpacePageShellQuery, SchemaTypes.SpacePageShellQueryVariables>(
    SpacePageShellDocument,
    options
  );
}
export type SpacePageShellQueryHookResult = ReturnType<typeof useSpacePageShellQuery>;
export type SpacePageShellLazyQueryHookResult = ReturnType<typeof useSpacePageShellLazyQuery>;
export type SpacePageShellSuspenseQueryHookResult = ReturnType<typeof useSpacePageShellSuspenseQuery>;
export type SpacePageShellQueryResult = Apollo.QueryResult<
  SchemaTypes.SpacePageShellQuery,
  SchemaTypes.SpacePageShellQueryVariables
>;
export function refetchSpacePageShellQuery(variables: SchemaTypes.SpacePageShellQueryVariables) {
  return { query: SpacePageShellDocument, variables: variables };
}
export const SpaceGuidelinesDocument = gql`
    query SpaceGuidelines($id: UUID!) {
  node(id: $id) {
    id
    ... on Space {
      guidelines
      about {
        facets(namespace: "core", names: ["link_role.guidelines"]) {
          namespace
          name
          value
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceGuidelinesQuery__
 *
 * To run a query within a React component, call `useSpaceGuidelinesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceGuidelinesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceGuidelinesQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceGuidelinesQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables> &
    ({ variables: SchemaTypes.SpaceGuidelinesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>(
    SpaceGuidelinesDocument,
    options
  );
}
export function useSpaceGuidelinesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>(
    SpaceGuidelinesDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceGuidelinesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceGuidelinesQuery,
    SchemaTypes.SpaceGuidelinesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>;
export function useSpaceGuidelinesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceGuidelinesQuery | undefined,
  SchemaTypes.SpaceGuidelinesQueryVariables
>;
export function useSpaceGuidelinesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceGuidelinesQuery, SchemaTypes.SpaceGuidelinesQueryVariables>(
    SpaceGuidelinesDocument,
    options
  );
}
export type SpaceGuidelinesQueryHookResult = ReturnType<typeof useSpaceGuidelinesQuery>;
export type SpaceGuidelinesLazyQueryHookResult = ReturnType<typeof useSpaceGuidelinesLazyQuery>;
export type SpaceGuidelinesSuspenseQueryHookResult = ReturnType<typeof useSpaceGuidelinesSuspenseQuery>;
export type SpaceGuidelinesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceGuidelinesQuery,
  SchemaTypes.SpaceGuidelinesQueryVariables
>;
export function refetchSpaceGuidelinesQuery(variables: SchemaTypes.SpaceGuidelinesQueryVariables) {
  return { query: SpaceGuidelinesDocument, variables: variables };
}
export const NativeSpaceCardDocument = gql`
    query NativeSpaceCard($id: UUID!) {
  node(id: $id) {
    id
    ... on Space {
      url
      about {
        displayName
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
        card: facets(namespace: "profile", names: ["card"]) {
          namespace
          name
          value
        }
      }
    }
  }
}
    `;

/**
 * __useNativeSpaceCardQuery__
 *
 * To run a query within a React component, call `useNativeSpaceCardQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeSpaceCardQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeSpaceCardQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeSpaceCardQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables> &
    ({ variables: SchemaTypes.NativeSpaceCardQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>(
    NativeSpaceCardDocument,
    options
  );
}
export function useNativeSpaceCardLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>(
    NativeSpaceCardDocument,
    options
  );
}
// @ts-expect-error
export function useNativeSpaceCardSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeSpaceCardQuery,
    SchemaTypes.NativeSpaceCardQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>;
export function useNativeSpaceCardSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSpaceCardQuery | undefined,
  SchemaTypes.NativeSpaceCardQueryVariables
>;
export function useNativeSpaceCardSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeSpaceCardQuery, SchemaTypes.NativeSpaceCardQueryVariables>(
    NativeSpaceCardDocument,
    options
  );
}
export type NativeSpaceCardQueryHookResult = ReturnType<typeof useNativeSpaceCardQuery>;
export type NativeSpaceCardLazyQueryHookResult = ReturnType<typeof useNativeSpaceCardLazyQuery>;
export type NativeSpaceCardSuspenseQueryHookResult = ReturnType<typeof useNativeSpaceCardSuspenseQuery>;
export type NativeSpaceCardQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeSpaceCardQuery,
  SchemaTypes.NativeSpaceCardQueryVariables
>;
export function refetchNativeSpaceCardQuery(variables: SchemaTypes.NativeSpaceCardQueryVariables) {
  return { query: NativeSpaceCardDocument, variables: variables };
}
export const NativeAccountSpaceCandidatesDocument = gql`
    query NativeAccountSpaceCandidates($hostSpaceId: UUID!, $after: String) {
  spaces(filter: {accountOf: $hostSpaceId}, first: 500, after: $after) {
    edges {
      node {
        id
        depth
        parent {
          id
        }
        about {
          displayName
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useNativeAccountSpaceCandidatesQuery__
 *
 * To run a query within a React component, call `useNativeAccountSpaceCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAccountSpaceCandidatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAccountSpaceCandidatesQuery({
 *   variables: {
 *      hostSpaceId: // value for 'hostSpaceId'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useNativeAccountSpaceCandidatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeAccountSpaceCandidatesQuery,
    SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
  > &
    ({ variables: SchemaTypes.NativeAccountSpaceCandidatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeAccountSpaceCandidatesQuery,
    SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
  >(NativeAccountSpaceCandidatesDocument, options);
}
export function useNativeAccountSpaceCandidatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAccountSpaceCandidatesQuery,
    SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeAccountSpaceCandidatesQuery,
    SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
  >(NativeAccountSpaceCandidatesDocument, options);
}
// @ts-expect-error
export function useNativeAccountSpaceCandidatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAccountSpaceCandidatesQuery,
    SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAccountSpaceCandidatesQuery,
  SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
>;
export function useNativeAccountSpaceCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAccountSpaceCandidatesQuery,
        SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAccountSpaceCandidatesQuery | undefined,
  SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
>;
export function useNativeAccountSpaceCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAccountSpaceCandidatesQuery,
        SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAccountSpaceCandidatesQuery,
    SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
  >(NativeAccountSpaceCandidatesDocument, options);
}
export type NativeAccountSpaceCandidatesQueryHookResult = ReturnType<typeof useNativeAccountSpaceCandidatesQuery>;
export type NativeAccountSpaceCandidatesLazyQueryHookResult = ReturnType<
  typeof useNativeAccountSpaceCandidatesLazyQuery
>;
export type NativeAccountSpaceCandidatesSuspenseQueryHookResult = ReturnType<
  typeof useNativeAccountSpaceCandidatesSuspenseQuery
>;
export type NativeAccountSpaceCandidatesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAccountSpaceCandidatesQuery,
  SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
>;
export function refetchNativeAccountSpaceCandidatesQuery(
  variables: SchemaTypes.NativeAccountSpaceCandidatesQueryVariables
) {
  return { query: NativeAccountSpaceCandidatesDocument, variables: variables };
}
export const NativeSubspacesDocument = gql`
    query NativeSubspaces($root: UUID!, $first: Int!, $after: String) {
  node(id: $root) {
    id
    entityType
    ... on Space {
      settings
    }
  }
  spaces(filter: {parent: $root, kind: SPACE}, first: $first, after: $after) {
    edges {
      cursor
      node {
        ...NativeSubspaceCard
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
    ${NativeSubspaceCardFragmentDoc}
${NativeSpaceCardFragmentDoc}`;

/**
 * __useNativeSubspacesQuery__
 *
 * To run a query within a React component, call `useNativeSubspacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeSubspacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeSubspacesQuery({
 *   variables: {
 *      root: // value for 'root'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useNativeSubspacesQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables> &
    ({ variables: SchemaTypes.NativeSubspacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>(
    NativeSubspacesDocument,
    options
  );
}
export function useNativeSubspacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>(
    NativeSubspacesDocument,
    options
  );
}
// @ts-expect-error
export function useNativeSubspacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeSubspacesQuery,
    SchemaTypes.NativeSubspacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>;
export function useNativeSubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSubspacesQuery | undefined,
  SchemaTypes.NativeSubspacesQueryVariables
>;
export function useNativeSubspacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeSubspacesQuery, SchemaTypes.NativeSubspacesQueryVariables>(
    NativeSubspacesDocument,
    options
  );
}
export type NativeSubspacesQueryHookResult = ReturnType<typeof useNativeSubspacesQuery>;
export type NativeSubspacesLazyQueryHookResult = ReturnType<typeof useNativeSubspacesLazyQuery>;
export type NativeSubspacesSuspenseQueryHookResult = ReturnType<typeof useNativeSubspacesSuspenseQuery>;
export type NativeSubspacesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeSubspacesQuery,
  SchemaTypes.NativeSubspacesQueryVariables
>;
export function refetchNativeSubspacesQuery(variables: SchemaTypes.NativeSubspacesQueryVariables) {
  return { query: NativeSubspacesDocument, variables: variables };
}
export const SelectionMembersDocument = gql`
    query SelectionMembers($space: UUID!, $first: Int!, $after: String) {
  members(resource: $space, first: $first, after: $after) {
    edges {
      node {
        roles
        actor {
          id
          actorType
          about {
            displayName
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useSelectionMembersQuery__
 *
 * To run a query within a React component, call `useSelectionMembersQuery` and pass it any options that fit your needs.
 * When your component renders, `useSelectionMembersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSelectionMembersQuery({
 *   variables: {
 *      space: // value for 'space'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSelectionMembersQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables> &
    ({ variables: SchemaTypes.SelectionMembersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables>(
    SelectionMembersDocument,
    options
  );
}
export function useSelectionMembersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SelectionMembersQuery,
    SchemaTypes.SelectionMembersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables>(
    SelectionMembersDocument,
    options
  );
}
// @ts-expect-error
export function useSelectionMembersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SelectionMembersQuery,
    SchemaTypes.SelectionMembersQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables>;
export function useSelectionMembersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SelectionMembersQuery | undefined,
  SchemaTypes.SelectionMembersQueryVariables
>;
export function useSelectionMembersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SelectionMembersQuery, SchemaTypes.SelectionMembersQueryVariables>(
    SelectionMembersDocument,
    options
  );
}
export type SelectionMembersQueryHookResult = ReturnType<typeof useSelectionMembersQuery>;
export type SelectionMembersLazyQueryHookResult = ReturnType<typeof useSelectionMembersLazyQuery>;
export type SelectionMembersSuspenseQueryHookResult = ReturnType<typeof useSelectionMembersSuspenseQuery>;
export type SelectionMembersQueryResult = Apollo.QueryResult<
  SchemaTypes.SelectionMembersQuery,
  SchemaTypes.SelectionMembersQueryVariables
>;
export function refetchSelectionMembersQuery(variables: SchemaTypes.SelectionMembersQueryVariables) {
  return { query: SelectionMembersDocument, variables: variables };
}
export const SpaceCommunityDocument = gql`
    query SpaceCommunity($space: UUID!, $first: Int!, $after: String) {
  members(resource: $space, first: $first, after: $after) {
    edges {
      cursor
      node {
        id
        roles
        joinedAt
        actor {
          ...ActorIdentity
          about {
            location
            description
          }
          ... on User {
            skills
            keywords
          }
          ... on Organization {
            tags
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
    ${ActorIdentityFragmentDoc}`;

/**
 * __useSpaceCommunityQuery__
 *
 * To run a query within a React component, call `useSpaceCommunityQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCommunityQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCommunityQuery({
 *   variables: {
 *      space: // value for 'space'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceCommunityQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables> &
    ({ variables: SchemaTypes.SpaceCommunityQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>(
    SpaceCommunityDocument,
    options
  );
}
export function useSpaceCommunityLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>(
    SpaceCommunityDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceCommunitySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceCommunityQuery,
    SchemaTypes.SpaceCommunityQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>;
export function useSpaceCommunitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceCommunityQuery | undefined, SchemaTypes.SpaceCommunityQueryVariables>;
export function useSpaceCommunitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceCommunityQuery, SchemaTypes.SpaceCommunityQueryVariables>(
    SpaceCommunityDocument,
    options
  );
}
export type SpaceCommunityQueryHookResult = ReturnType<typeof useSpaceCommunityQuery>;
export type SpaceCommunityLazyQueryHookResult = ReturnType<typeof useSpaceCommunityLazyQuery>;
export type SpaceCommunitySuspenseQueryHookResult = ReturnType<typeof useSpaceCommunitySuspenseQuery>;
export type SpaceCommunityQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceCommunityQuery,
  SchemaTypes.SpaceCommunityQueryVariables
>;
export function refetchSpaceCommunityQuery(variables: SchemaTypes.SpaceCommunityQueryVariables) {
  return { query: SpaceCommunityDocument, variables: variables };
}
export const SpaceLayoutSettingsDocument = gql`
    query SpaceLayoutSettings($space: UUID!) {
  node(id: $space) {
    id
    entityType
    ... on Space {
      stagePolicy {
        min
        max
        protectedFirst
      }
      stages {
        id
        defaultTemplate {
          id
          about {
            displayName
          }
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceLayoutSettingsQuery__
 *
 * To run a query within a React component, call `useSpaceLayoutSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceLayoutSettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceLayoutSettingsQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useSpaceLayoutSettingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceLayoutSettingsQuery,
    SchemaTypes.SpaceLayoutSettingsQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceLayoutSettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceLayoutSettingsQuery, SchemaTypes.SpaceLayoutSettingsQueryVariables>(
    SpaceLayoutSettingsDocument,
    options
  );
}
export function useSpaceLayoutSettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceLayoutSettingsQuery,
    SchemaTypes.SpaceLayoutSettingsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceLayoutSettingsQuery, SchemaTypes.SpaceLayoutSettingsQueryVariables>(
    SpaceLayoutSettingsDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceLayoutSettingsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceLayoutSettingsQuery,
    SchemaTypes.SpaceLayoutSettingsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceLayoutSettingsQuery, SchemaTypes.SpaceLayoutSettingsQueryVariables>;
export function useSpaceLayoutSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceLayoutSettingsQuery,
        SchemaTypes.SpaceLayoutSettingsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceLayoutSettingsQuery | undefined,
  SchemaTypes.SpaceLayoutSettingsQueryVariables
>;
export function useSpaceLayoutSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceLayoutSettingsQuery,
        SchemaTypes.SpaceLayoutSettingsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceLayoutSettingsQuery, SchemaTypes.SpaceLayoutSettingsQueryVariables>(
    SpaceLayoutSettingsDocument,
    options
  );
}
export type SpaceLayoutSettingsQueryHookResult = ReturnType<typeof useSpaceLayoutSettingsQuery>;
export type SpaceLayoutSettingsLazyQueryHookResult = ReturnType<typeof useSpaceLayoutSettingsLazyQuery>;
export type SpaceLayoutSettingsSuspenseQueryHookResult = ReturnType<typeof useSpaceLayoutSettingsSuspenseQuery>;
export type SpaceLayoutSettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceLayoutSettingsQuery,
  SchemaTypes.SpaceLayoutSettingsQueryVariables
>;
export function refetchSpaceLayoutSettingsQuery(variables: SchemaTypes.SpaceLayoutSettingsQueryVariables) {
  return { query: SpaceLayoutSettingsDocument, variables: variables };
}
export const SpaceUpsertStageDocument = gql`
    mutation SpaceUpsertStage($owner: UUID!, $input: StageInput!, $withDefaultTemplate: Boolean = false) {
  upsertStage(owner: $owner, input: $input) {
    id
    entityType
    ...SpaceLayoutAfterStageWrite
    ... on Space {
      stages {
        id
        defaultTemplate @include(if: $withDefaultTemplate) {
          id
          about {
            displayName
          }
        }
      }
    }
    ... on Post {
      content {
        ... on TaskBoardContent {
          columns {
            id
            name
            sortOrder
          }
        }
      }
    }
  }
}
    ${SpaceLayoutAfterStageWriteFragmentDoc}`;
export type SpaceUpsertStageMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceUpsertStageMutation,
  SchemaTypes.SpaceUpsertStageMutationVariables
>;

/**
 * __useSpaceUpsertStageMutation__
 *
 * To run a mutation, you first call `useSpaceUpsertStageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceUpsertStageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceUpsertStageMutation, { data, loading, error }] = useSpaceUpsertStageMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      input: // value for 'input'
 *      withDefaultTemplate: // value for 'withDefaultTemplate'
 *   },
 * });
 */
export function useSpaceUpsertStageMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceUpsertStageMutation,
    SchemaTypes.SpaceUpsertStageMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SpaceUpsertStageMutation, SchemaTypes.SpaceUpsertStageMutationVariables>(
    SpaceUpsertStageDocument,
    options
  );
}
export type SpaceUpsertStageMutationHookResult = ReturnType<typeof useSpaceUpsertStageMutation>;
export type SpaceUpsertStageMutationResult = Apollo.MutationResult<SchemaTypes.SpaceUpsertStageMutation>;
export type SpaceUpsertStageMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceUpsertStageMutation,
  SchemaTypes.SpaceUpsertStageMutationVariables
>;
export const SpaceDeleteStageDocument = gql`
    mutation SpaceDeleteStage($id: UUID!) {
  deleteStage(id: $id) {
    id
    entityType
    ...SpaceLayoutAfterStageWrite
  }
}
    ${SpaceLayoutAfterStageWriteFragmentDoc}`;
export type SpaceDeleteStageMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceDeleteStageMutation,
  SchemaTypes.SpaceDeleteStageMutationVariables
>;

/**
 * __useSpaceDeleteStageMutation__
 *
 * To run a mutation, you first call `useSpaceDeleteStageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceDeleteStageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceDeleteStageMutation, { data, loading, error }] = useSpaceDeleteStageMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceDeleteStageMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceDeleteStageMutation,
    SchemaTypes.SpaceDeleteStageMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SpaceDeleteStageMutation, SchemaTypes.SpaceDeleteStageMutationVariables>(
    SpaceDeleteStageDocument,
    options
  );
}
export type SpaceDeleteStageMutationHookResult = ReturnType<typeof useSpaceDeleteStageMutation>;
export type SpaceDeleteStageMutationResult = Apollo.MutationResult<SchemaTypes.SpaceDeleteStageMutation>;
export type SpaceDeleteStageMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceDeleteStageMutation,
  SchemaTypes.SpaceDeleteStageMutationVariables
>;
export const SpaceReorderStagesDocument = gql`
    mutation SpaceReorderStages($input: ReorderInput!) {
  reorderStages(input: $input) {
    id
    entityType
    ...SpaceLayoutAfterStageWrite
  }
}
    ${SpaceLayoutAfterStageWriteFragmentDoc}`;
export type SpaceReorderStagesMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceReorderStagesMutation,
  SchemaTypes.SpaceReorderStagesMutationVariables
>;

/**
 * __useSpaceReorderStagesMutation__
 *
 * To run a mutation, you first call `useSpaceReorderStagesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceReorderStagesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceReorderStagesMutation, { data, loading, error }] = useSpaceReorderStagesMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSpaceReorderStagesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceReorderStagesMutation,
    SchemaTypes.SpaceReorderStagesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SpaceReorderStagesMutation, SchemaTypes.SpaceReorderStagesMutationVariables>(
    SpaceReorderStagesDocument,
    options
  );
}
export type SpaceReorderStagesMutationHookResult = ReturnType<typeof useSpaceReorderStagesMutation>;
export type SpaceReorderStagesMutationResult = Apollo.MutationResult<SchemaTypes.SpaceReorderStagesMutation>;
export type SpaceReorderStagesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceReorderStagesMutation,
  SchemaTypes.SpaceReorderStagesMutationVariables
>;
export const SpaceSetCurrentStageDocument = gql`
    mutation SpaceSetCurrentStage($space: UUID!, $stage: UUID!) {
  setCurrentStage(space: $space, stage: $stage) {
    ...SpaceLayoutAfterStageWrite
  }
}
    ${SpaceLayoutAfterStageWriteFragmentDoc}`;
export type SpaceSetCurrentStageMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSetCurrentStageMutation,
  SchemaTypes.SpaceSetCurrentStageMutationVariables
>;

/**
 * __useSpaceSetCurrentStageMutation__
 *
 * To run a mutation, you first call `useSpaceSetCurrentStageMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSetCurrentStageMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSetCurrentStageMutation, { data, loading, error }] = useSpaceSetCurrentStageMutation({
 *   variables: {
 *      space: // value for 'space'
 *      stage: // value for 'stage'
 *   },
 * });
 */
export function useSpaceSetCurrentStageMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSetCurrentStageMutation,
    SchemaTypes.SpaceSetCurrentStageMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSetCurrentStageMutation,
    SchemaTypes.SpaceSetCurrentStageMutationVariables
  >(SpaceSetCurrentStageDocument, options);
}
export type SpaceSetCurrentStageMutationHookResult = ReturnType<typeof useSpaceSetCurrentStageMutation>;
export type SpaceSetCurrentStageMutationResult = Apollo.MutationResult<SchemaTypes.SpaceSetCurrentStageMutation>;
export type SpaceSetCurrentStageMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSetCurrentStageMutation,
  SchemaTypes.SpaceSetCurrentStageMutationVariables
>;
export const SpaceMoveLayoutPostDocument = gql`
    mutation SpaceMoveLayoutPost($id: UUID!, $stage: UUID!) {
  movePost(id: $id, stage: $stage) {
    post {
      id
      stage {
        id
      }
    }
  }
}
    `;
export type SpaceMoveLayoutPostMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceMoveLayoutPostMutation,
  SchemaTypes.SpaceMoveLayoutPostMutationVariables
>;

/**
 * __useSpaceMoveLayoutPostMutation__
 *
 * To run a mutation, you first call `useSpaceMoveLayoutPostMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceMoveLayoutPostMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceMoveLayoutPostMutation, { data, loading, error }] = useSpaceMoveLayoutPostMutation({
 *   variables: {
 *      id: // value for 'id'
 *      stage: // value for 'stage'
 *   },
 * });
 */
export function useSpaceMoveLayoutPostMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceMoveLayoutPostMutation,
    SchemaTypes.SpaceMoveLayoutPostMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.SpaceMoveLayoutPostMutation, SchemaTypes.SpaceMoveLayoutPostMutationVariables>(
    SpaceMoveLayoutPostDocument,
    options
  );
}
export type SpaceMoveLayoutPostMutationHookResult = ReturnType<typeof useSpaceMoveLayoutPostMutation>;
export type SpaceMoveLayoutPostMutationResult = Apollo.MutationResult<SchemaTypes.SpaceMoveLayoutPostMutation>;
export type SpaceMoveLayoutPostMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceMoveLayoutPostMutation,
  SchemaTypes.SpaceMoveLayoutPostMutationVariables
>;
export const SpaceReorderLayoutPostsDocument = gql`
    mutation SpaceReorderLayoutPosts($input: ReorderInput!) {
  reorderPosts(input: $input) {
    id
    entityType
  }
}
    `;
export type SpaceReorderLayoutPostsMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceReorderLayoutPostsMutation,
  SchemaTypes.SpaceReorderLayoutPostsMutationVariables
>;

/**
 * __useSpaceReorderLayoutPostsMutation__
 *
 * To run a mutation, you first call `useSpaceReorderLayoutPostsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceReorderLayoutPostsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceReorderLayoutPostsMutation, { data, loading, error }] = useSpaceReorderLayoutPostsMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useSpaceReorderLayoutPostsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceReorderLayoutPostsMutation,
    SchemaTypes.SpaceReorderLayoutPostsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceReorderLayoutPostsMutation,
    SchemaTypes.SpaceReorderLayoutPostsMutationVariables
  >(SpaceReorderLayoutPostsDocument, options);
}
export type SpaceReorderLayoutPostsMutationHookResult = ReturnType<typeof useSpaceReorderLayoutPostsMutation>;
export type SpaceReorderLayoutPostsMutationResult = Apollo.MutationResult<SchemaTypes.SpaceReorderLayoutPostsMutation>;
export type SpaceReorderLayoutPostsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceReorderLayoutPostsMutation,
  SchemaTypes.SpaceReorderLayoutPostsMutationVariables
>;
export const SpaceApplyFlowTemplateDocument = gql`
    mutation SpaceApplyFlowTemplate($space: UUID!, $template: UUID!, $mode: String!) {
  applyTemplate(target: $space, template: $template, mode: $mode) {
    node {
      id
    }
  }
}
    `;
export type SpaceApplyFlowTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceApplyFlowTemplateMutation,
  SchemaTypes.SpaceApplyFlowTemplateMutationVariables
>;

/**
 * __useSpaceApplyFlowTemplateMutation__
 *
 * To run a mutation, you first call `useSpaceApplyFlowTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceApplyFlowTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceApplyFlowTemplateMutation, { data, loading, error }] = useSpaceApplyFlowTemplateMutation({
 *   variables: {
 *      space: // value for 'space'
 *      template: // value for 'template'
 *      mode: // value for 'mode'
 *   },
 * });
 */
export function useSpaceApplyFlowTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceApplyFlowTemplateMutation,
    SchemaTypes.SpaceApplyFlowTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceApplyFlowTemplateMutation,
    SchemaTypes.SpaceApplyFlowTemplateMutationVariables
  >(SpaceApplyFlowTemplateDocument, options);
}
export type SpaceApplyFlowTemplateMutationHookResult = ReturnType<typeof useSpaceApplyFlowTemplateMutation>;
export type SpaceApplyFlowTemplateMutationResult = Apollo.MutationResult<SchemaTypes.SpaceApplyFlowTemplateMutation>;
export type SpaceApplyFlowTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceApplyFlowTemplateMutation,
  SchemaTypes.SpaceApplyFlowTemplateMutationVariables
>;
export const SpacePageDocument = gql`
    query SpacePage($space: UUID!, $withSpace: Boolean!) {
  ...SpacePageRoots
}
    ${SpacePageRootsFragmentDoc}
${SpaceDocumentFragmentDoc}
${SpaceUploadSettingsFragmentDoc}
${LeadFaceFragmentDoc}
${ActorIdentityFragmentDoc}
${CalendarSpaceCanFragmentDoc}`;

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
 *      space: // value for 'space'
 *      withSpace: // value for 'withSpace'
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
// @ts-expect-error
export function useSpacePageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>;
export function useSpacePageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageQuery, SchemaTypes.SpacePageQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpacePageQuery | undefined, SchemaTypes.SpacePageQueryVariables>;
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
export const SpacePageWithPostDocument = gql`
    query SpacePageWithPost($space: UUID!, $withSpace: Boolean!, $post: UUID!) {
  ...SpacePageRoots
  post: node(id: $post) {
    id
    entityType
    ...PostDetail
  }
}
    ${SpacePageRootsFragmentDoc}
${SpaceDocumentFragmentDoc}
${SpaceUploadSettingsFragmentDoc}
${LeadFaceFragmentDoc}
${ActorIdentityFragmentDoc}
${CalendarSpaceCanFragmentDoc}
${PostDetailFragmentDoc}
${PostBodyFragmentDoc}
${ResponseCardFragmentDoc}`;

/**
 * __useSpacePageWithPostQuery__
 *
 * To run a query within a React component, call `useSpacePageWithPostQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpacePageWithPostQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpacePageWithPostQuery({
 *   variables: {
 *      space: // value for 'space'
 *      withSpace: // value for 'withSpace'
 *      post: // value for 'post'
 *   },
 * });
 */
export function useSpacePageWithPostQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpacePageWithPostQuery,
    SchemaTypes.SpacePageWithPostQueryVariables
  > &
    ({ variables: SchemaTypes.SpacePageWithPostQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpacePageWithPostQuery, SchemaTypes.SpacePageWithPostQueryVariables>(
    SpacePageWithPostDocument,
    options
  );
}
export function useSpacePageWithPostLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpacePageWithPostQuery,
    SchemaTypes.SpacePageWithPostQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpacePageWithPostQuery, SchemaTypes.SpacePageWithPostQueryVariables>(
    SpacePageWithPostDocument,
    options
  );
}
// @ts-expect-error
export function useSpacePageWithPostSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpacePageWithPostQuery,
    SchemaTypes.SpacePageWithPostQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpacePageWithPostQuery, SchemaTypes.SpacePageWithPostQueryVariables>;
export function useSpacePageWithPostSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageWithPostQuery, SchemaTypes.SpacePageWithPostQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpacePageWithPostQuery | undefined,
  SchemaTypes.SpacePageWithPostQueryVariables
>;
export function useSpacePageWithPostSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePageWithPostQuery, SchemaTypes.SpacePageWithPostQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpacePageWithPostQuery, SchemaTypes.SpacePageWithPostQueryVariables>(
    SpacePageWithPostDocument,
    options
  );
}
export type SpacePageWithPostQueryHookResult = ReturnType<typeof useSpacePageWithPostQuery>;
export type SpacePageWithPostLazyQueryHookResult = ReturnType<typeof useSpacePageWithPostLazyQuery>;
export type SpacePageWithPostSuspenseQueryHookResult = ReturnType<typeof useSpacePageWithPostSuspenseQuery>;
export type SpacePageWithPostQueryResult = Apollo.QueryResult<
  SchemaTypes.SpacePageWithPostQuery,
  SchemaTypes.SpacePageWithPostQueryVariables
>;
export function refetchSpacePageWithPostQuery(variables: SchemaTypes.SpacePageWithPostQueryVariables) {
  return { query: SpacePageWithPostDocument, variables: variables };
}
export const SpaceStageFeedDocument = gql`
    query SpaceStageFeed($space: UUID!, $stage: UUID, $first: Int!, $after: String, $phaseMetadata: Boolean! = false, $withTags: Boolean! = false, $withNavigation: Boolean! = false, $treeFirst: Int! = 500, $withCalendar: Boolean! = false, $withVirtualContributors: Boolean! = false, $membersFirst: Int! = 500) {
  spacePosts(
    space: $space
    stage: $stage
    order: MANUAL
    first: $first
    after: $after
  ) {
    tagCounts @include(if: $withTags) {
      tag
      count
    }
    edges {
      cursor
      node {
        id
        sortOrder
        ... @include(if: $phaseMetadata) {
          url
          status
          contentKind
          responseKind
          responsePolicy
          responseCount
          commentsEnabled
          tags
          about {
            displayName
            description
          }
          can {
            update
          }
          stage {
            id
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
  spaceEvents(space: $space, includeSubspaces: true, first: 500) @include(if: $withCalendar) {
    ...NativeCalendarWindow
  }
  members(
    resource: $space
    actorType: "virtual_contributor"
    first: $membersFirst
  ) @include(if: $withVirtualContributors) {
    ...SpaceVirtualContributorWindow
  }
  tree: subtree(
    root: $space
    maxDepth: 1
    types: ["space", "room"]
    kinds: ["updates"]
    kindTypes: ["room"]
    first: $treeFirst
  ) @include(if: $withNavigation) {
    ...SpaceNavigationRows
  }
}
    ${NativeCalendarWindowFragmentDoc}
${NativeCalendarEventFragmentDoc}
${SpaceVirtualContributorWindowFragmentDoc}
${ActorIdentityFragmentDoc}
${SpaceNavigationRowsFragmentDoc}
${NativeSubspaceCardFragmentDoc}
${NativeSpaceCardFragmentDoc}`;

/**
 * __useSpaceStageFeedQuery__
 *
 * To run a query within a React component, call `useSpaceStageFeedQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceStageFeedQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceStageFeedQuery({
 *   variables: {
 *      space: // value for 'space'
 *      stage: // value for 'stage'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *      phaseMetadata: // value for 'phaseMetadata'
 *      withTags: // value for 'withTags'
 *      withNavigation: // value for 'withNavigation'
 *      treeFirst: // value for 'treeFirst'
 *      withCalendar: // value for 'withCalendar'
 *      withVirtualContributors: // value for 'withVirtualContributors'
 *      membersFirst: // value for 'membersFirst'
 *   },
 * });
 */
export function useSpaceStageFeedQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables> &
    ({ variables: SchemaTypes.SpaceStageFeedQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>(
    SpaceStageFeedDocument,
    options
  );
}
export function useSpaceStageFeedLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>(
    SpaceStageFeedDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceStageFeedSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceStageFeedQuery,
    SchemaTypes.SpaceStageFeedQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>;
export function useSpaceStageFeedSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceStageFeedQuery | undefined, SchemaTypes.SpaceStageFeedQueryVariables>;
export function useSpaceStageFeedSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceStageFeedQuery, SchemaTypes.SpaceStageFeedQueryVariables>(
    SpaceStageFeedDocument,
    options
  );
}
export type SpaceStageFeedQueryHookResult = ReturnType<typeof useSpaceStageFeedQuery>;
export type SpaceStageFeedLazyQueryHookResult = ReturnType<typeof useSpaceStageFeedLazyQuery>;
export type SpaceStageFeedSuspenseQueryHookResult = ReturnType<typeof useSpaceStageFeedSuspenseQuery>;
export type SpaceStageFeedQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceStageFeedQuery,
  SchemaTypes.SpaceStageFeedQueryVariables
>;
export function refetchSpaceStageFeedQuery(variables: SchemaTypes.SpaceStageFeedQueryVariables) {
  return { query: SpaceStageFeedDocument, variables: variables };
}
export const SpaceNavigationDocument = gql`
    query SpaceNavigation($space: UUID!, $treeFirst: Int!, $after: String) {
  tree: subtree(
    root: $space
    maxDepth: 1
    types: ["space", "room"]
    kinds: ["updates"]
    kindTypes: ["room"]
    first: $treeFirst
    after: $after
  ) {
    ...SpaceNavigationRows
  }
}
    ${SpaceNavigationRowsFragmentDoc}
${NativeSubspaceCardFragmentDoc}
${NativeSpaceCardFragmentDoc}`;

/**
 * __useSpaceNavigationQuery__
 *
 * To run a query within a React component, call `useSpaceNavigationQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceNavigationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceNavigationQuery({
 *   variables: {
 *      space: // value for 'space'
 *      treeFirst: // value for 'treeFirst'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceNavigationQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables> &
    ({ variables: SchemaTypes.SpaceNavigationQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>(
    SpaceNavigationDocument,
    options
  );
}
export function useSpaceNavigationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>(
    SpaceNavigationDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceNavigationSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceNavigationQuery,
    SchemaTypes.SpaceNavigationQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>;
export function useSpaceNavigationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceNavigationQuery | undefined,
  SchemaTypes.SpaceNavigationQueryVariables
>;
export function useSpaceNavigationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceNavigationQuery, SchemaTypes.SpaceNavigationQueryVariables>(
    SpaceNavigationDocument,
    options
  );
}
export type SpaceNavigationQueryHookResult = ReturnType<typeof useSpaceNavigationQuery>;
export type SpaceNavigationLazyQueryHookResult = ReturnType<typeof useSpaceNavigationLazyQuery>;
export type SpaceNavigationSuspenseQueryHookResult = ReturnType<typeof useSpaceNavigationSuspenseQuery>;
export type SpaceNavigationQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceNavigationQuery,
  SchemaTypes.SpaceNavigationQueryVariables
>;
export function refetchSpaceNavigationQuery(variables: SchemaTypes.SpaceNavigationQueryVariables) {
  return { query: SpaceNavigationDocument, variables: variables };
}
export const SpacePostResponsesDocument = gql`
    query SpacePostResponses($post: UUID!, $first: Int!, $after: String, $mine: Boolean! = false, $order: PostOrder! = MANUAL) {
  post(id: $post) {
    id
    responses(first: $first, after: $after, mine: $mine, order: $order) {
      edges {
        cursor
        node {
          ...PostCard
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
      totalCount
    }
  }
}
    ${PostCardFragmentDoc}
${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}`;

/**
 * __useSpacePostResponsesQuery__
 *
 * To run a query within a React component, call `useSpacePostResponsesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpacePostResponsesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpacePostResponsesQuery({
 *   variables: {
 *      post: // value for 'post'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *      mine: // value for 'mine'
 *      order: // value for 'order'
 *   },
 * });
 */
export function useSpacePostResponsesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpacePostResponsesQuery,
    SchemaTypes.SpacePostResponsesQueryVariables
  > &
    ({ variables: SchemaTypes.SpacePostResponsesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpacePostResponsesQuery, SchemaTypes.SpacePostResponsesQueryVariables>(
    SpacePostResponsesDocument,
    options
  );
}
export function useSpacePostResponsesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpacePostResponsesQuery,
    SchemaTypes.SpacePostResponsesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpacePostResponsesQuery, SchemaTypes.SpacePostResponsesQueryVariables>(
    SpacePostResponsesDocument,
    options
  );
}
// @ts-expect-error
export function useSpacePostResponsesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpacePostResponsesQuery,
    SchemaTypes.SpacePostResponsesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpacePostResponsesQuery, SchemaTypes.SpacePostResponsesQueryVariables>;
export function useSpacePostResponsesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePostResponsesQuery, SchemaTypes.SpacePostResponsesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpacePostResponsesQuery | undefined,
  SchemaTypes.SpacePostResponsesQueryVariables
>;
export function useSpacePostResponsesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpacePostResponsesQuery, SchemaTypes.SpacePostResponsesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpacePostResponsesQuery, SchemaTypes.SpacePostResponsesQueryVariables>(
    SpacePostResponsesDocument,
    options
  );
}
export type SpacePostResponsesQueryHookResult = ReturnType<typeof useSpacePostResponsesQuery>;
export type SpacePostResponsesLazyQueryHookResult = ReturnType<typeof useSpacePostResponsesLazyQuery>;
export type SpacePostResponsesSuspenseQueryHookResult = ReturnType<typeof useSpacePostResponsesSuspenseQuery>;
export type SpacePostResponsesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpacePostResponsesQuery,
  SchemaTypes.SpacePostResponsesQueryVariables
>;
export function refetchSpacePostResponsesQuery(variables: SchemaTypes.SpacePostResponsesQueryVariables) {
  return { query: SpacePostResponsesDocument, variables: variables };
}
export const SpaceContributorCardsDocument = gql`
    query SpaceContributorCards($post: UUID!, $actorType: String!) {
  post(id: $post) {
    id
    content {
      ... on ContributorsContent {
        contributorDetails(actorType: $actorType) {
          actor {
            ...ContributorCard
          }
          roleLabel
          joinedDate
        }
      }
    }
  }
}
    ${ContributorCardFragmentDoc}
${ActorIdentityFragmentDoc}`;

/**
 * __useSpaceContributorCardsQuery__
 *
 * To run a query within a React component, call `useSpaceContributorCardsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceContributorCardsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceContributorCardsQuery({
 *   variables: {
 *      post: // value for 'post'
 *      actorType: // value for 'actorType'
 *   },
 * });
 */
export function useSpaceContributorCardsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceContributorCardsQuery,
    SchemaTypes.SpaceContributorCardsQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceContributorCardsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceContributorCardsQuery, SchemaTypes.SpaceContributorCardsQueryVariables>(
    SpaceContributorCardsDocument,
    options
  );
}
export function useSpaceContributorCardsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceContributorCardsQuery,
    SchemaTypes.SpaceContributorCardsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceContributorCardsQuery, SchemaTypes.SpaceContributorCardsQueryVariables>(
    SpaceContributorCardsDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceContributorCardsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceContributorCardsQuery,
    SchemaTypes.SpaceContributorCardsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceContributorCardsQuery,
  SchemaTypes.SpaceContributorCardsQueryVariables
>;
export function useSpaceContributorCardsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceContributorCardsQuery,
        SchemaTypes.SpaceContributorCardsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceContributorCardsQuery | undefined,
  SchemaTypes.SpaceContributorCardsQueryVariables
>;
export function useSpaceContributorCardsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceContributorCardsQuery,
        SchemaTypes.SpaceContributorCardsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceContributorCardsQuery,
    SchemaTypes.SpaceContributorCardsQueryVariables
  >(SpaceContributorCardsDocument, options);
}
export type SpaceContributorCardsQueryHookResult = ReturnType<typeof useSpaceContributorCardsQuery>;
export type SpaceContributorCardsLazyQueryHookResult = ReturnType<typeof useSpaceContributorCardsLazyQuery>;
export type SpaceContributorCardsSuspenseQueryHookResult = ReturnType<typeof useSpaceContributorCardsSuspenseQuery>;
export type SpaceContributorCardsQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceContributorCardsQuery,
  SchemaTypes.SpaceContributorCardsQueryVariables
>;
export function refetchSpaceContributorCardsQuery(variables: SchemaTypes.SpaceContributorCardsQueryVariables) {
  return { query: SpaceContributorCardsDocument, variables: variables };
}
export const SpaceTreeDocument = gql`
    query SpaceTree($space: UUID!, $treeFirst: Int!, $after: String) {
  tree: subtree(
    root: $space
    maxDepth: 2
    types: ["post", "space", "room"]
    kinds: ["updates"]
    kindTypes: ["room"]
    stopAt: ["space", "template"]
    first: $treeFirst
    after: $after
  ) {
    edges {
      cursor
      node {
        id
        entityType
        ...PostCard
        ...NativeSubspaceCard
        ... on Space {
          subspaceSortOrder: sortOrder
        }
        ... on Room {
          kind
          messageCount
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
    ${PostCardFragmentDoc}
${PostBodyFragmentDoc}
${ActorIdentityFragmentDoc}
${ResponseCardFragmentDoc}
${NativeSubspaceCardFragmentDoc}
${NativeSpaceCardFragmentDoc}`;

/**
 * __useSpaceTreeQuery__
 *
 * To run a query within a React component, call `useSpaceTreeQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceTreeQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceTreeQuery({
 *   variables: {
 *      space: // value for 'space'
 *      treeFirst: // value for 'treeFirst'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceTreeQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables> &
    ({ variables: SchemaTypes.SpaceTreeQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>(SpaceTreeDocument, options);
}
export function useSpaceTreeLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>(
    SpaceTreeDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceTreeSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>;
export function useSpaceTreeSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceTreeQuery | undefined, SchemaTypes.SpaceTreeQueryVariables>;
export function useSpaceTreeSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>(
    SpaceTreeDocument,
    options
  );
}
export type SpaceTreeQueryHookResult = ReturnType<typeof useSpaceTreeQuery>;
export type SpaceTreeLazyQueryHookResult = ReturnType<typeof useSpaceTreeLazyQuery>;
export type SpaceTreeSuspenseQueryHookResult = ReturnType<typeof useSpaceTreeSuspenseQuery>;
export type SpaceTreeQueryResult = Apollo.QueryResult<SchemaTypes.SpaceTreeQuery, SchemaTypes.SpaceTreeQueryVariables>;
export function refetchSpaceTreeQuery(variables: SchemaTypes.SpaceTreeQueryVariables) {
  return { query: SpaceTreeDocument, variables: variables };
}
export const SpaceVirtualContributorsDocument = gql`
    query SpaceVirtualContributors($space: UUID!, $membersFirst: Int!, $after: String) {
  members(
    resource: $space
    actorType: "virtual_contributor"
    first: $membersFirst
    after: $after
  ) {
    ...SpaceVirtualContributorWindow
  }
}
    ${SpaceVirtualContributorWindowFragmentDoc}
${ActorIdentityFragmentDoc}`;

/**
 * __useSpaceVirtualContributorsQuery__
 *
 * To run a query within a React component, call `useSpaceVirtualContributorsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceVirtualContributorsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceVirtualContributorsQuery({
 *   variables: {
 *      space: // value for 'space'
 *      membersFirst: // value for 'membersFirst'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceVirtualContributorsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceVirtualContributorsQuery,
    SchemaTypes.SpaceVirtualContributorsQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceVirtualContributorsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceVirtualContributorsQuery, SchemaTypes.SpaceVirtualContributorsQueryVariables>(
    SpaceVirtualContributorsDocument,
    options
  );
}
export function useSpaceVirtualContributorsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceVirtualContributorsQuery,
    SchemaTypes.SpaceVirtualContributorsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceVirtualContributorsQuery,
    SchemaTypes.SpaceVirtualContributorsQueryVariables
  >(SpaceVirtualContributorsDocument, options);
}
// @ts-expect-error
export function useSpaceVirtualContributorsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceVirtualContributorsQuery,
    SchemaTypes.SpaceVirtualContributorsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceVirtualContributorsQuery,
  SchemaTypes.SpaceVirtualContributorsQueryVariables
>;
export function useSpaceVirtualContributorsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceVirtualContributorsQuery,
        SchemaTypes.SpaceVirtualContributorsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceVirtualContributorsQuery | undefined,
  SchemaTypes.SpaceVirtualContributorsQueryVariables
>;
export function useSpaceVirtualContributorsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceVirtualContributorsQuery,
        SchemaTypes.SpaceVirtualContributorsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceVirtualContributorsQuery,
    SchemaTypes.SpaceVirtualContributorsQueryVariables
  >(SpaceVirtualContributorsDocument, options);
}
export type SpaceVirtualContributorsQueryHookResult = ReturnType<typeof useSpaceVirtualContributorsQuery>;
export type SpaceVirtualContributorsLazyQueryHookResult = ReturnType<typeof useSpaceVirtualContributorsLazyQuery>;
export type SpaceVirtualContributorsSuspenseQueryHookResult = ReturnType<
  typeof useSpaceVirtualContributorsSuspenseQuery
>;
export type SpaceVirtualContributorsQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceVirtualContributorsQuery,
  SchemaTypes.SpaceVirtualContributorsQueryVariables
>;
export function refetchSpaceVirtualContributorsQuery(variables: SchemaTypes.SpaceVirtualContributorsQueryVariables) {
  return { query: SpaceVirtualContributorsDocument, variables: variables };
}
export const RoomMentionCandidatesDocument = gql`
    query RoomMentionCandidates($room: UUID!, $prefix: String!, $first: Int!) {
  mentionCandidates(room: $room, prefix: $prefix, first: $first) {
    edges {
      node {
        ...ActorIdentity
        about {
          location
        }
      }
    }
  }
}
    ${ActorIdentityFragmentDoc}`;

/**
 * __useRoomMentionCandidatesQuery__
 *
 * To run a query within a React component, call `useRoomMentionCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useRoomMentionCandidatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useRoomMentionCandidatesQuery({
 *   variables: {
 *      room: // value for 'room'
 *      prefix: // value for 'prefix'
 *      first: // value for 'first'
 *   },
 * });
 */
export function useRoomMentionCandidatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.RoomMentionCandidatesQuery,
    SchemaTypes.RoomMentionCandidatesQueryVariables
  > &
    ({ variables: SchemaTypes.RoomMentionCandidatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.RoomMentionCandidatesQuery, SchemaTypes.RoomMentionCandidatesQueryVariables>(
    RoomMentionCandidatesDocument,
    options
  );
}
export function useRoomMentionCandidatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.RoomMentionCandidatesQuery,
    SchemaTypes.RoomMentionCandidatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.RoomMentionCandidatesQuery, SchemaTypes.RoomMentionCandidatesQueryVariables>(
    RoomMentionCandidatesDocument,
    options
  );
}
// @ts-expect-error
export function useRoomMentionCandidatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.RoomMentionCandidatesQuery,
    SchemaTypes.RoomMentionCandidatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.RoomMentionCandidatesQuery,
  SchemaTypes.RoomMentionCandidatesQueryVariables
>;
export function useRoomMentionCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.RoomMentionCandidatesQuery,
        SchemaTypes.RoomMentionCandidatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.RoomMentionCandidatesQuery | undefined,
  SchemaTypes.RoomMentionCandidatesQueryVariables
>;
export function useRoomMentionCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.RoomMentionCandidatesQuery,
        SchemaTypes.RoomMentionCandidatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.RoomMentionCandidatesQuery,
    SchemaTypes.RoomMentionCandidatesQueryVariables
  >(RoomMentionCandidatesDocument, options);
}
export type RoomMentionCandidatesQueryHookResult = ReturnType<typeof useRoomMentionCandidatesQuery>;
export type RoomMentionCandidatesLazyQueryHookResult = ReturnType<typeof useRoomMentionCandidatesLazyQuery>;
export type RoomMentionCandidatesSuspenseQueryHookResult = ReturnType<typeof useRoomMentionCandidatesSuspenseQuery>;
export type RoomMentionCandidatesQueryResult = Apollo.QueryResult<
  SchemaTypes.RoomMentionCandidatesQuery,
  SchemaTypes.RoomMentionCandidatesQueryVariables
>;
export function refetchRoomMentionCandidatesQuery(variables: SchemaTypes.RoomMentionCandidatesQueryVariables) {
  return { query: RoomMentionCandidatesDocument, variables: variables };
}
export const SpaceTagsDocument = gql`
    query SpaceTags($space: UUID!, $stage: UUID) {
  spaceTags(space: $space, stage: $stage) {
    tag
    count
  }
}
    `;

/**
 * __useSpaceTagsQuery__
 *
 * To run a query within a React component, call `useSpaceTagsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceTagsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceTagsQuery({
 *   variables: {
 *      space: // value for 'space'
 *      stage: // value for 'stage'
 *   },
 * });
 */
export function useSpaceTagsQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables> &
    ({ variables: SchemaTypes.SpaceTagsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>(SpaceTagsDocument, options);
}
export function useSpaceTagsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>(
    SpaceTagsDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceTagsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>;
export function useSpaceTagsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceTagsQuery | undefined, SchemaTypes.SpaceTagsQueryVariables>;
export function useSpaceTagsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>(
    SpaceTagsDocument,
    options
  );
}
export type SpaceTagsQueryHookResult = ReturnType<typeof useSpaceTagsQuery>;
export type SpaceTagsLazyQueryHookResult = ReturnType<typeof useSpaceTagsLazyQuery>;
export type SpaceTagsSuspenseQueryHookResult = ReturnType<typeof useSpaceTagsSuspenseQuery>;
export type SpaceTagsQueryResult = Apollo.QueryResult<SchemaTypes.SpaceTagsQuery, SchemaTypes.SpaceTagsQueryVariables>;
export function refetchSpaceTagsQuery(variables: SchemaTypes.SpaceTagsQueryVariables) {
  return { query: SpaceTagsDocument, variables: variables };
}
export const SpaceCommunityAdminDocument = gql`
    query SpaceCommunityAdmin($space: UUID!) {
  node(id: $space) {
    id
    entityType
    ... on Space {
      can {
        invite
        manageMembers
        privileges
      }
    }
  }
  rolePolicies(resource: $space) {
    role
    actorType
    minHolders
    maxHolders
    holders
  }
}
    `;

/**
 * __useSpaceCommunityAdminQuery__
 *
 * To run a query within a React component, call `useSpaceCommunityAdminQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCommunityAdminQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCommunityAdminQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useSpaceCommunityAdminQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceCommunityAdminQuery,
    SchemaTypes.SpaceCommunityAdminQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceCommunityAdminQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceCommunityAdminQuery, SchemaTypes.SpaceCommunityAdminQueryVariables>(
    SpaceCommunityAdminDocument,
    options
  );
}
export function useSpaceCommunityAdminLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceCommunityAdminQuery,
    SchemaTypes.SpaceCommunityAdminQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceCommunityAdminQuery, SchemaTypes.SpaceCommunityAdminQueryVariables>(
    SpaceCommunityAdminDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceCommunityAdminSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceCommunityAdminQuery,
    SchemaTypes.SpaceCommunityAdminQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceCommunityAdminQuery, SchemaTypes.SpaceCommunityAdminQueryVariables>;
export function useSpaceCommunityAdminSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityAdminQuery,
        SchemaTypes.SpaceCommunityAdminQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityAdminQuery | undefined,
  SchemaTypes.SpaceCommunityAdminQueryVariables
>;
export function useSpaceCommunityAdminSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityAdminQuery,
        SchemaTypes.SpaceCommunityAdminQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceCommunityAdminQuery, SchemaTypes.SpaceCommunityAdminQueryVariables>(
    SpaceCommunityAdminDocument,
    options
  );
}
export type SpaceCommunityAdminQueryHookResult = ReturnType<typeof useSpaceCommunityAdminQuery>;
export type SpaceCommunityAdminLazyQueryHookResult = ReturnType<typeof useSpaceCommunityAdminLazyQuery>;
export type SpaceCommunityAdminSuspenseQueryHookResult = ReturnType<typeof useSpaceCommunityAdminSuspenseQuery>;
export type SpaceCommunityAdminQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceCommunityAdminQuery,
  SchemaTypes.SpaceCommunityAdminQueryVariables
>;
export function refetchSpaceCommunityAdminQuery(variables: SchemaTypes.SpaceCommunityAdminQueryVariables) {
  return { query: SpaceCommunityAdminDocument, variables: variables };
}
export const SpaceCommunityMembersDocument = gql`
    query SpaceCommunityMembers($space: UUID!, $first: Int!, $after: String) {
  members(resource: $space, first: $first, after: $after) {
    edges {
      node {
        roles
        actor {
          ...SpaceCommunityActor
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${SpaceCommunityActorFragmentDoc}`;

/**
 * __useSpaceCommunityMembersQuery__
 *
 * To run a query within a React component, call `useSpaceCommunityMembersQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCommunityMembersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCommunityMembersQuery({
 *   variables: {
 *      space: // value for 'space'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceCommunityMembersQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceCommunityMembersQuery,
    SchemaTypes.SpaceCommunityMembersQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceCommunityMembersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceCommunityMembersQuery, SchemaTypes.SpaceCommunityMembersQueryVariables>(
    SpaceCommunityMembersDocument,
    options
  );
}
export function useSpaceCommunityMembersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceCommunityMembersQuery,
    SchemaTypes.SpaceCommunityMembersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceCommunityMembersQuery, SchemaTypes.SpaceCommunityMembersQueryVariables>(
    SpaceCommunityMembersDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceCommunityMembersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceCommunityMembersQuery,
    SchemaTypes.SpaceCommunityMembersQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityMembersQuery,
  SchemaTypes.SpaceCommunityMembersQueryVariables
>;
export function useSpaceCommunityMembersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityMembersQuery,
        SchemaTypes.SpaceCommunityMembersQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityMembersQuery | undefined,
  SchemaTypes.SpaceCommunityMembersQueryVariables
>;
export function useSpaceCommunityMembersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityMembersQuery,
        SchemaTypes.SpaceCommunityMembersQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceCommunityMembersQuery,
    SchemaTypes.SpaceCommunityMembersQueryVariables
  >(SpaceCommunityMembersDocument, options);
}
export type SpaceCommunityMembersQueryHookResult = ReturnType<typeof useSpaceCommunityMembersQuery>;
export type SpaceCommunityMembersLazyQueryHookResult = ReturnType<typeof useSpaceCommunityMembersLazyQuery>;
export type SpaceCommunityMembersSuspenseQueryHookResult = ReturnType<typeof useSpaceCommunityMembersSuspenseQuery>;
export type SpaceCommunityMembersQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceCommunityMembersQuery,
  SchemaTypes.SpaceCommunityMembersQueryVariables
>;
export function refetchSpaceCommunityMembersQuery(variables: SchemaTypes.SpaceCommunityMembersQueryVariables) {
  return { query: SpaceCommunityMembersDocument, variables: variables };
}
export const SpaceCommunityInviteTargetDocument = gql`
    query SpaceCommunityInviteTarget($space: UUID!) {
  node(id: $space) {
    id
    entityType
    ... on Space {
      about {
        displayName
      }
    }
  }
}
    `;

/**
 * __useSpaceCommunityInviteTargetQuery__
 *
 * To run a query within a React component, call `useSpaceCommunityInviteTargetQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCommunityInviteTargetQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCommunityInviteTargetQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useSpaceCommunityInviteTargetQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceCommunityInviteTargetQuery,
    SchemaTypes.SpaceCommunityInviteTargetQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceCommunityInviteTargetQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceCommunityInviteTargetQuery,
    SchemaTypes.SpaceCommunityInviteTargetQueryVariables
  >(SpaceCommunityInviteTargetDocument, options);
}
export function useSpaceCommunityInviteTargetLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceCommunityInviteTargetQuery,
    SchemaTypes.SpaceCommunityInviteTargetQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceCommunityInviteTargetQuery,
    SchemaTypes.SpaceCommunityInviteTargetQueryVariables
  >(SpaceCommunityInviteTargetDocument, options);
}
// @ts-expect-error
export function useSpaceCommunityInviteTargetSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceCommunityInviteTargetQuery,
    SchemaTypes.SpaceCommunityInviteTargetQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityInviteTargetQuery,
  SchemaTypes.SpaceCommunityInviteTargetQueryVariables
>;
export function useSpaceCommunityInviteTargetSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityInviteTargetQuery,
        SchemaTypes.SpaceCommunityInviteTargetQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityInviteTargetQuery | undefined,
  SchemaTypes.SpaceCommunityInviteTargetQueryVariables
>;
export function useSpaceCommunityInviteTargetSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityInviteTargetQuery,
        SchemaTypes.SpaceCommunityInviteTargetQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceCommunityInviteTargetQuery,
    SchemaTypes.SpaceCommunityInviteTargetQueryVariables
  >(SpaceCommunityInviteTargetDocument, options);
}
export type SpaceCommunityInviteTargetQueryHookResult = ReturnType<typeof useSpaceCommunityInviteTargetQuery>;
export type SpaceCommunityInviteTargetLazyQueryHookResult = ReturnType<typeof useSpaceCommunityInviteTargetLazyQuery>;
export type SpaceCommunityInviteTargetSuspenseQueryHookResult = ReturnType<
  typeof useSpaceCommunityInviteTargetSuspenseQuery
>;
export type SpaceCommunityInviteTargetQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceCommunityInviteTargetQuery,
  SchemaTypes.SpaceCommunityInviteTargetQueryVariables
>;
export function refetchSpaceCommunityInviteTargetQuery(
  variables: SchemaTypes.SpaceCommunityInviteTargetQueryVariables
) {
  return { query: SpaceCommunityInviteTargetDocument, variables: variables };
}
export const SpaceCommunityCandidatesDocument = gql`
    query SpaceCommunityCandidates($space: UUID!, $role: String!, $entry: CandidateEntry!, $actorType: String, $terms: String, $first: Int!, $after: String) {
  candidates(
    resource: $space
    role: $role
    entry: $entry
    actorType: $actorType
    terms: $terms
    first: $first
    after: $after
  ) {
    edges {
      node {
        id
        actorType
        url
        about {
          displayName
          description
          location
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
        ... on Agent {
          keywords
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useSpaceCommunityCandidatesQuery__
 *
 * To run a query within a React component, call `useSpaceCommunityCandidatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceCommunityCandidatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceCommunityCandidatesQuery({
 *   variables: {
 *      space: // value for 'space'
 *      role: // value for 'role'
 *      entry: // value for 'entry'
 *      actorType: // value for 'actorType'
 *      terms: // value for 'terms'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceCommunityCandidatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceCommunityCandidatesQuery,
    SchemaTypes.SpaceCommunityCandidatesQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceCommunityCandidatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceCommunityCandidatesQuery, SchemaTypes.SpaceCommunityCandidatesQueryVariables>(
    SpaceCommunityCandidatesDocument,
    options
  );
}
export function useSpaceCommunityCandidatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceCommunityCandidatesQuery,
    SchemaTypes.SpaceCommunityCandidatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceCommunityCandidatesQuery,
    SchemaTypes.SpaceCommunityCandidatesQueryVariables
  >(SpaceCommunityCandidatesDocument, options);
}
// @ts-expect-error
export function useSpaceCommunityCandidatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceCommunityCandidatesQuery,
    SchemaTypes.SpaceCommunityCandidatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityCandidatesQuery,
  SchemaTypes.SpaceCommunityCandidatesQueryVariables
>;
export function useSpaceCommunityCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityCandidatesQuery,
        SchemaTypes.SpaceCommunityCandidatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceCommunityCandidatesQuery | undefined,
  SchemaTypes.SpaceCommunityCandidatesQueryVariables
>;
export function useSpaceCommunityCandidatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceCommunityCandidatesQuery,
        SchemaTypes.SpaceCommunityCandidatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceCommunityCandidatesQuery,
    SchemaTypes.SpaceCommunityCandidatesQueryVariables
  >(SpaceCommunityCandidatesDocument, options);
}
export type SpaceCommunityCandidatesQueryHookResult = ReturnType<typeof useSpaceCommunityCandidatesQuery>;
export type SpaceCommunityCandidatesLazyQueryHookResult = ReturnType<typeof useSpaceCommunityCandidatesLazyQuery>;
export type SpaceCommunityCandidatesSuspenseQueryHookResult = ReturnType<
  typeof useSpaceCommunityCandidatesSuspenseQuery
>;
export type SpaceCommunityCandidatesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceCommunityCandidatesQuery,
  SchemaTypes.SpaceCommunityCandidatesQueryVariables
>;
export function refetchSpaceCommunityCandidatesQuery(variables: SchemaTypes.SpaceCommunityCandidatesQueryVariables) {
  return { query: SpaceCommunityCandidatesDocument, variables: variables };
}
export const SetSpaceCommunityRolesDocument = gql`
    mutation SetSpaceCommunityRoles($space: UUID!, $actor: UUID!, $roles: [String!]!) {
  setRoles(resource: $space, actor: $actor, roles: $roles) {
    node {
      id
    }
  }
}
    `;
export type SetSpaceCommunityRolesMutationFn = Apollo.MutationFunction<
  SchemaTypes.SetSpaceCommunityRolesMutation,
  SchemaTypes.SetSpaceCommunityRolesMutationVariables
>;

/**
 * __useSetSpaceCommunityRolesMutation__
 *
 * To run a mutation, you first call `useSetSpaceCommunityRolesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetSpaceCommunityRolesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setSpaceCommunityRolesMutation, { data, loading, error }] = useSetSpaceCommunityRolesMutation({
 *   variables: {
 *      space: // value for 'space'
 *      actor: // value for 'actor'
 *      roles: // value for 'roles'
 *   },
 * });
 */
export function useSetSpaceCommunityRolesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SetSpaceCommunityRolesMutation,
    SchemaTypes.SetSpaceCommunityRolesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SetSpaceCommunityRolesMutation,
    SchemaTypes.SetSpaceCommunityRolesMutationVariables
  >(SetSpaceCommunityRolesDocument, options);
}
export type SetSpaceCommunityRolesMutationHookResult = ReturnType<typeof useSetSpaceCommunityRolesMutation>;
export type SetSpaceCommunityRolesMutationResult = Apollo.MutationResult<SchemaTypes.SetSpaceCommunityRolesMutation>;
export type SetSpaceCommunityRolesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SetSpaceCommunityRolesMutation,
  SchemaTypes.SetSpaceCommunityRolesMutationVariables
>;
export const InviteToSpaceCommunityDocument = gql`
    mutation InviteToSpaceCommunity($space: UUID!, $input: InviteInput!) {
  invite(resource: $space, input: $input) {
    actor
    email
    outcome
    noOrganizationAdmin
    request {
      id
    }
  }
}
    `;
export type InviteToSpaceCommunityMutationFn = Apollo.MutationFunction<
  SchemaTypes.InviteToSpaceCommunityMutation,
  SchemaTypes.InviteToSpaceCommunityMutationVariables
>;

/**
 * __useInviteToSpaceCommunityMutation__
 *
 * To run a mutation, you first call `useInviteToSpaceCommunityMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useInviteToSpaceCommunityMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [inviteToSpaceCommunityMutation, { data, loading, error }] = useInviteToSpaceCommunityMutation({
 *   variables: {
 *      space: // value for 'space'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useInviteToSpaceCommunityMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.InviteToSpaceCommunityMutation,
    SchemaTypes.InviteToSpaceCommunityMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.InviteToSpaceCommunityMutation,
    SchemaTypes.InviteToSpaceCommunityMutationVariables
  >(InviteToSpaceCommunityDocument, options);
}
export type InviteToSpaceCommunityMutationHookResult = ReturnType<typeof useInviteToSpaceCommunityMutation>;
export type InviteToSpaceCommunityMutationResult = Apollo.MutationResult<SchemaTypes.InviteToSpaceCommunityMutation>;
export type InviteToSpaceCommunityMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.InviteToSpaceCommunityMutation,
  SchemaTypes.InviteToSpaceCommunityMutationVariables
>;
export const NativeStorageOwnerDocument = gql`
    query NativeStorageOwner($id: UUID!) {
  config {
    storage {
      maxFileSize
      allowedMime
    }
  }
  node(id: $id) {
    id
    ... on Post {
      can {
        privileges
      }
    }
    ... on Template {
      can {
        privileges
      }
    }
    ... on User {
      can {
        privileges
      }
    }
    ... on Organization {
      can {
        privileges
      }
    }
    ... on Agent {
      can {
        privileges
      }
    }
  }
}
    `;

/**
 * __useNativeStorageOwnerQuery__
 *
 * To run a query within a React component, call `useNativeStorageOwnerQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeStorageOwnerQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeStorageOwnerQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeStorageOwnerQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeStorageOwnerQuery,
    SchemaTypes.NativeStorageOwnerQueryVariables
  > &
    ({ variables: SchemaTypes.NativeStorageOwnerQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeStorageOwnerQuery, SchemaTypes.NativeStorageOwnerQueryVariables>(
    NativeStorageOwnerDocument,
    options
  );
}
export function useNativeStorageOwnerLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeStorageOwnerQuery,
    SchemaTypes.NativeStorageOwnerQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeStorageOwnerQuery, SchemaTypes.NativeStorageOwnerQueryVariables>(
    NativeStorageOwnerDocument,
    options
  );
}
// @ts-expect-error
export function useNativeStorageOwnerSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeStorageOwnerQuery,
    SchemaTypes.NativeStorageOwnerQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeStorageOwnerQuery, SchemaTypes.NativeStorageOwnerQueryVariables>;
export function useNativeStorageOwnerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeStorageOwnerQuery, SchemaTypes.NativeStorageOwnerQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeStorageOwnerQuery | undefined,
  SchemaTypes.NativeStorageOwnerQueryVariables
>;
export function useNativeStorageOwnerSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeStorageOwnerQuery, SchemaTypes.NativeStorageOwnerQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeStorageOwnerQuery, SchemaTypes.NativeStorageOwnerQueryVariables>(
    NativeStorageOwnerDocument,
    options
  );
}
export type NativeStorageOwnerQueryHookResult = ReturnType<typeof useNativeStorageOwnerQuery>;
export type NativeStorageOwnerLazyQueryHookResult = ReturnType<typeof useNativeStorageOwnerLazyQuery>;
export type NativeStorageOwnerSuspenseQueryHookResult = ReturnType<typeof useNativeStorageOwnerSuspenseQuery>;
export type NativeStorageOwnerQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeStorageOwnerQuery,
  SchemaTypes.NativeStorageOwnerQueryVariables
>;
export function refetchNativeStorageOwnerQuery(variables: SchemaTypes.NativeStorageOwnerQueryVariables) {
  return { query: NativeStorageOwnerDocument, variables: variables };
}
export const NativePlatformStorageDocument = gql`
    query NativePlatformStorage {
  config {
    platformId
    storage {
      maxFileSize
      allowedMime
    }
  }
}
    `;

/**
 * __useNativePlatformStorageQuery__
 *
 * To run a query within a React component, call `useNativePlatformStorageQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativePlatformStorageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativePlatformStorageQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativePlatformStorageQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativePlatformStorageQuery,
    SchemaTypes.NativePlatformStorageQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativePlatformStorageQuery, SchemaTypes.NativePlatformStorageQueryVariables>(
    NativePlatformStorageDocument,
    options
  );
}
export function useNativePlatformStorageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativePlatformStorageQuery,
    SchemaTypes.NativePlatformStorageQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativePlatformStorageQuery, SchemaTypes.NativePlatformStorageQueryVariables>(
    NativePlatformStorageDocument,
    options
  );
}
// @ts-expect-error
export function useNativePlatformStorageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativePlatformStorageQuery,
    SchemaTypes.NativePlatformStorageQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativePlatformStorageQuery,
  SchemaTypes.NativePlatformStorageQueryVariables
>;
export function useNativePlatformStorageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativePlatformStorageQuery,
        SchemaTypes.NativePlatformStorageQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativePlatformStorageQuery | undefined,
  SchemaTypes.NativePlatformStorageQueryVariables
>;
export function useNativePlatformStorageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativePlatformStorageQuery,
        SchemaTypes.NativePlatformStorageQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativePlatformStorageQuery,
    SchemaTypes.NativePlatformStorageQueryVariables
  >(NativePlatformStorageDocument, options);
}
export type NativePlatformStorageQueryHookResult = ReturnType<typeof useNativePlatformStorageQuery>;
export type NativePlatformStorageLazyQueryHookResult = ReturnType<typeof useNativePlatformStorageLazyQuery>;
export type NativePlatformStorageSuspenseQueryHookResult = ReturnType<typeof useNativePlatformStorageSuspenseQuery>;
export type NativePlatformStorageQueryResult = Apollo.QueryResult<
  SchemaTypes.NativePlatformStorageQuery,
  SchemaTypes.NativePlatformStorageQueryVariables
>;
export function refetchNativePlatformStorageQuery(variables?: SchemaTypes.NativePlatformStorageQueryVariables) {
  return { query: NativePlatformStorageDocument, variables: variables };
}
export const SpaceStorageDocument = gql`
    query SpaceStorage($space: UUID!) {
  node(id: $space) {
    id
    ... on Space {
      ...SpaceUploadSettings
    }
  }
}
    ${SpaceUploadSettingsFragmentDoc}`;

/**
 * __useSpaceStorageQuery__
 *
 * To run a query within a React component, call `useSpaceStorageQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceStorageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceStorageQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useSpaceStorageQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables> &
    ({ variables: SchemaTypes.SpaceStorageQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>(
    SpaceStorageDocument,
    options
  );
}
export function useSpaceStorageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>(
    SpaceStorageDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceStorageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>;
export function useSpaceStorageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceStorageQuery | undefined, SchemaTypes.SpaceStorageQueryVariables>;
export function useSpaceStorageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceStorageQuery, SchemaTypes.SpaceStorageQueryVariables>(
    SpaceStorageDocument,
    options
  );
}
export type SpaceStorageQueryHookResult = ReturnType<typeof useSpaceStorageQuery>;
export type SpaceStorageLazyQueryHookResult = ReturnType<typeof useSpaceStorageLazyQuery>;
export type SpaceStorageSuspenseQueryHookResult = ReturnType<typeof useSpaceStorageSuspenseQuery>;
export type SpaceStorageQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceStorageQuery,
  SchemaTypes.SpaceStorageQueryVariables
>;
export function refetchSpaceStorageQuery(variables: SchemaTypes.SpaceStorageQueryVariables) {
  return { query: SpaceStorageDocument, variables: variables };
}
export const NativeSpaceEventsDocument = gql`
    query NativeSpaceEvents($space: UUID!, $includeSubspaces: Boolean!, $after: String, $withCalendarSpace: Boolean! = true) {
  calendarSpace: node(id: $space) @include(if: $withCalendarSpace) {
    id
    entityType
    ...CalendarSpaceCan
  }
  spaceEvents(
    space: $space
    includeSubspaces: $includeSubspaces
    first: 500
    after: $after
  ) {
    ...NativeCalendarWindow
  }
}
    ${CalendarSpaceCanFragmentDoc}
${NativeCalendarWindowFragmentDoc}
${NativeCalendarEventFragmentDoc}`;

/**
 * __useNativeSpaceEventsQuery__
 *
 * To run a query within a React component, call `useNativeSpaceEventsQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeSpaceEventsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeSpaceEventsQuery({
 *   variables: {
 *      space: // value for 'space'
 *      includeSubspaces: // value for 'includeSubspaces'
 *      after: // value for 'after'
 *      withCalendarSpace: // value for 'withCalendarSpace'
 *   },
 * });
 */
export function useNativeSpaceEventsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeSpaceEventsQuery,
    SchemaTypes.NativeSpaceEventsQueryVariables
  > &
    ({ variables: SchemaTypes.NativeSpaceEventsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeSpaceEventsQuery, SchemaTypes.NativeSpaceEventsQueryVariables>(
    NativeSpaceEventsDocument,
    options
  );
}
export function useNativeSpaceEventsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeSpaceEventsQuery,
    SchemaTypes.NativeSpaceEventsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeSpaceEventsQuery, SchemaTypes.NativeSpaceEventsQueryVariables>(
    NativeSpaceEventsDocument,
    options
  );
}
// @ts-expect-error
export function useNativeSpaceEventsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeSpaceEventsQuery,
    SchemaTypes.NativeSpaceEventsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeSpaceEventsQuery, SchemaTypes.NativeSpaceEventsQueryVariables>;
export function useNativeSpaceEventsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeSpaceEventsQuery, SchemaTypes.NativeSpaceEventsQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSpaceEventsQuery | undefined,
  SchemaTypes.NativeSpaceEventsQueryVariables
>;
export function useNativeSpaceEventsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeSpaceEventsQuery, SchemaTypes.NativeSpaceEventsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeSpaceEventsQuery, SchemaTypes.NativeSpaceEventsQueryVariables>(
    NativeSpaceEventsDocument,
    options
  );
}
export type NativeSpaceEventsQueryHookResult = ReturnType<typeof useNativeSpaceEventsQuery>;
export type NativeSpaceEventsLazyQueryHookResult = ReturnType<typeof useNativeSpaceEventsLazyQuery>;
export type NativeSpaceEventsSuspenseQueryHookResult = ReturnType<typeof useNativeSpaceEventsSuspenseQuery>;
export type NativeSpaceEventsQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeSpaceEventsQuery,
  SchemaTypes.NativeSpaceEventsQueryVariables
>;
export function refetchNativeSpaceEventsQuery(variables: SchemaTypes.NativeSpaceEventsQueryVariables) {
  return { query: NativeSpaceEventsDocument, variables: variables };
}
export const NativeCalendarEventDetailDocument = gql`
    query NativeCalendarEventDetail($id: UUID!) {
  post(id: $id) {
    ...NativeCalendarEvent
    links {
      id
      title
      uri
      description
    }
    author {
      id
      url
      about {
        displayName
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
    }
    createdAt
    content {
      ... on EventContent {
        calendarLinks {
          provider
          url
        }
      }
    }
  }
}
    ${NativeCalendarEventFragmentDoc}`;

/**
 * __useNativeCalendarEventDetailQuery__
 *
 * To run a query within a React component, call `useNativeCalendarEventDetailQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeCalendarEventDetailQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeCalendarEventDetailQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeCalendarEventDetailQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeCalendarEventDetailQuery,
    SchemaTypes.NativeCalendarEventDetailQueryVariables
  > &
    ({ variables: SchemaTypes.NativeCalendarEventDetailQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeCalendarEventDetailQuery,
    SchemaTypes.NativeCalendarEventDetailQueryVariables
  >(NativeCalendarEventDetailDocument, options);
}
export function useNativeCalendarEventDetailLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeCalendarEventDetailQuery,
    SchemaTypes.NativeCalendarEventDetailQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeCalendarEventDetailQuery,
    SchemaTypes.NativeCalendarEventDetailQueryVariables
  >(NativeCalendarEventDetailDocument, options);
}
// @ts-expect-error
export function useNativeCalendarEventDetailSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeCalendarEventDetailQuery,
    SchemaTypes.NativeCalendarEventDetailQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeCalendarEventDetailQuery,
  SchemaTypes.NativeCalendarEventDetailQueryVariables
>;
export function useNativeCalendarEventDetailSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeCalendarEventDetailQuery,
        SchemaTypes.NativeCalendarEventDetailQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeCalendarEventDetailQuery | undefined,
  SchemaTypes.NativeCalendarEventDetailQueryVariables
>;
export function useNativeCalendarEventDetailSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeCalendarEventDetailQuery,
        SchemaTypes.NativeCalendarEventDetailQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeCalendarEventDetailQuery,
    SchemaTypes.NativeCalendarEventDetailQueryVariables
  >(NativeCalendarEventDetailDocument, options);
}
export type NativeCalendarEventDetailQueryHookResult = ReturnType<typeof useNativeCalendarEventDetailQuery>;
export type NativeCalendarEventDetailLazyQueryHookResult = ReturnType<typeof useNativeCalendarEventDetailLazyQuery>;
export type NativeCalendarEventDetailSuspenseQueryHookResult = ReturnType<
  typeof useNativeCalendarEventDetailSuspenseQuery
>;
export type NativeCalendarEventDetailQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeCalendarEventDetailQuery,
  SchemaTypes.NativeCalendarEventDetailQueryVariables
>;
export function refetchNativeCalendarEventDetailQuery(variables: SchemaTypes.NativeCalendarEventDetailQueryVariables) {
  return { query: NativeCalendarEventDetailDocument, variables: variables };
}
export const CalendarCreateEventDocument = gql`
    mutation CalendarCreateEvent($input: CreatePostInput!) {
  createPost(input: $input) {
    node {
      id
      entityType
      ... on Post {
        id
        handle
        space {
          id
          url
        }
      }
    }
  }
}
    `;
export type CalendarCreateEventMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalendarCreateEventMutation,
  SchemaTypes.CalendarCreateEventMutationVariables
>;

/**
 * __useCalendarCreateEventMutation__
 *
 * To run a mutation, you first call `useCalendarCreateEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalendarCreateEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calendarCreateEventMutation, { data, loading, error }] = useCalendarCreateEventMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCalendarCreateEventMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalendarCreateEventMutation,
    SchemaTypes.CalendarCreateEventMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CalendarCreateEventMutation, SchemaTypes.CalendarCreateEventMutationVariables>(
    CalendarCreateEventDocument,
    options
  );
}
export type CalendarCreateEventMutationHookResult = ReturnType<typeof useCalendarCreateEventMutation>;
export type CalendarCreateEventMutationResult = Apollo.MutationResult<SchemaTypes.CalendarCreateEventMutation>;
export type CalendarCreateEventMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalendarCreateEventMutation,
  SchemaTypes.CalendarCreateEventMutationVariables
>;
export const CalendarSetEventDocument = gql`
    mutation CalendarSetEvent($post: UUID!, $input: EventInput!) {
  setEvent(post: $post, input: $input) {
    ...NativeCalendarEvent
    space {
      id
      url
    }
  }
}
    ${NativeCalendarEventFragmentDoc}`;
export type CalendarSetEventMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalendarSetEventMutation,
  SchemaTypes.CalendarSetEventMutationVariables
>;

/**
 * __useCalendarSetEventMutation__
 *
 * To run a mutation, you first call `useCalendarSetEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalendarSetEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calendarSetEventMutation, { data, loading, error }] = useCalendarSetEventMutation({
 *   variables: {
 *      post: // value for 'post'
 *      input: // value for 'input'
 *   },
 * });
 */
export function useCalendarSetEventMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalendarSetEventMutation,
    SchemaTypes.CalendarSetEventMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CalendarSetEventMutation, SchemaTypes.CalendarSetEventMutationVariables>(
    CalendarSetEventDocument,
    options
  );
}
export type CalendarSetEventMutationHookResult = ReturnType<typeof useCalendarSetEventMutation>;
export type CalendarSetEventMutationResult = Apollo.MutationResult<SchemaTypes.CalendarSetEventMutation>;
export type CalendarSetEventMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalendarSetEventMutation,
  SchemaTypes.CalendarSetEventMutationVariables
>;
export const CalendarUpdateEventAboutDocument = gql`
    mutation CalendarUpdateEventAbout($id: UUID!, $about: UpdateAboutInput, $tags: [String!]) {
  updatePost(id: $id, about: $about, tags: $tags) {
    node {
      id
      entityType
      ... on Post {
        id
        about {
          displayName
          description
        }
        tags
      }
    }
  }
}
    `;
export type CalendarUpdateEventAboutMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalendarUpdateEventAboutMutation,
  SchemaTypes.CalendarUpdateEventAboutMutationVariables
>;

/**
 * __useCalendarUpdateEventAboutMutation__
 *
 * To run a mutation, you first call `useCalendarUpdateEventAboutMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalendarUpdateEventAboutMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calendarUpdateEventAboutMutation, { data, loading, error }] = useCalendarUpdateEventAboutMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      tags: // value for 'tags'
 *   },
 * });
 */
export function useCalendarUpdateEventAboutMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalendarUpdateEventAboutMutation,
    SchemaTypes.CalendarUpdateEventAboutMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalendarUpdateEventAboutMutation,
    SchemaTypes.CalendarUpdateEventAboutMutationVariables
  >(CalendarUpdateEventAboutDocument, options);
}
export type CalendarUpdateEventAboutMutationHookResult = ReturnType<typeof useCalendarUpdateEventAboutMutation>;
export type CalendarUpdateEventAboutMutationResult =
  Apollo.MutationResult<SchemaTypes.CalendarUpdateEventAboutMutation>;
export type CalendarUpdateEventAboutMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalendarUpdateEventAboutMutation,
  SchemaTypes.CalendarUpdateEventAboutMutationVariables
>;
export const CalendarDeleteEventDocument = gql`
    mutation CalendarDeleteEvent($id: UUID!) {
  deletePost(id: $id) {
    deletedId
  }
}
    `;
export type CalendarDeleteEventMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalendarDeleteEventMutation,
  SchemaTypes.CalendarDeleteEventMutationVariables
>;

/**
 * __useCalendarDeleteEventMutation__
 *
 * To run a mutation, you first call `useCalendarDeleteEventMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalendarDeleteEventMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calendarDeleteEventMutation, { data, loading, error }] = useCalendarDeleteEventMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCalendarDeleteEventMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalendarDeleteEventMutation,
    SchemaTypes.CalendarDeleteEventMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CalendarDeleteEventMutation, SchemaTypes.CalendarDeleteEventMutationVariables>(
    CalendarDeleteEventDocument,
    options
  );
}
export type CalendarDeleteEventMutationHookResult = ReturnType<typeof useCalendarDeleteEventMutation>;
export type CalendarDeleteEventMutationResult = Apollo.MutationResult<SchemaTypes.CalendarDeleteEventMutation>;
export type CalendarDeleteEventMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalendarDeleteEventMutation,
  SchemaTypes.CalendarDeleteEventMutationVariables
>;
export const V2DashboardRecentSpacesDocument = gql`
    query V2DashboardRecentSpaces($first: Int!) {
  viewer {
    id
    recentSpaces(first: $first) {
      lastParticipatedAt
      space {
        ...V2DashboardSpaceCard
      }
    }
    homeSpace {
      ...V2DashboardSpaceCard
    }
  }
}
    ${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2DashboardRecentSpacesQuery__
 *
 * To run a query within a React component, call `useV2DashboardRecentSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardRecentSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardRecentSpacesQuery({
 *   variables: {
 *      first: // value for 'first'
 *   },
 * });
 */
export function useV2DashboardRecentSpacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardRecentSpacesQuery,
    SchemaTypes.V2DashboardRecentSpacesQueryVariables
  > &
    ({ variables: SchemaTypes.V2DashboardRecentSpacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2DashboardRecentSpacesQuery, SchemaTypes.V2DashboardRecentSpacesQueryVariables>(
    V2DashboardRecentSpacesDocument,
    options
  );
}
export function useV2DashboardRecentSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardRecentSpacesQuery,
    SchemaTypes.V2DashboardRecentSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2DashboardRecentSpacesQuery,
    SchemaTypes.V2DashboardRecentSpacesQueryVariables
  >(V2DashboardRecentSpacesDocument, options);
}
// @ts-expect-error
export function useV2DashboardRecentSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardRecentSpacesQuery,
    SchemaTypes.V2DashboardRecentSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardRecentSpacesQuery,
  SchemaTypes.V2DashboardRecentSpacesQueryVariables
>;
export function useV2DashboardRecentSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardRecentSpacesQuery,
        SchemaTypes.V2DashboardRecentSpacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardRecentSpacesQuery | undefined,
  SchemaTypes.V2DashboardRecentSpacesQueryVariables
>;
export function useV2DashboardRecentSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardRecentSpacesQuery,
        SchemaTypes.V2DashboardRecentSpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DashboardRecentSpacesQuery,
    SchemaTypes.V2DashboardRecentSpacesQueryVariables
  >(V2DashboardRecentSpacesDocument, options);
}
export type V2DashboardRecentSpacesQueryHookResult = ReturnType<typeof useV2DashboardRecentSpacesQuery>;
export type V2DashboardRecentSpacesLazyQueryHookResult = ReturnType<typeof useV2DashboardRecentSpacesLazyQuery>;
export type V2DashboardRecentSpacesSuspenseQueryHookResult = ReturnType<typeof useV2DashboardRecentSpacesSuspenseQuery>;
export type V2DashboardRecentSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardRecentSpacesQuery,
  SchemaTypes.V2DashboardRecentSpacesQueryVariables
>;
export function refetchV2DashboardRecentSpacesQuery(variables: SchemaTypes.V2DashboardRecentSpacesQueryVariables) {
  return { query: V2DashboardRecentSpacesDocument, variables: variables };
}
export const V2DashboardMembershipsDocument = gql`
    query V2DashboardMemberships {
  viewer {
    id
    actor {
      id
      ... on User {
        memberships {
          roles
          space {
            ...V2DashboardSpaceCard
            activityScore
            parent {
              id
            }
          }
        }
      }
    }
  }
}
    ${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2DashboardMembershipsQuery__
 *
 * To run a query within a React component, call `useV2DashboardMembershipsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardMembershipsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardMembershipsQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2DashboardMembershipsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardMembershipsQuery,
    SchemaTypes.V2DashboardMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2DashboardMembershipsQuery, SchemaTypes.V2DashboardMembershipsQueryVariables>(
    V2DashboardMembershipsDocument,
    options
  );
}
export function useV2DashboardMembershipsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardMembershipsQuery,
    SchemaTypes.V2DashboardMembershipsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2DashboardMembershipsQuery, SchemaTypes.V2DashboardMembershipsQueryVariables>(
    V2DashboardMembershipsDocument,
    options
  );
}
// @ts-expect-error
export function useV2DashboardMembershipsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardMembershipsQuery,
    SchemaTypes.V2DashboardMembershipsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardMembershipsQuery,
  SchemaTypes.V2DashboardMembershipsQueryVariables
>;
export function useV2DashboardMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardMembershipsQuery,
        SchemaTypes.V2DashboardMembershipsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardMembershipsQuery | undefined,
  SchemaTypes.V2DashboardMembershipsQueryVariables
>;
export function useV2DashboardMembershipsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardMembershipsQuery,
        SchemaTypes.V2DashboardMembershipsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DashboardMembershipsQuery,
    SchemaTypes.V2DashboardMembershipsQueryVariables
  >(V2DashboardMembershipsDocument, options);
}
export type V2DashboardMembershipsQueryHookResult = ReturnType<typeof useV2DashboardMembershipsQuery>;
export type V2DashboardMembershipsLazyQueryHookResult = ReturnType<typeof useV2DashboardMembershipsLazyQuery>;
export type V2DashboardMembershipsSuspenseQueryHookResult = ReturnType<typeof useV2DashboardMembershipsSuspenseQuery>;
export type V2DashboardMembershipsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardMembershipsQuery,
  SchemaTypes.V2DashboardMembershipsQueryVariables
>;
export function refetchV2DashboardMembershipsQuery(variables?: SchemaTypes.V2DashboardMembershipsQueryVariables) {
  return { query: V2DashboardMembershipsDocument, variables: variables };
}
export const V2DashboardMostActiveSpacesDocument = gql`
    query V2DashboardMostActiveSpaces($days: Int!, $first: Int!) {
  spaces(
    filter: {mostActiveDays: $days, depths: [0, 1], status: [ACTIVE]}
    first: $first
  ) {
    edges {
      node {
        ...V2DashboardSpaceCard
      }
    }
  }
}
    ${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2DashboardMostActiveSpacesQuery__
 *
 * To run a query within a React component, call `useV2DashboardMostActiveSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardMostActiveSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardMostActiveSpacesQuery({
 *   variables: {
 *      days: // value for 'days'
 *      first: // value for 'first'
 *   },
 * });
 */
export function useV2DashboardMostActiveSpacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardMostActiveSpacesQuery,
    SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
  > &
    ({ variables: SchemaTypes.V2DashboardMostActiveSpacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2DashboardMostActiveSpacesQuery,
    SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
  >(V2DashboardMostActiveSpacesDocument, options);
}
export function useV2DashboardMostActiveSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardMostActiveSpacesQuery,
    SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2DashboardMostActiveSpacesQuery,
    SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
  >(V2DashboardMostActiveSpacesDocument, options);
}
// @ts-expect-error
export function useV2DashboardMostActiveSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardMostActiveSpacesQuery,
    SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardMostActiveSpacesQuery,
  SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
>;
export function useV2DashboardMostActiveSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardMostActiveSpacesQuery,
        SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardMostActiveSpacesQuery | undefined,
  SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
>;
export function useV2DashboardMostActiveSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardMostActiveSpacesQuery,
        SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DashboardMostActiveSpacesQuery,
    SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
  >(V2DashboardMostActiveSpacesDocument, options);
}
export type V2DashboardMostActiveSpacesQueryHookResult = ReturnType<typeof useV2DashboardMostActiveSpacesQuery>;
export type V2DashboardMostActiveSpacesLazyQueryHookResult = ReturnType<typeof useV2DashboardMostActiveSpacesLazyQuery>;
export type V2DashboardMostActiveSpacesSuspenseQueryHookResult = ReturnType<
  typeof useV2DashboardMostActiveSpacesSuspenseQuery
>;
export type V2DashboardMostActiveSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardMostActiveSpacesQuery,
  SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
>;
export function refetchV2DashboardMostActiveSpacesQuery(
  variables: SchemaTypes.V2DashboardMostActiveSpacesQueryVariables
) {
  return { query: V2DashboardMostActiveSpacesDocument, variables: variables };
}
export const V2DashboardHostedResourcesDocument = gql`
    query V2DashboardHostedResources {
  viewer {
    id
    account {
      id
      canCreate {
        kind
        allowed
        reason
        byEntitlement {
          name
          allowed
        }
      }
      hosted {
        spaces {
          ...V2DashboardSpaceCard
          activityScore
        }
        agents {
          id
          url
          about {
            displayName
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
        packs {
          id
          url
          about {
            displayName
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
        homepages {
          id
          url
          about {
            displayName
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
      }
    }
  }
}
    ${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2DashboardHostedResourcesQuery__
 *
 * To run a query within a React component, call `useV2DashboardHostedResourcesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardHostedResourcesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardHostedResourcesQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2DashboardHostedResourcesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardHostedResourcesQuery,
    SchemaTypes.V2DashboardHostedResourcesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2DashboardHostedResourcesQuery,
    SchemaTypes.V2DashboardHostedResourcesQueryVariables
  >(V2DashboardHostedResourcesDocument, options);
}
export function useV2DashboardHostedResourcesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardHostedResourcesQuery,
    SchemaTypes.V2DashboardHostedResourcesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2DashboardHostedResourcesQuery,
    SchemaTypes.V2DashboardHostedResourcesQueryVariables
  >(V2DashboardHostedResourcesDocument, options);
}
// @ts-expect-error
export function useV2DashboardHostedResourcesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardHostedResourcesQuery,
    SchemaTypes.V2DashboardHostedResourcesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardHostedResourcesQuery,
  SchemaTypes.V2DashboardHostedResourcesQueryVariables
>;
export function useV2DashboardHostedResourcesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardHostedResourcesQuery,
        SchemaTypes.V2DashboardHostedResourcesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardHostedResourcesQuery | undefined,
  SchemaTypes.V2DashboardHostedResourcesQueryVariables
>;
export function useV2DashboardHostedResourcesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardHostedResourcesQuery,
        SchemaTypes.V2DashboardHostedResourcesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DashboardHostedResourcesQuery,
    SchemaTypes.V2DashboardHostedResourcesQueryVariables
  >(V2DashboardHostedResourcesDocument, options);
}
export type V2DashboardHostedResourcesQueryHookResult = ReturnType<typeof useV2DashboardHostedResourcesQuery>;
export type V2DashboardHostedResourcesLazyQueryHookResult = ReturnType<typeof useV2DashboardHostedResourcesLazyQuery>;
export type V2DashboardHostedResourcesSuspenseQueryHookResult = ReturnType<
  typeof useV2DashboardHostedResourcesSuspenseQuery
>;
export type V2DashboardHostedResourcesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardHostedResourcesQuery,
  SchemaTypes.V2DashboardHostedResourcesQueryVariables
>;
export function refetchV2DashboardHostedResourcesQuery(
  variables?: SchemaTypes.V2DashboardHostedResourcesQueryVariables
) {
  return { query: V2DashboardHostedResourcesDocument, variables: variables };
}
export const V2DashboardFeedSpacesDocument = gql`
    query V2DashboardFeedSpaces {
  spaces(filter: {membership: true}) {
    edges {
      node {
        id
        about {
          displayName
        }
      }
    }
  }
}
    `;

/**
 * __useV2DashboardFeedSpacesQuery__
 *
 * To run a query within a React component, call `useV2DashboardFeedSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardFeedSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardFeedSpacesQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2DashboardFeedSpacesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardFeedSpacesQuery,
    SchemaTypes.V2DashboardFeedSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2DashboardFeedSpacesQuery, SchemaTypes.V2DashboardFeedSpacesQueryVariables>(
    V2DashboardFeedSpacesDocument,
    options
  );
}
export function useV2DashboardFeedSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardFeedSpacesQuery,
    SchemaTypes.V2DashboardFeedSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2DashboardFeedSpacesQuery, SchemaTypes.V2DashboardFeedSpacesQueryVariables>(
    V2DashboardFeedSpacesDocument,
    options
  );
}
// @ts-expect-error
export function useV2DashboardFeedSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardFeedSpacesQuery,
    SchemaTypes.V2DashboardFeedSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardFeedSpacesQuery,
  SchemaTypes.V2DashboardFeedSpacesQueryVariables
>;
export function useV2DashboardFeedSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardFeedSpacesQuery,
        SchemaTypes.V2DashboardFeedSpacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardFeedSpacesQuery | undefined,
  SchemaTypes.V2DashboardFeedSpacesQueryVariables
>;
export function useV2DashboardFeedSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardFeedSpacesQuery,
        SchemaTypes.V2DashboardFeedSpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DashboardFeedSpacesQuery,
    SchemaTypes.V2DashboardFeedSpacesQueryVariables
  >(V2DashboardFeedSpacesDocument, options);
}
export type V2DashboardFeedSpacesQueryHookResult = ReturnType<typeof useV2DashboardFeedSpacesQuery>;
export type V2DashboardFeedSpacesLazyQueryHookResult = ReturnType<typeof useV2DashboardFeedSpacesLazyQuery>;
export type V2DashboardFeedSpacesSuspenseQueryHookResult = ReturnType<typeof useV2DashboardFeedSpacesSuspenseQuery>;
export type V2DashboardFeedSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardFeedSpacesQuery,
  SchemaTypes.V2DashboardFeedSpacesQueryVariables
>;
export function refetchV2DashboardFeedSpacesQuery(variables?: SchemaTypes.V2DashboardFeedSpacesQueryVariables) {
  return { query: V2DashboardFeedSpacesDocument, variables: variables };
}
export const V2DashboardActivityDocument = gql`
    query V2DashboardActivity($space: UUID, $mine: Boolean!, $roles: [String!], $excludeTypes: [String!], $first: Int!, $after: String) {
  activity(
    space: $space
    mine: $mine
    roles: $roles
    excludeTypes: $excludeTypes
    first: $first
    after: $after
  ) {
    edges {
      cursor
      node {
        ...NativeActivityFeedItem
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${NativeActivityFeedItemFragmentDoc}`;

/**
 * __useV2DashboardActivityQuery__
 *
 * To run a query within a React component, call `useV2DashboardActivityQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardActivityQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardActivityQuery({
 *   variables: {
 *      space: // value for 'space'
 *      mine: // value for 'mine'
 *      roles: // value for 'roles'
 *      excludeTypes: // value for 'excludeTypes'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useV2DashboardActivityQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardActivityQuery,
    SchemaTypes.V2DashboardActivityQueryVariables
  > &
    ({ variables: SchemaTypes.V2DashboardActivityQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2DashboardActivityQuery, SchemaTypes.V2DashboardActivityQueryVariables>(
    V2DashboardActivityDocument,
    options
  );
}
export function useV2DashboardActivityLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardActivityQuery,
    SchemaTypes.V2DashboardActivityQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2DashboardActivityQuery, SchemaTypes.V2DashboardActivityQueryVariables>(
    V2DashboardActivityDocument,
    options
  );
}
// @ts-expect-error
export function useV2DashboardActivitySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardActivityQuery,
    SchemaTypes.V2DashboardActivityQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2DashboardActivityQuery, SchemaTypes.V2DashboardActivityQueryVariables>;
export function useV2DashboardActivitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardActivityQuery,
        SchemaTypes.V2DashboardActivityQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardActivityQuery | undefined,
  SchemaTypes.V2DashboardActivityQueryVariables
>;
export function useV2DashboardActivitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardActivityQuery,
        SchemaTypes.V2DashboardActivityQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2DashboardActivityQuery, SchemaTypes.V2DashboardActivityQueryVariables>(
    V2DashboardActivityDocument,
    options
  );
}
export type V2DashboardActivityQueryHookResult = ReturnType<typeof useV2DashboardActivityQuery>;
export type V2DashboardActivityLazyQueryHookResult = ReturnType<typeof useV2DashboardActivityLazyQuery>;
export type V2DashboardActivitySuspenseQueryHookResult = ReturnType<typeof useV2DashboardActivitySuspenseQuery>;
export type V2DashboardActivityQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardActivityQuery,
  SchemaTypes.V2DashboardActivityQueryVariables
>;
export function refetchV2DashboardActivityQuery(variables: SchemaTypes.V2DashboardActivityQueryVariables) {
  return { query: V2DashboardActivityDocument, variables: variables };
}
export const SpaceRecentActivityDocument = gql`
    query SpaceRecentActivity($space: UUID!, $types: [String!], $after: String) {
  spaceActivity(space: $space, types: $types, first: 15, after: $after) {
    edges {
      cursor
      node {
        ...NativeActivityFeedItem
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${NativeActivityFeedItemFragmentDoc}`;

/**
 * __useSpaceRecentActivityQuery__
 *
 * To run a query within a React component, call `useSpaceRecentActivityQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceRecentActivityQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceRecentActivityQuery({
 *   variables: {
 *      space: // value for 'space'
 *      types: // value for 'types'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceRecentActivityQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceRecentActivityQuery,
    SchemaTypes.SpaceRecentActivityQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceRecentActivityQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceRecentActivityQuery, SchemaTypes.SpaceRecentActivityQueryVariables>(
    SpaceRecentActivityDocument,
    options
  );
}
export function useSpaceRecentActivityLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceRecentActivityQuery,
    SchemaTypes.SpaceRecentActivityQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceRecentActivityQuery, SchemaTypes.SpaceRecentActivityQueryVariables>(
    SpaceRecentActivityDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceRecentActivitySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceRecentActivityQuery,
    SchemaTypes.SpaceRecentActivityQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceRecentActivityQuery, SchemaTypes.SpaceRecentActivityQueryVariables>;
export function useSpaceRecentActivitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceRecentActivityQuery,
        SchemaTypes.SpaceRecentActivityQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceRecentActivityQuery | undefined,
  SchemaTypes.SpaceRecentActivityQueryVariables
>;
export function useSpaceRecentActivitySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceRecentActivityQuery,
        SchemaTypes.SpaceRecentActivityQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceRecentActivityQuery, SchemaTypes.SpaceRecentActivityQueryVariables>(
    SpaceRecentActivityDocument,
    options
  );
}
export type SpaceRecentActivityQueryHookResult = ReturnType<typeof useSpaceRecentActivityQuery>;
export type SpaceRecentActivityLazyQueryHookResult = ReturnType<typeof useSpaceRecentActivityLazyQuery>;
export type SpaceRecentActivitySuspenseQueryHookResult = ReturnType<typeof useSpaceRecentActivitySuspenseQuery>;
export type SpaceRecentActivityQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceRecentActivityQuery,
  SchemaTypes.SpaceRecentActivityQueryVariables
>;
export function refetchSpaceRecentActivityQuery(variables: SchemaTypes.SpaceRecentActivityQueryVariables) {
  return { query: SpaceRecentActivityDocument, variables: variables };
}
export const V2DashboardSaveUserSettingsDocument = gql`
    mutation V2DashboardSaveUserSettings($id: UUID!, $value: JSON!) {
  setSettings(id: $id, namespace: "core", name: "user_settings", value: $value) {
    id
    settings
  }
}
    `;
export type V2DashboardSaveUserSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2DashboardSaveUserSettingsMutation,
  SchemaTypes.V2DashboardSaveUserSettingsMutationVariables
>;

/**
 * __useV2DashboardSaveUserSettingsMutation__
 *
 * To run a mutation, you first call `useV2DashboardSaveUserSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardSaveUserSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2DashboardSaveUserSettingsMutation, { data, loading, error }] = useV2DashboardSaveUserSettingsMutation({
 *   variables: {
 *      id: // value for 'id'
 *      value: // value for 'value'
 *   },
 * });
 */
export function useV2DashboardSaveUserSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2DashboardSaveUserSettingsMutation,
    SchemaTypes.V2DashboardSaveUserSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2DashboardSaveUserSettingsMutation,
    SchemaTypes.V2DashboardSaveUserSettingsMutationVariables
  >(V2DashboardSaveUserSettingsDocument, options);
}
export type V2DashboardSaveUserSettingsMutationHookResult = ReturnType<typeof useV2DashboardSaveUserSettingsMutation>;
export type V2DashboardSaveUserSettingsMutationResult =
  Apollo.MutationResult<SchemaTypes.V2DashboardSaveUserSettingsMutation>;
export type V2DashboardSaveUserSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2DashboardSaveUserSettingsMutation,
  SchemaTypes.V2DashboardSaveUserSettingsMutationVariables
>;
export const V2DashboardWelcomeSpaceDocument = gql`
    query V2DashboardWelcomeSpace($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      entityType
      ... on Space {
        ...V2DashboardSpaceCard
      }
    }
  }
}
    ${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2DashboardWelcomeSpaceQuery__
 *
 * To run a query within a React component, call `useV2DashboardWelcomeSpaceQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DashboardWelcomeSpaceQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DashboardWelcomeSpaceQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useV2DashboardWelcomeSpaceQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2DashboardWelcomeSpaceQuery,
    SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
  > &
    ({ variables: SchemaTypes.V2DashboardWelcomeSpaceQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2DashboardWelcomeSpaceQuery, SchemaTypes.V2DashboardWelcomeSpaceQueryVariables>(
    V2DashboardWelcomeSpaceDocument,
    options
  );
}
export function useV2DashboardWelcomeSpaceLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DashboardWelcomeSpaceQuery,
    SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2DashboardWelcomeSpaceQuery,
    SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
  >(V2DashboardWelcomeSpaceDocument, options);
}
// @ts-expect-error
export function useV2DashboardWelcomeSpaceSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DashboardWelcomeSpaceQuery,
    SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardWelcomeSpaceQuery,
  SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
>;
export function useV2DashboardWelcomeSpaceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardWelcomeSpaceQuery,
        SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DashboardWelcomeSpaceQuery | undefined,
  SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
>;
export function useV2DashboardWelcomeSpaceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DashboardWelcomeSpaceQuery,
        SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DashboardWelcomeSpaceQuery,
    SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
  >(V2DashboardWelcomeSpaceDocument, options);
}
export type V2DashboardWelcomeSpaceQueryHookResult = ReturnType<typeof useV2DashboardWelcomeSpaceQuery>;
export type V2DashboardWelcomeSpaceLazyQueryHookResult = ReturnType<typeof useV2DashboardWelcomeSpaceLazyQuery>;
export type V2DashboardWelcomeSpaceSuspenseQueryHookResult = ReturnType<typeof useV2DashboardWelcomeSpaceSuspenseQuery>;
export type V2DashboardWelcomeSpaceQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DashboardWelcomeSpaceQuery,
  SchemaTypes.V2DashboardWelcomeSpaceQueryVariables
>;
export function refetchV2DashboardWelcomeSpaceQuery(variables: SchemaTypes.V2DashboardWelcomeSpaceQueryVariables) {
  return { query: V2DashboardWelcomeSpaceDocument, variables: variables };
}
export const V2HomepageDocument = gql`
    query V2Homepage($id: UUID!) {
  node(id: $id) {
    id
    ... on Space {
      kind
      url
      settings
      subdomain
      can {
        update
      }
      about {
        displayName
        tagline
        description
        banner: facets(namespace: "profile", names: ["banner"]) {
          namespace
          name
          value
        }
      }
      curated {
        role
        sortOrder
        node {
          id
          entityType
          ... on Space {
            kind
            url
            tags
            templateCount
            about {
              displayName
              description
              avatar: facets(namespace: "profile", names: ["avatar"]) {
                namespace
                name
                value
              }
            }
            host {
              about {
                displayName
                avatar: facets(namespace: "profile", names: ["avatar"]) {
                  namespace
                  name
                  value
                }
              }
              url
            }
          }
          ... on Agent {
            actorType
            url
            about {
              displayName
              tagline
              avatar: facets(namespace: "profile", names: ["avatar"]) {
                namespace
                name
                value
              }
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useV2HomepageQuery__
 *
 * To run a query within a React component, call `useV2HomepageQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2HomepageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2HomepageQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2HomepageQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables> &
    ({ variables: SchemaTypes.V2HomepageQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>(
    V2HomepageDocument,
    options
  );
}
export function useV2HomepageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>(
    V2HomepageDocument,
    options
  );
}
// @ts-expect-error
export function useV2HomepageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>;
export function useV2HomepageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2HomepageQuery | undefined, SchemaTypes.V2HomepageQueryVariables>;
export function useV2HomepageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2HomepageQuery, SchemaTypes.V2HomepageQueryVariables>(
    V2HomepageDocument,
    options
  );
}
export type V2HomepageQueryHookResult = ReturnType<typeof useV2HomepageQuery>;
export type V2HomepageLazyQueryHookResult = ReturnType<typeof useV2HomepageLazyQuery>;
export type V2HomepageSuspenseQueryHookResult = ReturnType<typeof useV2HomepageSuspenseQuery>;
export type V2HomepageQueryResult = Apollo.QueryResult<
  SchemaTypes.V2HomepageQuery,
  SchemaTypes.V2HomepageQueryVariables
>;
export function refetchV2HomepageQuery(variables: SchemaTypes.V2HomepageQueryVariables) {
  return { query: V2HomepageDocument, variables: variables };
}
export const InnovationLibraryPageDocument = gql`
    query InnovationLibraryPage($filter: LibraryFilter!, $first: Int!, $after: String) {
  library(filter: $filter, first: $first, after: $after) {
    totalCount
    edges {
      cursor
      node {
        id
        ... on Template {
          ...InnovationLibraryTemplateCard
        }
        ...NativeInnovationPackCard
      }
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
  }
}
    ${InnovationLibraryTemplateCardFragmentDoc}
${CreateSpacePickerCardFragmentDoc}
${NativeInnovationPackCardFragmentDoc}`;

/**
 * __useInnovationLibraryPageQuery__
 *
 * To run a query within a React component, call `useInnovationLibraryPageQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationLibraryPageQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationLibraryPageQuery({
 *   variables: {
 *      filter: // value for 'filter'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useInnovationLibraryPageQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationLibraryPageQuery,
    SchemaTypes.InnovationLibraryPageQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationLibraryPageQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.InnovationLibraryPageQuery, SchemaTypes.InnovationLibraryPageQueryVariables>(
    InnovationLibraryPageDocument,
    options
  );
}
export function useInnovationLibraryPageLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationLibraryPageQuery,
    SchemaTypes.InnovationLibraryPageQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.InnovationLibraryPageQuery, SchemaTypes.InnovationLibraryPageQueryVariables>(
    InnovationLibraryPageDocument,
    options
  );
}
// @ts-expect-error
export function useInnovationLibraryPageSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.InnovationLibraryPageQuery,
    SchemaTypes.InnovationLibraryPageQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.InnovationLibraryPageQuery,
  SchemaTypes.InnovationLibraryPageQueryVariables
>;
export function useInnovationLibraryPageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationLibraryPageQuery,
        SchemaTypes.InnovationLibraryPageQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.InnovationLibraryPageQuery | undefined,
  SchemaTypes.InnovationLibraryPageQueryVariables
>;
export function useInnovationLibraryPageSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationLibraryPageQuery,
        SchemaTypes.InnovationLibraryPageQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationLibraryPageQuery,
    SchemaTypes.InnovationLibraryPageQueryVariables
  >(InnovationLibraryPageDocument, options);
}
export type InnovationLibraryPageQueryHookResult = ReturnType<typeof useInnovationLibraryPageQuery>;
export type InnovationLibraryPageLazyQueryHookResult = ReturnType<typeof useInnovationLibraryPageLazyQuery>;
export type InnovationLibraryPageSuspenseQueryHookResult = ReturnType<typeof useInnovationLibraryPageSuspenseQuery>;
export type InnovationLibraryPageQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationLibraryPageQuery,
  SchemaTypes.InnovationLibraryPageQueryVariables
>;
export function refetchInnovationLibraryPageQuery(variables: SchemaTypes.InnovationLibraryPageQueryVariables) {
  return { query: InnovationLibraryPageDocument, variables: variables };
}
export const InnovationLibraryTemplateSectionsDocument = gql`
    query InnovationLibraryTemplateSections($id: UUID!) {
  node(id: $id) {
    id
    ... on Template {
      about {
        facets(
          namespace: "core"
          names: ["guidelines", "link_role.guidelines", "classification"]
        ) {
          namespace
          name
          value
        }
      }
    }
  }
}
    `;

/**
 * __useInnovationLibraryTemplateSectionsQuery__
 *
 * To run a query within a React component, call `useInnovationLibraryTemplateSectionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useInnovationLibraryTemplateSectionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useInnovationLibraryTemplateSectionsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useInnovationLibraryTemplateSectionsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.InnovationLibraryTemplateSectionsQuery,
    SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
  > &
    ({ variables: SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.InnovationLibraryTemplateSectionsQuery,
    SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
  >(InnovationLibraryTemplateSectionsDocument, options);
}
export function useInnovationLibraryTemplateSectionsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.InnovationLibraryTemplateSectionsQuery,
    SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.InnovationLibraryTemplateSectionsQuery,
    SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
  >(InnovationLibraryTemplateSectionsDocument, options);
}
// @ts-expect-error
export function useInnovationLibraryTemplateSectionsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.InnovationLibraryTemplateSectionsQuery,
    SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.InnovationLibraryTemplateSectionsQuery,
  SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
>;
export function useInnovationLibraryTemplateSectionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationLibraryTemplateSectionsQuery,
        SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.InnovationLibraryTemplateSectionsQuery | undefined,
  SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
>;
export function useInnovationLibraryTemplateSectionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.InnovationLibraryTemplateSectionsQuery,
        SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.InnovationLibraryTemplateSectionsQuery,
    SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
  >(InnovationLibraryTemplateSectionsDocument, options);
}
export type InnovationLibraryTemplateSectionsQueryHookResult = ReturnType<
  typeof useInnovationLibraryTemplateSectionsQuery
>;
export type InnovationLibraryTemplateSectionsLazyQueryHookResult = ReturnType<
  typeof useInnovationLibraryTemplateSectionsLazyQuery
>;
export type InnovationLibraryTemplateSectionsSuspenseQueryHookResult = ReturnType<
  typeof useInnovationLibraryTemplateSectionsSuspenseQuery
>;
export type InnovationLibraryTemplateSectionsQueryResult = Apollo.QueryResult<
  SchemaTypes.InnovationLibraryTemplateSectionsQuery,
  SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
>;
export function refetchInnovationLibraryTemplateSectionsQuery(
  variables: SchemaTypes.InnovationLibraryTemplateSectionsQueryVariables
) {
  return { query: InnovationLibraryTemplateSectionsDocument, variables: variables };
}
export const NativePackAdminDocument = gql`
    query NativePackAdmin($id: UUID!) {
  node(id: $id) {
    id
    ... on InnovationPack {
      ...NativeInnovationPackCard
      about {
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      listed
      searchVisibility
      can {
        update
      }
      ...NativePackReferences
    }
  }
  config {
    storage {
      maxFileSize
      allowedMime
    }
    visualConstraints {
      name
      aspectRatio
      minWidth
      maxWidth
      minHeight
      maxHeight
    }
  }
}
    ${NativeInnovationPackCardFragmentDoc}
${NativePackReferencesFragmentDoc}`;

/**
 * __useNativePackAdminQuery__
 *
 * To run a query within a React component, call `useNativePackAdminQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativePackAdminQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativePackAdminQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativePackAdminQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables> &
    ({ variables: SchemaTypes.NativePackAdminQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>(
    NativePackAdminDocument,
    options
  );
}
export function useNativePackAdminLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>(
    NativePackAdminDocument,
    options
  );
}
// @ts-expect-error
export function useNativePackAdminSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativePackAdminQuery,
    SchemaTypes.NativePackAdminQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>;
export function useNativePackAdminSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativePackAdminQuery | undefined,
  SchemaTypes.NativePackAdminQueryVariables
>;
export function useNativePackAdminSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativePackAdminQuery, SchemaTypes.NativePackAdminQueryVariables>(
    NativePackAdminDocument,
    options
  );
}
export type NativePackAdminQueryHookResult = ReturnType<typeof useNativePackAdminQuery>;
export type NativePackAdminLazyQueryHookResult = ReturnType<typeof useNativePackAdminLazyQuery>;
export type NativePackAdminSuspenseQueryHookResult = ReturnType<typeof useNativePackAdminSuspenseQuery>;
export type NativePackAdminQueryResult = Apollo.QueryResult<
  SchemaTypes.NativePackAdminQuery,
  SchemaTypes.NativePackAdminQueryVariables
>;
export function refetchNativePackAdminQuery(variables: SchemaTypes.NativePackAdminQueryVariables) {
  return { query: NativePackAdminDocument, variables: variables };
}
export const NativeUpdatePackDocument = gql`
    mutation NativeUpdatePack($input: UpdateCatalogueInput!) {
  updateCatalogue(input: $input) {
    id
  }
}
    `;
export type NativeUpdatePackMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeUpdatePackMutation,
  SchemaTypes.NativeUpdatePackMutationVariables
>;

/**
 * __useNativeUpdatePackMutation__
 *
 * To run a mutation, you first call `useNativeUpdatePackMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeUpdatePackMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeUpdatePackMutation, { data, loading, error }] = useNativeUpdatePackMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useNativeUpdatePackMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeUpdatePackMutation,
    SchemaTypes.NativeUpdatePackMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.NativeUpdatePackMutation, SchemaTypes.NativeUpdatePackMutationVariables>(
    NativeUpdatePackDocument,
    options
  );
}
export type NativeUpdatePackMutationHookResult = ReturnType<typeof useNativeUpdatePackMutation>;
export type NativeUpdatePackMutationResult = Apollo.MutationResult<SchemaTypes.NativeUpdatePackMutation>;
export type NativeUpdatePackMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeUpdatePackMutation,
  SchemaTypes.NativeUpdatePackMutationVariables
>;
export const NativePackUpsertReferenceDocument = gql`
    mutation NativePackUpsertReference($owner: UUID!, $id: UUID, $uri: String!, $title: String!, $description: String, $file: UUID) {
  upsertLink(
    owner: $owner
    id: $id
    role: "reference"
    uri: $uri
    title: $title
    description: $description
    file: $file
  ) {
    id
    ...NativePackReferences
  }
}
    ${NativePackReferencesFragmentDoc}`;
export type NativePackUpsertReferenceMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativePackUpsertReferenceMutation,
  SchemaTypes.NativePackUpsertReferenceMutationVariables
>;

/**
 * __useNativePackUpsertReferenceMutation__
 *
 * To run a mutation, you first call `useNativePackUpsertReferenceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativePackUpsertReferenceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativePackUpsertReferenceMutation, { data, loading, error }] = useNativePackUpsertReferenceMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      id: // value for 'id'
 *      uri: // value for 'uri'
 *      title: // value for 'title'
 *      description: // value for 'description'
 *      file: // value for 'file'
 *   },
 * });
 */
export function useNativePackUpsertReferenceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativePackUpsertReferenceMutation,
    SchemaTypes.NativePackUpsertReferenceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativePackUpsertReferenceMutation,
    SchemaTypes.NativePackUpsertReferenceMutationVariables
  >(NativePackUpsertReferenceDocument, options);
}
export type NativePackUpsertReferenceMutationHookResult = ReturnType<typeof useNativePackUpsertReferenceMutation>;
export type NativePackUpsertReferenceMutationResult =
  Apollo.MutationResult<SchemaTypes.NativePackUpsertReferenceMutation>;
export type NativePackUpsertReferenceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativePackUpsertReferenceMutation,
  SchemaTypes.NativePackUpsertReferenceMutationVariables
>;
export const NativePackDeleteReferenceDocument = gql`
    mutation NativePackDeleteReference($id: UUID!) {
  deleteLink(id: $id) {
    id
    ...NativePackReferences
  }
}
    ${NativePackReferencesFragmentDoc}`;
export type NativePackDeleteReferenceMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativePackDeleteReferenceMutation,
  SchemaTypes.NativePackDeleteReferenceMutationVariables
>;

/**
 * __useNativePackDeleteReferenceMutation__
 *
 * To run a mutation, you first call `useNativePackDeleteReferenceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativePackDeleteReferenceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativePackDeleteReferenceMutation, { data, loading, error }] = useNativePackDeleteReferenceMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativePackDeleteReferenceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativePackDeleteReferenceMutation,
    SchemaTypes.NativePackDeleteReferenceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativePackDeleteReferenceMutation,
    SchemaTypes.NativePackDeleteReferenceMutationVariables
  >(NativePackDeleteReferenceDocument, options);
}
export type NativePackDeleteReferenceMutationHookResult = ReturnType<typeof useNativePackDeleteReferenceMutation>;
export type NativePackDeleteReferenceMutationResult =
  Apollo.MutationResult<SchemaTypes.NativePackDeleteReferenceMutation>;
export type NativePackDeleteReferenceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativePackDeleteReferenceMutation,
  SchemaTypes.NativePackDeleteReferenceMutationVariables
>;
export const RequestMemoSignatureDocument = gql`
    mutation RequestMemoSignature($subject: UUID!) {
  requestSignature(subject: $subject) {
    attestation {
      id
      status
    }
    preview {
      id
      url
    }
    redirectUrl
    expiresAt
  }
}
    `;
export type RequestMemoSignatureMutationFn = Apollo.MutationFunction<
  SchemaTypes.RequestMemoSignatureMutation,
  SchemaTypes.RequestMemoSignatureMutationVariables
>;

/**
 * __useRequestMemoSignatureMutation__
 *
 * To run a mutation, you first call `useRequestMemoSignatureMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestMemoSignatureMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestMemoSignatureMutation, { data, loading, error }] = useRequestMemoSignatureMutation({
 *   variables: {
 *      subject: // value for 'subject'
 *   },
 * });
 */
export function useRequestMemoSignatureMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RequestMemoSignatureMutation,
    SchemaTypes.RequestMemoSignatureMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RequestMemoSignatureMutation,
    SchemaTypes.RequestMemoSignatureMutationVariables
  >(RequestMemoSignatureDocument, options);
}
export type RequestMemoSignatureMutationHookResult = ReturnType<typeof useRequestMemoSignatureMutation>;
export type RequestMemoSignatureMutationResult = Apollo.MutationResult<SchemaTypes.RequestMemoSignatureMutation>;
export type RequestMemoSignatureMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RequestMemoSignatureMutation,
  SchemaTypes.RequestMemoSignatureMutationVariables
>;
export const CompleteMemoSignatureDocument = gql`
    mutation CompleteMemoSignature($attestation: UUID!) {
  completeSignature(attestation: $attestation) {
    ...MemoSignedCopy
  }
}
    ${MemoSignedCopyFragmentDoc}`;
export type CompleteMemoSignatureMutationFn = Apollo.MutationFunction<
  SchemaTypes.CompleteMemoSignatureMutation,
  SchemaTypes.CompleteMemoSignatureMutationVariables
>;

/**
 * __useCompleteMemoSignatureMutation__
 *
 * To run a mutation, you first call `useCompleteMemoSignatureMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCompleteMemoSignatureMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [completeMemoSignatureMutation, { data, loading, error }] = useCompleteMemoSignatureMutation({
 *   variables: {
 *      attestation: // value for 'attestation'
 *   },
 * });
 */
export function useCompleteMemoSignatureMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CompleteMemoSignatureMutation,
    SchemaTypes.CompleteMemoSignatureMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CompleteMemoSignatureMutation,
    SchemaTypes.CompleteMemoSignatureMutationVariables
  >(CompleteMemoSignatureDocument, options);
}
export type CompleteMemoSignatureMutationHookResult = ReturnType<typeof useCompleteMemoSignatureMutation>;
export type CompleteMemoSignatureMutationResult = Apollo.MutationResult<SchemaTypes.CompleteMemoSignatureMutation>;
export type CompleteMemoSignatureMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CompleteMemoSignatureMutation,
  SchemaTypes.CompleteMemoSignatureMutationVariables
>;
export const MemoSignedCopiesDocument = gql`
    query MemoSignedCopies($document: UUID!) {
  node(id: $document) {
    ... on Document {
      id
      attestations {
        ...MemoSignedCopy
      }
    }
  }
}
    ${MemoSignedCopyFragmentDoc}`;

/**
 * __useMemoSignedCopiesQuery__
 *
 * To run a query within a React component, call `useMemoSignedCopiesQuery` and pass it any options that fit your needs.
 * When your component renders, `useMemoSignedCopiesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMemoSignedCopiesQuery({
 *   variables: {
 *      document: // value for 'document'
 *   },
 * });
 */
export function useMemoSignedCopiesQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables> &
    ({ variables: SchemaTypes.MemoSignedCopiesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables>(
    MemoSignedCopiesDocument,
    options
  );
}
export function useMemoSignedCopiesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.MemoSignedCopiesQuery,
    SchemaTypes.MemoSignedCopiesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables>(
    MemoSignedCopiesDocument,
    options
  );
}
// @ts-expect-error
export function useMemoSignedCopiesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.MemoSignedCopiesQuery,
    SchemaTypes.MemoSignedCopiesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables>;
export function useMemoSignedCopiesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.MemoSignedCopiesQuery | undefined,
  SchemaTypes.MemoSignedCopiesQueryVariables
>;
export function useMemoSignedCopiesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.MemoSignedCopiesQuery, SchemaTypes.MemoSignedCopiesQueryVariables>(
    MemoSignedCopiesDocument,
    options
  );
}
export type MemoSignedCopiesQueryHookResult = ReturnType<typeof useMemoSignedCopiesQuery>;
export type MemoSignedCopiesLazyQueryHookResult = ReturnType<typeof useMemoSignedCopiesLazyQuery>;
export type MemoSignedCopiesSuspenseQueryHookResult = ReturnType<typeof useMemoSignedCopiesSuspenseQuery>;
export type MemoSignedCopiesQueryResult = Apollo.QueryResult<
  SchemaTypes.MemoSignedCopiesQuery,
  SchemaTypes.MemoSignedCopiesQueryVariables
>;
export function refetchMemoSignedCopiesQuery(variables: SchemaTypes.MemoSignedCopiesQueryVariables) {
  return { query: MemoSignedCopiesDocument, variables: variables };
}
export const VerifyMemoSignatureDocument = gql`
    mutation VerifyMemoSignature($id: UUID!) {
  verifyAttestation(id: $id) {
    id
    verification
    verifiedAt
  }
}
    `;
export type VerifyMemoSignatureMutationFn = Apollo.MutationFunction<
  SchemaTypes.VerifyMemoSignatureMutation,
  SchemaTypes.VerifyMemoSignatureMutationVariables
>;

/**
 * __useVerifyMemoSignatureMutation__
 *
 * To run a mutation, you first call `useVerifyMemoSignatureMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useVerifyMemoSignatureMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [verifyMemoSignatureMutation, { data, loading, error }] = useVerifyMemoSignatureMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useVerifyMemoSignatureMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.VerifyMemoSignatureMutation,
    SchemaTypes.VerifyMemoSignatureMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.VerifyMemoSignatureMutation, SchemaTypes.VerifyMemoSignatureMutationVariables>(
    VerifyMemoSignatureDocument,
    options
  );
}
export type VerifyMemoSignatureMutationHookResult = ReturnType<typeof useVerifyMemoSignatureMutation>;
export type VerifyMemoSignatureMutationResult = Apollo.MutationResult<SchemaTypes.VerifyMemoSignatureMutation>;
export type VerifyMemoSignatureMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.VerifyMemoSignatureMutation,
  SchemaTypes.VerifyMemoSignatureMutationVariables
>;
export const DocumentSigningDocument = gql`
    query DocumentSigning($id: UUID!) {
  node(id: $id) {
    ... on Document {
      id
      can {
        sign
      }
      attestations {
        id
        status
      }
    }
  }
}
    `;

/**
 * __useDocumentSigningQuery__
 *
 * To run a query within a React component, call `useDocumentSigningQuery` and pass it any options that fit your needs.
 * When your component renders, `useDocumentSigningQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDocumentSigningQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDocumentSigningQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables> &
    ({ variables: SchemaTypes.DocumentSigningQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>(
    DocumentSigningDocument,
    options
  );
}
export function useDocumentSigningLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>(
    DocumentSigningDocument,
    options
  );
}
// @ts-expect-error
export function useDocumentSigningSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.DocumentSigningQuery,
    SchemaTypes.DocumentSigningQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>;
export function useDocumentSigningSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.DocumentSigningQuery | undefined,
  SchemaTypes.DocumentSigningQueryVariables
>;
export function useDocumentSigningSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.DocumentSigningQuery, SchemaTypes.DocumentSigningQueryVariables>(
    DocumentSigningDocument,
    options
  );
}
export type DocumentSigningQueryHookResult = ReturnType<typeof useDocumentSigningQuery>;
export type DocumentSigningLazyQueryHookResult = ReturnType<typeof useDocumentSigningLazyQuery>;
export type DocumentSigningSuspenseQueryHookResult = ReturnType<typeof useDocumentSigningSuspenseQuery>;
export type DocumentSigningQueryResult = Apollo.QueryResult<
  SchemaTypes.DocumentSigningQuery,
  SchemaTypes.DocumentSigningQueryVariables
>;
export function refetchDocumentSigningQuery(variables: SchemaTypes.DocumentSigningQueryVariables) {
  return { query: DocumentSigningDocument, variables: variables };
}
export const PostContributionSettingsDocument = gql`
    query PostContributionSettings($id: UUID!) {
  post(id: $id) {
    id
    contentKind
    about {
      displayName
      description
    }
    tags
    links {
      id
      title
      description
      uri
      file {
        id
        url
      }
      sortOrder
    }
    can {
      delete
      move
    }
  }
}
    `;

/**
 * __usePostContributionSettingsQuery__
 *
 * To run a query within a React component, call `usePostContributionSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `usePostContributionSettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = usePostContributionSettingsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePostContributionSettingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.PostContributionSettingsQuery,
    SchemaTypes.PostContributionSettingsQueryVariables
  > &
    ({ variables: SchemaTypes.PostContributionSettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.PostContributionSettingsQuery, SchemaTypes.PostContributionSettingsQueryVariables>(
    PostContributionSettingsDocument,
    options
  );
}
export function usePostContributionSettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.PostContributionSettingsQuery,
    SchemaTypes.PostContributionSettingsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.PostContributionSettingsQuery,
    SchemaTypes.PostContributionSettingsQueryVariables
  >(PostContributionSettingsDocument, options);
}
// @ts-expect-error
export function usePostContributionSettingsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.PostContributionSettingsQuery,
    SchemaTypes.PostContributionSettingsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PostContributionSettingsQuery,
  SchemaTypes.PostContributionSettingsQueryVariables
>;
export function usePostContributionSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PostContributionSettingsQuery,
        SchemaTypes.PostContributionSettingsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.PostContributionSettingsQuery | undefined,
  SchemaTypes.PostContributionSettingsQueryVariables
>;
export function usePostContributionSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.PostContributionSettingsQuery,
        SchemaTypes.PostContributionSettingsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.PostContributionSettingsQuery,
    SchemaTypes.PostContributionSettingsQueryVariables
  >(PostContributionSettingsDocument, options);
}
export type PostContributionSettingsQueryHookResult = ReturnType<typeof usePostContributionSettingsQuery>;
export type PostContributionSettingsLazyQueryHookResult = ReturnType<typeof usePostContributionSettingsLazyQuery>;
export type PostContributionSettingsSuspenseQueryHookResult = ReturnType<
  typeof usePostContributionSettingsSuspenseQuery
>;
export type PostContributionSettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.PostContributionSettingsQuery,
  SchemaTypes.PostContributionSettingsQueryVariables
>;
export function refetchPostContributionSettingsQuery(variables: SchemaTypes.PostContributionSettingsQueryVariables) {
  return { query: PostContributionSettingsDocument, variables: variables };
}
export const PostContributionCreateDocument = gql`
    mutation PostContributionCreate($input: CreatePostInput!) {
  createPost(input: $input) {
    node {
      id
      entityType
    }
  }
}
    `;
export type PostContributionCreateMutationFn = Apollo.MutationFunction<
  SchemaTypes.PostContributionCreateMutation,
  SchemaTypes.PostContributionCreateMutationVariables
>;

/**
 * __usePostContributionCreateMutation__
 *
 * To run a mutation, you first call `usePostContributionCreateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePostContributionCreateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [postContributionCreateMutation, { data, loading, error }] = usePostContributionCreateMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function usePostContributionCreateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PostContributionCreateMutation,
    SchemaTypes.PostContributionCreateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.PostContributionCreateMutation,
    SchemaTypes.PostContributionCreateMutationVariables
  >(PostContributionCreateDocument, options);
}
export type PostContributionCreateMutationHookResult = ReturnType<typeof usePostContributionCreateMutation>;
export type PostContributionCreateMutationResult = Apollo.MutationResult<SchemaTypes.PostContributionCreateMutation>;
export type PostContributionCreateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PostContributionCreateMutation,
  SchemaTypes.PostContributionCreateMutationVariables
>;
export const PostContributionUpdateDocument = gql`
    mutation PostContributionUpdate($id: UUID!, $about: UpdateAboutInput, $tags: [String!]) {
  updatePost(id: $id, about: $about, tags: $tags) {
    node {
      id
      entityType
      ... on Post {
        id
        about {
          displayName
          description
        }
        tags
        links {
          id
          title
          description
          uri
          file {
            id
            url
          }
          sortOrder
        }
      }
    }
  }
}
    `;
export type PostContributionUpdateMutationFn = Apollo.MutationFunction<
  SchemaTypes.PostContributionUpdateMutation,
  SchemaTypes.PostContributionUpdateMutationVariables
>;

/**
 * __usePostContributionUpdateMutation__
 *
 * To run a mutation, you first call `usePostContributionUpdateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePostContributionUpdateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [postContributionUpdateMutation, { data, loading, error }] = usePostContributionUpdateMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      tags: // value for 'tags'
 *   },
 * });
 */
export function usePostContributionUpdateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PostContributionUpdateMutation,
    SchemaTypes.PostContributionUpdateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.PostContributionUpdateMutation,
    SchemaTypes.PostContributionUpdateMutationVariables
  >(PostContributionUpdateDocument, options);
}
export type PostContributionUpdateMutationHookResult = ReturnType<typeof usePostContributionUpdateMutation>;
export type PostContributionUpdateMutationResult = Apollo.MutationResult<SchemaTypes.PostContributionUpdateMutation>;
export type PostContributionUpdateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PostContributionUpdateMutation,
  SchemaTypes.PostContributionUpdateMutationVariables
>;
export const PostContributionMoveDocument = gql`
    mutation PostContributionMove($id: UUID!, $parent: UUID!) {
  movePost(id: $id, parent: $parent) {
    post {
      id
      parentPost {
        id
      }
    }
  }
}
    `;
export type PostContributionMoveMutationFn = Apollo.MutationFunction<
  SchemaTypes.PostContributionMoveMutation,
  SchemaTypes.PostContributionMoveMutationVariables
>;

/**
 * __usePostContributionMoveMutation__
 *
 * To run a mutation, you first call `usePostContributionMoveMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePostContributionMoveMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [postContributionMoveMutation, { data, loading, error }] = usePostContributionMoveMutation({
 *   variables: {
 *      id: // value for 'id'
 *      parent: // value for 'parent'
 *   },
 * });
 */
export function usePostContributionMoveMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PostContributionMoveMutation,
    SchemaTypes.PostContributionMoveMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.PostContributionMoveMutation,
    SchemaTypes.PostContributionMoveMutationVariables
  >(PostContributionMoveDocument, options);
}
export type PostContributionMoveMutationHookResult = ReturnType<typeof usePostContributionMoveMutation>;
export type PostContributionMoveMutationResult = Apollo.MutationResult<SchemaTypes.PostContributionMoveMutation>;
export type PostContributionMoveMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PostContributionMoveMutation,
  SchemaTypes.PostContributionMoveMutationVariables
>;
export const PostContributionUpsertLinkDocument = gql`
    mutation PostContributionUpsertLink($owner: UUID!, $uri: String!, $title: String, $description: String) {
  upsertLink(
    owner: $owner
    role: "reference"
    uri: $uri
    title: $title
    description: $description
  ) {
    id
    entityType
    ... on Post {
      id
      links {
        id
        title
        description
        uri
        file {
          id
          url
        }
        sortOrder
      }
    }
  }
}
    `;
export type PostContributionUpsertLinkMutationFn = Apollo.MutationFunction<
  SchemaTypes.PostContributionUpsertLinkMutation,
  SchemaTypes.PostContributionUpsertLinkMutationVariables
>;

/**
 * __usePostContributionUpsertLinkMutation__
 *
 * To run a mutation, you first call `usePostContributionUpsertLinkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePostContributionUpsertLinkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [postContributionUpsertLinkMutation, { data, loading, error }] = usePostContributionUpsertLinkMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      uri: // value for 'uri'
 *      title: // value for 'title'
 *      description: // value for 'description'
 *   },
 * });
 */
export function usePostContributionUpsertLinkMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PostContributionUpsertLinkMutation,
    SchemaTypes.PostContributionUpsertLinkMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.PostContributionUpsertLinkMutation,
    SchemaTypes.PostContributionUpsertLinkMutationVariables
  >(PostContributionUpsertLinkDocument, options);
}
export type PostContributionUpsertLinkMutationHookResult = ReturnType<typeof usePostContributionUpsertLinkMutation>;
export type PostContributionUpsertLinkMutationResult =
  Apollo.MutationResult<SchemaTypes.PostContributionUpsertLinkMutation>;
export type PostContributionUpsertLinkMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PostContributionUpsertLinkMutation,
  SchemaTypes.PostContributionUpsertLinkMutationVariables
>;
export const PostContributionDeleteLinkDocument = gql`
    mutation PostContributionDeleteLink($id: UUID!) {
  deleteLink(id: $id) {
    id
    entityType
    ... on Post {
      id
      links {
        id
        title
        description
        uri
        file {
          id
          url
        }
        sortOrder
      }
    }
  }
}
    `;
export type PostContributionDeleteLinkMutationFn = Apollo.MutationFunction<
  SchemaTypes.PostContributionDeleteLinkMutation,
  SchemaTypes.PostContributionDeleteLinkMutationVariables
>;

/**
 * __usePostContributionDeleteLinkMutation__
 *
 * To run a mutation, you first call `usePostContributionDeleteLinkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePostContributionDeleteLinkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [postContributionDeleteLinkMutation, { data, loading, error }] = usePostContributionDeleteLinkMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function usePostContributionDeleteLinkMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PostContributionDeleteLinkMutation,
    SchemaTypes.PostContributionDeleteLinkMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.PostContributionDeleteLinkMutation,
    SchemaTypes.PostContributionDeleteLinkMutationVariables
  >(PostContributionDeleteLinkDocument, options);
}
export type PostContributionDeleteLinkMutationHookResult = ReturnType<typeof usePostContributionDeleteLinkMutation>;
export type PostContributionDeleteLinkMutationResult =
  Apollo.MutationResult<SchemaTypes.PostContributionDeleteLinkMutation>;
export type PostContributionDeleteLinkMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PostContributionDeleteLinkMutation,
  SchemaTypes.PostContributionDeleteLinkMutationVariables
>;
export const CalloutReactDocument = gql`
    mutation CalloutReact($post: UUID!, $emoji: String) {
  react(post: $post, emoji: $emoji) {
    id
    reactions {
      total
      emojis
      myReactionEmoji
      allowed
    }
  }
}
    `;
export type CalloutReactMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutReactMutation,
  SchemaTypes.CalloutReactMutationVariables
>;

/**
 * __useCalloutReactMutation__
 *
 * To run a mutation, you first call `useCalloutReactMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutReactMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutReactMutation, { data, loading, error }] = useCalloutReactMutation({
 *   variables: {
 *      post: // value for 'post'
 *      emoji: // value for 'emoji'
 *   },
 * });
 */
export function useCalloutReactMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.CalloutReactMutation, SchemaTypes.CalloutReactMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CalloutReactMutation, SchemaTypes.CalloutReactMutationVariables>(
    CalloutReactDocument,
    options
  );
}
export type CalloutReactMutationHookResult = ReturnType<typeof useCalloutReactMutation>;
export type CalloutReactMutationResult = Apollo.MutationResult<SchemaTypes.CalloutReactMutation>;
export type CalloutReactMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutReactMutation,
  SchemaTypes.CalloutReactMutationVariables
>;
export const CalloutReactorsDocument = gql`
    query CalloutReactors($post: UUID!) {
  post(id: $post) {
    id
    reactions {
      reactors {
        emoji
        at
        actor {
          ...ActorIdentity
        }
      }
    }
  }
}
    ${ActorIdentityFragmentDoc}`;

/**
 * __useCalloutReactorsQuery__
 *
 * To run a query within a React component, call `useCalloutReactorsQuery` and pass it any options that fit your needs.
 * When your component renders, `useCalloutReactorsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCalloutReactorsQuery({
 *   variables: {
 *      post: // value for 'post'
 *   },
 * });
 */
export function useCalloutReactorsQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables> &
    ({ variables: SchemaTypes.CalloutReactorsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>(
    CalloutReactorsDocument,
    options
  );
}
export function useCalloutReactorsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>(
    CalloutReactorsDocument,
    options
  );
}
// @ts-expect-error
export function useCalloutReactorsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CalloutReactorsQuery,
    SchemaTypes.CalloutReactorsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>;
export function useCalloutReactorsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CalloutReactorsQuery | undefined,
  SchemaTypes.CalloutReactorsQueryVariables
>;
export function useCalloutReactorsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CalloutReactorsQuery, SchemaTypes.CalloutReactorsQueryVariables>(
    CalloutReactorsDocument,
    options
  );
}
export type CalloutReactorsQueryHookResult = ReturnType<typeof useCalloutReactorsQuery>;
export type CalloutReactorsLazyQueryHookResult = ReturnType<typeof useCalloutReactorsLazyQuery>;
export type CalloutReactorsSuspenseQueryHookResult = ReturnType<typeof useCalloutReactorsSuspenseQuery>;
export type CalloutReactorsQueryResult = Apollo.QueryResult<
  SchemaTypes.CalloutReactorsQuery,
  SchemaTypes.CalloutReactorsQueryVariables
>;
export function refetchCalloutReactorsQuery(variables: SchemaTypes.CalloutReactorsQueryVariables) {
  return { query: CalloutReactorsDocument, variables: variables };
}
export const CalloutSetReferencesDocument = gql`
    mutation CalloutSetReferences($owner: UUID!, $role: String!, $targets: [UUID!]!) {
  setReferences(owner: $owner, role: $role, targets: $targets) {
    id
  }
}
    `;
export type CalloutSetReferencesMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutSetReferencesMutation,
  SchemaTypes.CalloutSetReferencesMutationVariables
>;

/**
 * __useCalloutSetReferencesMutation__
 *
 * To run a mutation, you first call `useCalloutSetReferencesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutSetReferencesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutSetReferencesMutation, { data, loading, error }] = useCalloutSetReferencesMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      role: // value for 'role'
 *      targets: // value for 'targets'
 *   },
 * });
 */
export function useCalloutSetReferencesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutSetReferencesMutation,
    SchemaTypes.CalloutSetReferencesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalloutSetReferencesMutation,
    SchemaTypes.CalloutSetReferencesMutationVariables
  >(CalloutSetReferencesDocument, options);
}
export type CalloutSetReferencesMutationHookResult = ReturnType<typeof useCalloutSetReferencesMutation>;
export type CalloutSetReferencesMutationResult = Apollo.MutationResult<SchemaTypes.CalloutSetReferencesMutation>;
export type CalloutSetReferencesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutSetReferencesMutation,
  SchemaTypes.CalloutSetReferencesMutationVariables
>;
export const CalloutDeletePostDocument = gql`
    mutation CalloutDeletePost($id: UUID!) {
  deletePost(id: $id) {
    deletedId
  }
}
    `;
export type CalloutDeletePostMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutDeletePostMutation,
  SchemaTypes.CalloutDeletePostMutationVariables
>;

/**
 * __useCalloutDeletePostMutation__
 *
 * To run a mutation, you first call `useCalloutDeletePostMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutDeletePostMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutDeletePostMutation, { data, loading, error }] = useCalloutDeletePostMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useCalloutDeletePostMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutDeletePostMutation,
    SchemaTypes.CalloutDeletePostMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.CalloutDeletePostMutation, SchemaTypes.CalloutDeletePostMutationVariables>(
    CalloutDeletePostDocument,
    options
  );
}
export type CalloutDeletePostMutationHookResult = ReturnType<typeof useCalloutDeletePostMutation>;
export type CalloutDeletePostMutationResult = Apollo.MutationResult<SchemaTypes.CalloutDeletePostMutation>;
export type CalloutDeletePostMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutDeletePostMutation,
  SchemaTypes.CalloutDeletePostMutationVariables
>;
export const CalloutSetPostStatusDocument = gql`
    mutation CalloutSetPostStatus($id: UUID!, $event: String!, $notify: Boolean) {
  setPostStatus(id: $id, event: $event, notify: $notify) {
    id
    postStatus: status
  }
}
    `;
export type CalloutSetPostStatusMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutSetPostStatusMutation,
  SchemaTypes.CalloutSetPostStatusMutationVariables
>;

/**
 * __useCalloutSetPostStatusMutation__
 *
 * To run a mutation, you first call `useCalloutSetPostStatusMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutSetPostStatusMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutSetPostStatusMutation, { data, loading, error }] = useCalloutSetPostStatusMutation({
 *   variables: {
 *      id: // value for 'id'
 *      event: // value for 'event'
 *      notify: // value for 'notify'
 *   },
 * });
 */
export function useCalloutSetPostStatusMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutSetPostStatusMutation,
    SchemaTypes.CalloutSetPostStatusMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalloutSetPostStatusMutation,
    SchemaTypes.CalloutSetPostStatusMutationVariables
  >(CalloutSetPostStatusDocument, options);
}
export type CalloutSetPostStatusMutationHookResult = ReturnType<typeof useCalloutSetPostStatusMutation>;
export type CalloutSetPostStatusMutationResult = Apollo.MutationResult<SchemaTypes.CalloutSetPostStatusMutation>;
export type CalloutSetPostStatusMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutSetPostStatusMutation,
  SchemaTypes.CalloutSetPostStatusMutationVariables
>;
export const CalloutSetPollStatusDocument = gql`
    mutation CalloutSetPollStatus($post: UUID!, $event: String!) {
  setPollStatus(post: $post, event: $event) {
    id
  }
}
    `;
export type CalloutSetPollStatusMutationFn = Apollo.MutationFunction<
  SchemaTypes.CalloutSetPollStatusMutation,
  SchemaTypes.CalloutSetPollStatusMutationVariables
>;

/**
 * __useCalloutSetPollStatusMutation__
 *
 * To run a mutation, you first call `useCalloutSetPollStatusMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCalloutSetPollStatusMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [calloutSetPollStatusMutation, { data, loading, error }] = useCalloutSetPollStatusMutation({
 *   variables: {
 *      post: // value for 'post'
 *      event: // value for 'event'
 *   },
 * });
 */
export function useCalloutSetPollStatusMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.CalloutSetPollStatusMutation,
    SchemaTypes.CalloutSetPollStatusMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.CalloutSetPollStatusMutation,
    SchemaTypes.CalloutSetPollStatusMutationVariables
  >(CalloutSetPollStatusDocument, options);
}
export type CalloutSetPollStatusMutationHookResult = ReturnType<typeof useCalloutSetPollStatusMutation>;
export type CalloutSetPollStatusMutationResult = Apollo.MutationResult<SchemaTypes.CalloutSetPollStatusMutation>;
export type CalloutSetPollStatusMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.CalloutSetPollStatusMutation,
  SchemaTypes.CalloutSetPollStatusMutationVariables
>;
export const RequestOfficeReplacementDocument = gql`
    mutation RequestOfficeReplacement($owner: UUID!, $mime: String!, $size: Long!, $displayName: String) {
  requestUpload(
    owner: $owner
    mime: $mime
    size: $size
    action: "REPLACE_CONTENT"
    displayName: $displayName
  ) {
    token
    url
  }
}
    `;
export type RequestOfficeReplacementMutationFn = Apollo.MutationFunction<
  SchemaTypes.RequestOfficeReplacementMutation,
  SchemaTypes.RequestOfficeReplacementMutationVariables
>;

/**
 * __useRequestOfficeReplacementMutation__
 *
 * To run a mutation, you first call `useRequestOfficeReplacementMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestOfficeReplacementMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestOfficeReplacementMutation, { data, loading, error }] = useRequestOfficeReplacementMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      mime: // value for 'mime'
 *      size: // value for 'size'
 *      displayName: // value for 'displayName'
 *   },
 * });
 */
export function useRequestOfficeReplacementMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.RequestOfficeReplacementMutation,
    SchemaTypes.RequestOfficeReplacementMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.RequestOfficeReplacementMutation,
    SchemaTypes.RequestOfficeReplacementMutationVariables
  >(RequestOfficeReplacementDocument, options);
}
export type RequestOfficeReplacementMutationHookResult = ReturnType<typeof useRequestOfficeReplacementMutation>;
export type RequestOfficeReplacementMutationResult =
  Apollo.MutationResult<SchemaTypes.RequestOfficeReplacementMutation>;
export type RequestOfficeReplacementMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.RequestOfficeReplacementMutation,
  SchemaTypes.RequestOfficeReplacementMutationVariables
>;
export const ExplorerRootSpacesDocument = gql`
    query ExplorerRootSpaces($first: Int!, $after: String) {
  spaces(
    filter: {kind: SPACE, depths: [0], status: [ACTIVE]}
    first: $first
    after: $after
  ) {
    edges {
      node {
        ...NativeSpaceCard
        depth
        parent {
          id
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${NativeSpaceCardFragmentDoc}`;

/**
 * __useExplorerRootSpacesQuery__
 *
 * To run a query within a React component, call `useExplorerRootSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useExplorerRootSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useExplorerRootSpacesQuery({
 *   variables: {
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useExplorerRootSpacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.ExplorerRootSpacesQuery,
    SchemaTypes.ExplorerRootSpacesQueryVariables
  > &
    ({ variables: SchemaTypes.ExplorerRootSpacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ExplorerRootSpacesQuery, SchemaTypes.ExplorerRootSpacesQueryVariables>(
    ExplorerRootSpacesDocument,
    options
  );
}
export function useExplorerRootSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ExplorerRootSpacesQuery,
    SchemaTypes.ExplorerRootSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ExplorerRootSpacesQuery, SchemaTypes.ExplorerRootSpacesQueryVariables>(
    ExplorerRootSpacesDocument,
    options
  );
}
// @ts-expect-error
export function useExplorerRootSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ExplorerRootSpacesQuery,
    SchemaTypes.ExplorerRootSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.ExplorerRootSpacesQuery, SchemaTypes.ExplorerRootSpacesQueryVariables>;
export function useExplorerRootSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ExplorerRootSpacesQuery, SchemaTypes.ExplorerRootSpacesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ExplorerRootSpacesQuery | undefined,
  SchemaTypes.ExplorerRootSpacesQueryVariables
>;
export function useExplorerRootSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ExplorerRootSpacesQuery, SchemaTypes.ExplorerRootSpacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ExplorerRootSpacesQuery, SchemaTypes.ExplorerRootSpacesQueryVariables>(
    ExplorerRootSpacesDocument,
    options
  );
}
export type ExplorerRootSpacesQueryHookResult = ReturnType<typeof useExplorerRootSpacesQuery>;
export type ExplorerRootSpacesLazyQueryHookResult = ReturnType<typeof useExplorerRootSpacesLazyQuery>;
export type ExplorerRootSpacesSuspenseQueryHookResult = ReturnType<typeof useExplorerRootSpacesSuspenseQuery>;
export type ExplorerRootSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.ExplorerRootSpacesQuery,
  SchemaTypes.ExplorerRootSpacesQueryVariables
>;
export function refetchExplorerRootSpacesQuery(variables: SchemaTypes.ExplorerRootSpacesQueryVariables) {
  return { query: ExplorerRootSpacesDocument, variables: variables };
}
export const ExplorerSpaceTreeDocument = gql`
    query ExplorerSpaceTree($platform: UUID!, $after: String) {
  subtree(
    root: $platform
    maxDepth: 2
    types: ["space"]
    stopAt: ["template"]
    first: 10
    after: $after
  ) {
    edges {
      node {
        id
        ... on Space {
          ...NativeSpaceCard
          depth
          parent {
            id
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${NativeSpaceCardFragmentDoc}`;

/**
 * __useExplorerSpaceTreeQuery__
 *
 * To run a query within a React component, call `useExplorerSpaceTreeQuery` and pass it any options that fit your needs.
 * When your component renders, `useExplorerSpaceTreeQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useExplorerSpaceTreeQuery({
 *   variables: {
 *      platform: // value for 'platform'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useExplorerSpaceTreeQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.ExplorerSpaceTreeQuery,
    SchemaTypes.ExplorerSpaceTreeQueryVariables
  > &
    ({ variables: SchemaTypes.ExplorerSpaceTreeQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ExplorerSpaceTreeQuery, SchemaTypes.ExplorerSpaceTreeQueryVariables>(
    ExplorerSpaceTreeDocument,
    options
  );
}
export function useExplorerSpaceTreeLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ExplorerSpaceTreeQuery,
    SchemaTypes.ExplorerSpaceTreeQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ExplorerSpaceTreeQuery, SchemaTypes.ExplorerSpaceTreeQueryVariables>(
    ExplorerSpaceTreeDocument,
    options
  );
}
// @ts-expect-error
export function useExplorerSpaceTreeSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ExplorerSpaceTreeQuery,
    SchemaTypes.ExplorerSpaceTreeQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.ExplorerSpaceTreeQuery, SchemaTypes.ExplorerSpaceTreeQueryVariables>;
export function useExplorerSpaceTreeSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ExplorerSpaceTreeQuery, SchemaTypes.ExplorerSpaceTreeQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ExplorerSpaceTreeQuery | undefined,
  SchemaTypes.ExplorerSpaceTreeQueryVariables
>;
export function useExplorerSpaceTreeSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ExplorerSpaceTreeQuery, SchemaTypes.ExplorerSpaceTreeQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ExplorerSpaceTreeQuery, SchemaTypes.ExplorerSpaceTreeQueryVariables>(
    ExplorerSpaceTreeDocument,
    options
  );
}
export type ExplorerSpaceTreeQueryHookResult = ReturnType<typeof useExplorerSpaceTreeQuery>;
export type ExplorerSpaceTreeLazyQueryHookResult = ReturnType<typeof useExplorerSpaceTreeLazyQuery>;
export type ExplorerSpaceTreeSuspenseQueryHookResult = ReturnType<typeof useExplorerSpaceTreeSuspenseQuery>;
export type ExplorerSpaceTreeQueryResult = Apollo.QueryResult<
  SchemaTypes.ExplorerSpaceTreeQuery,
  SchemaTypes.ExplorerSpaceTreeQueryVariables
>;
export function refetchExplorerSpaceTreeQuery(variables: SchemaTypes.ExplorerSpaceTreeQueryVariables) {
  return { query: ExplorerSpaceTreeDocument, variables: variables };
}
export const ExplorerMemberSpacesDocument = gql`
    query ExplorerMemberSpaces($after: String) {
  spaces(
    filter: {membership: true, includeChildren: true}
    first: 10
    after: $after
  ) {
    edges {
      node {
        ...NativeSpaceCard
        depth
        parent {
          id
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${NativeSpaceCardFragmentDoc}`;

/**
 * __useExplorerMemberSpacesQuery__
 *
 * To run a query within a React component, call `useExplorerMemberSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useExplorerMemberSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useExplorerMemberSpacesQuery({
 *   variables: {
 *      after: // value for 'after'
 *   },
 * });
 */
export function useExplorerMemberSpacesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.ExplorerMemberSpacesQuery,
    SchemaTypes.ExplorerMemberSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ExplorerMemberSpacesQuery, SchemaTypes.ExplorerMemberSpacesQueryVariables>(
    ExplorerMemberSpacesDocument,
    options
  );
}
export function useExplorerMemberSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ExplorerMemberSpacesQuery,
    SchemaTypes.ExplorerMemberSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ExplorerMemberSpacesQuery, SchemaTypes.ExplorerMemberSpacesQueryVariables>(
    ExplorerMemberSpacesDocument,
    options
  );
}
// @ts-expect-error
export function useExplorerMemberSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ExplorerMemberSpacesQuery,
    SchemaTypes.ExplorerMemberSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.ExplorerMemberSpacesQuery, SchemaTypes.ExplorerMemberSpacesQueryVariables>;
export function useExplorerMemberSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ExplorerMemberSpacesQuery,
        SchemaTypes.ExplorerMemberSpacesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ExplorerMemberSpacesQuery | undefined,
  SchemaTypes.ExplorerMemberSpacesQueryVariables
>;
export function useExplorerMemberSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ExplorerMemberSpacesQuery,
        SchemaTypes.ExplorerMemberSpacesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ExplorerMemberSpacesQuery, SchemaTypes.ExplorerMemberSpacesQueryVariables>(
    ExplorerMemberSpacesDocument,
    options
  );
}
export type ExplorerMemberSpacesQueryHookResult = ReturnType<typeof useExplorerMemberSpacesQuery>;
export type ExplorerMemberSpacesLazyQueryHookResult = ReturnType<typeof useExplorerMemberSpacesLazyQuery>;
export type ExplorerMemberSpacesSuspenseQueryHookResult = ReturnType<typeof useExplorerMemberSpacesSuspenseQuery>;
export type ExplorerMemberSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.ExplorerMemberSpacesQuery,
  SchemaTypes.ExplorerMemberSpacesQueryVariables
>;
export function refetchExplorerMemberSpacesQuery(variables?: SchemaTypes.ExplorerMemberSpacesQueryVariables) {
  return { query: ExplorerMemberSpacesDocument, variables: variables };
}
export const NativeSpaceExplorerSearchDocument = gql`
    query NativeSpaceExplorerSearch($input: SearchInput!) {
  search(input: $input) {
    category
    total
    cursor
    hits {
      matched
      node {
        id
        ... on Space {
          ...NativeSpaceCard
          depth
          membership {
            status
          }
        }
      }
    }
  }
}
    ${NativeSpaceCardFragmentDoc}`;

/**
 * __useNativeSpaceExplorerSearchQuery__
 *
 * To run a query within a React component, call `useNativeSpaceExplorerSearchQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeSpaceExplorerSearchQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeSpaceExplorerSearchQuery({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useNativeSpaceExplorerSearchQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeSpaceExplorerSearchQuery,
    SchemaTypes.NativeSpaceExplorerSearchQueryVariables
  > &
    ({ variables: SchemaTypes.NativeSpaceExplorerSearchQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeSpaceExplorerSearchQuery,
    SchemaTypes.NativeSpaceExplorerSearchQueryVariables
  >(NativeSpaceExplorerSearchDocument, options);
}
export function useNativeSpaceExplorerSearchLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeSpaceExplorerSearchQuery,
    SchemaTypes.NativeSpaceExplorerSearchQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeSpaceExplorerSearchQuery,
    SchemaTypes.NativeSpaceExplorerSearchQueryVariables
  >(NativeSpaceExplorerSearchDocument, options);
}
// @ts-expect-error
export function useNativeSpaceExplorerSearchSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeSpaceExplorerSearchQuery,
    SchemaTypes.NativeSpaceExplorerSearchQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSpaceExplorerSearchQuery,
  SchemaTypes.NativeSpaceExplorerSearchQueryVariables
>;
export function useNativeSpaceExplorerSearchSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeSpaceExplorerSearchQuery,
        SchemaTypes.NativeSpaceExplorerSearchQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSpaceExplorerSearchQuery | undefined,
  SchemaTypes.NativeSpaceExplorerSearchQueryVariables
>;
export function useNativeSpaceExplorerSearchSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeSpaceExplorerSearchQuery,
        SchemaTypes.NativeSpaceExplorerSearchQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeSpaceExplorerSearchQuery,
    SchemaTypes.NativeSpaceExplorerSearchQueryVariables
  >(NativeSpaceExplorerSearchDocument, options);
}
export type NativeSpaceExplorerSearchQueryHookResult = ReturnType<typeof useNativeSpaceExplorerSearchQuery>;
export type NativeSpaceExplorerSearchLazyQueryHookResult = ReturnType<typeof useNativeSpaceExplorerSearchLazyQuery>;
export type NativeSpaceExplorerSearchSuspenseQueryHookResult = ReturnType<
  typeof useNativeSpaceExplorerSearchSuspenseQuery
>;
export type NativeSpaceExplorerSearchQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeSpaceExplorerSearchQuery,
  SchemaTypes.NativeSpaceExplorerSearchQueryVariables
>;
export function refetchNativeSpaceExplorerSearchQuery(variables: SchemaTypes.NativeSpaceExplorerSearchQueryVariables) {
  return { query: NativeSpaceExplorerSearchDocument, variables: variables };
}
export const ManagedTemplatesDocument = gql`
    query ManagedTemplates($scope: UUID!) {
  templates(scope: $scope) {
    ...InnovationLibraryTemplateCard
    can {
      update
    }
    body {
      ... on Post {
        tags
      }
    }
    ready
  }
}
    ${InnovationLibraryTemplateCardFragmentDoc}
${CreateSpacePickerCardFragmentDoc}`;

/**
 * __useManagedTemplatesQuery__
 *
 * To run a query within a React component, call `useManagedTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useManagedTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useManagedTemplatesQuery({
 *   variables: {
 *      scope: // value for 'scope'
 *   },
 * });
 */
export function useManagedTemplatesQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables> &
    ({ variables: SchemaTypes.ManagedTemplatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables>(
    ManagedTemplatesDocument,
    options
  );
}
export function useManagedTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ManagedTemplatesQuery,
    SchemaTypes.ManagedTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables>(
    ManagedTemplatesDocument,
    options
  );
}
// @ts-expect-error
export function useManagedTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ManagedTemplatesQuery,
    SchemaTypes.ManagedTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables>;
export function useManagedTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ManagedTemplatesQuery | undefined,
  SchemaTypes.ManagedTemplatesQueryVariables
>;
export function useManagedTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ManagedTemplatesQuery, SchemaTypes.ManagedTemplatesQueryVariables>(
    ManagedTemplatesDocument,
    options
  );
}
export type ManagedTemplatesQueryHookResult = ReturnType<typeof useManagedTemplatesQuery>;
export type ManagedTemplatesLazyQueryHookResult = ReturnType<typeof useManagedTemplatesLazyQuery>;
export type ManagedTemplatesSuspenseQueryHookResult = ReturnType<typeof useManagedTemplatesSuspenseQuery>;
export type ManagedTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.ManagedTemplatesQuery,
  SchemaTypes.ManagedTemplatesQueryVariables
>;
export function refetchManagedTemplatesQuery(variables: SchemaTypes.ManagedTemplatesQueryVariables) {
  return { query: ManagedTemplatesDocument, variables: variables };
}
export const NativeCreateManagedTemplateDocument = gql`
    mutation NativeCreateManagedTemplate($scope: UUID!, $kind: TemplateKind!, $init: TemplateInitInput!, $about: UpdateAboutInput!) {
  createTemplate(scope: $scope, kind: $kind, init: $init, about: $about) {
    node {
      id
    }
  }
}
    `;
export type NativeCreateManagedTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeCreateManagedTemplateMutation,
  SchemaTypes.NativeCreateManagedTemplateMutationVariables
>;

/**
 * __useNativeCreateManagedTemplateMutation__
 *
 * To run a mutation, you first call `useNativeCreateManagedTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeCreateManagedTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeCreateManagedTemplateMutation, { data, loading, error }] = useNativeCreateManagedTemplateMutation({
 *   variables: {
 *      scope: // value for 'scope'
 *      kind: // value for 'kind'
 *      init: // value for 'init'
 *      about: // value for 'about'
 *   },
 * });
 */
export function useNativeCreateManagedTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeCreateManagedTemplateMutation,
    SchemaTypes.NativeCreateManagedTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeCreateManagedTemplateMutation,
    SchemaTypes.NativeCreateManagedTemplateMutationVariables
  >(NativeCreateManagedTemplateDocument, options);
}
export type NativeCreateManagedTemplateMutationHookResult = ReturnType<typeof useNativeCreateManagedTemplateMutation>;
export type NativeCreateManagedTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeCreateManagedTemplateMutation>;
export type NativeCreateManagedTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeCreateManagedTemplateMutation,
  SchemaTypes.NativeCreateManagedTemplateMutationVariables
>;
export const NativeUpdateManagedTemplateDocument = gql`
    mutation NativeUpdateManagedTemplate($id: UUID!, $source: UUID, $recursive: Boolean, $about: UpdateAboutInput, $tags: [String!], $init: TemplateInitInput) {
  updateTemplate(
    id: $id
    source: $source
    recursive: $recursive
    about: $about
    tags: $tags
    init: $init
  ) {
    node {
      id
    }
    omissions {
      path
      code
    }
  }
}
    `;
export type NativeUpdateManagedTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeUpdateManagedTemplateMutation,
  SchemaTypes.NativeUpdateManagedTemplateMutationVariables
>;

/**
 * __useNativeUpdateManagedTemplateMutation__
 *
 * To run a mutation, you first call `useNativeUpdateManagedTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeUpdateManagedTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeUpdateManagedTemplateMutation, { data, loading, error }] = useNativeUpdateManagedTemplateMutation({
 *   variables: {
 *      id: // value for 'id'
 *      source: // value for 'source'
 *      recursive: // value for 'recursive'
 *      about: // value for 'about'
 *      tags: // value for 'tags'
 *      init: // value for 'init'
 *   },
 * });
 */
export function useNativeUpdateManagedTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeUpdateManagedTemplateMutation,
    SchemaTypes.NativeUpdateManagedTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeUpdateManagedTemplateMutation,
    SchemaTypes.NativeUpdateManagedTemplateMutationVariables
  >(NativeUpdateManagedTemplateDocument, options);
}
export type NativeUpdateManagedTemplateMutationHookResult = ReturnType<typeof useNativeUpdateManagedTemplateMutation>;
export type NativeUpdateManagedTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeUpdateManagedTemplateMutation>;
export type NativeUpdateManagedTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeUpdateManagedTemplateMutation,
  SchemaTypes.NativeUpdateManagedTemplateMutationVariables
>;
export const NativeDeleteManagedTemplateDocument = gql`
    mutation NativeDeleteManagedTemplate($id: UUID!) {
  deleteTemplate(id: $id) {
    deletedId
  }
}
    `;
export type NativeDeleteManagedTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeDeleteManagedTemplateMutation,
  SchemaTypes.NativeDeleteManagedTemplateMutationVariables
>;

/**
 * __useNativeDeleteManagedTemplateMutation__
 *
 * To run a mutation, you first call `useNativeDeleteManagedTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeDeleteManagedTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeDeleteManagedTemplateMutation, { data, loading, error }] = useNativeDeleteManagedTemplateMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeDeleteManagedTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeDeleteManagedTemplateMutation,
    SchemaTypes.NativeDeleteManagedTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeDeleteManagedTemplateMutation,
    SchemaTypes.NativeDeleteManagedTemplateMutationVariables
  >(NativeDeleteManagedTemplateDocument, options);
}
export type NativeDeleteManagedTemplateMutationHookResult = ReturnType<typeof useNativeDeleteManagedTemplateMutation>;
export type NativeDeleteManagedTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.NativeDeleteManagedTemplateMutation>;
export type NativeDeleteManagedTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeDeleteManagedTemplateMutation,
  SchemaTypes.NativeDeleteManagedTemplateMutationVariables
>;
export const SettingsPostTemplatesDocument = gql`
    query SettingsPostTemplates($space: UUID!, $kind: TemplateKind!) {
  templates(scope: $space, kind: $kind) {
    ...SettingsPostTemplateCard
  }
}
    ${SettingsPostTemplateCardFragmentDoc}`;

/**
 * __useSettingsPostTemplatesQuery__
 *
 * To run a query within a React component, call `useSettingsPostTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSettingsPostTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSettingsPostTemplatesQuery({
 *   variables: {
 *      space: // value for 'space'
 *      kind: // value for 'kind'
 *   },
 * });
 */
export function useSettingsPostTemplatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SettingsPostTemplatesQuery,
    SchemaTypes.SettingsPostTemplatesQueryVariables
  > &
    ({ variables: SchemaTypes.SettingsPostTemplatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SettingsPostTemplatesQuery, SchemaTypes.SettingsPostTemplatesQueryVariables>(
    SettingsPostTemplatesDocument,
    options
  );
}
export function useSettingsPostTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SettingsPostTemplatesQuery,
    SchemaTypes.SettingsPostTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SettingsPostTemplatesQuery, SchemaTypes.SettingsPostTemplatesQueryVariables>(
    SettingsPostTemplatesDocument,
    options
  );
}
// @ts-expect-error
export function useSettingsPostTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SettingsPostTemplatesQuery,
    SchemaTypes.SettingsPostTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsPostTemplatesQuery,
  SchemaTypes.SettingsPostTemplatesQueryVariables
>;
export function useSettingsPostTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsPostTemplatesQuery,
        SchemaTypes.SettingsPostTemplatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsPostTemplatesQuery | undefined,
  SchemaTypes.SettingsPostTemplatesQueryVariables
>;
export function useSettingsPostTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsPostTemplatesQuery,
        SchemaTypes.SettingsPostTemplatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SettingsPostTemplatesQuery,
    SchemaTypes.SettingsPostTemplatesQueryVariables
  >(SettingsPostTemplatesDocument, options);
}
export type SettingsPostTemplatesQueryHookResult = ReturnType<typeof useSettingsPostTemplatesQuery>;
export type SettingsPostTemplatesLazyQueryHookResult = ReturnType<typeof useSettingsPostTemplatesLazyQuery>;
export type SettingsPostTemplatesSuspenseQueryHookResult = ReturnType<typeof useSettingsPostTemplatesSuspenseQuery>;
export type SettingsPostTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.SettingsPostTemplatesQuery,
  SchemaTypes.SettingsPostTemplatesQueryVariables
>;
export function refetchSettingsPostTemplatesQuery(variables: SchemaTypes.SettingsPostTemplatesQueryVariables) {
  return { query: SettingsPostTemplatesDocument, variables: variables };
}
export const SettingsPostTemplateLibraryDocument = gql`
    query SettingsPostTemplateLibrary($scope: UUID, $after: String, $kind: TemplateKind!) {
  library(
    filter: {itemType: TEMPLATE, kinds: [$kind], scope: $scope}
    first: 20
    after: $after
  ) {
    edges {
      node {
        ... on Template {
          ...SettingsPostTemplateCard
          scope {
            id
            ... on InnovationPack {
              about {
                displayName
              }
            }
          }
          provider {
            id
            about {
              displayName
            }
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${SettingsPostTemplateCardFragmentDoc}`;

/**
 * __useSettingsPostTemplateLibraryQuery__
 *
 * To run a query within a React component, call `useSettingsPostTemplateLibraryQuery` and pass it any options that fit your needs.
 * When your component renders, `useSettingsPostTemplateLibraryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSettingsPostTemplateLibraryQuery({
 *   variables: {
 *      scope: // value for 'scope'
 *      after: // value for 'after'
 *      kind: // value for 'kind'
 *   },
 * });
 */
export function useSettingsPostTemplateLibraryQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SettingsPostTemplateLibraryQuery,
    SchemaTypes.SettingsPostTemplateLibraryQueryVariables
  > &
    ({ variables: SchemaTypes.SettingsPostTemplateLibraryQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SettingsPostTemplateLibraryQuery,
    SchemaTypes.SettingsPostTemplateLibraryQueryVariables
  >(SettingsPostTemplateLibraryDocument, options);
}
export function useSettingsPostTemplateLibraryLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SettingsPostTemplateLibraryQuery,
    SchemaTypes.SettingsPostTemplateLibraryQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SettingsPostTemplateLibraryQuery,
    SchemaTypes.SettingsPostTemplateLibraryQueryVariables
  >(SettingsPostTemplateLibraryDocument, options);
}
// @ts-expect-error
export function useSettingsPostTemplateLibrarySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SettingsPostTemplateLibraryQuery,
    SchemaTypes.SettingsPostTemplateLibraryQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsPostTemplateLibraryQuery,
  SchemaTypes.SettingsPostTemplateLibraryQueryVariables
>;
export function useSettingsPostTemplateLibrarySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsPostTemplateLibraryQuery,
        SchemaTypes.SettingsPostTemplateLibraryQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsPostTemplateLibraryQuery | undefined,
  SchemaTypes.SettingsPostTemplateLibraryQueryVariables
>;
export function useSettingsPostTemplateLibrarySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsPostTemplateLibraryQuery,
        SchemaTypes.SettingsPostTemplateLibraryQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SettingsPostTemplateLibraryQuery,
    SchemaTypes.SettingsPostTemplateLibraryQueryVariables
  >(SettingsPostTemplateLibraryDocument, options);
}
export type SettingsPostTemplateLibraryQueryHookResult = ReturnType<typeof useSettingsPostTemplateLibraryQuery>;
export type SettingsPostTemplateLibraryLazyQueryHookResult = ReturnType<typeof useSettingsPostTemplateLibraryLazyQuery>;
export type SettingsPostTemplateLibrarySuspenseQueryHookResult = ReturnType<
  typeof useSettingsPostTemplateLibrarySuspenseQuery
>;
export type SettingsPostTemplateLibraryQueryResult = Apollo.QueryResult<
  SchemaTypes.SettingsPostTemplateLibraryQuery,
  SchemaTypes.SettingsPostTemplateLibraryQueryVariables
>;
export function refetchSettingsPostTemplateLibraryQuery(
  variables: SchemaTypes.SettingsPostTemplateLibraryQueryVariables
) {
  return { query: SettingsPostTemplateLibraryDocument, variables: variables };
}
export const SettingsPostTemplateContentDocument = gql`
    query SettingsPostTemplateContent($template: UUID!, $after: String) {
  subtree(
    root: $template
    includeRoot: true
    maxDepth: 2
    types: ["template", "post", "document"]
    first: 500
    after: $after
  ) {
    edges {
      node {
        id
        entityType
        ... on Template {
          kind
          body {
            id
            ... on Post {
              about {
                displayName
                description
              }
              contentKind
              links {
                id
                uri
                title
                description
                sortOrder
              }
              responseKind
              responsePolicy
              responseDefaults
              commentsEnabled
              content {
                ... on DocumentContent {
                  document {
                    id
                    docType
                    about {
                      displayName
                    }
                    preview {
                      url
                    }
                  }
                }
                ... on LinkContent {
                  link {
                    id
                    uri
                    title
                  }
                }
                ... on GalleryContent {
                  images {
                    alt
                    file {
                      url
                    }
                  }
                }
                ... on PollContent {
                  question
                  options {
                    id
                    value
                    sortOrder
                  }
                }
              }
            }
          }
        }
        ... on Document {
          role
          docType
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useSettingsPostTemplateContentQuery__
 *
 * To run a query within a React component, call `useSettingsPostTemplateContentQuery` and pass it any options that fit your needs.
 * When your component renders, `useSettingsPostTemplateContentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSettingsPostTemplateContentQuery({
 *   variables: {
 *      template: // value for 'template'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSettingsPostTemplateContentQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SettingsPostTemplateContentQuery,
    SchemaTypes.SettingsPostTemplateContentQueryVariables
  > &
    ({ variables: SchemaTypes.SettingsPostTemplateContentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SettingsPostTemplateContentQuery,
    SchemaTypes.SettingsPostTemplateContentQueryVariables
  >(SettingsPostTemplateContentDocument, options);
}
export function useSettingsPostTemplateContentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SettingsPostTemplateContentQuery,
    SchemaTypes.SettingsPostTemplateContentQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SettingsPostTemplateContentQuery,
    SchemaTypes.SettingsPostTemplateContentQueryVariables
  >(SettingsPostTemplateContentDocument, options);
}
// @ts-expect-error
export function useSettingsPostTemplateContentSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SettingsPostTemplateContentQuery,
    SchemaTypes.SettingsPostTemplateContentQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsPostTemplateContentQuery,
  SchemaTypes.SettingsPostTemplateContentQueryVariables
>;
export function useSettingsPostTemplateContentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsPostTemplateContentQuery,
        SchemaTypes.SettingsPostTemplateContentQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsPostTemplateContentQuery | undefined,
  SchemaTypes.SettingsPostTemplateContentQueryVariables
>;
export function useSettingsPostTemplateContentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsPostTemplateContentQuery,
        SchemaTypes.SettingsPostTemplateContentQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SettingsPostTemplateContentQuery,
    SchemaTypes.SettingsPostTemplateContentQueryVariables
  >(SettingsPostTemplateContentDocument, options);
}
export type SettingsPostTemplateContentQueryHookResult = ReturnType<typeof useSettingsPostTemplateContentQuery>;
export type SettingsPostTemplateContentLazyQueryHookResult = ReturnType<typeof useSettingsPostTemplateContentLazyQuery>;
export type SettingsPostTemplateContentSuspenseQueryHookResult = ReturnType<
  typeof useSettingsPostTemplateContentSuspenseQuery
>;
export type SettingsPostTemplateContentQueryResult = Apollo.QueryResult<
  SchemaTypes.SettingsPostTemplateContentQuery,
  SchemaTypes.SettingsPostTemplateContentQueryVariables
>;
export function refetchSettingsPostTemplateContentQuery(
  variables: SchemaTypes.SettingsPostTemplateContentQueryVariables
) {
  return { query: SettingsPostTemplateContentDocument, variables: variables };
}
export const SettingsSetStageTemplateDefaultDocument = gql`
    mutation SettingsSetStageTemplateDefault($scope: UUID!, $stage: UUID!, $template: UUID) {
  setTemplateDefault(
    scope: $scope
    slot: "stage"
    stage: $stage
    template: $template
  ) {
    slot
    stage {
      id
      defaultTemplate {
        id
        about {
          displayName
        }
      }
    }
    template {
      id
      about {
        displayName
      }
    }
  }
}
    `;
export type SettingsSetStageTemplateDefaultMutationFn = Apollo.MutationFunction<
  SchemaTypes.SettingsSetStageTemplateDefaultMutation,
  SchemaTypes.SettingsSetStageTemplateDefaultMutationVariables
>;

/**
 * __useSettingsSetStageTemplateDefaultMutation__
 *
 * To run a mutation, you first call `useSettingsSetStageTemplateDefaultMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSettingsSetStageTemplateDefaultMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [settingsSetStageTemplateDefaultMutation, { data, loading, error }] = useSettingsSetStageTemplateDefaultMutation({
 *   variables: {
 *      scope: // value for 'scope'
 *      stage: // value for 'stage'
 *      template: // value for 'template'
 *   },
 * });
 */
export function useSettingsSetStageTemplateDefaultMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SettingsSetStageTemplateDefaultMutation,
    SchemaTypes.SettingsSetStageTemplateDefaultMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SettingsSetStageTemplateDefaultMutation,
    SchemaTypes.SettingsSetStageTemplateDefaultMutationVariables
  >(SettingsSetStageTemplateDefaultDocument, options);
}
export type SettingsSetStageTemplateDefaultMutationHookResult = ReturnType<
  typeof useSettingsSetStageTemplateDefaultMutation
>;
export type SettingsSetStageTemplateDefaultMutationResult =
  Apollo.MutationResult<SchemaTypes.SettingsSetStageTemplateDefaultMutation>;
export type SettingsSetStageTemplateDefaultMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SettingsSetStageTemplateDefaultMutation,
  SchemaTypes.SettingsSetStageTemplateDefaultMutationVariables
>;
export const SettingsSaveAsResolveSourceDocument = gql`
    query SettingsSaveAsResolveSource($url: String!) {
  resolve(url: $url) {
    state
    remainder
    node {
      id
      entityType
    }
  }
}
    `;

/**
 * __useSettingsSaveAsResolveSourceQuery__
 *
 * To run a query within a React component, call `useSettingsSaveAsResolveSourceQuery` and pass it any options that fit your needs.
 * When your component renders, `useSettingsSaveAsResolveSourceQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSettingsSaveAsResolveSourceQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useSettingsSaveAsResolveSourceQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SettingsSaveAsResolveSourceQuery,
    SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
  > &
    ({ variables: SchemaTypes.SettingsSaveAsResolveSourceQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SettingsSaveAsResolveSourceQuery,
    SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
  >(SettingsSaveAsResolveSourceDocument, options);
}
export function useSettingsSaveAsResolveSourceLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SettingsSaveAsResolveSourceQuery,
    SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SettingsSaveAsResolveSourceQuery,
    SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
  >(SettingsSaveAsResolveSourceDocument, options);
}
// @ts-expect-error
export function useSettingsSaveAsResolveSourceSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SettingsSaveAsResolveSourceQuery,
    SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsSaveAsResolveSourceQuery,
  SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
>;
export function useSettingsSaveAsResolveSourceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsSaveAsResolveSourceQuery,
        SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsSaveAsResolveSourceQuery | undefined,
  SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
>;
export function useSettingsSaveAsResolveSourceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsSaveAsResolveSourceQuery,
        SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SettingsSaveAsResolveSourceQuery,
    SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
  >(SettingsSaveAsResolveSourceDocument, options);
}
export type SettingsSaveAsResolveSourceQueryHookResult = ReturnType<typeof useSettingsSaveAsResolveSourceQuery>;
export type SettingsSaveAsResolveSourceLazyQueryHookResult = ReturnType<typeof useSettingsSaveAsResolveSourceLazyQuery>;
export type SettingsSaveAsResolveSourceSuspenseQueryHookResult = ReturnType<
  typeof useSettingsSaveAsResolveSourceSuspenseQuery
>;
export type SettingsSaveAsResolveSourceQueryResult = Apollo.QueryResult<
  SchemaTypes.SettingsSaveAsResolveSourceQuery,
  SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
>;
export function refetchSettingsSaveAsResolveSourceQuery(
  variables: SchemaTypes.SettingsSaveAsResolveSourceQueryVariables
) {
  return { query: SettingsSaveAsResolveSourceDocument, variables: variables };
}
export const SettingsSaveAsSourceDocument = gql`
    query SettingsSaveAsSource($space: UUID!, $after: String) {
  node(id: $space) {
    id
    ... on Space {
      about {
        displayName
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      can {
        saveAsTemplate
      }
    }
  }
  subtree(
    root: $space
    includeRoot: true
    maxDepth: 1
    types: ["space", "post"]
    first: 500
    after: $after
  ) {
    edges {
      node {
        id
        entityType
        ... on Space {
          about {
            displayName
            card: facets(namespace: "profile", names: ["card"]) {
              namespace
              name
              value
            }
          }
          isContentPublic
          stages {
            name
            description
            sortOrder
          }
        }
        ... on Post {
          about {
            displayName
            description
          }
          contentKind
          sortOrder
          stage {
            name
          }
          content {
            ... on DocumentContent {
              document {
                id
                docType
              }
            }
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useSettingsSaveAsSourceQuery__
 *
 * To run a query within a React component, call `useSettingsSaveAsSourceQuery` and pass it any options that fit your needs.
 * When your component renders, `useSettingsSaveAsSourceQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSettingsSaveAsSourceQuery({
 *   variables: {
 *      space: // value for 'space'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSettingsSaveAsSourceQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SettingsSaveAsSourceQuery,
    SchemaTypes.SettingsSaveAsSourceQueryVariables
  > &
    ({ variables: SchemaTypes.SettingsSaveAsSourceQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SettingsSaveAsSourceQuery, SchemaTypes.SettingsSaveAsSourceQueryVariables>(
    SettingsSaveAsSourceDocument,
    options
  );
}
export function useSettingsSaveAsSourceLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SettingsSaveAsSourceQuery,
    SchemaTypes.SettingsSaveAsSourceQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SettingsSaveAsSourceQuery, SchemaTypes.SettingsSaveAsSourceQueryVariables>(
    SettingsSaveAsSourceDocument,
    options
  );
}
// @ts-expect-error
export function useSettingsSaveAsSourceSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SettingsSaveAsSourceQuery,
    SchemaTypes.SettingsSaveAsSourceQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SettingsSaveAsSourceQuery, SchemaTypes.SettingsSaveAsSourceQueryVariables>;
export function useSettingsSaveAsSourceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsSaveAsSourceQuery,
        SchemaTypes.SettingsSaveAsSourceQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SettingsSaveAsSourceQuery | undefined,
  SchemaTypes.SettingsSaveAsSourceQueryVariables
>;
export function useSettingsSaveAsSourceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SettingsSaveAsSourceQuery,
        SchemaTypes.SettingsSaveAsSourceQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SettingsSaveAsSourceQuery, SchemaTypes.SettingsSaveAsSourceQueryVariables>(
    SettingsSaveAsSourceDocument,
    options
  );
}
export type SettingsSaveAsSourceQueryHookResult = ReturnType<typeof useSettingsSaveAsSourceQuery>;
export type SettingsSaveAsSourceLazyQueryHookResult = ReturnType<typeof useSettingsSaveAsSourceLazyQuery>;
export type SettingsSaveAsSourceSuspenseQueryHookResult = ReturnType<typeof useSettingsSaveAsSourceSuspenseQuery>;
export type SettingsSaveAsSourceQueryResult = Apollo.QueryResult<
  SchemaTypes.SettingsSaveAsSourceQuery,
  SchemaTypes.SettingsSaveAsSourceQueryVariables
>;
export function refetchSettingsSaveAsSourceQuery(variables: SchemaTypes.SettingsSaveAsSourceQueryVariables) {
  return { query: SettingsSaveAsSourceDocument, variables: variables };
}
export const SettingsCaptureTemplateDocument = gql`
    mutation SettingsCaptureTemplate($scope: UUID!, $kind: TemplateKind!, $source: UUID!, $recursive: Boolean!, $about: UpdateAboutInput!) {
  createTemplate(
    scope: $scope
    kind: $kind
    source: $source
    recursive: $recursive
    about: $about
  ) {
    node {
      id
      ... on Template {
        body {
          id
        }
      }
    }
    omissions {
      path
      code
    }
  }
}
    `;
export type SettingsCaptureTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SettingsCaptureTemplateMutation,
  SchemaTypes.SettingsCaptureTemplateMutationVariables
>;

/**
 * __useSettingsCaptureTemplateMutation__
 *
 * To run a mutation, you first call `useSettingsCaptureTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSettingsCaptureTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [settingsCaptureTemplateMutation, { data, loading, error }] = useSettingsCaptureTemplateMutation({
 *   variables: {
 *      scope: // value for 'scope'
 *      kind: // value for 'kind'
 *      source: // value for 'source'
 *      recursive: // value for 'recursive'
 *      about: // value for 'about'
 *   },
 * });
 */
export function useSettingsCaptureTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SettingsCaptureTemplateMutation,
    SchemaTypes.SettingsCaptureTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SettingsCaptureTemplateMutation,
    SchemaTypes.SettingsCaptureTemplateMutationVariables
  >(SettingsCaptureTemplateDocument, options);
}
export type SettingsCaptureTemplateMutationHookResult = ReturnType<typeof useSettingsCaptureTemplateMutation>;
export type SettingsCaptureTemplateMutationResult = Apollo.MutationResult<SchemaTypes.SettingsCaptureTemplateMutation>;
export type SettingsCaptureTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SettingsCaptureTemplateMutation,
  SchemaTypes.SettingsCaptureTemplateMutationVariables
>;
export const SettingsUpdateTemplatePostDocument = gql`
    mutation SettingsUpdateTemplatePost($id: UUID!, $about: UpdateAboutInput, $tags: [String!], $commentsEnabled: Boolean, $settings: JSON, $content: JSON, $responsePolicy: JSON, $responseDefaults: JSON) {
  updatePost(
    id: $id
    about: $about
    tags: $tags
    commentsEnabled: $commentsEnabled
    settings: $settings
    content: $content
    responsePolicy: $responsePolicy
    responseDefaults: $responseDefaults
  ) {
    node {
      id
    }
  }
}
    `;
export type SettingsUpdateTemplatePostMutationFn = Apollo.MutationFunction<
  SchemaTypes.SettingsUpdateTemplatePostMutation,
  SchemaTypes.SettingsUpdateTemplatePostMutationVariables
>;

/**
 * __useSettingsUpdateTemplatePostMutation__
 *
 * To run a mutation, you first call `useSettingsUpdateTemplatePostMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSettingsUpdateTemplatePostMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [settingsUpdateTemplatePostMutation, { data, loading, error }] = useSettingsUpdateTemplatePostMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      tags: // value for 'tags'
 *      commentsEnabled: // value for 'commentsEnabled'
 *      settings: // value for 'settings'
 *      content: // value for 'content'
 *      responsePolicy: // value for 'responsePolicy'
 *      responseDefaults: // value for 'responseDefaults'
 *   },
 * });
 */
export function useSettingsUpdateTemplatePostMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SettingsUpdateTemplatePostMutation,
    SchemaTypes.SettingsUpdateTemplatePostMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SettingsUpdateTemplatePostMutation,
    SchemaTypes.SettingsUpdateTemplatePostMutationVariables
  >(SettingsUpdateTemplatePostDocument, options);
}
export type SettingsUpdateTemplatePostMutationHookResult = ReturnType<typeof useSettingsUpdateTemplatePostMutation>;
export type SettingsUpdateTemplatePostMutationResult =
  Apollo.MutationResult<SchemaTypes.SettingsUpdateTemplatePostMutation>;
export type SettingsUpdateTemplatePostMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SettingsUpdateTemplatePostMutation,
  SchemaTypes.SettingsUpdateTemplatePostMutationVariables
>;
export const SettingsUpdateSpaceTemplateDocument = gql`
    mutation SettingsUpdateSpaceTemplate($id: UUID!, $about: UpdateAboutInput, $tags: [String!]) {
  updateTemplate(id: $id, about: $about, tags: $tags) {
    node {
      id
    }
    omissions {
      path
      code
    }
  }
}
    `;
export type SettingsUpdateSpaceTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SettingsUpdateSpaceTemplateMutation,
  SchemaTypes.SettingsUpdateSpaceTemplateMutationVariables
>;

/**
 * __useSettingsUpdateSpaceTemplateMutation__
 *
 * To run a mutation, you first call `useSettingsUpdateSpaceTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSettingsUpdateSpaceTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [settingsUpdateSpaceTemplateMutation, { data, loading, error }] = useSettingsUpdateSpaceTemplateMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      tags: // value for 'tags'
 *   },
 * });
 */
export function useSettingsUpdateSpaceTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SettingsUpdateSpaceTemplateMutation,
    SchemaTypes.SettingsUpdateSpaceTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SettingsUpdateSpaceTemplateMutation,
    SchemaTypes.SettingsUpdateSpaceTemplateMutationVariables
  >(SettingsUpdateSpaceTemplateDocument, options);
}
export type SettingsUpdateSpaceTemplateMutationHookResult = ReturnType<typeof useSettingsUpdateSpaceTemplateMutation>;
export type SettingsUpdateSpaceTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.SettingsUpdateSpaceTemplateMutation>;
export type SettingsUpdateSpaceTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SettingsUpdateSpaceTemplateMutation,
  SchemaTypes.SettingsUpdateSpaceTemplateMutationVariables
>;
export const ResponseDefaultTemplateBodyDocument = gql`
    query ResponseDefaultTemplateBody($id: UUID!) {
  node(id: $id) {
    id
    ... on Template {
      about {
        response: facets(namespace: "core", names: ["response_default"]) {
          name
          value
        }
      }
    }
  }
}
    `;

/**
 * __useResponseDefaultTemplateBodyQuery__
 *
 * To run a query within a React component, call `useResponseDefaultTemplateBodyQuery` and pass it any options that fit your needs.
 * When your component renders, `useResponseDefaultTemplateBodyQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useResponseDefaultTemplateBodyQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useResponseDefaultTemplateBodyQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.ResponseDefaultTemplateBodyQuery,
    SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
  > &
    ({ variables: SchemaTypes.ResponseDefaultTemplateBodyQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.ResponseDefaultTemplateBodyQuery,
    SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
  >(ResponseDefaultTemplateBodyDocument, options);
}
export function useResponseDefaultTemplateBodyLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ResponseDefaultTemplateBodyQuery,
    SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.ResponseDefaultTemplateBodyQuery,
    SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
  >(ResponseDefaultTemplateBodyDocument, options);
}
// @ts-expect-error
export function useResponseDefaultTemplateBodySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ResponseDefaultTemplateBodyQuery,
    SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ResponseDefaultTemplateBodyQuery,
  SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
>;
export function useResponseDefaultTemplateBodySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ResponseDefaultTemplateBodyQuery,
        SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ResponseDefaultTemplateBodyQuery | undefined,
  SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
>;
export function useResponseDefaultTemplateBodySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ResponseDefaultTemplateBodyQuery,
        SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.ResponseDefaultTemplateBodyQuery,
    SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
  >(ResponseDefaultTemplateBodyDocument, options);
}
export type ResponseDefaultTemplateBodyQueryHookResult = ReturnType<typeof useResponseDefaultTemplateBodyQuery>;
export type ResponseDefaultTemplateBodyLazyQueryHookResult = ReturnType<typeof useResponseDefaultTemplateBodyLazyQuery>;
export type ResponseDefaultTemplateBodySuspenseQueryHookResult = ReturnType<
  typeof useResponseDefaultTemplateBodySuspenseQuery
>;
export type ResponseDefaultTemplateBodyQueryResult = Apollo.QueryResult<
  SchemaTypes.ResponseDefaultTemplateBodyQuery,
  SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
>;
export function refetchResponseDefaultTemplateBodyQuery(
  variables: SchemaTypes.ResponseDefaultTemplateBodyQueryVariables
) {
  return { query: ResponseDefaultTemplateBodyDocument, variables: variables };
}
export const ResponseDefaultWhiteboardPreviewDocument = gql`
    query ResponseDefaultWhiteboardPreview($id: UUID!) {
  subtree(root: $id, maxDepth: 1, types: ["document"]) {
    edges {
      node {
        id
        ... on Document {
          docType
          preview {
            url
          }
        }
      }
    }
  }
}
    `;

/**
 * __useResponseDefaultWhiteboardPreviewQuery__
 *
 * To run a query within a React component, call `useResponseDefaultWhiteboardPreviewQuery` and pass it any options that fit your needs.
 * When your component renders, `useResponseDefaultWhiteboardPreviewQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useResponseDefaultWhiteboardPreviewQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useResponseDefaultWhiteboardPreviewQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
    SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
  > &
    ({ variables: SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
    SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
  >(ResponseDefaultWhiteboardPreviewDocument, options);
}
export function useResponseDefaultWhiteboardPreviewLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
    SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
    SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
  >(ResponseDefaultWhiteboardPreviewDocument, options);
}
// @ts-expect-error
export function useResponseDefaultWhiteboardPreviewSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
    SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
  SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
>;
export function useResponseDefaultWhiteboardPreviewSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
        SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ResponseDefaultWhiteboardPreviewQuery | undefined,
  SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
>;
export function useResponseDefaultWhiteboardPreviewSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
        SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
    SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
  >(ResponseDefaultWhiteboardPreviewDocument, options);
}
export type ResponseDefaultWhiteboardPreviewQueryHookResult = ReturnType<
  typeof useResponseDefaultWhiteboardPreviewQuery
>;
export type ResponseDefaultWhiteboardPreviewLazyQueryHookResult = ReturnType<
  typeof useResponseDefaultWhiteboardPreviewLazyQuery
>;
export type ResponseDefaultWhiteboardPreviewSuspenseQueryHookResult = ReturnType<
  typeof useResponseDefaultWhiteboardPreviewSuspenseQuery
>;
export type ResponseDefaultWhiteboardPreviewQueryResult = Apollo.QueryResult<
  SchemaTypes.ResponseDefaultWhiteboardPreviewQuery,
  SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
>;
export function refetchResponseDefaultWhiteboardPreviewQuery(
  variables: SchemaTypes.ResponseDefaultWhiteboardPreviewQueryVariables
) {
  return { query: ResponseDefaultWhiteboardPreviewDocument, variables: variables };
}
export const CreateSubspaceTemplateDefaultDocument = gql`
    query CreateSubspaceTemplateDefault($root: UUID!) {
  templateDefaults(scope: $root) {
    slot
    template {
      id
      about {
        displayName
      }
    }
  }
}
    `;

/**
 * __useCreateSubspaceTemplateDefaultQuery__
 *
 * To run a query within a React component, call `useCreateSubspaceTemplateDefaultQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSubspaceTemplateDefaultQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSubspaceTemplateDefaultQuery({
 *   variables: {
 *      root: // value for 'root'
 *   },
 * });
 */
export function useCreateSubspaceTemplateDefaultQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CreateSubspaceTemplateDefaultQuery,
    SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
  > &
    ({ variables: SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CreateSubspaceTemplateDefaultQuery,
    SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
  >(CreateSubspaceTemplateDefaultDocument, options);
}
export function useCreateSubspaceTemplateDefaultLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSubspaceTemplateDefaultQuery,
    SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSubspaceTemplateDefaultQuery,
    SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
  >(CreateSubspaceTemplateDefaultDocument, options);
}
// @ts-expect-error
export function useCreateSubspaceTemplateDefaultSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSubspaceTemplateDefaultQuery,
    SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSubspaceTemplateDefaultQuery,
  SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
>;
export function useCreateSubspaceTemplateDefaultSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSubspaceTemplateDefaultQuery,
        SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSubspaceTemplateDefaultQuery | undefined,
  SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
>;
export function useCreateSubspaceTemplateDefaultSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSubspaceTemplateDefaultQuery,
        SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSubspaceTemplateDefaultQuery,
    SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
  >(CreateSubspaceTemplateDefaultDocument, options);
}
export type CreateSubspaceTemplateDefaultQueryHookResult = ReturnType<typeof useCreateSubspaceTemplateDefaultQuery>;
export type CreateSubspaceTemplateDefaultLazyQueryHookResult = ReturnType<
  typeof useCreateSubspaceTemplateDefaultLazyQuery
>;
export type CreateSubspaceTemplateDefaultSuspenseQueryHookResult = ReturnType<
  typeof useCreateSubspaceTemplateDefaultSuspenseQuery
>;
export type CreateSubspaceTemplateDefaultQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSubspaceTemplateDefaultQuery,
  SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
>;
export function refetchCreateSubspaceTemplateDefaultQuery(
  variables: SchemaTypes.CreateSubspaceTemplateDefaultQueryVariables
) {
  return { query: CreateSubspaceTemplateDefaultDocument, variables: variables };
}
export const CreateSpacePickerSpaceTemplatesDocument = gql`
    query CreateSpacePickerSpaceTemplates($space: UUID!) {
  templates(scope: $space, kind: SPACE) {
    ...CreateSpacePickerCard
  }
}
    ${CreateSpacePickerCardFragmentDoc}`;

/**
 * __useCreateSpacePickerSpaceTemplatesQuery__
 *
 * To run a query within a React component, call `useCreateSpacePickerSpaceTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpacePickerSpaceTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpacePickerSpaceTemplatesQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useCreateSpacePickerSpaceTemplatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
    SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
  > &
    ({ variables: SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
    SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
  >(CreateSpacePickerSpaceTemplatesDocument, options);
}
export function useCreateSpacePickerSpaceTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
    SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
    SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
  >(CreateSpacePickerSpaceTemplatesDocument, options);
}
// @ts-expect-error
export function useCreateSpacePickerSpaceTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
    SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
  SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
>;
export function useCreateSpacePickerSpaceTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
        SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpacePickerSpaceTemplatesQuery | undefined,
  SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
>;
export function useCreateSpacePickerSpaceTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
        SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
    SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
  >(CreateSpacePickerSpaceTemplatesDocument, options);
}
export type CreateSpacePickerSpaceTemplatesQueryHookResult = ReturnType<typeof useCreateSpacePickerSpaceTemplatesQuery>;
export type CreateSpacePickerSpaceTemplatesLazyQueryHookResult = ReturnType<
  typeof useCreateSpacePickerSpaceTemplatesLazyQuery
>;
export type CreateSpacePickerSpaceTemplatesSuspenseQueryHookResult = ReturnType<
  typeof useCreateSpacePickerSpaceTemplatesSuspenseQuery
>;
export type CreateSpacePickerSpaceTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpacePickerSpaceTemplatesQuery,
  SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
>;
export function refetchCreateSpacePickerSpaceTemplatesQuery(
  variables: SchemaTypes.CreateSpacePickerSpaceTemplatesQueryVariables
) {
  return { query: CreateSpacePickerSpaceTemplatesDocument, variables: variables };
}
export const CreateSpacePickerLibraryDocument = gql`
    query CreateSpacePickerLibrary($scope: UUID, $after: String) {
  library(
    filter: {itemType: TEMPLATE, kinds: [SPACE], scope: $scope}
    first: 20
    after: $after
  ) {
    edges {
      node {
        ... on Template {
          ...CreateSpacePickerCard
          scope {
            id
            ... on InnovationPack {
              about {
                displayName
              }
            }
          }
          provider {
            id
            about {
              displayName
            }
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${CreateSpacePickerCardFragmentDoc}`;

/**
 * __useCreateSpacePickerLibraryQuery__
 *
 * To run a query within a React component, call `useCreateSpacePickerLibraryQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpacePickerLibraryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpacePickerLibraryQuery({
 *   variables: {
 *      scope: // value for 'scope'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useCreateSpacePickerLibraryQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.CreateSpacePickerLibraryQuery,
    SchemaTypes.CreateSpacePickerLibraryQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CreateSpacePickerLibraryQuery, SchemaTypes.CreateSpacePickerLibraryQueryVariables>(
    CreateSpacePickerLibraryDocument,
    options
  );
}
export function useCreateSpacePickerLibraryLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpacePickerLibraryQuery,
    SchemaTypes.CreateSpacePickerLibraryQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSpacePickerLibraryQuery,
    SchemaTypes.CreateSpacePickerLibraryQueryVariables
  >(CreateSpacePickerLibraryDocument, options);
}
// @ts-expect-error
export function useCreateSpacePickerLibrarySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpacePickerLibraryQuery,
    SchemaTypes.CreateSpacePickerLibraryQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpacePickerLibraryQuery,
  SchemaTypes.CreateSpacePickerLibraryQueryVariables
>;
export function useCreateSpacePickerLibrarySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpacePickerLibraryQuery,
        SchemaTypes.CreateSpacePickerLibraryQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpacePickerLibraryQuery | undefined,
  SchemaTypes.CreateSpacePickerLibraryQueryVariables
>;
export function useCreateSpacePickerLibrarySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpacePickerLibraryQuery,
        SchemaTypes.CreateSpacePickerLibraryQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSpacePickerLibraryQuery,
    SchemaTypes.CreateSpacePickerLibraryQueryVariables
  >(CreateSpacePickerLibraryDocument, options);
}
export type CreateSpacePickerLibraryQueryHookResult = ReturnType<typeof useCreateSpacePickerLibraryQuery>;
export type CreateSpacePickerLibraryLazyQueryHookResult = ReturnType<typeof useCreateSpacePickerLibraryLazyQuery>;
export type CreateSpacePickerLibrarySuspenseQueryHookResult = ReturnType<
  typeof useCreateSpacePickerLibrarySuspenseQuery
>;
export type CreateSpacePickerLibraryQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpacePickerLibraryQuery,
  SchemaTypes.CreateSpacePickerLibraryQueryVariables
>;
export function refetchCreateSpacePickerLibraryQuery(variables?: SchemaTypes.CreateSpacePickerLibraryQueryVariables) {
  return { query: CreateSpacePickerLibraryDocument, variables: variables };
}
export const CreateSpaceTemplateContentDocument = gql`
    query CreateSpaceTemplateContent($template: UUID!, $after: String) {
  subtree(
    root: $template
    includeRoot: true
    maxDepth: 2
    types: ["template", "space", "post"]
    first: 500
    after: $after
  ) {
    edges {
      node {
        id
        entityType
        ... on Template {
          about {
            displayName
            description
          }
          tags
          body {
            id
          }
        }
        ... on Space {
          about {
            displayName
            tagline
            description
            card: facets(namespace: "profile", names: ["card"]) {
              namespace
              name
              value
            }
          }
          tags
          isContentPublic
          stages {
            name
            description
            sortOrder
          }
        }
        ... on Post {
          about {
            displayName
            description
          }
          contentKind
          sortOrder
          stage {
            name
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useCreateSpaceTemplateContentQuery__
 *
 * To run a query within a React component, call `useCreateSpaceTemplateContentQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSpaceTemplateContentQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSpaceTemplateContentQuery({
 *   variables: {
 *      template: // value for 'template'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useCreateSpaceTemplateContentQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CreateSpaceTemplateContentQuery,
    SchemaTypes.CreateSpaceTemplateContentQueryVariables
  > &
    ({ variables: SchemaTypes.CreateSpaceTemplateContentQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.CreateSpaceTemplateContentQuery,
    SchemaTypes.CreateSpaceTemplateContentQueryVariables
  >(CreateSpaceTemplateContentDocument, options);
}
export function useCreateSpaceTemplateContentLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSpaceTemplateContentQuery,
    SchemaTypes.CreateSpaceTemplateContentQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.CreateSpaceTemplateContentQuery,
    SchemaTypes.CreateSpaceTemplateContentQueryVariables
  >(CreateSpaceTemplateContentDocument, options);
}
// @ts-expect-error
export function useCreateSpaceTemplateContentSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSpaceTemplateContentQuery,
    SchemaTypes.CreateSpaceTemplateContentQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceTemplateContentQuery,
  SchemaTypes.CreateSpaceTemplateContentQueryVariables
>;
export function useCreateSpaceTemplateContentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceTemplateContentQuery,
        SchemaTypes.CreateSpaceTemplateContentQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSpaceTemplateContentQuery | undefined,
  SchemaTypes.CreateSpaceTemplateContentQueryVariables
>;
export function useCreateSpaceTemplateContentSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.CreateSpaceTemplateContentQuery,
        SchemaTypes.CreateSpaceTemplateContentQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.CreateSpaceTemplateContentQuery,
    SchemaTypes.CreateSpaceTemplateContentQueryVariables
  >(CreateSpaceTemplateContentDocument, options);
}
export type CreateSpaceTemplateContentQueryHookResult = ReturnType<typeof useCreateSpaceTemplateContentQuery>;
export type CreateSpaceTemplateContentLazyQueryHookResult = ReturnType<typeof useCreateSpaceTemplateContentLazyQuery>;
export type CreateSpaceTemplateContentSuspenseQueryHookResult = ReturnType<
  typeof useCreateSpaceTemplateContentSuspenseQuery
>;
export type CreateSpaceTemplateContentQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSpaceTemplateContentQuery,
  SchemaTypes.CreateSpaceTemplateContentQueryVariables
>;
export function refetchCreateSpaceTemplateContentQuery(
  variables: SchemaTypes.CreateSpaceTemplateContentQueryVariables
) {
  return { query: CreateSpaceTemplateContentDocument, variables: variables };
}
export const NativeAccessInspectionUsersDocument = gql`
    query NativeAccessInspectionUsers($terms: String!) {
  actors(filter: {types: ["user"], terms: $terms}, first: 20) {
    edges {
      node {
        id
        about {
          displayName
        }
      }
    }
  }
}
    `;

/**
 * __useNativeAccessInspectionUsersQuery__
 *
 * To run a query within a React component, call `useNativeAccessInspectionUsersQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeAccessInspectionUsersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeAccessInspectionUsersQuery({
 *   variables: {
 *      terms: // value for 'terms'
 *   },
 * });
 */
export function useNativeAccessInspectionUsersQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeAccessInspectionUsersQuery,
    SchemaTypes.NativeAccessInspectionUsersQueryVariables
  > &
    ({ variables: SchemaTypes.NativeAccessInspectionUsersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeAccessInspectionUsersQuery,
    SchemaTypes.NativeAccessInspectionUsersQueryVariables
  >(NativeAccessInspectionUsersDocument, options);
}
export function useNativeAccessInspectionUsersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeAccessInspectionUsersQuery,
    SchemaTypes.NativeAccessInspectionUsersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeAccessInspectionUsersQuery,
    SchemaTypes.NativeAccessInspectionUsersQueryVariables
  >(NativeAccessInspectionUsersDocument, options);
}
// @ts-expect-error
export function useNativeAccessInspectionUsersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeAccessInspectionUsersQuery,
    SchemaTypes.NativeAccessInspectionUsersQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAccessInspectionUsersQuery,
  SchemaTypes.NativeAccessInspectionUsersQueryVariables
>;
export function useNativeAccessInspectionUsersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAccessInspectionUsersQuery,
        SchemaTypes.NativeAccessInspectionUsersQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeAccessInspectionUsersQuery | undefined,
  SchemaTypes.NativeAccessInspectionUsersQueryVariables
>;
export function useNativeAccessInspectionUsersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeAccessInspectionUsersQuery,
        SchemaTypes.NativeAccessInspectionUsersQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeAccessInspectionUsersQuery,
    SchemaTypes.NativeAccessInspectionUsersQueryVariables
  >(NativeAccessInspectionUsersDocument, options);
}
export type NativeAccessInspectionUsersQueryHookResult = ReturnType<typeof useNativeAccessInspectionUsersQuery>;
export type NativeAccessInspectionUsersLazyQueryHookResult = ReturnType<typeof useNativeAccessInspectionUsersLazyQuery>;
export type NativeAccessInspectionUsersSuspenseQueryHookResult = ReturnType<
  typeof useNativeAccessInspectionUsersSuspenseQuery
>;
export type NativeAccessInspectionUsersQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeAccessInspectionUsersQuery,
  SchemaTypes.NativeAccessInspectionUsersQueryVariables
>;
export function refetchNativeAccessInspectionUsersQuery(
  variables: SchemaTypes.NativeAccessInspectionUsersQueryVariables
) {
  return { query: NativeAccessInspectionUsersDocument, variables: variables };
}
export const NativeAccessInspectionDocument = gql`
    mutation NativeAccessInspection($actor: UUID!, $target: UUID!) {
  inspectAccess(actor: $actor, target: $target) {
    privileges
    proofs {
      grantId
      criterion
      origin
      privilege
      path
      basePrivilege
      implicationId
    }
  }
}
    `;
export type NativeAccessInspectionMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeAccessInspectionMutation,
  SchemaTypes.NativeAccessInspectionMutationVariables
>;

/**
 * __useNativeAccessInspectionMutation__
 *
 * To run a mutation, you first call `useNativeAccessInspectionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeAccessInspectionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeAccessInspectionMutation, { data, loading, error }] = useNativeAccessInspectionMutation({
 *   variables: {
 *      actor: // value for 'actor'
 *      target: // value for 'target'
 *   },
 * });
 */
export function useNativeAccessInspectionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeAccessInspectionMutation,
    SchemaTypes.NativeAccessInspectionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeAccessInspectionMutation,
    SchemaTypes.NativeAccessInspectionMutationVariables
  >(NativeAccessInspectionDocument, options);
}
export type NativeAccessInspectionMutationHookResult = ReturnType<typeof useNativeAccessInspectionMutation>;
export type NativeAccessInspectionMutationResult = Apollo.MutationResult<SchemaTypes.NativeAccessInspectionMutation>;
export type NativeAccessInspectionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeAccessInspectionMutation,
  SchemaTypes.NativeAccessInspectionMutationVariables
>;
export const ForumPointersDocument = gql`
    query ForumPointers {
  config {
    pointers {
      forumSpace
      releasesCategory
    }
  }
}
    `;

/**
 * __useForumPointersQuery__
 *
 * To run a query within a React component, call `useForumPointersQuery` and pass it any options that fit your needs.
 * When your component renders, `useForumPointersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useForumPointersQuery({
 *   variables: {
 *   },
 * });
 */
export function useForumPointersQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>(
    ForumPointersDocument,
    options
  );
}
export function useForumPointersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>(
    ForumPointersDocument,
    options
  );
}
// @ts-expect-error
export function useForumPointersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>;
export function useForumPointersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.ForumPointersQuery | undefined, SchemaTypes.ForumPointersQueryVariables>;
export function useForumPointersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.ForumPointersQuery, SchemaTypes.ForumPointersQueryVariables>(
    ForumPointersDocument,
    options
  );
}
export type ForumPointersQueryHookResult = ReturnType<typeof useForumPointersQuery>;
export type ForumPointersLazyQueryHookResult = ReturnType<typeof useForumPointersLazyQuery>;
export type ForumPointersSuspenseQueryHookResult = ReturnType<typeof useForumPointersSuspenseQuery>;
export type ForumPointersQueryResult = Apollo.QueryResult<
  SchemaTypes.ForumPointersQuery,
  SchemaTypes.ForumPointersQueryVariables
>;
export function refetchForumPointersQuery(variables?: SchemaTypes.ForumPointersQueryVariables) {
  return { query: ForumPointersDocument, variables: variables };
}
export const NativeForumDocument = gql`
    query NativeForum($forum: UUID!) {
  node(id: $forum) {
    id
    entityType
    ... on Forum {
      can {
        privileges
      }
      categories {
        id
        entityType
        handle
        archived
        can {
          privileges
        }
        posts {
          ...ForumDiscussionCard
        }
      }
    }
  }
}
    ${ForumDiscussionCardFragmentDoc}
${ActorIdentityFragmentDoc}`;

/**
 * __useNativeForumQuery__
 *
 * To run a query within a React component, call `useNativeForumQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeForumQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeForumQuery({
 *   variables: {
 *      forum: // value for 'forum'
 *   },
 * });
 */
export function useNativeForumQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables> &
    ({ variables: SchemaTypes.NativeForumQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>(
    NativeForumDocument,
    options
  );
}
export function useNativeForumLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>(
    NativeForumDocument,
    options
  );
}
// @ts-expect-error
export function useNativeForumSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>;
export function useNativeForumSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeForumQuery | undefined, SchemaTypes.NativeForumQueryVariables>;
export function useNativeForumSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeForumQuery, SchemaTypes.NativeForumQueryVariables>(
    NativeForumDocument,
    options
  );
}
export type NativeForumQueryHookResult = ReturnType<typeof useNativeForumQuery>;
export type NativeForumLazyQueryHookResult = ReturnType<typeof useNativeForumLazyQuery>;
export type NativeForumSuspenseQueryHookResult = ReturnType<typeof useNativeForumSuspenseQuery>;
export type NativeForumQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeForumQuery,
  SchemaTypes.NativeForumQueryVariables
>;
export function refetchNativeForumQuery(variables: SchemaTypes.NativeForumQueryVariables) {
  return { query: NativeForumDocument, variables: variables };
}
export const NativeForumDiscussionDocument = gql`
    query NativeForumDiscussion($url: String!) {
  resolve(url: $url) {
    state
    node {
      id
      entityType
      ... on Post {
        ...ForumDiscussionCard
        about {
          description
        }
        room {
          can {
            createMessage
            react
            deleteAny
          }
        }
        can {
          update
          delete
          comment
        }
      }
    }
    ancestors {
      id
      entityType
      ... on ForumCategory {
        handle
      }
    }
  }
}
    ${ForumDiscussionCardFragmentDoc}
${ActorIdentityFragmentDoc}`;

/**
 * __useNativeForumDiscussionQuery__
 *
 * To run a query within a React component, call `useNativeForumDiscussionQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeForumDiscussionQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeForumDiscussionQuery({
 *   variables: {
 *      url: // value for 'url'
 *   },
 * });
 */
export function useNativeForumDiscussionQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeForumDiscussionQuery,
    SchemaTypes.NativeForumDiscussionQueryVariables
  > &
    ({ variables: SchemaTypes.NativeForumDiscussionQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeForumDiscussionQuery, SchemaTypes.NativeForumDiscussionQueryVariables>(
    NativeForumDiscussionDocument,
    options
  );
}
export function useNativeForumDiscussionLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeForumDiscussionQuery,
    SchemaTypes.NativeForumDiscussionQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeForumDiscussionQuery, SchemaTypes.NativeForumDiscussionQueryVariables>(
    NativeForumDiscussionDocument,
    options
  );
}
// @ts-expect-error
export function useNativeForumDiscussionSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeForumDiscussionQuery,
    SchemaTypes.NativeForumDiscussionQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeForumDiscussionQuery,
  SchemaTypes.NativeForumDiscussionQueryVariables
>;
export function useNativeForumDiscussionSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeForumDiscussionQuery,
        SchemaTypes.NativeForumDiscussionQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeForumDiscussionQuery | undefined,
  SchemaTypes.NativeForumDiscussionQueryVariables
>;
export function useNativeForumDiscussionSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeForumDiscussionQuery,
        SchemaTypes.NativeForumDiscussionQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeForumDiscussionQuery,
    SchemaTypes.NativeForumDiscussionQueryVariables
  >(NativeForumDiscussionDocument, options);
}
export type NativeForumDiscussionQueryHookResult = ReturnType<typeof useNativeForumDiscussionQuery>;
export type NativeForumDiscussionLazyQueryHookResult = ReturnType<typeof useNativeForumDiscussionLazyQuery>;
export type NativeForumDiscussionSuspenseQueryHookResult = ReturnType<typeof useNativeForumDiscussionSuspenseQuery>;
export type NativeForumDiscussionQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeForumDiscussionQuery,
  SchemaTypes.NativeForumDiscussionQueryVariables
>;
export function refetchNativeForumDiscussionQuery(variables: SchemaTypes.NativeForumDiscussionQueryVariables) {
  return { query: NativeForumDiscussionDocument, variables: variables };
}
export const ForumCreateDiscussionDocument = gql`
    mutation ForumCreateDiscussion($input: CreatePostInput!) {
  createPost(input: $input) {
    node {
      id
      entityType
      ... on Post {
        id
        url
      }
    }
  }
}
    `;
export type ForumCreateDiscussionMutationFn = Apollo.MutationFunction<
  SchemaTypes.ForumCreateDiscussionMutation,
  SchemaTypes.ForumCreateDiscussionMutationVariables
>;

/**
 * __useForumCreateDiscussionMutation__
 *
 * To run a mutation, you first call `useForumCreateDiscussionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useForumCreateDiscussionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [forumCreateDiscussionMutation, { data, loading, error }] = useForumCreateDiscussionMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useForumCreateDiscussionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ForumCreateDiscussionMutation,
    SchemaTypes.ForumCreateDiscussionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ForumCreateDiscussionMutation,
    SchemaTypes.ForumCreateDiscussionMutationVariables
  >(ForumCreateDiscussionDocument, options);
}
export type ForumCreateDiscussionMutationHookResult = ReturnType<typeof useForumCreateDiscussionMutation>;
export type ForumCreateDiscussionMutationResult = Apollo.MutationResult<SchemaTypes.ForumCreateDiscussionMutation>;
export type ForumCreateDiscussionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ForumCreateDiscussionMutation,
  SchemaTypes.ForumCreateDiscussionMutationVariables
>;
export const ForumUpdateDiscussionDocument = gql`
    mutation ForumUpdateDiscussion($id: UUID!, $about: UpdateAboutInput!) {
  updatePost(id: $id, about: $about) {
    node {
      id
      entityType
      ... on Post {
        id
        about {
          displayName
          description
        }
      }
    }
  }
}
    `;
export type ForumUpdateDiscussionMutationFn = Apollo.MutationFunction<
  SchemaTypes.ForumUpdateDiscussionMutation,
  SchemaTypes.ForumUpdateDiscussionMutationVariables
>;

/**
 * __useForumUpdateDiscussionMutation__
 *
 * To run a mutation, you first call `useForumUpdateDiscussionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useForumUpdateDiscussionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [forumUpdateDiscussionMutation, { data, loading, error }] = useForumUpdateDiscussionMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *   },
 * });
 */
export function useForumUpdateDiscussionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ForumUpdateDiscussionMutation,
    SchemaTypes.ForumUpdateDiscussionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ForumUpdateDiscussionMutation,
    SchemaTypes.ForumUpdateDiscussionMutationVariables
  >(ForumUpdateDiscussionDocument, options);
}
export type ForumUpdateDiscussionMutationHookResult = ReturnType<typeof useForumUpdateDiscussionMutation>;
export type ForumUpdateDiscussionMutationResult = Apollo.MutationResult<SchemaTypes.ForumUpdateDiscussionMutation>;
export type ForumUpdateDiscussionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ForumUpdateDiscussionMutation,
  SchemaTypes.ForumUpdateDiscussionMutationVariables
>;
export const ForumMoveDiscussionDocument = gql`
    mutation ForumMoveDiscussion($id: UUID!, $parent: UUID!) {
  movePost(id: $id, parent: $parent) {
    post {
      id
      url
    }
  }
}
    `;
export type ForumMoveDiscussionMutationFn = Apollo.MutationFunction<
  SchemaTypes.ForumMoveDiscussionMutation,
  SchemaTypes.ForumMoveDiscussionMutationVariables
>;

/**
 * __useForumMoveDiscussionMutation__
 *
 * To run a mutation, you first call `useForumMoveDiscussionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useForumMoveDiscussionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [forumMoveDiscussionMutation, { data, loading, error }] = useForumMoveDiscussionMutation({
 *   variables: {
 *      id: // value for 'id'
 *      parent: // value for 'parent'
 *   },
 * });
 */
export function useForumMoveDiscussionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ForumMoveDiscussionMutation,
    SchemaTypes.ForumMoveDiscussionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.ForumMoveDiscussionMutation, SchemaTypes.ForumMoveDiscussionMutationVariables>(
    ForumMoveDiscussionDocument,
    options
  );
}
export type ForumMoveDiscussionMutationHookResult = ReturnType<typeof useForumMoveDiscussionMutation>;
export type ForumMoveDiscussionMutationResult = Apollo.MutationResult<SchemaTypes.ForumMoveDiscussionMutation>;
export type ForumMoveDiscussionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ForumMoveDiscussionMutation,
  SchemaTypes.ForumMoveDiscussionMutationVariables
>;
export const ForumDeleteDiscussionDocument = gql`
    mutation ForumDeleteDiscussion($id: UUID!) {
  deletePost(id: $id) {
    deletedId
  }
}
    `;
export type ForumDeleteDiscussionMutationFn = Apollo.MutationFunction<
  SchemaTypes.ForumDeleteDiscussionMutation,
  SchemaTypes.ForumDeleteDiscussionMutationVariables
>;

/**
 * __useForumDeleteDiscussionMutation__
 *
 * To run a mutation, you first call `useForumDeleteDiscussionMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useForumDeleteDiscussionMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [forumDeleteDiscussionMutation, { data, loading, error }] = useForumDeleteDiscussionMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useForumDeleteDiscussionMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ForumDeleteDiscussionMutation,
    SchemaTypes.ForumDeleteDiscussionMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ForumDeleteDiscussionMutation,
    SchemaTypes.ForumDeleteDiscussionMutationVariables
  >(ForumDeleteDiscussionDocument, options);
}
export type ForumDeleteDiscussionMutationHookResult = ReturnType<typeof useForumDeleteDiscussionMutation>;
export type ForumDeleteDiscussionMutationResult = Apollo.MutationResult<SchemaTypes.ForumDeleteDiscussionMutation>;
export type ForumDeleteDiscussionMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ForumDeleteDiscussionMutation,
  SchemaTypes.ForumDeleteDiscussionMutationVariables
>;
export const ForumDiscussionCreatedDocument = gql`
    subscription ForumDiscussionCreated($forum: UUID!) {
  forumDiscussionCreated(forum: $forum) {
    ...ForumDiscussionCard
  }
}
    ${ForumDiscussionCardFragmentDoc}
${ActorIdentityFragmentDoc}`;

/**
 * __useForumDiscussionCreatedSubscription__
 *
 * To run a query within a React component, call `useForumDiscussionCreatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useForumDiscussionCreatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useForumDiscussionCreatedSubscription({
 *   variables: {
 *      forum: // value for 'forum'
 *   },
 * });
 */
export function useForumDiscussionCreatedSubscription(
  baseOptions: Apollo.SubscriptionHookOptions<
    SchemaTypes.ForumDiscussionCreatedSubscription,
    SchemaTypes.ForumDiscussionCreatedSubscriptionVariables
  > &
    ({ variables: SchemaTypes.ForumDiscussionCreatedSubscriptionVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useSubscription<
    SchemaTypes.ForumDiscussionCreatedSubscription,
    SchemaTypes.ForumDiscussionCreatedSubscriptionVariables
  >(ForumDiscussionCreatedDocument, options);
}
export type ForumDiscussionCreatedSubscriptionHookResult = ReturnType<typeof useForumDiscussionCreatedSubscription>;
export type ForumDiscussionCreatedSubscriptionResult =
  Apollo.SubscriptionResult<SchemaTypes.ForumDiscussionCreatedSubscription>;
export const NativeOrganizationEditDocument = gql`
    query NativeOrganizationEdit($id: UUID!) {
  node(id: $id) {
    __typename
    ... on Organization {
      id
      handle
      legalName
      domain
      website
      contactEmail
      about {
        displayName
        tagline
        description
        location
      }
      links {
        id
        role
        uri
        title
        description
        file {
          id
        }
      }
      can {
        privileges
      }
    }
  }
}
    `;

/**
 * __useNativeOrganizationEditQuery__
 *
 * To run a query within a React component, call `useNativeOrganizationEditQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeOrganizationEditQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeOrganizationEditQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeOrganizationEditQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeOrganizationEditQuery,
    SchemaTypes.NativeOrganizationEditQueryVariables
  > &
    ({ variables: SchemaTypes.NativeOrganizationEditQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeOrganizationEditQuery, SchemaTypes.NativeOrganizationEditQueryVariables>(
    NativeOrganizationEditDocument,
    options
  );
}
export function useNativeOrganizationEditLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeOrganizationEditQuery,
    SchemaTypes.NativeOrganizationEditQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeOrganizationEditQuery, SchemaTypes.NativeOrganizationEditQueryVariables>(
    NativeOrganizationEditDocument,
    options
  );
}
// @ts-expect-error
export function useNativeOrganizationEditSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeOrganizationEditQuery,
    SchemaTypes.NativeOrganizationEditQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeOrganizationEditQuery,
  SchemaTypes.NativeOrganizationEditQueryVariables
>;
export function useNativeOrganizationEditSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeOrganizationEditQuery,
        SchemaTypes.NativeOrganizationEditQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeOrganizationEditQuery | undefined,
  SchemaTypes.NativeOrganizationEditQueryVariables
>;
export function useNativeOrganizationEditSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeOrganizationEditQuery,
        SchemaTypes.NativeOrganizationEditQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeOrganizationEditQuery,
    SchemaTypes.NativeOrganizationEditQueryVariables
  >(NativeOrganizationEditDocument, options);
}
export type NativeOrganizationEditQueryHookResult = ReturnType<typeof useNativeOrganizationEditQuery>;
export type NativeOrganizationEditLazyQueryHookResult = ReturnType<typeof useNativeOrganizationEditLazyQuery>;
export type NativeOrganizationEditSuspenseQueryHookResult = ReturnType<typeof useNativeOrganizationEditSuspenseQuery>;
export type NativeOrganizationEditQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeOrganizationEditQuery,
  SchemaTypes.NativeOrganizationEditQueryVariables
>;
export function refetchNativeOrganizationEditQuery(variables: SchemaTypes.NativeOrganizationEditQueryVariables) {
  return { query: NativeOrganizationEditDocument, variables: variables };
}
export const V2OrganizationMembershipsTabDocument = gql`
    query V2OrganizationMembershipsTab($id: UUID!) {
  node(id: $id) {
    id
    ... on Organization {
      spacesLed {
        status
        ...SettingsMembershipSpace
      }
      spacesMemberOf {
        status
        ...SettingsMembershipSpace
      }
    }
  }
}
    ${SettingsMembershipSpaceFragmentDoc}
${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2OrganizationMembershipsTabQuery__
 *
 * To run a query within a React component, call `useV2OrganizationMembershipsTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2OrganizationMembershipsTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2OrganizationMembershipsTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2OrganizationMembershipsTabQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2OrganizationMembershipsTabQuery,
    SchemaTypes.V2OrganizationMembershipsTabQueryVariables
  > &
    ({ variables: SchemaTypes.V2OrganizationMembershipsTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2OrganizationMembershipsTabQuery,
    SchemaTypes.V2OrganizationMembershipsTabQueryVariables
  >(V2OrganizationMembershipsTabDocument, options);
}
export function useV2OrganizationMembershipsTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2OrganizationMembershipsTabQuery,
    SchemaTypes.V2OrganizationMembershipsTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2OrganizationMembershipsTabQuery,
    SchemaTypes.V2OrganizationMembershipsTabQueryVariables
  >(V2OrganizationMembershipsTabDocument, options);
}
// @ts-expect-error
export function useV2OrganizationMembershipsTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2OrganizationMembershipsTabQuery,
    SchemaTypes.V2OrganizationMembershipsTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationMembershipsTabQuery,
  SchemaTypes.V2OrganizationMembershipsTabQueryVariables
>;
export function useV2OrganizationMembershipsTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationMembershipsTabQuery,
        SchemaTypes.V2OrganizationMembershipsTabQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationMembershipsTabQuery | undefined,
  SchemaTypes.V2OrganizationMembershipsTabQueryVariables
>;
export function useV2OrganizationMembershipsTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationMembershipsTabQuery,
        SchemaTypes.V2OrganizationMembershipsTabQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2OrganizationMembershipsTabQuery,
    SchemaTypes.V2OrganizationMembershipsTabQueryVariables
  >(V2OrganizationMembershipsTabDocument, options);
}
export type V2OrganizationMembershipsTabQueryHookResult = ReturnType<typeof useV2OrganizationMembershipsTabQuery>;
export type V2OrganizationMembershipsTabLazyQueryHookResult = ReturnType<
  typeof useV2OrganizationMembershipsTabLazyQuery
>;
export type V2OrganizationMembershipsTabSuspenseQueryHookResult = ReturnType<
  typeof useV2OrganizationMembershipsTabSuspenseQuery
>;
export type V2OrganizationMembershipsTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2OrganizationMembershipsTabQuery,
  SchemaTypes.V2OrganizationMembershipsTabQueryVariables
>;
export function refetchV2OrganizationMembershipsTabQuery(
  variables: SchemaTypes.V2OrganizationMembershipsTabQueryVariables
) {
  return { query: V2OrganizationMembershipsTabDocument, variables: variables };
}
export const V2OrganizationMembersDocument = gql`
    query V2OrganizationMembers($id: UUID!, $first: Int!, $after: String) {
  members(resource: $id, actorType: "user", first: $first, after: $after) {
    edges {
      node {
        roles
        actor {
          ...SpaceCommunityActor
          about {
            location
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    ${SpaceCommunityActorFragmentDoc}`;

/**
 * __useV2OrganizationMembersQuery__
 *
 * To run a query within a React component, call `useV2OrganizationMembersQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2OrganizationMembersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2OrganizationMembersQuery({
 *   variables: {
 *      id: // value for 'id'
 *      first: // value for 'first'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useV2OrganizationMembersQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2OrganizationMembersQuery,
    SchemaTypes.V2OrganizationMembersQueryVariables
  > &
    ({ variables: SchemaTypes.V2OrganizationMembersQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2OrganizationMembersQuery, SchemaTypes.V2OrganizationMembersQueryVariables>(
    V2OrganizationMembersDocument,
    options
  );
}
export function useV2OrganizationMembersLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2OrganizationMembersQuery,
    SchemaTypes.V2OrganizationMembersQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2OrganizationMembersQuery, SchemaTypes.V2OrganizationMembersQueryVariables>(
    V2OrganizationMembersDocument,
    options
  );
}
// @ts-expect-error
export function useV2OrganizationMembersSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2OrganizationMembersQuery,
    SchemaTypes.V2OrganizationMembersQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationMembersQuery,
  SchemaTypes.V2OrganizationMembersQueryVariables
>;
export function useV2OrganizationMembersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationMembersQuery,
        SchemaTypes.V2OrganizationMembersQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationMembersQuery | undefined,
  SchemaTypes.V2OrganizationMembersQueryVariables
>;
export function useV2OrganizationMembersSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationMembersQuery,
        SchemaTypes.V2OrganizationMembersQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2OrganizationMembersQuery,
    SchemaTypes.V2OrganizationMembersQueryVariables
  >(V2OrganizationMembersDocument, options);
}
export type V2OrganizationMembersQueryHookResult = ReturnType<typeof useV2OrganizationMembersQuery>;
export type V2OrganizationMembersLazyQueryHookResult = ReturnType<typeof useV2OrganizationMembersLazyQuery>;
export type V2OrganizationMembersSuspenseQueryHookResult = ReturnType<typeof useV2OrganizationMembersSuspenseQuery>;
export type V2OrganizationMembersQueryResult = Apollo.QueryResult<
  SchemaTypes.V2OrganizationMembersQuery,
  SchemaTypes.V2OrganizationMembersQueryVariables
>;
export function refetchV2OrganizationMembersQuery(variables: SchemaTypes.V2OrganizationMembersQueryVariables) {
  return { query: V2OrganizationMembersDocument, variables: variables };
}
export const V2OrganizationProfileTabDocument = gql`
    query V2OrganizationProfileTab($id: UUID!) {
  node(id: $id) {
    id
    ... on Organization {
      handle
      legalName
      domain
      website
      contactEmail
      tags
      capabilities
      verification
      can {
        privileges
      }
      about {
        displayName
        tagline
        description
        location
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      links {
        id
        role
        uri
        title
        description
        file {
          id
        }
      }
    }
  }
  config {
    storage {
      maxFileSize
      allowedMime
    }
    visualConstraints {
      name
      aspectRatio
      minWidth
      maxWidth
      minHeight
      maxHeight
    }
  }
}
    `;

/**
 * __useV2OrganizationProfileTabQuery__
 *
 * To run a query within a React component, call `useV2OrganizationProfileTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2OrganizationProfileTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2OrganizationProfileTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2OrganizationProfileTabQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2OrganizationProfileTabQuery,
    SchemaTypes.V2OrganizationProfileTabQueryVariables
  > &
    ({ variables: SchemaTypes.V2OrganizationProfileTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2OrganizationProfileTabQuery, SchemaTypes.V2OrganizationProfileTabQueryVariables>(
    V2OrganizationProfileTabDocument,
    options
  );
}
export function useV2OrganizationProfileTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2OrganizationProfileTabQuery,
    SchemaTypes.V2OrganizationProfileTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2OrganizationProfileTabQuery,
    SchemaTypes.V2OrganizationProfileTabQueryVariables
  >(V2OrganizationProfileTabDocument, options);
}
// @ts-expect-error
export function useV2OrganizationProfileTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2OrganizationProfileTabQuery,
    SchemaTypes.V2OrganizationProfileTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationProfileTabQuery,
  SchemaTypes.V2OrganizationProfileTabQueryVariables
>;
export function useV2OrganizationProfileTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationProfileTabQuery,
        SchemaTypes.V2OrganizationProfileTabQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationProfileTabQuery | undefined,
  SchemaTypes.V2OrganizationProfileTabQueryVariables
>;
export function useV2OrganizationProfileTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationProfileTabQuery,
        SchemaTypes.V2OrganizationProfileTabQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2OrganizationProfileTabQuery,
    SchemaTypes.V2OrganizationProfileTabQueryVariables
  >(V2OrganizationProfileTabDocument, options);
}
export type V2OrganizationProfileTabQueryHookResult = ReturnType<typeof useV2OrganizationProfileTabQuery>;
export type V2OrganizationProfileTabLazyQueryHookResult = ReturnType<typeof useV2OrganizationProfileTabLazyQuery>;
export type V2OrganizationProfileTabSuspenseQueryHookResult = ReturnType<
  typeof useV2OrganizationProfileTabSuspenseQuery
>;
export type V2OrganizationProfileTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2OrganizationProfileTabQuery,
  SchemaTypes.V2OrganizationProfileTabQueryVariables
>;
export function refetchV2OrganizationProfileTabQuery(variables: SchemaTypes.V2OrganizationProfileTabQueryVariables) {
  return { query: V2OrganizationProfileTabDocument, variables: variables };
}
export const V2OrganizationSettingsDocument = gql`
    query V2OrganizationSettings($id: UUID!) {
  node(id: $id) {
    id
    ... on Organization {
      settings
    }
  }
}
    `;

/**
 * __useV2OrganizationSettingsQuery__
 *
 * To run a query within a React component, call `useV2OrganizationSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2OrganizationSettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2OrganizationSettingsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2OrganizationSettingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2OrganizationSettingsQuery,
    SchemaTypes.V2OrganizationSettingsQueryVariables
  > &
    ({ variables: SchemaTypes.V2OrganizationSettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2OrganizationSettingsQuery, SchemaTypes.V2OrganizationSettingsQueryVariables>(
    V2OrganizationSettingsDocument,
    options
  );
}
export function useV2OrganizationSettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2OrganizationSettingsQuery,
    SchemaTypes.V2OrganizationSettingsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2OrganizationSettingsQuery, SchemaTypes.V2OrganizationSettingsQueryVariables>(
    V2OrganizationSettingsDocument,
    options
  );
}
// @ts-expect-error
export function useV2OrganizationSettingsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2OrganizationSettingsQuery,
    SchemaTypes.V2OrganizationSettingsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationSettingsQuery,
  SchemaTypes.V2OrganizationSettingsQueryVariables
>;
export function useV2OrganizationSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationSettingsQuery,
        SchemaTypes.V2OrganizationSettingsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationSettingsQuery | undefined,
  SchemaTypes.V2OrganizationSettingsQueryVariables
>;
export function useV2OrganizationSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationSettingsQuery,
        SchemaTypes.V2OrganizationSettingsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2OrganizationSettingsQuery,
    SchemaTypes.V2OrganizationSettingsQueryVariables
  >(V2OrganizationSettingsDocument, options);
}
export type V2OrganizationSettingsQueryHookResult = ReturnType<typeof useV2OrganizationSettingsQuery>;
export type V2OrganizationSettingsLazyQueryHookResult = ReturnType<typeof useV2OrganizationSettingsLazyQuery>;
export type V2OrganizationSettingsSuspenseQueryHookResult = ReturnType<typeof useV2OrganizationSettingsSuspenseQuery>;
export type V2OrganizationSettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2OrganizationSettingsQuery,
  SchemaTypes.V2OrganizationSettingsQueryVariables
>;
export function refetchV2OrganizationSettingsQuery(variables: SchemaTypes.V2OrganizationSettingsQueryVariables) {
  return { query: V2OrganizationSettingsDocument, variables: variables };
}
export const V2SetOrganizationSecondFactorDocument = gql`
    mutation V2SetOrganizationSecondFactor($id: UUID!, $required: Boolean!) {
  setSecondFactorRequirement(id: $id, required: $required)
}
    `;
export type V2SetOrganizationSecondFactorMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SetOrganizationSecondFactorMutation,
  SchemaTypes.V2SetOrganizationSecondFactorMutationVariables
>;

/**
 * __useV2SetOrganizationSecondFactorMutation__
 *
 * To run a mutation, you first call `useV2SetOrganizationSecondFactorMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SetOrganizationSecondFactorMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SetOrganizationSecondFactorMutation, { data, loading, error }] = useV2SetOrganizationSecondFactorMutation({
 *   variables: {
 *      id: // value for 'id'
 *      required: // value for 'required'
 *   },
 * });
 */
export function useV2SetOrganizationSecondFactorMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SetOrganizationSecondFactorMutation,
    SchemaTypes.V2SetOrganizationSecondFactorMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2SetOrganizationSecondFactorMutation,
    SchemaTypes.V2SetOrganizationSecondFactorMutationVariables
  >(V2SetOrganizationSecondFactorDocument, options);
}
export type V2SetOrganizationSecondFactorMutationHookResult = ReturnType<
  typeof useV2SetOrganizationSecondFactorMutation
>;
export type V2SetOrganizationSecondFactorMutationResult =
  Apollo.MutationResult<SchemaTypes.V2SetOrganizationSecondFactorMutation>;
export type V2SetOrganizationSecondFactorMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SetOrganizationSecondFactorMutation,
  SchemaTypes.V2SetOrganizationSecondFactorMutationVariables
>;
export const V2SaveOrganizationSettingsDocument = gql`
    mutation V2SaveOrganizationSettings($id: UUID!, $value: JSON!) {
  setSettings(id: $id, namespace: "core", name: "org_settings", value: $value) {
    id
    settings
  }
}
    `;
export type V2SaveOrganizationSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SaveOrganizationSettingsMutation,
  SchemaTypes.V2SaveOrganizationSettingsMutationVariables
>;

/**
 * __useV2SaveOrganizationSettingsMutation__
 *
 * To run a mutation, you first call `useV2SaveOrganizationSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SaveOrganizationSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SaveOrganizationSettingsMutation, { data, loading, error }] = useV2SaveOrganizationSettingsMutation({
 *   variables: {
 *      id: // value for 'id'
 *      value: // value for 'value'
 *   },
 * });
 */
export function useV2SaveOrganizationSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SaveOrganizationSettingsMutation,
    SchemaTypes.V2SaveOrganizationSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2SaveOrganizationSettingsMutation,
    SchemaTypes.V2SaveOrganizationSettingsMutationVariables
  >(V2SaveOrganizationSettingsDocument, options);
}
export type V2SaveOrganizationSettingsMutationHookResult = ReturnType<typeof useV2SaveOrganizationSettingsMutation>;
export type V2SaveOrganizationSettingsMutationResult =
  Apollo.MutationResult<SchemaTypes.V2SaveOrganizationSettingsMutation>;
export type V2SaveOrganizationSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SaveOrganizationSettingsMutation,
  SchemaTypes.V2SaveOrganizationSettingsMutationVariables
>;
export const SpaceSettingsAboutDocument = gql`
    query SpaceSettingsAbout($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ... on Space {
      tags
      about {
        displayName
        tagline
        description
        location
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
        banner: facets(namespace: "profile", names: ["banner"]) {
          namespace
          name
          value
        }
        card: facets(namespace: "profile", names: ["card"]) {
          namespace
          name
          value
        }
        facets(namespace: "core") {
          namespace
          name
          value
        }
      }
      links {
        id
        role
        uri
        title
        description
        sortOrder
      }
    }
  }
  config {
    visualConstraints {
      name
      minWidth
      maxWidth
      minHeight
      maxHeight
      aspectRatio
      minAspectRatio
      maxAspectRatio
    }
  }
}
    `;

/**
 * __useSpaceSettingsAboutQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsAboutQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsAboutQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsAboutQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsAboutQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsAboutQuery,
    SchemaTypes.SpaceSettingsAboutQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsAboutQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceSettingsAboutQuery, SchemaTypes.SpaceSettingsAboutQueryVariables>(
    SpaceSettingsAboutDocument,
    options
  );
}
export function useSpaceSettingsAboutLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsAboutQuery,
    SchemaTypes.SpaceSettingsAboutQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceSettingsAboutQuery, SchemaTypes.SpaceSettingsAboutQueryVariables>(
    SpaceSettingsAboutDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceSettingsAboutSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsAboutQuery,
    SchemaTypes.SpaceSettingsAboutQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceSettingsAboutQuery, SchemaTypes.SpaceSettingsAboutQueryVariables>;
export function useSpaceSettingsAboutSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceSettingsAboutQuery, SchemaTypes.SpaceSettingsAboutQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsAboutQuery | undefined,
  SchemaTypes.SpaceSettingsAboutQueryVariables
>;
export function useSpaceSettingsAboutSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceSettingsAboutQuery, SchemaTypes.SpaceSettingsAboutQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceSettingsAboutQuery, SchemaTypes.SpaceSettingsAboutQueryVariables>(
    SpaceSettingsAboutDocument,
    options
  );
}
export type SpaceSettingsAboutQueryHookResult = ReturnType<typeof useSpaceSettingsAboutQuery>;
export type SpaceSettingsAboutLazyQueryHookResult = ReturnType<typeof useSpaceSettingsAboutLazyQuery>;
export type SpaceSettingsAboutSuspenseQueryHookResult = ReturnType<typeof useSpaceSettingsAboutSuspenseQuery>;
export type SpaceSettingsAboutQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsAboutQuery,
  SchemaTypes.SpaceSettingsAboutQueryVariables
>;
export function refetchSpaceSettingsAboutQuery(variables: SchemaTypes.SpaceSettingsAboutQueryVariables) {
  return { query: SpaceSettingsAboutDocument, variables: variables };
}
export const SpaceSettingsUpdateAboutDocument = gql`
    mutation SpaceSettingsUpdateAbout($id: UUID!, $about: UpdateAboutInput, $tags: [String!]) {
  updateSpace(id: $id, about: $about, tags: $tags) {
    id
  }
}
    `;
export type SpaceSettingsUpdateAboutMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpdateAboutMutation,
  SchemaTypes.SpaceSettingsUpdateAboutMutationVariables
>;

/**
 * __useSpaceSettingsUpdateAboutMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpdateAboutMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpdateAboutMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpdateAboutMutation, { data, loading, error }] = useSpaceSettingsUpdateAboutMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      tags: // value for 'tags'
 *   },
 * });
 */
export function useSpaceSettingsUpdateAboutMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpdateAboutMutation,
    SchemaTypes.SpaceSettingsUpdateAboutMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpdateAboutMutation,
    SchemaTypes.SpaceSettingsUpdateAboutMutationVariables
  >(SpaceSettingsUpdateAboutDocument, options);
}
export type SpaceSettingsUpdateAboutMutationHookResult = ReturnType<typeof useSpaceSettingsUpdateAboutMutation>;
export type SpaceSettingsUpdateAboutMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsUpdateAboutMutation>;
export type SpaceSettingsUpdateAboutMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpdateAboutMutation,
  SchemaTypes.SpaceSettingsUpdateAboutMutationVariables
>;
export const SpaceSettingsUpsertLinkDocument = gql`
    mutation SpaceSettingsUpsertLink($owner: UUID!, $id: UUID, $role: String!, $uri: String!, $title: String, $description: String) {
  upsertLink(
    owner: $owner
    id: $id
    role: $role
    uri: $uri
    title: $title
    description: $description
  ) {
    id
    entityType
  }
}
    `;
export type SpaceSettingsUpsertLinkMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpsertLinkMutation,
  SchemaTypes.SpaceSettingsUpsertLinkMutationVariables
>;

/**
 * __useSpaceSettingsUpsertLinkMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpsertLinkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpsertLinkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpsertLinkMutation, { data, loading, error }] = useSpaceSettingsUpsertLinkMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      id: // value for 'id'
 *      role: // value for 'role'
 *      uri: // value for 'uri'
 *      title: // value for 'title'
 *      description: // value for 'description'
 *   },
 * });
 */
export function useSpaceSettingsUpsertLinkMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpsertLinkMutation,
    SchemaTypes.SpaceSettingsUpsertLinkMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpsertLinkMutation,
    SchemaTypes.SpaceSettingsUpsertLinkMutationVariables
  >(SpaceSettingsUpsertLinkDocument, options);
}
export type SpaceSettingsUpsertLinkMutationHookResult = ReturnType<typeof useSpaceSettingsUpsertLinkMutation>;
export type SpaceSettingsUpsertLinkMutationResult = Apollo.MutationResult<SchemaTypes.SpaceSettingsUpsertLinkMutation>;
export type SpaceSettingsUpsertLinkMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpsertLinkMutation,
  SchemaTypes.SpaceSettingsUpsertLinkMutationVariables
>;
export const SpaceSettingsDeleteLinkDocument = gql`
    mutation SpaceSettingsDeleteLink($id: UUID!) {
  deleteLink(id: $id) {
    id
    entityType
  }
}
    `;
export type SpaceSettingsDeleteLinkMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsDeleteLinkMutation,
  SchemaTypes.SpaceSettingsDeleteLinkMutationVariables
>;

/**
 * __useSpaceSettingsDeleteLinkMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsDeleteLinkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsDeleteLinkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsDeleteLinkMutation, { data, loading, error }] = useSpaceSettingsDeleteLinkMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsDeleteLinkMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsDeleteLinkMutation,
    SchemaTypes.SpaceSettingsDeleteLinkMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsDeleteLinkMutation,
    SchemaTypes.SpaceSettingsDeleteLinkMutationVariables
  >(SpaceSettingsDeleteLinkDocument, options);
}
export type SpaceSettingsDeleteLinkMutationHookResult = ReturnType<typeof useSpaceSettingsDeleteLinkMutation>;
export type SpaceSettingsDeleteLinkMutationResult = Apollo.MutationResult<SchemaTypes.SpaceSettingsDeleteLinkMutation>;
export type SpaceSettingsDeleteLinkMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsDeleteLinkMutation,
  SchemaTypes.SpaceSettingsDeleteLinkMutationVariables
>;
export const SpaceSettingsAddClassificationDocument = gql`
    mutation SpaceSettingsAddClassification($space: UUID!, $template: UUID!, $label: String) {
  addClassification(space: $space, template: $template, label: $label) {
    node {
      id
      entityType
    }
  }
}
    `;
export type SpaceSettingsAddClassificationMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsAddClassificationMutation,
  SchemaTypes.SpaceSettingsAddClassificationMutationVariables
>;

/**
 * __useSpaceSettingsAddClassificationMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsAddClassificationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsAddClassificationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsAddClassificationMutation, { data, loading, error }] = useSpaceSettingsAddClassificationMutation({
 *   variables: {
 *      space: // value for 'space'
 *      template: // value for 'template'
 *      label: // value for 'label'
 *   },
 * });
 */
export function useSpaceSettingsAddClassificationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsAddClassificationMutation,
    SchemaTypes.SpaceSettingsAddClassificationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsAddClassificationMutation,
    SchemaTypes.SpaceSettingsAddClassificationMutationVariables
  >(SpaceSettingsAddClassificationDocument, options);
}
export type SpaceSettingsAddClassificationMutationHookResult = ReturnType<
  typeof useSpaceSettingsAddClassificationMutation
>;
export type SpaceSettingsAddClassificationMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsAddClassificationMutation>;
export type SpaceSettingsAddClassificationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsAddClassificationMutation,
  SchemaTypes.SpaceSettingsAddClassificationMutationVariables
>;
export const SpaceSettingsUpdateClassificationDocument = gql`
    mutation SpaceSettingsUpdateClassification($id: UUID!, $settings: JSON, $selected: [UUID!]) {
  updateClassification(id: $id, settings: $settings, selected: $selected) {
    id
  }
}
    `;
export type SpaceSettingsUpdateClassificationMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpdateClassificationMutation,
  SchemaTypes.SpaceSettingsUpdateClassificationMutationVariables
>;

/**
 * __useSpaceSettingsUpdateClassificationMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpdateClassificationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpdateClassificationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpdateClassificationMutation, { data, loading, error }] = useSpaceSettingsUpdateClassificationMutation({
 *   variables: {
 *      id: // value for 'id'
 *      settings: // value for 'settings'
 *      selected: // value for 'selected'
 *   },
 * });
 */
export function useSpaceSettingsUpdateClassificationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpdateClassificationMutation,
    SchemaTypes.SpaceSettingsUpdateClassificationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpdateClassificationMutation,
    SchemaTypes.SpaceSettingsUpdateClassificationMutationVariables
  >(SpaceSettingsUpdateClassificationDocument, options);
}
export type SpaceSettingsUpdateClassificationMutationHookResult = ReturnType<
  typeof useSpaceSettingsUpdateClassificationMutation
>;
export type SpaceSettingsUpdateClassificationMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsUpdateClassificationMutation>;
export type SpaceSettingsUpdateClassificationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpdateClassificationMutation,
  SchemaTypes.SpaceSettingsUpdateClassificationMutationVariables
>;
export const SpaceSettingsRemoveClassificationDocument = gql`
    mutation SpaceSettingsRemoveClassification($id: UUID!) {
  removeClassification(id: $id) {
    id
  }
}
    `;
export type SpaceSettingsRemoveClassificationMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsRemoveClassificationMutation,
  SchemaTypes.SpaceSettingsRemoveClassificationMutationVariables
>;

/**
 * __useSpaceSettingsRemoveClassificationMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsRemoveClassificationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsRemoveClassificationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsRemoveClassificationMutation, { data, loading, error }] = useSpaceSettingsRemoveClassificationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsRemoveClassificationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsRemoveClassificationMutation,
    SchemaTypes.SpaceSettingsRemoveClassificationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsRemoveClassificationMutation,
    SchemaTypes.SpaceSettingsRemoveClassificationMutationVariables
  >(SpaceSettingsRemoveClassificationDocument, options);
}
export type SpaceSettingsRemoveClassificationMutationHookResult = ReturnType<
  typeof useSpaceSettingsRemoveClassificationMutation
>;
export type SpaceSettingsRemoveClassificationMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsRemoveClassificationMutation>;
export type SpaceSettingsRemoveClassificationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsRemoveClassificationMutation,
  SchemaTypes.SpaceSettingsRemoveClassificationMutationVariables
>;
export const NativeSpaceClassificationTemplatesDocument = gql`
    query NativeSpaceClassificationTemplates($space: UUID!) {
  templates(scope: $space, kind: CLASSIFICATION) {
    ...ClassificationPickerTemplate
  }
}
    ${ClassificationPickerTemplateFragmentDoc}`;

/**
 * __useNativeSpaceClassificationTemplatesQuery__
 *
 * To run a query within a React component, call `useNativeSpaceClassificationTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeSpaceClassificationTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeSpaceClassificationTemplatesQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useNativeSpaceClassificationTemplatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeSpaceClassificationTemplatesQuery,
    SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
  > &
    ({ variables: SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeSpaceClassificationTemplatesQuery,
    SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
  >(NativeSpaceClassificationTemplatesDocument, options);
}
export function useNativeSpaceClassificationTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeSpaceClassificationTemplatesQuery,
    SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeSpaceClassificationTemplatesQuery,
    SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
  >(NativeSpaceClassificationTemplatesDocument, options);
}
// @ts-expect-error
export function useNativeSpaceClassificationTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeSpaceClassificationTemplatesQuery,
    SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSpaceClassificationTemplatesQuery,
  SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
>;
export function useNativeSpaceClassificationTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeSpaceClassificationTemplatesQuery,
        SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeSpaceClassificationTemplatesQuery | undefined,
  SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
>;
export function useNativeSpaceClassificationTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeSpaceClassificationTemplatesQuery,
        SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeSpaceClassificationTemplatesQuery,
    SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
  >(NativeSpaceClassificationTemplatesDocument, options);
}
export type NativeSpaceClassificationTemplatesQueryHookResult = ReturnType<
  typeof useNativeSpaceClassificationTemplatesQuery
>;
export type NativeSpaceClassificationTemplatesLazyQueryHookResult = ReturnType<
  typeof useNativeSpaceClassificationTemplatesLazyQuery
>;
export type NativeSpaceClassificationTemplatesSuspenseQueryHookResult = ReturnType<
  typeof useNativeSpaceClassificationTemplatesSuspenseQuery
>;
export type NativeSpaceClassificationTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeSpaceClassificationTemplatesQuery,
  SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
>;
export function refetchNativeSpaceClassificationTemplatesQuery(
  variables: SchemaTypes.NativeSpaceClassificationTemplatesQueryVariables
) {
  return { query: NativeSpaceClassificationTemplatesDocument, variables: variables };
}
export const NativeLibraryClassificationTemplatesDocument = gql`
    query NativeLibraryClassificationTemplates($after: String) {
  library(
    filter: {itemType: TEMPLATE, kinds: [CLASSIFICATION]}
    first: 500
    after: $after
  ) {
    edges {
      cursor
      node {
        __typename
        ... on Template {
          ...ClassificationPickerTemplate
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}
    ${ClassificationPickerTemplateFragmentDoc}`;

/**
 * __useNativeLibraryClassificationTemplatesQuery__
 *
 * To run a query within a React component, call `useNativeLibraryClassificationTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeLibraryClassificationTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeLibraryClassificationTemplatesQuery({
 *   variables: {
 *      after: // value for 'after'
 *   },
 * });
 */
export function useNativeLibraryClassificationTemplatesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.NativeLibraryClassificationTemplatesQuery,
    SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.NativeLibraryClassificationTemplatesQuery,
    SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
  >(NativeLibraryClassificationTemplatesDocument, options);
}
export function useNativeLibraryClassificationTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeLibraryClassificationTemplatesQuery,
    SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.NativeLibraryClassificationTemplatesQuery,
    SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
  >(NativeLibraryClassificationTemplatesDocument, options);
}
// @ts-expect-error
export function useNativeLibraryClassificationTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeLibraryClassificationTemplatesQuery,
    SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLibraryClassificationTemplatesQuery,
  SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
>;
export function useNativeLibraryClassificationTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLibraryClassificationTemplatesQuery,
        SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeLibraryClassificationTemplatesQuery | undefined,
  SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
>;
export function useNativeLibraryClassificationTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeLibraryClassificationTemplatesQuery,
        SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeLibraryClassificationTemplatesQuery,
    SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
  >(NativeLibraryClassificationTemplatesDocument, options);
}
export type NativeLibraryClassificationTemplatesQueryHookResult = ReturnType<
  typeof useNativeLibraryClassificationTemplatesQuery
>;
export type NativeLibraryClassificationTemplatesLazyQueryHookResult = ReturnType<
  typeof useNativeLibraryClassificationTemplatesLazyQuery
>;
export type NativeLibraryClassificationTemplatesSuspenseQueryHookResult = ReturnType<
  typeof useNativeLibraryClassificationTemplatesSuspenseQuery
>;
export type NativeLibraryClassificationTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeLibraryClassificationTemplatesQuery,
  SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
>;
export function refetchNativeLibraryClassificationTemplatesQuery(
  variables?: SchemaTypes.NativeLibraryClassificationTemplatesQueryVariables
) {
  return { query: NativeLibraryClassificationTemplatesDocument, variables: variables };
}
export const SpaceSettingsAccountDocument = gql`
    query SpaceSettingsAccount($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ... on Space {
      url
      status
      host {
        id
        actorType
        about {
          displayName
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
      }
      planAssignments {
        id
        expiresAt
        plan {
          id
          name
          scope
          sortOrder
        }
      }
      can {
        delete
      }
    }
  }
}
    `;

/**
 * __useSpaceSettingsAccountQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsAccountQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsAccountQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsAccountQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsAccountQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsAccountQuery,
    SchemaTypes.SpaceSettingsAccountQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsAccountQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceSettingsAccountQuery, SchemaTypes.SpaceSettingsAccountQueryVariables>(
    SpaceSettingsAccountDocument,
    options
  );
}
export function useSpaceSettingsAccountLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsAccountQuery,
    SchemaTypes.SpaceSettingsAccountQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceSettingsAccountQuery, SchemaTypes.SpaceSettingsAccountQueryVariables>(
    SpaceSettingsAccountDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceSettingsAccountSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsAccountQuery,
    SchemaTypes.SpaceSettingsAccountQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceSettingsAccountQuery, SchemaTypes.SpaceSettingsAccountQueryVariables>;
export function useSpaceSettingsAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsAccountQuery,
        SchemaTypes.SpaceSettingsAccountQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsAccountQuery | undefined,
  SchemaTypes.SpaceSettingsAccountQueryVariables
>;
export function useSpaceSettingsAccountSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsAccountQuery,
        SchemaTypes.SpaceSettingsAccountQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceSettingsAccountQuery, SchemaTypes.SpaceSettingsAccountQueryVariables>(
    SpaceSettingsAccountDocument,
    options
  );
}
export type SpaceSettingsAccountQueryHookResult = ReturnType<typeof useSpaceSettingsAccountQuery>;
export type SpaceSettingsAccountLazyQueryHookResult = ReturnType<typeof useSpaceSettingsAccountLazyQuery>;
export type SpaceSettingsAccountSuspenseQueryHookResult = ReturnType<typeof useSpaceSettingsAccountSuspenseQuery>;
export type SpaceSettingsAccountQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsAccountQuery,
  SchemaTypes.SpaceSettingsAccountQueryVariables
>;
export function refetchSpaceSettingsAccountQuery(variables: SchemaTypes.SpaceSettingsAccountQueryVariables) {
  return { query: SpaceSettingsAccountDocument, variables: variables };
}
export const SpaceSettingsApplicationFormDocument = gql`
    query SpaceSettingsApplicationForm($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ... on Space {
      applicationForm
    }
  }
}
    `;

/**
 * __useSpaceSettingsApplicationFormQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsApplicationFormQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsApplicationFormQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsApplicationFormQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsApplicationFormQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsApplicationFormQuery,
    SchemaTypes.SpaceSettingsApplicationFormQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsApplicationFormQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceSettingsApplicationFormQuery,
    SchemaTypes.SpaceSettingsApplicationFormQueryVariables
  >(SpaceSettingsApplicationFormDocument, options);
}
export function useSpaceSettingsApplicationFormLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsApplicationFormQuery,
    SchemaTypes.SpaceSettingsApplicationFormQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceSettingsApplicationFormQuery,
    SchemaTypes.SpaceSettingsApplicationFormQueryVariables
  >(SpaceSettingsApplicationFormDocument, options);
}
// @ts-expect-error
export function useSpaceSettingsApplicationFormSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsApplicationFormQuery,
    SchemaTypes.SpaceSettingsApplicationFormQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsApplicationFormQuery,
  SchemaTypes.SpaceSettingsApplicationFormQueryVariables
>;
export function useSpaceSettingsApplicationFormSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsApplicationFormQuery,
        SchemaTypes.SpaceSettingsApplicationFormQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsApplicationFormQuery | undefined,
  SchemaTypes.SpaceSettingsApplicationFormQueryVariables
>;
export function useSpaceSettingsApplicationFormSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsApplicationFormQuery,
        SchemaTypes.SpaceSettingsApplicationFormQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceSettingsApplicationFormQuery,
    SchemaTypes.SpaceSettingsApplicationFormQueryVariables
  >(SpaceSettingsApplicationFormDocument, options);
}
export type SpaceSettingsApplicationFormQueryHookResult = ReturnType<typeof useSpaceSettingsApplicationFormQuery>;
export type SpaceSettingsApplicationFormLazyQueryHookResult = ReturnType<
  typeof useSpaceSettingsApplicationFormLazyQuery
>;
export type SpaceSettingsApplicationFormSuspenseQueryHookResult = ReturnType<
  typeof useSpaceSettingsApplicationFormSuspenseQuery
>;
export type SpaceSettingsApplicationFormQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsApplicationFormQuery,
  SchemaTypes.SpaceSettingsApplicationFormQueryVariables
>;
export function refetchSpaceSettingsApplicationFormQuery(
  variables: SchemaTypes.SpaceSettingsApplicationFormQueryVariables
) {
  return { query: SpaceSettingsApplicationFormDocument, variables: variables };
}
export const SpaceSettingsUpdateApplicationFormDocument = gql`
    mutation SpaceSettingsUpdateApplicationForm($id: UUID!, $applicationForm: JSON!) {
  updateSpace(id: $id, applicationForm: $applicationForm) {
    id
    applicationForm
  }
}
    `;
export type SpaceSettingsUpdateApplicationFormMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpdateApplicationFormMutation,
  SchemaTypes.SpaceSettingsUpdateApplicationFormMutationVariables
>;

/**
 * __useSpaceSettingsUpdateApplicationFormMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpdateApplicationFormMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpdateApplicationFormMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpdateApplicationFormMutation, { data, loading, error }] = useSpaceSettingsUpdateApplicationFormMutation({
 *   variables: {
 *      id: // value for 'id'
 *      applicationForm: // value for 'applicationForm'
 *   },
 * });
 */
export function useSpaceSettingsUpdateApplicationFormMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpdateApplicationFormMutation,
    SchemaTypes.SpaceSettingsUpdateApplicationFormMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpdateApplicationFormMutation,
    SchemaTypes.SpaceSettingsUpdateApplicationFormMutationVariables
  >(SpaceSettingsUpdateApplicationFormDocument, options);
}
export type SpaceSettingsUpdateApplicationFormMutationHookResult = ReturnType<
  typeof useSpaceSettingsUpdateApplicationFormMutation
>;
export type SpaceSettingsUpdateApplicationFormMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsUpdateApplicationFormMutation>;
export type SpaceSettingsUpdateApplicationFormMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpdateApplicationFormMutation,
  SchemaTypes.SpaceSettingsUpdateApplicationFormMutationVariables
>;
export const SpaceSettingsUpdateGuidelinesDocument = gql`
    mutation SpaceSettingsUpdateGuidelines($id: UUID!, $guidelines: JSON!) {
  updateSpace(id: $id, guidelines: $guidelines) {
    id
    guidelines
  }
}
    `;
export type SpaceSettingsUpdateGuidelinesMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpdateGuidelinesMutation,
  SchemaTypes.SpaceSettingsUpdateGuidelinesMutationVariables
>;

/**
 * __useSpaceSettingsUpdateGuidelinesMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpdateGuidelinesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpdateGuidelinesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpdateGuidelinesMutation, { data, loading, error }] = useSpaceSettingsUpdateGuidelinesMutation({
 *   variables: {
 *      id: // value for 'id'
 *      guidelines: // value for 'guidelines'
 *   },
 * });
 */
export function useSpaceSettingsUpdateGuidelinesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpdateGuidelinesMutation,
    SchemaTypes.SpaceSettingsUpdateGuidelinesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpdateGuidelinesMutation,
    SchemaTypes.SpaceSettingsUpdateGuidelinesMutationVariables
  >(SpaceSettingsUpdateGuidelinesDocument, options);
}
export type SpaceSettingsUpdateGuidelinesMutationHookResult = ReturnType<
  typeof useSpaceSettingsUpdateGuidelinesMutation
>;
export type SpaceSettingsUpdateGuidelinesMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsUpdateGuidelinesMutation>;
export type SpaceSettingsUpdateGuidelinesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpdateGuidelinesMutation,
  SchemaTypes.SpaceSettingsUpdateGuidelinesMutationVariables
>;
export const SpaceSettingsGuidelinesTemplateDocument = gql`
    query SpaceSettingsGuidelinesTemplate($template: UUID!) {
  node(id: $template) {
    id
    ... on Template {
      about {
        facets(namespace: "core", names: ["guidelines", "link_role.guidelines"]) {
          namespace
          name
          value
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceSettingsGuidelinesTemplateQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsGuidelinesTemplateQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsGuidelinesTemplateQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsGuidelinesTemplateQuery({
 *   variables: {
 *      template: // value for 'template'
 *   },
 * });
 */
export function useSpaceSettingsGuidelinesTemplateQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
    SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
    SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
  >(SpaceSettingsGuidelinesTemplateDocument, options);
}
export function useSpaceSettingsGuidelinesTemplateLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
    SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
    SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
  >(SpaceSettingsGuidelinesTemplateDocument, options);
}
// @ts-expect-error
export function useSpaceSettingsGuidelinesTemplateSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
    SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
  SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
>;
export function useSpaceSettingsGuidelinesTemplateSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
        SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsGuidelinesTemplateQuery | undefined,
  SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
>;
export function useSpaceSettingsGuidelinesTemplateSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
        SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
    SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
  >(SpaceSettingsGuidelinesTemplateDocument, options);
}
export type SpaceSettingsGuidelinesTemplateQueryHookResult = ReturnType<typeof useSpaceSettingsGuidelinesTemplateQuery>;
export type SpaceSettingsGuidelinesTemplateLazyQueryHookResult = ReturnType<
  typeof useSpaceSettingsGuidelinesTemplateLazyQuery
>;
export type SpaceSettingsGuidelinesTemplateSuspenseQueryHookResult = ReturnType<
  typeof useSpaceSettingsGuidelinesTemplateSuspenseQuery
>;
export type SpaceSettingsGuidelinesTemplateQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsGuidelinesTemplateQuery,
  SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
>;
export function refetchSpaceSettingsGuidelinesTemplateQuery(
  variables: SchemaTypes.SpaceSettingsGuidelinesTemplateQueryVariables
) {
  return { query: SpaceSettingsGuidelinesTemplateDocument, variables: variables };
}
export const SpaceSettingsApplyGuidelinesTemplateDocument = gql`
    mutation SpaceSettingsApplyGuidelinesTemplate($space: UUID!, $template: UUID!) {
  applyTemplate(target: $space, template: $template, mode: "replace") {
    node {
      id
    }
  }
}
    `;
export type SpaceSettingsApplyGuidelinesTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutation,
  SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutationVariables
>;

/**
 * __useSpaceSettingsApplyGuidelinesTemplateMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsApplyGuidelinesTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsApplyGuidelinesTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsApplyGuidelinesTemplateMutation, { data, loading, error }] = useSpaceSettingsApplyGuidelinesTemplateMutation({
 *   variables: {
 *      space: // value for 'space'
 *      template: // value for 'template'
 *   },
 * });
 */
export function useSpaceSettingsApplyGuidelinesTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutation,
    SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutation,
    SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutationVariables
  >(SpaceSettingsApplyGuidelinesTemplateDocument, options);
}
export type SpaceSettingsApplyGuidelinesTemplateMutationHookResult = ReturnType<
  typeof useSpaceSettingsApplyGuidelinesTemplateMutation
>;
export type SpaceSettingsApplyGuidelinesTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutation>;
export type SpaceSettingsApplyGuidelinesTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutation,
  SchemaTypes.SpaceSettingsApplyGuidelinesTemplateMutationVariables
>;
export const SpaceSettingsCreateGuidelinesTemplateDocument = gql`
    mutation SpaceSettingsCreateGuidelinesTemplate($scope: UUID!, $about: UpdateAboutInput!, $init: TemplateInitInput!) {
  createTemplate(scope: $scope, kind: GUIDELINES, about: $about, init: $init) {
    node {
      id
    }
  }
}
    `;
export type SpaceSettingsCreateGuidelinesTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutation,
  SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutationVariables
>;

/**
 * __useSpaceSettingsCreateGuidelinesTemplateMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsCreateGuidelinesTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsCreateGuidelinesTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsCreateGuidelinesTemplateMutation, { data, loading, error }] = useSpaceSettingsCreateGuidelinesTemplateMutation({
 *   variables: {
 *      scope: // value for 'scope'
 *      about: // value for 'about'
 *      init: // value for 'init'
 *   },
 * });
 */
export function useSpaceSettingsCreateGuidelinesTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutation,
    SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutation,
    SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutationVariables
  >(SpaceSettingsCreateGuidelinesTemplateDocument, options);
}
export type SpaceSettingsCreateGuidelinesTemplateMutationHookResult = ReturnType<
  typeof useSpaceSettingsCreateGuidelinesTemplateMutation
>;
export type SpaceSettingsCreateGuidelinesTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutation>;
export type SpaceSettingsCreateGuidelinesTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutation,
  SchemaTypes.SpaceSettingsCreateGuidelinesTemplateMutationVariables
>;
export const SpaceSettingsUpdateGuidelinesTemplateDocument = gql`
    mutation SpaceSettingsUpdateGuidelinesTemplate($id: UUID!, $about: UpdateAboutInput!, $init: TemplateInitInput!, $tags: [String!]!) {
  updateTemplate(id: $id, about: $about, init: $init, tags: $tags) {
    node {
      id
    }
  }
}
    `;
export type SpaceSettingsUpdateGuidelinesTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutation,
  SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutationVariables
>;

/**
 * __useSpaceSettingsUpdateGuidelinesTemplateMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpdateGuidelinesTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpdateGuidelinesTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpdateGuidelinesTemplateMutation, { data, loading, error }] = useSpaceSettingsUpdateGuidelinesTemplateMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      init: // value for 'init'
 *      tags: // value for 'tags'
 *   },
 * });
 */
export function useSpaceSettingsUpdateGuidelinesTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutation,
    SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutation,
    SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutationVariables
  >(SpaceSettingsUpdateGuidelinesTemplateDocument, options);
}
export type SpaceSettingsUpdateGuidelinesTemplateMutationHookResult = ReturnType<
  typeof useSpaceSettingsUpdateGuidelinesTemplateMutation
>;
export type SpaceSettingsUpdateGuidelinesTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutation>;
export type SpaceSettingsUpdateGuidelinesTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutation,
  SchemaTypes.SpaceSettingsUpdateGuidelinesTemplateMutationVariables
>;
export const SpaceSettingsDeleteGateDocument = gql`
    query SpaceSettingsDeleteGate($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ... on Space {
      can {
        delete
      }
    }
  }
}
    `;

/**
 * __useSpaceSettingsDeleteGateQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsDeleteGateQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsDeleteGateQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsDeleteGateQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsDeleteGateQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsDeleteGateQuery,
    SchemaTypes.SpaceSettingsDeleteGateQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsDeleteGateQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceSettingsDeleteGateQuery, SchemaTypes.SpaceSettingsDeleteGateQueryVariables>(
    SpaceSettingsDeleteGateDocument,
    options
  );
}
export function useSpaceSettingsDeleteGateLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsDeleteGateQuery,
    SchemaTypes.SpaceSettingsDeleteGateQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceSettingsDeleteGateQuery,
    SchemaTypes.SpaceSettingsDeleteGateQueryVariables
  >(SpaceSettingsDeleteGateDocument, options);
}
// @ts-expect-error
export function useSpaceSettingsDeleteGateSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsDeleteGateQuery,
    SchemaTypes.SpaceSettingsDeleteGateQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsDeleteGateQuery,
  SchemaTypes.SpaceSettingsDeleteGateQueryVariables
>;
export function useSpaceSettingsDeleteGateSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsDeleteGateQuery,
        SchemaTypes.SpaceSettingsDeleteGateQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsDeleteGateQuery | undefined,
  SchemaTypes.SpaceSettingsDeleteGateQueryVariables
>;
export function useSpaceSettingsDeleteGateSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsDeleteGateQuery,
        SchemaTypes.SpaceSettingsDeleteGateQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceSettingsDeleteGateQuery,
    SchemaTypes.SpaceSettingsDeleteGateQueryVariables
  >(SpaceSettingsDeleteGateDocument, options);
}
export type SpaceSettingsDeleteGateQueryHookResult = ReturnType<typeof useSpaceSettingsDeleteGateQuery>;
export type SpaceSettingsDeleteGateLazyQueryHookResult = ReturnType<typeof useSpaceSettingsDeleteGateLazyQuery>;
export type SpaceSettingsDeleteGateSuspenseQueryHookResult = ReturnType<typeof useSpaceSettingsDeleteGateSuspenseQuery>;
export type SpaceSettingsDeleteGateQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsDeleteGateQuery,
  SchemaTypes.SpaceSettingsDeleteGateQueryVariables
>;
export function refetchSpaceSettingsDeleteGateQuery(variables: SchemaTypes.SpaceSettingsDeleteGateQueryVariables) {
  return { query: SpaceSettingsDeleteGateDocument, variables: variables };
}
export const SpaceSettingsDeleteSpaceDocument = gql`
    mutation SpaceSettingsDeleteSpace($id: UUID!) {
  deleteSpace(id: $id) {
    deletedId
  }
}
    `;
export type SpaceSettingsDeleteSpaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsDeleteSpaceMutation,
  SchemaTypes.SpaceSettingsDeleteSpaceMutationVariables
>;

/**
 * __useSpaceSettingsDeleteSpaceMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsDeleteSpaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsDeleteSpaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsDeleteSpaceMutation, { data, loading, error }] = useSpaceSettingsDeleteSpaceMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsDeleteSpaceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsDeleteSpaceMutation,
    SchemaTypes.SpaceSettingsDeleteSpaceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsDeleteSpaceMutation,
    SchemaTypes.SpaceSettingsDeleteSpaceMutationVariables
  >(SpaceSettingsDeleteSpaceDocument, options);
}
export type SpaceSettingsDeleteSpaceMutationHookResult = ReturnType<typeof useSpaceSettingsDeleteSpaceMutation>;
export type SpaceSettingsDeleteSpaceMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsDeleteSpaceMutation>;
export type SpaceSettingsDeleteSpaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsDeleteSpaceMutation,
  SchemaTypes.SpaceSettingsDeleteSpaceMutationVariables
>;
export const SpaceSettingsSettingsDocument = gql`
    query SpaceSettingsSettings($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ... on Space {
      settings
      audience
      host {
        id
        actorType
        about {
          displayName
        }
      }
      curated {
        role
        sortOrder
        node {
          id
          entityType
        }
      }
    }
  }
}
    `;

/**
 * __useSpaceSettingsSettingsQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsSettingsQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsSettingsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsSettingsQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useSpaceSettingsSettingsQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsSettingsQuery,
    SchemaTypes.SpaceSettingsSettingsQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsSettingsQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceSettingsSettingsQuery, SchemaTypes.SpaceSettingsSettingsQueryVariables>(
    SpaceSettingsSettingsDocument,
    options
  );
}
export function useSpaceSettingsSettingsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsSettingsQuery,
    SchemaTypes.SpaceSettingsSettingsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceSettingsSettingsQuery, SchemaTypes.SpaceSettingsSettingsQueryVariables>(
    SpaceSettingsSettingsDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceSettingsSettingsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsSettingsQuery,
    SchemaTypes.SpaceSettingsSettingsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsSettingsQuery,
  SchemaTypes.SpaceSettingsSettingsQueryVariables
>;
export function useSpaceSettingsSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsSettingsQuery,
        SchemaTypes.SpaceSettingsSettingsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsSettingsQuery | undefined,
  SchemaTypes.SpaceSettingsSettingsQueryVariables
>;
export function useSpaceSettingsSettingsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsSettingsQuery,
        SchemaTypes.SpaceSettingsSettingsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceSettingsSettingsQuery,
    SchemaTypes.SpaceSettingsSettingsQueryVariables
  >(SpaceSettingsSettingsDocument, options);
}
export type SpaceSettingsSettingsQueryHookResult = ReturnType<typeof useSpaceSettingsSettingsQuery>;
export type SpaceSettingsSettingsLazyQueryHookResult = ReturnType<typeof useSpaceSettingsSettingsLazyQuery>;
export type SpaceSettingsSettingsSuspenseQueryHookResult = ReturnType<typeof useSpaceSettingsSettingsSuspenseQuery>;
export type SpaceSettingsSettingsQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsSettingsQuery,
  SchemaTypes.SpaceSettingsSettingsQueryVariables
>;
export function refetchSpaceSettingsSettingsQuery(variables: SchemaTypes.SpaceSettingsSettingsQueryVariables) {
  return { query: SpaceSettingsSettingsDocument, variables: variables };
}
export const SpaceSettingsUpdateSettingsDocument = gql`
    mutation SpaceSettingsUpdateSettings($id: UUID!, $settings: JSON!) {
  updateSpace(id: $id, settings: $settings) {
    id
    settings
  }
}
    `;
export type SpaceSettingsUpdateSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsUpdateSettingsMutation,
  SchemaTypes.SpaceSettingsUpdateSettingsMutationVariables
>;

/**
 * __useSpaceSettingsUpdateSettingsMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsUpdateSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsUpdateSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsUpdateSettingsMutation, { data, loading, error }] = useSpaceSettingsUpdateSettingsMutation({
 *   variables: {
 *      id: // value for 'id'
 *      settings: // value for 'settings'
 *   },
 * });
 */
export function useSpaceSettingsUpdateSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsUpdateSettingsMutation,
    SchemaTypes.SpaceSettingsUpdateSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsUpdateSettingsMutation,
    SchemaTypes.SpaceSettingsUpdateSettingsMutationVariables
  >(SpaceSettingsUpdateSettingsDocument, options);
}
export type SpaceSettingsUpdateSettingsMutationHookResult = ReturnType<typeof useSpaceSettingsUpdateSettingsMutation>;
export type SpaceSettingsUpdateSettingsMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsUpdateSettingsMutation>;
export type SpaceSettingsUpdateSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsUpdateSettingsMutation,
  SchemaTypes.SpaceSettingsUpdateSettingsMutationVariables
>;
export const SpaceSettingsSetAudienceDocument = gql`
    mutation SpaceSettingsSetAudience($id: UUID!, $audience: Audience!) {
  setSpaceAudience(id: $id, audience: $audience) {
    id
    audience
  }
}
    `;
export type SpaceSettingsSetAudienceMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsSetAudienceMutation,
  SchemaTypes.SpaceSettingsSetAudienceMutationVariables
>;

/**
 * __useSpaceSettingsSetAudienceMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsSetAudienceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsSetAudienceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsSetAudienceMutation, { data, loading, error }] = useSpaceSettingsSetAudienceMutation({
 *   variables: {
 *      id: // value for 'id'
 *      audience: // value for 'audience'
 *   },
 * });
 */
export function useSpaceSettingsSetAudienceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsSetAudienceMutation,
    SchemaTypes.SpaceSettingsSetAudienceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsSetAudienceMutation,
    SchemaTypes.SpaceSettingsSetAudienceMutationVariables
  >(SpaceSettingsSetAudienceDocument, options);
}
export type SpaceSettingsSetAudienceMutationHookResult = ReturnType<typeof useSpaceSettingsSetAudienceMutation>;
export type SpaceSettingsSetAudienceMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsSetAudienceMutation>;
export type SpaceSettingsSetAudienceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsSetAudienceMutation,
  SchemaTypes.SpaceSettingsSetAudienceMutationVariables
>;
export const SpaceSettingsSetTrustedOrganizationsDocument = gql`
    mutation SpaceSettingsSetTrustedOrganizations($owner: UUID!, $targets: [UUID!]!) {
  setReferences(owner: $owner, role: "trusted_org", targets: $targets) {
    id
    entityType
    ... on Space {
      curated {
        role
        sortOrder
        node {
          id
          entityType
        }
      }
    }
  }
}
    `;
export type SpaceSettingsSetTrustedOrganizationsMutationFn = Apollo.MutationFunction<
  SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutation,
  SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutationVariables
>;

/**
 * __useSpaceSettingsSetTrustedOrganizationsMutation__
 *
 * To run a mutation, you first call `useSpaceSettingsSetTrustedOrganizationsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsSetTrustedOrganizationsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [spaceSettingsSetTrustedOrganizationsMutation, { data, loading, error }] = useSpaceSettingsSetTrustedOrganizationsMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      targets: // value for 'targets'
 *   },
 * });
 */
export function useSpaceSettingsSetTrustedOrganizationsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutation,
    SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutation,
    SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutationVariables
  >(SpaceSettingsSetTrustedOrganizationsDocument, options);
}
export type SpaceSettingsSetTrustedOrganizationsMutationHookResult = ReturnType<
  typeof useSpaceSettingsSetTrustedOrganizationsMutation
>;
export type SpaceSettingsSetTrustedOrganizationsMutationResult =
  Apollo.MutationResult<SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutation>;
export type SpaceSettingsSetTrustedOrganizationsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutation,
  SchemaTypes.SpaceSettingsSetTrustedOrganizationsMutationVariables
>;
export const SpaceStorageFilesDocument = gql`
    query SpaceStorageFiles($space: UUID!, $after: String) {
  files(resource: $space, first: 100, after: $after) {
    edges {
      node {
        id
        name
        size
        createdAt
        uploadedBy {
          about {
            displayName
          }
          url
        }
        folder {
          id
          ... on Space {
            about {
              displayName
            }
          }
          ... on Post {
            about {
              displayName
            }
          }
          ... on Document {
            optionalAbout: about {
              displayName
            }
          }
          ... on Template {
            about {
              displayName
            }
          }
          ... on InnovationPack {
            about {
              displayName
            }
          }
          ... on Actor {
            optionalAbout: about {
              displayName
            }
          }
        }
        can {
          delete
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useSpaceStorageFilesQuery__
 *
 * To run a query within a React component, call `useSpaceStorageFilesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceStorageFilesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceStorageFilesQuery({
 *   variables: {
 *      space: // value for 'space'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useSpaceStorageFilesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceStorageFilesQuery,
    SchemaTypes.SpaceStorageFilesQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceStorageFilesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.SpaceStorageFilesQuery, SchemaTypes.SpaceStorageFilesQueryVariables>(
    SpaceStorageFilesDocument,
    options
  );
}
export function useSpaceStorageFilesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceStorageFilesQuery,
    SchemaTypes.SpaceStorageFilesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.SpaceStorageFilesQuery, SchemaTypes.SpaceStorageFilesQueryVariables>(
    SpaceStorageFilesDocument,
    options
  );
}
// @ts-expect-error
export function useSpaceStorageFilesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceStorageFilesQuery,
    SchemaTypes.SpaceStorageFilesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.SpaceStorageFilesQuery, SchemaTypes.SpaceStorageFilesQueryVariables>;
export function useSpaceStorageFilesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStorageFilesQuery, SchemaTypes.SpaceStorageFilesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceStorageFilesQuery | undefined,
  SchemaTypes.SpaceStorageFilesQueryVariables
>;
export function useSpaceStorageFilesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.SpaceStorageFilesQuery, SchemaTypes.SpaceStorageFilesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.SpaceStorageFilesQuery, SchemaTypes.SpaceStorageFilesQueryVariables>(
    SpaceStorageFilesDocument,
    options
  );
}
export type SpaceStorageFilesQueryHookResult = ReturnType<typeof useSpaceStorageFilesQuery>;
export type SpaceStorageFilesLazyQueryHookResult = ReturnType<typeof useSpaceStorageFilesLazyQuery>;
export type SpaceStorageFilesSuspenseQueryHookResult = ReturnType<typeof useSpaceStorageFilesSuspenseQuery>;
export type SpaceStorageFilesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceStorageFilesQuery,
  SchemaTypes.SpaceStorageFilesQueryVariables
>;
export function refetchSpaceStorageFilesQuery(variables: SchemaTypes.SpaceStorageFilesQueryVariables) {
  return { query: SpaceStorageFilesDocument, variables: variables };
}
export const DeleteSpaceStorageFileDocument = gql`
    mutation DeleteSpaceStorageFile($id: UUID!) {
  deleteFile(id: $id) {
    deletedId
  }
}
    `;
export type DeleteSpaceStorageFileMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteSpaceStorageFileMutation,
  SchemaTypes.DeleteSpaceStorageFileMutationVariables
>;

/**
 * __useDeleteSpaceStorageFileMutation__
 *
 * To run a mutation, you first call `useDeleteSpaceStorageFileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSpaceStorageFileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteSpaceStorageFileMutation, { data, loading, error }] = useDeleteSpaceStorageFileMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteSpaceStorageFileMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.DeleteSpaceStorageFileMutation,
    SchemaTypes.DeleteSpaceStorageFileMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.DeleteSpaceStorageFileMutation,
    SchemaTypes.DeleteSpaceStorageFileMutationVariables
  >(DeleteSpaceStorageFileDocument, options);
}
export type DeleteSpaceStorageFileMutationHookResult = ReturnType<typeof useDeleteSpaceStorageFileMutation>;
export type DeleteSpaceStorageFileMutationResult = Apollo.MutationResult<SchemaTypes.DeleteSpaceStorageFileMutation>;
export type DeleteSpaceStorageFileMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteSpaceStorageFileMutation,
  SchemaTypes.DeleteSpaceStorageFileMutationVariables
>;
export const CreateSubspaceRootDocument = gql`
    query CreateSubspaceRoot($root: UUID!) {
  node(id: $root) {
    id
    ... on Space {
      host {
        id
        account {
          id
        }
      }
    }
  }
}
    `;

/**
 * __useCreateSubspaceRootQuery__
 *
 * To run a query within a React component, call `useCreateSubspaceRootQuery` and pass it any options that fit your needs.
 * When your component renders, `useCreateSubspaceRootQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useCreateSubspaceRootQuery({
 *   variables: {
 *      root: // value for 'root'
 *   },
 * });
 */
export function useCreateSubspaceRootQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.CreateSubspaceRootQuery,
    SchemaTypes.CreateSubspaceRootQueryVariables
  > &
    ({ variables: SchemaTypes.CreateSubspaceRootQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.CreateSubspaceRootQuery, SchemaTypes.CreateSubspaceRootQueryVariables>(
    CreateSubspaceRootDocument,
    options
  );
}
export function useCreateSubspaceRootLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.CreateSubspaceRootQuery,
    SchemaTypes.CreateSubspaceRootQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.CreateSubspaceRootQuery, SchemaTypes.CreateSubspaceRootQueryVariables>(
    CreateSubspaceRootDocument,
    options
  );
}
// @ts-expect-error
export function useCreateSubspaceRootSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.CreateSubspaceRootQuery,
    SchemaTypes.CreateSubspaceRootQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.CreateSubspaceRootQuery, SchemaTypes.CreateSubspaceRootQueryVariables>;
export function useCreateSubspaceRootSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CreateSubspaceRootQuery, SchemaTypes.CreateSubspaceRootQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.CreateSubspaceRootQuery | undefined,
  SchemaTypes.CreateSubspaceRootQueryVariables
>;
export function useCreateSubspaceRootSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.CreateSubspaceRootQuery, SchemaTypes.CreateSubspaceRootQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.CreateSubspaceRootQuery, SchemaTypes.CreateSubspaceRootQueryVariables>(
    CreateSubspaceRootDocument,
    options
  );
}
export type CreateSubspaceRootQueryHookResult = ReturnType<typeof useCreateSubspaceRootQuery>;
export type CreateSubspaceRootLazyQueryHookResult = ReturnType<typeof useCreateSubspaceRootLazyQuery>;
export type CreateSubspaceRootSuspenseQueryHookResult = ReturnType<typeof useCreateSubspaceRootSuspenseQuery>;
export type CreateSubspaceRootQueryResult = Apollo.QueryResult<
  SchemaTypes.CreateSubspaceRootQuery,
  SchemaTypes.CreateSubspaceRootQueryVariables
>;
export function refetchCreateSubspaceRootQuery(variables: SchemaTypes.CreateSubspaceRootQueryVariables) {
  return { query: CreateSubspaceRootDocument, variables: variables };
}
export const PinSpaceSettingsSubspaceDocument = gql`
    mutation PinSpaceSettingsSubspace($id: UUID!, $pinned: Boolean!) {
  pinSubspace(id: $id, pinned: $pinned) {
    id
    pinned
    sortOrder
  }
}
    `;
export type PinSpaceSettingsSubspaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.PinSpaceSettingsSubspaceMutation,
  SchemaTypes.PinSpaceSettingsSubspaceMutationVariables
>;

/**
 * __usePinSpaceSettingsSubspaceMutation__
 *
 * To run a mutation, you first call `usePinSpaceSettingsSubspaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePinSpaceSettingsSubspaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [pinSpaceSettingsSubspaceMutation, { data, loading, error }] = usePinSpaceSettingsSubspaceMutation({
 *   variables: {
 *      id: // value for 'id'
 *      pinned: // value for 'pinned'
 *   },
 * });
 */
export function usePinSpaceSettingsSubspaceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.PinSpaceSettingsSubspaceMutation,
    SchemaTypes.PinSpaceSettingsSubspaceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.PinSpaceSettingsSubspaceMutation,
    SchemaTypes.PinSpaceSettingsSubspaceMutationVariables
  >(PinSpaceSettingsSubspaceDocument, options);
}
export type PinSpaceSettingsSubspaceMutationHookResult = ReturnType<typeof usePinSpaceSettingsSubspaceMutation>;
export type PinSpaceSettingsSubspaceMutationResult =
  Apollo.MutationResult<SchemaTypes.PinSpaceSettingsSubspaceMutation>;
export type PinSpaceSettingsSubspaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.PinSpaceSettingsSubspaceMutation,
  SchemaTypes.PinSpaceSettingsSubspaceMutationVariables
>;
export const ReorderSpaceSettingsSubspacesDocument = gql`
    mutation ReorderSpaceSettingsSubspaces($parent: UUID!, $ids: [UUID!]!) {
  reorderSubspaces(input: {parent: $parent, ids: $ids}) {
    id
  }
}
    `;
export type ReorderSpaceSettingsSubspacesMutationFn = Apollo.MutationFunction<
  SchemaTypes.ReorderSpaceSettingsSubspacesMutation,
  SchemaTypes.ReorderSpaceSettingsSubspacesMutationVariables
>;

/**
 * __useReorderSpaceSettingsSubspacesMutation__
 *
 * To run a mutation, you first call `useReorderSpaceSettingsSubspacesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useReorderSpaceSettingsSubspacesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [reorderSpaceSettingsSubspacesMutation, { data, loading, error }] = useReorderSpaceSettingsSubspacesMutation({
 *   variables: {
 *      parent: // value for 'parent'
 *      ids: // value for 'ids'
 *   },
 * });
 */
export function useReorderSpaceSettingsSubspacesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ReorderSpaceSettingsSubspacesMutation,
    SchemaTypes.ReorderSpaceSettingsSubspacesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ReorderSpaceSettingsSubspacesMutation,
    SchemaTypes.ReorderSpaceSettingsSubspacesMutationVariables
  >(ReorderSpaceSettingsSubspacesDocument, options);
}
export type ReorderSpaceSettingsSubspacesMutationHookResult = ReturnType<
  typeof useReorderSpaceSettingsSubspacesMutation
>;
export type ReorderSpaceSettingsSubspacesMutationResult =
  Apollo.MutationResult<SchemaTypes.ReorderSpaceSettingsSubspacesMutation>;
export type ReorderSpaceSettingsSubspacesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ReorderSpaceSettingsSubspacesMutation,
  SchemaTypes.ReorderSpaceSettingsSubspacesMutationVariables
>;
export const DeleteSpaceSettingsSubspaceDocument = gql`
    mutation DeleteSpaceSettingsSubspace($id: UUID!) {
  deleteSpace(id: $id) {
    deletedId
  }
}
    `;
export type DeleteSpaceSettingsSubspaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.DeleteSpaceSettingsSubspaceMutation,
  SchemaTypes.DeleteSpaceSettingsSubspaceMutationVariables
>;

/**
 * __useDeleteSpaceSettingsSubspaceMutation__
 *
 * To run a mutation, you first call `useDeleteSpaceSettingsSubspaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSpaceSettingsSubspaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteSpaceSettingsSubspaceMutation, { data, loading, error }] = useDeleteSpaceSettingsSubspaceMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useDeleteSpaceSettingsSubspaceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.DeleteSpaceSettingsSubspaceMutation,
    SchemaTypes.DeleteSpaceSettingsSubspaceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.DeleteSpaceSettingsSubspaceMutation,
    SchemaTypes.DeleteSpaceSettingsSubspaceMutationVariables
  >(DeleteSpaceSettingsSubspaceDocument, options);
}
export type DeleteSpaceSettingsSubspaceMutationHookResult = ReturnType<typeof useDeleteSpaceSettingsSubspaceMutation>;
export type DeleteSpaceSettingsSubspaceMutationResult =
  Apollo.MutationResult<SchemaTypes.DeleteSpaceSettingsSubspaceMutation>;
export type DeleteSpaceSettingsSubspaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.DeleteSpaceSettingsSubspaceMutation,
  SchemaTypes.DeleteSpaceSettingsSubspaceMutationVariables
>;
export const UpdateSpaceSettingsSubspacesSortModeDocument = gql`
    mutation UpdateSpaceSettingsSubspacesSortMode($id: UUID!, $settings: JSON!) {
  updateSpace(id: $id, settings: $settings) {
    id
    settings
  }
}
    `;
export type UpdateSpaceSettingsSubspacesSortModeMutationFn = Apollo.MutationFunction<
  SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutation,
  SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutationVariables
>;

/**
 * __useUpdateSpaceSettingsSubspacesSortModeMutation__
 *
 * To run a mutation, you first call `useUpdateSpaceSettingsSubspacesSortModeMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateSpaceSettingsSubspacesSortModeMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateSpaceSettingsSubspacesSortModeMutation, { data, loading, error }] = useUpdateSpaceSettingsSubspacesSortModeMutation({
 *   variables: {
 *      id: // value for 'id'
 *      settings: // value for 'settings'
 *   },
 * });
 */
export function useUpdateSpaceSettingsSubspacesSortModeMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutation,
    SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutation,
    SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutationVariables
  >(UpdateSpaceSettingsSubspacesSortModeDocument, options);
}
export type UpdateSpaceSettingsSubspacesSortModeMutationHookResult = ReturnType<
  typeof useUpdateSpaceSettingsSubspacesSortModeMutation
>;
export type UpdateSpaceSettingsSubspacesSortModeMutationResult =
  Apollo.MutationResult<SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutation>;
export type UpdateSpaceSettingsSubspacesSortModeMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutation,
  SchemaTypes.UpdateSpaceSettingsSubspacesSortModeMutationVariables
>;
export const SpaceSettingsSubspaceTemplatesDocument = gql`
    query SpaceSettingsSubspaceTemplates($space: UUID!) {
  templates(scope: $space, kind: SPACE) {
    id
    about {
      displayName
    }
  }
}
    `;

/**
 * __useSpaceSettingsSubspaceTemplatesQuery__
 *
 * To run a query within a React component, call `useSpaceSettingsSubspaceTemplatesQuery` and pass it any options that fit your needs.
 * When your component renders, `useSpaceSettingsSubspaceTemplatesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useSpaceSettingsSubspaceTemplatesQuery({
 *   variables: {
 *      space: // value for 'space'
 *   },
 * });
 */
export function useSpaceSettingsSubspaceTemplatesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
    SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
  > &
    ({ variables: SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
    SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
  >(SpaceSettingsSubspaceTemplatesDocument, options);
}
export function useSpaceSettingsSubspaceTemplatesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
    SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
    SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
  >(SpaceSettingsSubspaceTemplatesDocument, options);
}
// @ts-expect-error
export function useSpaceSettingsSubspaceTemplatesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
    SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
  SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
>;
export function useSpaceSettingsSubspaceTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
        SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.SpaceSettingsSubspaceTemplatesQuery | undefined,
  SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
>;
export function useSpaceSettingsSubspaceTemplatesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
        SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
    SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
  >(SpaceSettingsSubspaceTemplatesDocument, options);
}
export type SpaceSettingsSubspaceTemplatesQueryHookResult = ReturnType<typeof useSpaceSettingsSubspaceTemplatesQuery>;
export type SpaceSettingsSubspaceTemplatesLazyQueryHookResult = ReturnType<
  typeof useSpaceSettingsSubspaceTemplatesLazyQuery
>;
export type SpaceSettingsSubspaceTemplatesSuspenseQueryHookResult = ReturnType<
  typeof useSpaceSettingsSubspaceTemplatesSuspenseQuery
>;
export type SpaceSettingsSubspaceTemplatesQueryResult = Apollo.QueryResult<
  SchemaTypes.SpaceSettingsSubspaceTemplatesQuery,
  SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
>;
export function refetchSpaceSettingsSubspaceTemplatesQuery(
  variables: SchemaTypes.SpaceSettingsSubspaceTemplatesQueryVariables
) {
  return { query: SpaceSettingsSubspaceTemplatesDocument, variables: variables };
}
export const SetSpaceSettingsSubspaceDefaultTemplateDocument = gql`
    mutation SetSpaceSettingsSubspaceDefaultTemplate($scope: UUID!, $template: UUID!) {
  setTemplateDefault(scope: $scope, slot: "subspace_default", template: $template) {
    slot
    template {
      id
      about {
        displayName
      }
    }
  }
}
    `;
export type SetSpaceSettingsSubspaceDefaultTemplateMutationFn = Apollo.MutationFunction<
  SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutation,
  SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutationVariables
>;

/**
 * __useSetSpaceSettingsSubspaceDefaultTemplateMutation__
 *
 * To run a mutation, you first call `useSetSpaceSettingsSubspaceDefaultTemplateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetSpaceSettingsSubspaceDefaultTemplateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setSpaceSettingsSubspaceDefaultTemplateMutation, { data, loading, error }] = useSetSpaceSettingsSubspaceDefaultTemplateMutation({
 *   variables: {
 *      scope: // value for 'scope'
 *      template: // value for 'template'
 *   },
 * });
 */
export function useSetSpaceSettingsSubspaceDefaultTemplateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutation,
    SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutation,
    SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutationVariables
  >(SetSpaceSettingsSubspaceDefaultTemplateDocument, options);
}
export type SetSpaceSettingsSubspaceDefaultTemplateMutationHookResult = ReturnType<
  typeof useSetSpaceSettingsSubspaceDefaultTemplateMutation
>;
export type SetSpaceSettingsSubspaceDefaultTemplateMutationResult =
  Apollo.MutationResult<SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutation>;
export type SetSpaceSettingsSubspaceDefaultTemplateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutation,
  SchemaTypes.SetSpaceSettingsSubspaceDefaultTemplateMutationVariables
>;
export const V2UserAccountTabDocument = gql`
    query V2UserAccountTab($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      account {
        ...AccountTabSummary
      }
    }
  }
}
    ${AccountTabSummaryFragmentDoc}`;

/**
 * __useV2UserAccountTabQuery__
 *
 * To run a query within a React component, call `useV2UserAccountTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2UserAccountTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2UserAccountTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserAccountTabQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables> &
    ({ variables: SchemaTypes.V2UserAccountTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables>(
    V2UserAccountTabDocument,
    options
  );
}
export function useV2UserAccountTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2UserAccountTabQuery,
    SchemaTypes.V2UserAccountTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables>(
    V2UserAccountTabDocument,
    options
  );
}
// @ts-expect-error
export function useV2UserAccountTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2UserAccountTabQuery,
    SchemaTypes.V2UserAccountTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables>;
export function useV2UserAccountTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserAccountTabQuery | undefined,
  SchemaTypes.V2UserAccountTabQueryVariables
>;
export function useV2UserAccountTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2UserAccountTabQuery, SchemaTypes.V2UserAccountTabQueryVariables>(
    V2UserAccountTabDocument,
    options
  );
}
export type V2UserAccountTabQueryHookResult = ReturnType<typeof useV2UserAccountTabQuery>;
export type V2UserAccountTabLazyQueryHookResult = ReturnType<typeof useV2UserAccountTabLazyQuery>;
export type V2UserAccountTabSuspenseQueryHookResult = ReturnType<typeof useV2UserAccountTabSuspenseQuery>;
export type V2UserAccountTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2UserAccountTabQuery,
  SchemaTypes.V2UserAccountTabQueryVariables
>;
export function refetchV2UserAccountTabQuery(variables: SchemaTypes.V2UserAccountTabQueryVariables) {
  return { query: V2UserAccountTabDocument, variables: variables };
}
export const V2OrganizationAccountTabDocument = gql`
    query V2OrganizationAccountTab($id: UUID!) {
  node(id: $id) {
    id
    ... on Organization {
      about {
        displayName
      }
      account {
        ...AccountTabSummary
      }
    }
  }
}
    ${AccountTabSummaryFragmentDoc}`;

/**
 * __useV2OrganizationAccountTabQuery__
 *
 * To run a query within a React component, call `useV2OrganizationAccountTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2OrganizationAccountTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2OrganizationAccountTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2OrganizationAccountTabQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2OrganizationAccountTabQuery,
    SchemaTypes.V2OrganizationAccountTabQueryVariables
  > &
    ({ variables: SchemaTypes.V2OrganizationAccountTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2OrganizationAccountTabQuery, SchemaTypes.V2OrganizationAccountTabQueryVariables>(
    V2OrganizationAccountTabDocument,
    options
  );
}
export function useV2OrganizationAccountTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2OrganizationAccountTabQuery,
    SchemaTypes.V2OrganizationAccountTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2OrganizationAccountTabQuery,
    SchemaTypes.V2OrganizationAccountTabQueryVariables
  >(V2OrganizationAccountTabDocument, options);
}
// @ts-expect-error
export function useV2OrganizationAccountTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2OrganizationAccountTabQuery,
    SchemaTypes.V2OrganizationAccountTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationAccountTabQuery,
  SchemaTypes.V2OrganizationAccountTabQueryVariables
>;
export function useV2OrganizationAccountTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationAccountTabQuery,
        SchemaTypes.V2OrganizationAccountTabQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2OrganizationAccountTabQuery | undefined,
  SchemaTypes.V2OrganizationAccountTabQueryVariables
>;
export function useV2OrganizationAccountTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2OrganizationAccountTabQuery,
        SchemaTypes.V2OrganizationAccountTabQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2OrganizationAccountTabQuery,
    SchemaTypes.V2OrganizationAccountTabQueryVariables
  >(V2OrganizationAccountTabDocument, options);
}
export type V2OrganizationAccountTabQueryHookResult = ReturnType<typeof useV2OrganizationAccountTabQuery>;
export type V2OrganizationAccountTabLazyQueryHookResult = ReturnType<typeof useV2OrganizationAccountTabLazyQuery>;
export type V2OrganizationAccountTabSuspenseQueryHookResult = ReturnType<
  typeof useV2OrganizationAccountTabSuspenseQuery
>;
export type V2OrganizationAccountTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2OrganizationAccountTabQuery,
  SchemaTypes.V2OrganizationAccountTabQueryVariables
>;
export function refetchV2OrganizationAccountTabQuery(variables: SchemaTypes.V2OrganizationAccountTabQueryVariables) {
  return { query: V2OrganizationAccountTabDocument, variables: variables };
}
export const V2DeleteHostedSpaceDocument = gql`
    mutation V2DeleteHostedSpace($id: UUID!) {
  deleteSpace(id: $id) {
    deletedId
  }
}
    `;
export type V2DeleteHostedSpaceMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2DeleteHostedSpaceMutation,
  SchemaTypes.V2DeleteHostedSpaceMutationVariables
>;

/**
 * __useV2DeleteHostedSpaceMutation__
 *
 * To run a mutation, you first call `useV2DeleteHostedSpaceMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2DeleteHostedSpaceMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2DeleteHostedSpaceMutation, { data, loading, error }] = useV2DeleteHostedSpaceMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2DeleteHostedSpaceMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2DeleteHostedSpaceMutation,
    SchemaTypes.V2DeleteHostedSpaceMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2DeleteHostedSpaceMutation, SchemaTypes.V2DeleteHostedSpaceMutationVariables>(
    V2DeleteHostedSpaceDocument,
    options
  );
}
export type V2DeleteHostedSpaceMutationHookResult = ReturnType<typeof useV2DeleteHostedSpaceMutation>;
export type V2DeleteHostedSpaceMutationResult = Apollo.MutationResult<SchemaTypes.V2DeleteHostedSpaceMutation>;
export type V2DeleteHostedSpaceMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2DeleteHostedSpaceMutation,
  SchemaTypes.V2DeleteHostedSpaceMutationVariables
>;
export const V2DeleteAccountPreflightDocument = gql`
    query V2DeleteAccountPreflight($id: UUID!) {
  deletePreflight(id: $id) {
    allowed
    sessionFresh
    externalSubscriptionLinked
    truncated
    blockers {
      kind
      resourceKind
      count
      samples {
        url
        selfResolvable
        node {
          id
          ... on Space {
            about {
              displayName
            }
          }
          ... on Agent {
            about {
              displayName
            }
          }
          ... on Organization {
            about {
              displayName
            }
          }
          ... on InnovationPack {
            about {
              displayName
            }
          }
          ... on GenericNode {
            genericAbout: about {
              displayName
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useV2DeleteAccountPreflightQuery__
 *
 * To run a query within a React component, call `useV2DeleteAccountPreflightQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2DeleteAccountPreflightQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2DeleteAccountPreflightQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2DeleteAccountPreflightQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2DeleteAccountPreflightQuery,
    SchemaTypes.V2DeleteAccountPreflightQueryVariables
  > &
    ({ variables: SchemaTypes.V2DeleteAccountPreflightQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2DeleteAccountPreflightQuery, SchemaTypes.V2DeleteAccountPreflightQueryVariables>(
    V2DeleteAccountPreflightDocument,
    options
  );
}
export function useV2DeleteAccountPreflightLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2DeleteAccountPreflightQuery,
    SchemaTypes.V2DeleteAccountPreflightQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2DeleteAccountPreflightQuery,
    SchemaTypes.V2DeleteAccountPreflightQueryVariables
  >(V2DeleteAccountPreflightDocument, options);
}
// @ts-expect-error
export function useV2DeleteAccountPreflightSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2DeleteAccountPreflightQuery,
    SchemaTypes.V2DeleteAccountPreflightQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DeleteAccountPreflightQuery,
  SchemaTypes.V2DeleteAccountPreflightQueryVariables
>;
export function useV2DeleteAccountPreflightSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DeleteAccountPreflightQuery,
        SchemaTypes.V2DeleteAccountPreflightQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2DeleteAccountPreflightQuery | undefined,
  SchemaTypes.V2DeleteAccountPreflightQueryVariables
>;
export function useV2DeleteAccountPreflightSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2DeleteAccountPreflightQuery,
        SchemaTypes.V2DeleteAccountPreflightQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2DeleteAccountPreflightQuery,
    SchemaTypes.V2DeleteAccountPreflightQueryVariables
  >(V2DeleteAccountPreflightDocument, options);
}
export type V2DeleteAccountPreflightQueryHookResult = ReturnType<typeof useV2DeleteAccountPreflightQuery>;
export type V2DeleteAccountPreflightLazyQueryHookResult = ReturnType<typeof useV2DeleteAccountPreflightLazyQuery>;
export type V2DeleteAccountPreflightSuspenseQueryHookResult = ReturnType<
  typeof useV2DeleteAccountPreflightSuspenseQuery
>;
export type V2DeleteAccountPreflightQueryResult = Apollo.QueryResult<
  SchemaTypes.V2DeleteAccountPreflightQuery,
  SchemaTypes.V2DeleteAccountPreflightQueryVariables
>;
export function refetchV2DeleteAccountPreflightQuery(variables: SchemaTypes.V2DeleteAccountPreflightQueryVariables) {
  return { query: V2DeleteAccountPreflightDocument, variables: variables };
}
export const V2AssistantCapabilitiesDocument = gql`
    query V2AssistantCapabilities {
  config {
    assistantCapabilities {
      name
      displayName
      description
      kind
    }
  }
}
    `;

/**
 * __useV2AssistantCapabilitiesQuery__
 *
 * To run a query within a React component, call `useV2AssistantCapabilitiesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2AssistantCapabilitiesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2AssistantCapabilitiesQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2AssistantCapabilitiesQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2AssistantCapabilitiesQuery,
    SchemaTypes.V2AssistantCapabilitiesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2AssistantCapabilitiesQuery, SchemaTypes.V2AssistantCapabilitiesQueryVariables>(
    V2AssistantCapabilitiesDocument,
    options
  );
}
export function useV2AssistantCapabilitiesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2AssistantCapabilitiesQuery,
    SchemaTypes.V2AssistantCapabilitiesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2AssistantCapabilitiesQuery,
    SchemaTypes.V2AssistantCapabilitiesQueryVariables
  >(V2AssistantCapabilitiesDocument, options);
}
// @ts-expect-error
export function useV2AssistantCapabilitiesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2AssistantCapabilitiesQuery,
    SchemaTypes.V2AssistantCapabilitiesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2AssistantCapabilitiesQuery,
  SchemaTypes.V2AssistantCapabilitiesQueryVariables
>;
export function useV2AssistantCapabilitiesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2AssistantCapabilitiesQuery,
        SchemaTypes.V2AssistantCapabilitiesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2AssistantCapabilitiesQuery | undefined,
  SchemaTypes.V2AssistantCapabilitiesQueryVariables
>;
export function useV2AssistantCapabilitiesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2AssistantCapabilitiesQuery,
        SchemaTypes.V2AssistantCapabilitiesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2AssistantCapabilitiesQuery,
    SchemaTypes.V2AssistantCapabilitiesQueryVariables
  >(V2AssistantCapabilitiesDocument, options);
}
export type V2AssistantCapabilitiesQueryHookResult = ReturnType<typeof useV2AssistantCapabilitiesQuery>;
export type V2AssistantCapabilitiesLazyQueryHookResult = ReturnType<typeof useV2AssistantCapabilitiesLazyQuery>;
export type V2AssistantCapabilitiesSuspenseQueryHookResult = ReturnType<typeof useV2AssistantCapabilitiesSuspenseQuery>;
export type V2AssistantCapabilitiesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2AssistantCapabilitiesQuery,
  SchemaTypes.V2AssistantCapabilitiesQueryVariables
>;
export function refetchV2AssistantCapabilitiesQuery(variables?: SchemaTypes.V2AssistantCapabilitiesQueryVariables) {
  return { query: V2AssistantCapabilitiesDocument, variables: variables };
}
export const V2SetAssistantCapabilitiesDocument = gql`
    mutation V2SetAssistantCapabilities($entity: UUID!, $values: [String!]!) {
  setLabels(
    input: {entity: $entity, name: "assistant_capabilities", values: $values}
  ) {
    id
  }
}
    `;
export type V2SetAssistantCapabilitiesMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SetAssistantCapabilitiesMutation,
  SchemaTypes.V2SetAssistantCapabilitiesMutationVariables
>;

/**
 * __useV2SetAssistantCapabilitiesMutation__
 *
 * To run a mutation, you first call `useV2SetAssistantCapabilitiesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SetAssistantCapabilitiesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SetAssistantCapabilitiesMutation, { data, loading, error }] = useV2SetAssistantCapabilitiesMutation({
 *   variables: {
 *      entity: // value for 'entity'
 *      values: // value for 'values'
 *   },
 * });
 */
export function useV2SetAssistantCapabilitiesMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SetAssistantCapabilitiesMutation,
    SchemaTypes.V2SetAssistantCapabilitiesMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2SetAssistantCapabilitiesMutation,
    SchemaTypes.V2SetAssistantCapabilitiesMutationVariables
  >(V2SetAssistantCapabilitiesDocument, options);
}
export type V2SetAssistantCapabilitiesMutationHookResult = ReturnType<typeof useV2SetAssistantCapabilitiesMutation>;
export type V2SetAssistantCapabilitiesMutationResult =
  Apollo.MutationResult<SchemaTypes.V2SetAssistantCapabilitiesMutation>;
export type V2SetAssistantCapabilitiesMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SetAssistantCapabilitiesMutation,
  SchemaTypes.V2SetAssistantCapabilitiesMutationVariables
>;
export const V2UserAssistantCapabilitiesDocument = gql`
    query V2UserAssistantCapabilities($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      assistantCapabilities
    }
  }
}
    `;

/**
 * __useV2UserAssistantCapabilitiesQuery__
 *
 * To run a query within a React component, call `useV2UserAssistantCapabilitiesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2UserAssistantCapabilitiesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2UserAssistantCapabilitiesQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserAssistantCapabilitiesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2UserAssistantCapabilitiesQuery,
    SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
  > &
    ({ variables: SchemaTypes.V2UserAssistantCapabilitiesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2UserAssistantCapabilitiesQuery,
    SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
  >(V2UserAssistantCapabilitiesDocument, options);
}
export function useV2UserAssistantCapabilitiesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2UserAssistantCapabilitiesQuery,
    SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2UserAssistantCapabilitiesQuery,
    SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
  >(V2UserAssistantCapabilitiesDocument, options);
}
// @ts-expect-error
export function useV2UserAssistantCapabilitiesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2UserAssistantCapabilitiesQuery,
    SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserAssistantCapabilitiesQuery,
  SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
>;
export function useV2UserAssistantCapabilitiesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2UserAssistantCapabilitiesQuery,
        SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserAssistantCapabilitiesQuery | undefined,
  SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
>;
export function useV2UserAssistantCapabilitiesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2UserAssistantCapabilitiesQuery,
        SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2UserAssistantCapabilitiesQuery,
    SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
  >(V2UserAssistantCapabilitiesDocument, options);
}
export type V2UserAssistantCapabilitiesQueryHookResult = ReturnType<typeof useV2UserAssistantCapabilitiesQuery>;
export type V2UserAssistantCapabilitiesLazyQueryHookResult = ReturnType<typeof useV2UserAssistantCapabilitiesLazyQuery>;
export type V2UserAssistantCapabilitiesSuspenseQueryHookResult = ReturnType<
  typeof useV2UserAssistantCapabilitiesSuspenseQuery
>;
export type V2UserAssistantCapabilitiesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2UserAssistantCapabilitiesQuery,
  SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
>;
export function refetchV2UserAssistantCapabilitiesQuery(
  variables: SchemaTypes.V2UserAssistantCapabilitiesQueryVariables
) {
  return { query: V2UserAssistantCapabilitiesDocument, variables: variables };
}
export const V2UserMembershipsTabDocument = gql`
    query V2UserMembershipsTab($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      memberships {
        roles
        space {
          ...SettingsMembershipSpace
        }
      }
    }
  }
}
    ${SettingsMembershipSpaceFragmentDoc}
${V2DashboardSpaceCardFragmentDoc}`;

/**
 * __useV2UserMembershipsTabQuery__
 *
 * To run a query within a React component, call `useV2UserMembershipsTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2UserMembershipsTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2UserMembershipsTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserMembershipsTabQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2UserMembershipsTabQuery,
    SchemaTypes.V2UserMembershipsTabQueryVariables
  > &
    ({ variables: SchemaTypes.V2UserMembershipsTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2UserMembershipsTabQuery, SchemaTypes.V2UserMembershipsTabQueryVariables>(
    V2UserMembershipsTabDocument,
    options
  );
}
export function useV2UserMembershipsTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2UserMembershipsTabQuery,
    SchemaTypes.V2UserMembershipsTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2UserMembershipsTabQuery, SchemaTypes.V2UserMembershipsTabQueryVariables>(
    V2UserMembershipsTabDocument,
    options
  );
}
// @ts-expect-error
export function useV2UserMembershipsTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2UserMembershipsTabQuery,
    SchemaTypes.V2UserMembershipsTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2UserMembershipsTabQuery, SchemaTypes.V2UserMembershipsTabQueryVariables>;
export function useV2UserMembershipsTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2UserMembershipsTabQuery,
        SchemaTypes.V2UserMembershipsTabQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserMembershipsTabQuery | undefined,
  SchemaTypes.V2UserMembershipsTabQueryVariables
>;
export function useV2UserMembershipsTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2UserMembershipsTabQuery,
        SchemaTypes.V2UserMembershipsTabQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2UserMembershipsTabQuery, SchemaTypes.V2UserMembershipsTabQueryVariables>(
    V2UserMembershipsTabDocument,
    options
  );
}
export type V2UserMembershipsTabQueryHookResult = ReturnType<typeof useV2UserMembershipsTabQuery>;
export type V2UserMembershipsTabLazyQueryHookResult = ReturnType<typeof useV2UserMembershipsTabLazyQuery>;
export type V2UserMembershipsTabSuspenseQueryHookResult = ReturnType<typeof useV2UserMembershipsTabSuspenseQuery>;
export type V2UserMembershipsTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2UserMembershipsTabQuery,
  SchemaTypes.V2UserMembershipsTabQueryVariables
>;
export function refetchV2UserMembershipsTabQuery(variables: SchemaTypes.V2UserMembershipsTabQueryVariables) {
  return { query: V2UserMembershipsTabDocument, variables: variables };
}
export const V2LeaveDocument = gql`
    mutation V2Leave($resource: UUID!, $actor: UUID) {
  leave(resource: $resource, actor: $actor) {
    node {
      id
    }
  }
}
    `;
export type V2LeaveMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2LeaveMutation,
  SchemaTypes.V2LeaveMutationVariables
>;

/**
 * __useV2LeaveMutation__
 *
 * To run a mutation, you first call `useV2LeaveMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2LeaveMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2LeaveMutation, { data, loading, error }] = useV2LeaveMutation({
 *   variables: {
 *      resource: // value for 'resource'
 *      actor: // value for 'actor'
 *   },
 * });
 */
export function useV2LeaveMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.V2LeaveMutation, SchemaTypes.V2LeaveMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2LeaveMutation, SchemaTypes.V2LeaveMutationVariables>(
    V2LeaveDocument,
    options
  );
}
export type V2LeaveMutationHookResult = ReturnType<typeof useV2LeaveMutation>;
export type V2LeaveMutationResult = Apollo.MutationResult<SchemaTypes.V2LeaveMutation>;
export type V2LeaveMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2LeaveMutation,
  SchemaTypes.V2LeaveMutationVariables
>;
export const V2UserOrganizationsTabDocument = gql`
    query V2UserOrganizationsTab($id: UUID!) {
  node(id: $id) {
    id
    ... on User {
      organizations {
        roles
        organization {
          id
          url
          verification
          associateCount
          about {
            displayName
            location
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
      }
    }
  }
}
    `;

/**
 * __useV2UserOrganizationsTabQuery__
 *
 * To run a query within a React component, call `useV2UserOrganizationsTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2UserOrganizationsTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2UserOrganizationsTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserOrganizationsTabQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2UserOrganizationsTabQuery,
    SchemaTypes.V2UserOrganizationsTabQueryVariables
  > &
    ({ variables: SchemaTypes.V2UserOrganizationsTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2UserOrganizationsTabQuery, SchemaTypes.V2UserOrganizationsTabQueryVariables>(
    V2UserOrganizationsTabDocument,
    options
  );
}
export function useV2UserOrganizationsTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2UserOrganizationsTabQuery,
    SchemaTypes.V2UserOrganizationsTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2UserOrganizationsTabQuery, SchemaTypes.V2UserOrganizationsTabQueryVariables>(
    V2UserOrganizationsTabDocument,
    options
  );
}
// @ts-expect-error
export function useV2UserOrganizationsTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2UserOrganizationsTabQuery,
    SchemaTypes.V2UserOrganizationsTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserOrganizationsTabQuery,
  SchemaTypes.V2UserOrganizationsTabQueryVariables
>;
export function useV2UserOrganizationsTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2UserOrganizationsTabQuery,
        SchemaTypes.V2UserOrganizationsTabQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserOrganizationsTabQuery | undefined,
  SchemaTypes.V2UserOrganizationsTabQueryVariables
>;
export function useV2UserOrganizationsTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2UserOrganizationsTabQuery,
        SchemaTypes.V2UserOrganizationsTabQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2UserOrganizationsTabQuery,
    SchemaTypes.V2UserOrganizationsTabQueryVariables
  >(V2UserOrganizationsTabDocument, options);
}
export type V2UserOrganizationsTabQueryHookResult = ReturnType<typeof useV2UserOrganizationsTabQuery>;
export type V2UserOrganizationsTabLazyQueryHookResult = ReturnType<typeof useV2UserOrganizationsTabLazyQuery>;
export type V2UserOrganizationsTabSuspenseQueryHookResult = ReturnType<typeof useV2UserOrganizationsTabSuspenseQuery>;
export type V2UserOrganizationsTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2UserOrganizationsTabQuery,
  SchemaTypes.V2UserOrganizationsTabQueryVariables
>;
export function refetchV2UserOrganizationsTabQuery(variables: SchemaTypes.V2UserOrganizationsTabQueryVariables) {
  return { query: V2UserOrganizationsTabDocument, variables: variables };
}
export const V2DisassociateDocument = gql`
    mutation V2Disassociate($resource: UUID!, $actor: UUID) {
  leave(resource: $resource, actor: $actor, role: "associate") {
    viewer {
      id
    }
  }
}
    `;
export type V2DisassociateMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2DisassociateMutation,
  SchemaTypes.V2DisassociateMutationVariables
>;

/**
 * __useV2DisassociateMutation__
 *
 * To run a mutation, you first call `useV2DisassociateMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2DisassociateMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2DisassociateMutation, { data, loading, error }] = useV2DisassociateMutation({
 *   variables: {
 *      resource: // value for 'resource'
 *      actor: // value for 'actor'
 *   },
 * });
 */
export function useV2DisassociateMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2DisassociateMutation,
    SchemaTypes.V2DisassociateMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2DisassociateMutation, SchemaTypes.V2DisassociateMutationVariables>(
    V2DisassociateDocument,
    options
  );
}
export type V2DisassociateMutationHookResult = ReturnType<typeof useV2DisassociateMutation>;
export type V2DisassociateMutationResult = Apollo.MutationResult<SchemaTypes.V2DisassociateMutation>;
export type V2DisassociateMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2DisassociateMutation,
  SchemaTypes.V2DisassociateMutationVariables
>;
export const V2UserProfileTabDocument = gql`
    query V2UserProfileTab($id: UUID!) {
  node(id: $id) {
    id
    entityType
    ... on User {
      firstName
      lastName
      email
      skills
      keywords
      about {
        displayName
        tagline
        description
        location
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
      }
      links {
        id
        role
        uri
        title
        description
      }
    }
  }
  config {
    storage {
      maxFileSize
      allowedMime
    }
    visualConstraints {
      name
      minWidth
      maxWidth
      minHeight
      maxHeight
      aspectRatio
    }
  }
}
    `;

/**
 * __useV2UserProfileTabQuery__
 *
 * To run a query within a React component, call `useV2UserProfileTabQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2UserProfileTabQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2UserProfileTabQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserProfileTabQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables> &
    ({ variables: SchemaTypes.V2UserProfileTabQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables>(
    V2UserProfileTabDocument,
    options
  );
}
export function useV2UserProfileTabLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2UserProfileTabQuery,
    SchemaTypes.V2UserProfileTabQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables>(
    V2UserProfileTabDocument,
    options
  );
}
// @ts-expect-error
export function useV2UserProfileTabSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2UserProfileTabQuery,
    SchemaTypes.V2UserProfileTabQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables>;
export function useV2UserProfileTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2UserProfileTabQuery | undefined,
  SchemaTypes.V2UserProfileTabQueryVariables
>;
export function useV2UserProfileTabSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2UserProfileTabQuery, SchemaTypes.V2UserProfileTabQueryVariables>(
    V2UserProfileTabDocument,
    options
  );
}
export type V2UserProfileTabQueryHookResult = ReturnType<typeof useV2UserProfileTabQuery>;
export type V2UserProfileTabLazyQueryHookResult = ReturnType<typeof useV2UserProfileTabLazyQuery>;
export type V2UserProfileTabSuspenseQueryHookResult = ReturnType<typeof useV2UserProfileTabSuspenseQuery>;
export type V2UserProfileTabQueryResult = Apollo.QueryResult<
  SchemaTypes.V2UserProfileTabQuery,
  SchemaTypes.V2UserProfileTabQueryVariables
>;
export function refetchV2UserProfileTabQuery(variables: SchemaTypes.V2UserProfileTabQueryVariables) {
  return { query: V2UserProfileTabDocument, variables: variables };
}
export const V2UpdateUserProfileDocument = gql`
    mutation V2UpdateUserProfile($id: UUID!, $about: UpdateAboutInput, $fields: JSON) {
  updateActor(id: $id, about: $about, fields: $fields) {
    id
  }
}
    `;
export type V2UpdateUserProfileMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2UpdateUserProfileMutation,
  SchemaTypes.V2UpdateUserProfileMutationVariables
>;

/**
 * __useV2UpdateUserProfileMutation__
 *
 * To run a mutation, you first call `useV2UpdateUserProfileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2UpdateUserProfileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2UpdateUserProfileMutation, { data, loading, error }] = useV2UpdateUserProfileMutation({
 *   variables: {
 *      id: // value for 'id'
 *      about: // value for 'about'
 *      fields: // value for 'fields'
 *   },
 * });
 */
export function useV2UpdateUserProfileMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2UpdateUserProfileMutation,
    SchemaTypes.V2UpdateUserProfileMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2UpdateUserProfileMutation, SchemaTypes.V2UpdateUserProfileMutationVariables>(
    V2UpdateUserProfileDocument,
    options
  );
}
export type V2UpdateUserProfileMutationHookResult = ReturnType<typeof useV2UpdateUserProfileMutation>;
export type V2UpdateUserProfileMutationResult = Apollo.MutationResult<SchemaTypes.V2UpdateUserProfileMutation>;
export type V2UpdateUserProfileMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2UpdateUserProfileMutation,
  SchemaTypes.V2UpdateUserProfileMutationVariables
>;
export const V2UserProfileSetLabelsDocument = gql`
    mutation V2UserProfileSetLabels($entity: UUID!, $name: String!, $values: [String!]!) {
  setLabels(input: {entity: $entity, name: $name, values: $values}) {
    id
  }
}
    `;
export type V2UserProfileSetLabelsMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2UserProfileSetLabelsMutation,
  SchemaTypes.V2UserProfileSetLabelsMutationVariables
>;

/**
 * __useV2UserProfileSetLabelsMutation__
 *
 * To run a mutation, you first call `useV2UserProfileSetLabelsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2UserProfileSetLabelsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2UserProfileSetLabelsMutation, { data, loading, error }] = useV2UserProfileSetLabelsMutation({
 *   variables: {
 *      entity: // value for 'entity'
 *      name: // value for 'name'
 *      values: // value for 'values'
 *   },
 * });
 */
export function useV2UserProfileSetLabelsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2UserProfileSetLabelsMutation,
    SchemaTypes.V2UserProfileSetLabelsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2UserProfileSetLabelsMutation,
    SchemaTypes.V2UserProfileSetLabelsMutationVariables
  >(V2UserProfileSetLabelsDocument, options);
}
export type V2UserProfileSetLabelsMutationHookResult = ReturnType<typeof useV2UserProfileSetLabelsMutation>;
export type V2UserProfileSetLabelsMutationResult = Apollo.MutationResult<SchemaTypes.V2UserProfileSetLabelsMutation>;
export type V2UserProfileSetLabelsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2UserProfileSetLabelsMutation,
  SchemaTypes.V2UserProfileSetLabelsMutationVariables
>;
export const V2UserProfileUpsertLinkDocument = gql`
    mutation V2UserProfileUpsertLink($owner: UUID!, $id: UUID, $role: String!, $uri: String!, $title: String, $description: String, $file: UUID) {
  upsertLink(
    owner: $owner
    id: $id
    role: $role
    uri: $uri
    title: $title
    description: $description
    file: $file
  ) {
    id
  }
}
    `;
export type V2UserProfileUpsertLinkMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2UserProfileUpsertLinkMutation,
  SchemaTypes.V2UserProfileUpsertLinkMutationVariables
>;

/**
 * __useV2UserProfileUpsertLinkMutation__
 *
 * To run a mutation, you first call `useV2UserProfileUpsertLinkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2UserProfileUpsertLinkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2UserProfileUpsertLinkMutation, { data, loading, error }] = useV2UserProfileUpsertLinkMutation({
 *   variables: {
 *      owner: // value for 'owner'
 *      id: // value for 'id'
 *      role: // value for 'role'
 *      uri: // value for 'uri'
 *      title: // value for 'title'
 *      description: // value for 'description'
 *      file: // value for 'file'
 *   },
 * });
 */
export function useV2UserProfileUpsertLinkMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2UserProfileUpsertLinkMutation,
    SchemaTypes.V2UserProfileUpsertLinkMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2UserProfileUpsertLinkMutation,
    SchemaTypes.V2UserProfileUpsertLinkMutationVariables
  >(V2UserProfileUpsertLinkDocument, options);
}
export type V2UserProfileUpsertLinkMutationHookResult = ReturnType<typeof useV2UserProfileUpsertLinkMutation>;
export type V2UserProfileUpsertLinkMutationResult = Apollo.MutationResult<SchemaTypes.V2UserProfileUpsertLinkMutation>;
export type V2UserProfileUpsertLinkMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2UserProfileUpsertLinkMutation,
  SchemaTypes.V2UserProfileUpsertLinkMutationVariables
>;
export const V2UserProfileDeleteLinkDocument = gql`
    mutation V2UserProfileDeleteLink($id: UUID!) {
  deleteLink(id: $id) {
    id
  }
}
    `;
export type V2UserProfileDeleteLinkMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2UserProfileDeleteLinkMutation,
  SchemaTypes.V2UserProfileDeleteLinkMutationVariables
>;

/**
 * __useV2UserProfileDeleteLinkMutation__
 *
 * To run a mutation, you first call `useV2UserProfileDeleteLinkMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2UserProfileDeleteLinkMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2UserProfileDeleteLinkMutation, { data, loading, error }] = useV2UserProfileDeleteLinkMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UserProfileDeleteLinkMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2UserProfileDeleteLinkMutation,
    SchemaTypes.V2UserProfileDeleteLinkMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2UserProfileDeleteLinkMutation,
    SchemaTypes.V2UserProfileDeleteLinkMutationVariables
  >(V2UserProfileDeleteLinkDocument, options);
}
export type V2UserProfileDeleteLinkMutationHookResult = ReturnType<typeof useV2UserProfileDeleteLinkMutation>;
export type V2UserProfileDeleteLinkMutationResult = Apollo.MutationResult<SchemaTypes.V2UserProfileDeleteLinkMutation>;
export type V2UserProfileDeleteLinkMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2UserProfileDeleteLinkMutation,
  SchemaTypes.V2UserProfileDeleteLinkMutationVariables
>;
export const NativeMcpApiKeysDocument = gql`
    query NativeMcpApiKeys {
  viewer {
    id
    actor {
      id
    }
    apiKeys {
      ...NativeMcpApiKeyMetadata
    }
  }
}
    ${NativeMcpApiKeyMetadataFragmentDoc}`;

/**
 * __useNativeMcpApiKeysQuery__
 *
 * To run a query within a React component, call `useNativeMcpApiKeysQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeMcpApiKeysQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeMcpApiKeysQuery({
 *   variables: {
 *   },
 * });
 */
export function useNativeMcpApiKeysQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>(
    NativeMcpApiKeysDocument,
    options
  );
}
export function useNativeMcpApiKeysLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeMcpApiKeysQuery,
    SchemaTypes.NativeMcpApiKeysQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>(
    NativeMcpApiKeysDocument,
    options
  );
}
// @ts-expect-error
export function useNativeMcpApiKeysSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeMcpApiKeysQuery,
    SchemaTypes.NativeMcpApiKeysQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>;
export function useNativeMcpApiKeysSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeMcpApiKeysQuery | undefined,
  SchemaTypes.NativeMcpApiKeysQueryVariables
>;
export function useNativeMcpApiKeysSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeMcpApiKeysQuery, SchemaTypes.NativeMcpApiKeysQueryVariables>(
    NativeMcpApiKeysDocument,
    options
  );
}
export type NativeMcpApiKeysQueryHookResult = ReturnType<typeof useNativeMcpApiKeysQuery>;
export type NativeMcpApiKeysLazyQueryHookResult = ReturnType<typeof useNativeMcpApiKeysLazyQuery>;
export type NativeMcpApiKeysSuspenseQueryHookResult = ReturnType<typeof useNativeMcpApiKeysSuspenseQuery>;
export type NativeMcpApiKeysQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeMcpApiKeysQuery,
  SchemaTypes.NativeMcpApiKeysQueryVariables
>;
export function refetchNativeMcpApiKeysQuery(variables?: SchemaTypes.NativeMcpApiKeysQueryVariables) {
  return { query: NativeMcpApiKeysDocument, variables: variables };
}
export const NativeMintMcpApiKeyDocument = gql`
    mutation NativeMintMcpApiKey($input: MintKeyInput!) {
  mintApiKey(input: $input) {
    plaintext
    key {
      ...NativeMcpApiKeyMetadata
    }
  }
}
    ${NativeMcpApiKeyMetadataFragmentDoc}`;
export type NativeMintMcpApiKeyMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeMintMcpApiKeyMutation,
  SchemaTypes.NativeMintMcpApiKeyMutationVariables
>;

/**
 * __useNativeMintMcpApiKeyMutation__
 *
 * To run a mutation, you first call `useNativeMintMcpApiKeyMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeMintMcpApiKeyMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeMintMcpApiKeyMutation, { data, loading, error }] = useNativeMintMcpApiKeyMutation({
 *   variables: {
 *      input: // value for 'input'
 *   },
 * });
 */
export function useNativeMintMcpApiKeyMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeMintMcpApiKeyMutation,
    SchemaTypes.NativeMintMcpApiKeyMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.NativeMintMcpApiKeyMutation, SchemaTypes.NativeMintMcpApiKeyMutationVariables>(
    NativeMintMcpApiKeyDocument,
    options
  );
}
export type NativeMintMcpApiKeyMutationHookResult = ReturnType<typeof useNativeMintMcpApiKeyMutation>;
export type NativeMintMcpApiKeyMutationResult = Apollo.MutationResult<SchemaTypes.NativeMintMcpApiKeyMutation>;
export type NativeMintMcpApiKeyMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeMintMcpApiKeyMutation,
  SchemaTypes.NativeMintMcpApiKeyMutationVariables
>;
export const NativeRevokeMcpApiKeyDocument = gql`
    mutation NativeRevokeMcpApiKey($id: UUID!) {
  revokeApiKey(id: $id) {
    id
    status
  }
}
    `;
export type NativeRevokeMcpApiKeyMutationFn = Apollo.MutationFunction<
  SchemaTypes.NativeRevokeMcpApiKeyMutation,
  SchemaTypes.NativeRevokeMcpApiKeyMutationVariables
>;

/**
 * __useNativeRevokeMcpApiKeyMutation__
 *
 * To run a mutation, you first call `useNativeRevokeMcpApiKeyMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useNativeRevokeMcpApiKeyMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [nativeRevokeMcpApiKeyMutation, { data, loading, error }] = useNativeRevokeMcpApiKeyMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useNativeRevokeMcpApiKeyMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.NativeRevokeMcpApiKeyMutation,
    SchemaTypes.NativeRevokeMcpApiKeyMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.NativeRevokeMcpApiKeyMutation,
    SchemaTypes.NativeRevokeMcpApiKeyMutationVariables
  >(NativeRevokeMcpApiKeyDocument, options);
}
export type NativeRevokeMcpApiKeyMutationHookResult = ReturnType<typeof useNativeRevokeMcpApiKeyMutation>;
export type NativeRevokeMcpApiKeyMutationResult = Apollo.MutationResult<SchemaTypes.NativeRevokeMcpApiKeyMutation>;
export type NativeRevokeMcpApiKeyMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.NativeRevokeMcpApiKeyMutation,
  SchemaTypes.NativeRevokeMcpApiKeyMutationVariables
>;
export const NativeUserPageFaceDocument = gql`
    query NativeUserPageFace($id: UUID!, $details: Boolean!) {
  node(id: $id) {
    id
    ... on User {
      url
      can @include(if: $details) {
        message
      }
      memberships @include(if: $details) {
        roles
        space {
          ...OrganizationProfileSpace
        }
      }
      organizations @include(if: $details) {
        organization {
          id
          url
          associateCount
          about {
            displayName
            avatar: facets(namespace: "profile", names: ["avatar"]) {
              namespace
              name
              value
            }
          }
        }
      }
      about {
        displayName
        tagline @include(if: $details)
        description @include(if: $details)
        location @include(if: $details)
        avatar: facets(namespace: "profile", names: ["avatar"]) {
          namespace
          name
          value
        }
        core: facets(namespace: "core") @include(if: $details) {
          namespace
          name
          value
        }
      }
    }
  }
}
    ${OrganizationProfileSpaceFragmentDoc}`;

/**
 * __useNativeUserPageFaceQuery__
 *
 * To run a query within a React component, call `useNativeUserPageFaceQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeUserPageFaceQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeUserPageFaceQuery({
 *   variables: {
 *      id: // value for 'id'
 *      details: // value for 'details'
 *   },
 * });
 */
export function useNativeUserPageFaceQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeUserPageFaceQuery,
    SchemaTypes.NativeUserPageFaceQueryVariables
  > &
    ({ variables: SchemaTypes.NativeUserPageFaceQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeUserPageFaceQuery, SchemaTypes.NativeUserPageFaceQueryVariables>(
    NativeUserPageFaceDocument,
    options
  );
}
export function useNativeUserPageFaceLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeUserPageFaceQuery,
    SchemaTypes.NativeUserPageFaceQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeUserPageFaceQuery, SchemaTypes.NativeUserPageFaceQueryVariables>(
    NativeUserPageFaceDocument,
    options
  );
}
// @ts-expect-error
export function useNativeUserPageFaceSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeUserPageFaceQuery,
    SchemaTypes.NativeUserPageFaceQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.NativeUserPageFaceQuery, SchemaTypes.NativeUserPageFaceQueryVariables>;
export function useNativeUserPageFaceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeUserPageFaceQuery, SchemaTypes.NativeUserPageFaceQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeUserPageFaceQuery | undefined,
  SchemaTypes.NativeUserPageFaceQueryVariables
>;
export function useNativeUserPageFaceSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.NativeUserPageFaceQuery, SchemaTypes.NativeUserPageFaceQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.NativeUserPageFaceQuery, SchemaTypes.NativeUserPageFaceQueryVariables>(
    NativeUserPageFaceDocument,
    options
  );
}
export type NativeUserPageFaceQueryHookResult = ReturnType<typeof useNativeUserPageFaceQuery>;
export type NativeUserPageFaceLazyQueryHookResult = ReturnType<typeof useNativeUserPageFaceLazyQuery>;
export type NativeUserPageFaceSuspenseQueryHookResult = ReturnType<typeof useNativeUserPageFaceSuspenseQuery>;
export type NativeUserPageFaceQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeUserPageFaceQuery,
  SchemaTypes.NativeUserPageFaceQueryVariables
>;
export function refetchNativeUserPageFaceQuery(variables: SchemaTypes.NativeUserPageFaceQueryVariables) {
  return { query: NativeUserPageFaceDocument, variables: variables };
}
export const UserSecurityAuthenticationMethodsDocument = gql`
    query UserSecurityAuthenticationMethods {
  viewer {
    id
    actor {
      id
      ... on User {
        credentialTypes
        oidcProviders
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
// @ts-expect-error
export function useUserSecurityAuthenticationMethodsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.UserSecurityAuthenticationMethodsQuery,
    SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.UserSecurityAuthenticationMethodsQuery,
  SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
>;
export function useUserSecurityAuthenticationMethodsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.UserSecurityAuthenticationMethodsQuery,
        SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.UserSecurityAuthenticationMethodsQuery | undefined,
  SchemaTypes.UserSecurityAuthenticationMethodsQueryVariables
>;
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
export const V2SavePersonalSettingsDocument = gql`
    mutation V2SavePersonalSettings($id: UUID!, $value: JSON!) {
  setSettings(id: $id, namespace: "core", name: "user_settings", value: $value) {
    id
  }
}
    `;
export type V2SavePersonalSettingsMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SavePersonalSettingsMutation,
  SchemaTypes.V2SavePersonalSettingsMutationVariables
>;

/**
 * __useV2SavePersonalSettingsMutation__
 *
 * To run a mutation, you first call `useV2SavePersonalSettingsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SavePersonalSettingsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SavePersonalSettingsMutation, { data, loading, error }] = useV2SavePersonalSettingsMutation({
 *   variables: {
 *      id: // value for 'id'
 *      value: // value for 'value'
 *   },
 * });
 */
export function useV2SavePersonalSettingsMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SavePersonalSettingsMutation,
    SchemaTypes.V2SavePersonalSettingsMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.V2SavePersonalSettingsMutation,
    SchemaTypes.V2SavePersonalSettingsMutationVariables
  >(V2SavePersonalSettingsDocument, options);
}
export type V2SavePersonalSettingsMutationHookResult = ReturnType<typeof useV2SavePersonalSettingsMutation>;
export type V2SavePersonalSettingsMutationResult = Apollo.MutationResult<SchemaTypes.V2SavePersonalSettingsMutation>;
export type V2SavePersonalSettingsMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SavePersonalSettingsMutation,
  SchemaTypes.V2SavePersonalSettingsMutationVariables
>;
export const V2VcWizardSpacesDocument = gql`
    query V2VcWizardSpaces($account: UUID!, $after: String) {
  spaces(filter: {account: $account, kind: SPACE}, first: 100, after: $after) {
    edges {
      node {
        id
        depth
        parent {
          id
        }
        can {
          read
        }
        about {
          displayName
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useV2VcWizardSpacesQuery__
 *
 * To run a query within a React component, call `useV2VcWizardSpacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VcWizardSpacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VcWizardSpacesQuery({
 *   variables: {
 *      account: // value for 'account'
 *      after: // value for 'after'
 *   },
 * });
 */
export function useV2VcWizardSpacesQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables> &
    ({ variables: SchemaTypes.V2VcWizardSpacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables>(
    V2VcWizardSpacesDocument,
    options
  );
}
export function useV2VcWizardSpacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VcWizardSpacesQuery,
    SchemaTypes.V2VcWizardSpacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables>(
    V2VcWizardSpacesDocument,
    options
  );
}
// @ts-expect-error
export function useV2VcWizardSpacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VcWizardSpacesQuery,
    SchemaTypes.V2VcWizardSpacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables>;
export function useV2VcWizardSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VcWizardSpacesQuery | undefined,
  SchemaTypes.V2VcWizardSpacesQueryVariables
>;
export function useV2VcWizardSpacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VcWizardSpacesQuery, SchemaTypes.V2VcWizardSpacesQueryVariables>(
    V2VcWizardSpacesDocument,
    options
  );
}
export type V2VcWizardSpacesQueryHookResult = ReturnType<typeof useV2VcWizardSpacesQuery>;
export type V2VcWizardSpacesLazyQueryHookResult = ReturnType<typeof useV2VcWizardSpacesLazyQuery>;
export type V2VcWizardSpacesSuspenseQueryHookResult = ReturnType<typeof useV2VcWizardSpacesSuspenseQuery>;
export type V2VcWizardSpacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VcWizardSpacesQuery,
  SchemaTypes.V2VcWizardSpacesQueryVariables
>;
export function refetchV2VcWizardSpacesQuery(variables: SchemaTypes.V2VcWizardSpacesQueryVariables) {
  return { query: V2VcWizardSpacesDocument, variables: variables };
}
export const ChatRecipientDirectoryDocument = gql`
    query ChatRecipientDirectory($terms: String!) {
  actors(filter: {types: ["user"], terms: $terms}, first: 20) {
    edges {
      node {
        id
        about {
          displayName
          location
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
      }
    }
  }
}
    `;

/**
 * __useChatRecipientDirectoryQuery__
 *
 * To run a query within a React component, call `useChatRecipientDirectoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useChatRecipientDirectoryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useChatRecipientDirectoryQuery({
 *   variables: {
 *      terms: // value for 'terms'
 *   },
 * });
 */
export function useChatRecipientDirectoryQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.ChatRecipientDirectoryQuery,
    SchemaTypes.ChatRecipientDirectoryQueryVariables
  > &
    ({ variables: SchemaTypes.ChatRecipientDirectoryQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.ChatRecipientDirectoryQuery, SchemaTypes.ChatRecipientDirectoryQueryVariables>(
    ChatRecipientDirectoryDocument,
    options
  );
}
export function useChatRecipientDirectoryLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.ChatRecipientDirectoryQuery,
    SchemaTypes.ChatRecipientDirectoryQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.ChatRecipientDirectoryQuery, SchemaTypes.ChatRecipientDirectoryQueryVariables>(
    ChatRecipientDirectoryDocument,
    options
  );
}
// @ts-expect-error
export function useChatRecipientDirectorySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.ChatRecipientDirectoryQuery,
    SchemaTypes.ChatRecipientDirectoryQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ChatRecipientDirectoryQuery,
  SchemaTypes.ChatRecipientDirectoryQueryVariables
>;
export function useChatRecipientDirectorySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ChatRecipientDirectoryQuery,
        SchemaTypes.ChatRecipientDirectoryQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.ChatRecipientDirectoryQuery | undefined,
  SchemaTypes.ChatRecipientDirectoryQueryVariables
>;
export function useChatRecipientDirectorySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.ChatRecipientDirectoryQuery,
        SchemaTypes.ChatRecipientDirectoryQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.ChatRecipientDirectoryQuery,
    SchemaTypes.ChatRecipientDirectoryQueryVariables
  >(ChatRecipientDirectoryDocument, options);
}
export type ChatRecipientDirectoryQueryHookResult = ReturnType<typeof useChatRecipientDirectoryQuery>;
export type ChatRecipientDirectoryLazyQueryHookResult = ReturnType<typeof useChatRecipientDirectoryLazyQuery>;
export type ChatRecipientDirectorySuspenseQueryHookResult = ReturnType<typeof useChatRecipientDirectorySuspenseQuery>;
export type ChatRecipientDirectoryQueryResult = Apollo.QueryResult<
  SchemaTypes.ChatRecipientDirectoryQuery,
  SchemaTypes.ChatRecipientDirectoryQueryVariables
>;
export function refetchChatRecipientDirectoryQuery(variables: SchemaTypes.ChatRecipientDirectoryQueryVariables) {
  return { query: ChatRecipientDirectoryDocument, variables: variables };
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
export const V2InboxDocument = gql`
    query V2Inbox($showInbox: Boolean!, $after: String, $categories: [NotificationCategory!]) {
  viewer {
    id
    unread {
      notifications
      byCategory {
        category
        count
      }
    }
  }
  notifications(first: 10, after: $after, categories: $categories) @include(if: $showInbox) {
    edges {
      cursor
      node {
        id
        type
        category
        state
        createdAt
        payload
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
    `;

/**
 * __useV2InboxQuery__
 *
 * To run a query within a React component, call `useV2InboxQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2InboxQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2InboxQuery({
 *   variables: {
 *      showInbox: // value for 'showInbox'
 *      after: // value for 'after'
 *      categories: // value for 'categories'
 *   },
 * });
 */
export function useV2InboxQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables> &
    ({ variables: SchemaTypes.V2InboxQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>(V2InboxDocument, options);
}
export function useV2InboxLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>(V2InboxDocument, options);
}
// @ts-expect-error
export function useV2InboxSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>;
export function useV2InboxSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2InboxQuery | undefined, SchemaTypes.V2InboxQueryVariables>;
export function useV2InboxSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>(V2InboxDocument, options);
}
export type V2InboxQueryHookResult = ReturnType<typeof useV2InboxQuery>;
export type V2InboxLazyQueryHookResult = ReturnType<typeof useV2InboxLazyQuery>;
export type V2InboxSuspenseQueryHookResult = ReturnType<typeof useV2InboxSuspenseQuery>;
export type V2InboxQueryResult = Apollo.QueryResult<SchemaTypes.V2InboxQuery, SchemaTypes.V2InboxQueryVariables>;
export function refetchV2InboxQuery(variables: SchemaTypes.V2InboxQueryVariables) {
  return { query: V2InboxDocument, variables: variables };
}
export const V2MarkInboxDocument = gql`
    mutation V2MarkInbox($ids: [UUID!], $categories: [NotificationCategory!], $state: NotificationState!) {
  markNotifications(ids: $ids, categories: $categories, state: $state) {
    id
    unread {
      notifications
      byCategory {
        category
        count
      }
    }
  }
}
    `;
export type V2MarkInboxMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2MarkInboxMutation,
  SchemaTypes.V2MarkInboxMutationVariables
>;

/**
 * __useV2MarkInboxMutation__
 *
 * To run a mutation, you first call `useV2MarkInboxMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2MarkInboxMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2MarkInboxMutation, { data, loading, error }] = useV2MarkInboxMutation({
 *   variables: {
 *      ids: // value for 'ids'
 *      categories: // value for 'categories'
 *      state: // value for 'state'
 *   },
 * });
 */
export function useV2MarkInboxMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.V2MarkInboxMutation, SchemaTypes.V2MarkInboxMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2MarkInboxMutation, SchemaTypes.V2MarkInboxMutationVariables>(
    V2MarkInboxDocument,
    options
  );
}
export type V2MarkInboxMutationHookResult = ReturnType<typeof useV2MarkInboxMutation>;
export type V2MarkInboxMutationResult = Apollo.MutationResult<SchemaTypes.V2MarkInboxMutation>;
export type V2MarkInboxMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2MarkInboxMutation,
  SchemaTypes.V2MarkInboxMutationVariables
>;
export const V2InboxFacesDocument = gql`
    query V2InboxFaces($ids: [UUID!]!) {
  viewer {
    id
  }
  readMeta(ids: $ids) {
    id
    meta {
      displayName
      avatar: facets(namespace: "profile", names: ["avatar"]) {
        namespace
        name
        value
      }
    }
  }
}
    `;

/**
 * __useV2InboxFacesQuery__
 *
 * To run a query within a React component, call `useV2InboxFacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2InboxFacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2InboxFacesQuery({
 *   variables: {
 *      ids: // value for 'ids'
 *   },
 * });
 */
export function useV2InboxFacesQuery(
  baseOptions: Apollo.QueryHookOptions<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables> &
    ({ variables: SchemaTypes.V2InboxFacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>(
    V2InboxFacesDocument,
    options
  );
}
export function useV2InboxFacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>(
    V2InboxFacesDocument,
    options
  );
}
// @ts-expect-error
export function useV2InboxFacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>;
export function useV2InboxFacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2InboxFacesQuery | undefined, SchemaTypes.V2InboxFacesQueryVariables>;
export function useV2InboxFacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2InboxFacesQuery, SchemaTypes.V2InboxFacesQueryVariables>(
    V2InboxFacesDocument,
    options
  );
}
export type V2InboxFacesQueryHookResult = ReturnType<typeof useV2InboxFacesQuery>;
export type V2InboxFacesLazyQueryHookResult = ReturnType<typeof useV2InboxFacesLazyQuery>;
export type V2InboxFacesSuspenseQueryHookResult = ReturnType<typeof useV2InboxFacesSuspenseQuery>;
export type V2InboxFacesQueryResult = Apollo.QueryResult<
  SchemaTypes.V2InboxFacesQuery,
  SchemaTypes.V2InboxFacesQueryVariables
>;
export function refetchV2InboxFacesQuery(variables: SchemaTypes.V2InboxFacesQueryVariables) {
  return { query: V2InboxFacesDocument, variables: variables };
}
export const V2InboxDestinationDocument = gql`
    query V2InboxDestination($id: UUID!) {
  viewer {
    id
  }
  node(id: $id) {
    ... on Actor {
      url
    }
    ... on Space {
      url
    }
    ... on Post {
      url
    }
  }
}
    `;

/**
 * __useV2InboxDestinationQuery__
 *
 * To run a query within a React component, call `useV2InboxDestinationQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2InboxDestinationQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2InboxDestinationQuery({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2InboxDestinationQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.V2InboxDestinationQuery,
    SchemaTypes.V2InboxDestinationQueryVariables
  > &
    ({ variables: SchemaTypes.V2InboxDestinationQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2InboxDestinationQuery, SchemaTypes.V2InboxDestinationQueryVariables>(
    V2InboxDestinationDocument,
    options
  );
}
export function useV2InboxDestinationLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2InboxDestinationQuery,
    SchemaTypes.V2InboxDestinationQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2InboxDestinationQuery, SchemaTypes.V2InboxDestinationQueryVariables>(
    V2InboxDestinationDocument,
    options
  );
}
// @ts-expect-error
export function useV2InboxDestinationSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2InboxDestinationQuery,
    SchemaTypes.V2InboxDestinationQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2InboxDestinationQuery, SchemaTypes.V2InboxDestinationQueryVariables>;
export function useV2InboxDestinationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxDestinationQuery, SchemaTypes.V2InboxDestinationQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2InboxDestinationQuery | undefined,
  SchemaTypes.V2InboxDestinationQueryVariables
>;
export function useV2InboxDestinationSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2InboxDestinationQuery, SchemaTypes.V2InboxDestinationQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2InboxDestinationQuery, SchemaTypes.V2InboxDestinationQueryVariables>(
    V2InboxDestinationDocument,
    options
  );
}
export type V2InboxDestinationQueryHookResult = ReturnType<typeof useV2InboxDestinationQuery>;
export type V2InboxDestinationLazyQueryHookResult = ReturnType<typeof useV2InboxDestinationLazyQuery>;
export type V2InboxDestinationSuspenseQueryHookResult = ReturnType<typeof useV2InboxDestinationSuspenseQuery>;
export type V2InboxDestinationQueryResult = Apollo.QueryResult<
  SchemaTypes.V2InboxDestinationQuery,
  SchemaTypes.V2InboxDestinationQueryVariables
>;
export function refetchV2InboxDestinationQuery(variables: SchemaTypes.V2InboxDestinationQueryVariables) {
  return { query: V2InboxDestinationDocument, variables: variables };
}
export const V2PushSubscriptionsDocument = gql`
    query V2PushSubscriptions {
  viewer {
    id
    pushSubscriptions {
      id
      transport
      status
      userAgent
    }
  }
}
    `;

/**
 * __useV2PushSubscriptionsQuery__
 *
 * To run a query within a React component, call `useV2PushSubscriptionsQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2PushSubscriptionsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2PushSubscriptionsQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2PushSubscriptionsQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2PushSubscriptionsQuery,
    SchemaTypes.V2PushSubscriptionsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2PushSubscriptionsQuery, SchemaTypes.V2PushSubscriptionsQueryVariables>(
    V2PushSubscriptionsDocument,
    options
  );
}
export function useV2PushSubscriptionsLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2PushSubscriptionsQuery,
    SchemaTypes.V2PushSubscriptionsQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2PushSubscriptionsQuery, SchemaTypes.V2PushSubscriptionsQueryVariables>(
    V2PushSubscriptionsDocument,
    options
  );
}
// @ts-expect-error
export function useV2PushSubscriptionsSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2PushSubscriptionsQuery,
    SchemaTypes.V2PushSubscriptionsQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2PushSubscriptionsQuery, SchemaTypes.V2PushSubscriptionsQueryVariables>;
export function useV2PushSubscriptionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2PushSubscriptionsQuery,
        SchemaTypes.V2PushSubscriptionsQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2PushSubscriptionsQuery | undefined,
  SchemaTypes.V2PushSubscriptionsQueryVariables
>;
export function useV2PushSubscriptionsSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2PushSubscriptionsQuery,
        SchemaTypes.V2PushSubscriptionsQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2PushSubscriptionsQuery, SchemaTypes.V2PushSubscriptionsQueryVariables>(
    V2PushSubscriptionsDocument,
    options
  );
}
export type V2PushSubscriptionsQueryHookResult = ReturnType<typeof useV2PushSubscriptionsQuery>;
export type V2PushSubscriptionsLazyQueryHookResult = ReturnType<typeof useV2PushSubscriptionsLazyQuery>;
export type V2PushSubscriptionsSuspenseQueryHookResult = ReturnType<typeof useV2PushSubscriptionsSuspenseQuery>;
export type V2PushSubscriptionsQueryResult = Apollo.QueryResult<
  SchemaTypes.V2PushSubscriptionsQuery,
  SchemaTypes.V2PushSubscriptionsQueryVariables
>;
export function refetchV2PushSubscriptionsQuery(variables?: SchemaTypes.V2PushSubscriptionsQueryVariables) {
  return { query: V2PushSubscriptionsDocument, variables: variables };
}
export const V2SubscribePushDocument = gql`
    mutation V2SubscribePush($transport: String!, $endpoint: String!, $keys: JSON, $userAgent: String) {
  subscribePush(
    transport: $transport
    endpoint: $endpoint
    keys: $keys
    userAgent: $userAgent
  ) {
    id
    status
  }
}
    `;
export type V2SubscribePushMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2SubscribePushMutation,
  SchemaTypes.V2SubscribePushMutationVariables
>;

/**
 * __useV2SubscribePushMutation__
 *
 * To run a mutation, you first call `useV2SubscribePushMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2SubscribePushMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2SubscribePushMutation, { data, loading, error }] = useV2SubscribePushMutation({
 *   variables: {
 *      transport: // value for 'transport'
 *      endpoint: // value for 'endpoint'
 *      keys: // value for 'keys'
 *      userAgent: // value for 'userAgent'
 *   },
 * });
 */
export function useV2SubscribePushMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2SubscribePushMutation,
    SchemaTypes.V2SubscribePushMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2SubscribePushMutation, SchemaTypes.V2SubscribePushMutationVariables>(
    V2SubscribePushDocument,
    options
  );
}
export type V2SubscribePushMutationHookResult = ReturnType<typeof useV2SubscribePushMutation>;
export type V2SubscribePushMutationResult = Apollo.MutationResult<SchemaTypes.V2SubscribePushMutation>;
export type V2SubscribePushMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2SubscribePushMutation,
  SchemaTypes.V2SubscribePushMutationVariables
>;
export const V2UnsubscribePushDocument = gql`
    mutation V2UnsubscribePush($id: UUID!) {
  unsubscribePush(id: $id)
}
    `;
export type V2UnsubscribePushMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2UnsubscribePushMutation,
  SchemaTypes.V2UnsubscribePushMutationVariables
>;

/**
 * __useV2UnsubscribePushMutation__
 *
 * To run a mutation, you first call `useV2UnsubscribePushMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2UnsubscribePushMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2UnsubscribePushMutation, { data, loading, error }] = useV2UnsubscribePushMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2UnsubscribePushMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.V2UnsubscribePushMutation,
    SchemaTypes.V2UnsubscribePushMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2UnsubscribePushMutation, SchemaTypes.V2UnsubscribePushMutationVariables>(
    V2UnsubscribePushDocument,
    options
  );
}
export type V2UnsubscribePushMutationHookResult = ReturnType<typeof useV2UnsubscribePushMutation>;
export type V2UnsubscribePushMutationResult = Apollo.MutationResult<SchemaTypes.V2UnsubscribePushMutation>;
export type V2UnsubscribePushMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2UnsubscribePushMutation,
  SchemaTypes.V2UnsubscribePushMutationVariables
>;
export const V2EnablePushDocument = gql`
    mutation V2EnablePush($id: UUID!) {
  enablePush(id: $id)
}
    `;
export type V2EnablePushMutationFn = Apollo.MutationFunction<
  SchemaTypes.V2EnablePushMutation,
  SchemaTypes.V2EnablePushMutationVariables
>;

/**
 * __useV2EnablePushMutation__
 *
 * To run a mutation, you first call `useV2EnablePushMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useV2EnablePushMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [v2EnablePushMutation, { data, loading, error }] = useV2EnablePushMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useV2EnablePushMutation(
  baseOptions?: Apollo.MutationHookOptions<SchemaTypes.V2EnablePushMutation, SchemaTypes.V2EnablePushMutationVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<SchemaTypes.V2EnablePushMutation, SchemaTypes.V2EnablePushMutationVariables>(
    V2EnablePushDocument,
    options
  );
}
export type V2EnablePushMutationHookResult = ReturnType<typeof useV2EnablePushMutation>;
export type V2EnablePushMutationResult = Apollo.MutationResult<SchemaTypes.V2EnablePushMutation>;
export type V2EnablePushMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.V2EnablePushMutation,
  SchemaTypes.V2EnablePushMutationVariables
>;
export const V2VapidPublicKeyDocument = gql`
    query V2VapidPublicKey {
  config {
    vapidPublicKey
  }
}
    `;

/**
 * __useV2VapidPublicKeyQuery__
 *
 * To run a query within a React component, call `useV2VapidPublicKeyQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2VapidPublicKeyQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2VapidPublicKeyQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2VapidPublicKeyQuery(
  baseOptions?: Apollo.QueryHookOptions<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>(
    V2VapidPublicKeyDocument,
    options
  );
}
export function useV2VapidPublicKeyLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2VapidPublicKeyQuery,
    SchemaTypes.V2VapidPublicKeyQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>(
    V2VapidPublicKeyDocument,
    options
  );
}
// @ts-expect-error
export function useV2VapidPublicKeySuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2VapidPublicKeyQuery,
    SchemaTypes.V2VapidPublicKeyQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>;
export function useV2VapidPublicKeySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2VapidPublicKeyQuery | undefined,
  SchemaTypes.V2VapidPublicKeyQueryVariables
>;
export function useV2VapidPublicKeySuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.V2VapidPublicKeyQuery, SchemaTypes.V2VapidPublicKeyQueryVariables>(
    V2VapidPublicKeyDocument,
    options
  );
}
export type V2VapidPublicKeyQueryHookResult = ReturnType<typeof useV2VapidPublicKeyQuery>;
export type V2VapidPublicKeyLazyQueryHookResult = ReturnType<typeof useV2VapidPublicKeyLazyQuery>;
export type V2VapidPublicKeySuspenseQueryHookResult = ReturnType<typeof useV2VapidPublicKeySuspenseQuery>;
export type V2VapidPublicKeyQueryResult = Apollo.QueryResult<
  SchemaTypes.V2VapidPublicKeyQuery,
  SchemaTypes.V2VapidPublicKeyQueryVariables
>;
export function refetchV2VapidPublicKeyQuery(variables?: SchemaTypes.V2VapidPublicKeyQueryVariables) {
  return { query: V2VapidPublicKeyDocument, variables: variables };
}
export const NativeRouteResolutionDocument = gql`
    query NativeRouteResolution($url: String!, $withSpacePage: Boolean! = false) {
  resolve(url: $url) {
    ...NativeResolvedRoute
  }
}
    ${NativeResolvedRouteFragmentDoc}
${SpaceInputsFragmentDoc}
${SpaceShellFieldsFragmentDoc}
${SpaceDocumentFragmentDoc}
${SpaceUploadSettingsFragmentDoc}
${LeadFaceFragmentDoc}
${ActorIdentityFragmentDoc}
${CalendarSpaceCanFragmentDoc}`;

/**
 * __useNativeRouteResolutionQuery__
 *
 * To run a query within a React component, call `useNativeRouteResolutionQuery` and pass it any options that fit your needs.
 * When your component renders, `useNativeRouteResolutionQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useNativeRouteResolutionQuery({
 *   variables: {
 *      url: // value for 'url'
 *      withSpacePage: // value for 'withSpacePage'
 *   },
 * });
 */
export function useNativeRouteResolutionQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.NativeRouteResolutionQuery,
    SchemaTypes.NativeRouteResolutionQueryVariables
  > &
    ({ variables: SchemaTypes.NativeRouteResolutionQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.NativeRouteResolutionQuery, SchemaTypes.NativeRouteResolutionQueryVariables>(
    NativeRouteResolutionDocument,
    options
  );
}
export function useNativeRouteResolutionLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.NativeRouteResolutionQuery,
    SchemaTypes.NativeRouteResolutionQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.NativeRouteResolutionQuery, SchemaTypes.NativeRouteResolutionQueryVariables>(
    NativeRouteResolutionDocument,
    options
  );
}
// @ts-expect-error
export function useNativeRouteResolutionSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.NativeRouteResolutionQuery,
    SchemaTypes.NativeRouteResolutionQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeRouteResolutionQuery,
  SchemaTypes.NativeRouteResolutionQueryVariables
>;
export function useNativeRouteResolutionSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeRouteResolutionQuery,
        SchemaTypes.NativeRouteResolutionQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.NativeRouteResolutionQuery | undefined,
  SchemaTypes.NativeRouteResolutionQueryVariables
>;
export function useNativeRouteResolutionSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.NativeRouteResolutionQuery,
        SchemaTypes.NativeRouteResolutionQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.NativeRouteResolutionQuery,
    SchemaTypes.NativeRouteResolutionQueryVariables
  >(NativeRouteResolutionDocument, options);
}
export type NativeRouteResolutionQueryHookResult = ReturnType<typeof useNativeRouteResolutionQuery>;
export type NativeRouteResolutionLazyQueryHookResult = ReturnType<typeof useNativeRouteResolutionLazyQuery>;
export type NativeRouteResolutionSuspenseQueryHookResult = ReturnType<typeof useNativeRouteResolutionSuspenseQuery>;
export type NativeRouteResolutionQueryResult = Apollo.QueryResult<
  SchemaTypes.NativeRouteResolutionQuery,
  SchemaTypes.NativeRouteResolutionQueryVariables
>;
export function refetchNativeRouteResolutionQuery(variables: SchemaTypes.NativeRouteResolutionQueryVariables) {
  return { query: NativeRouteResolutionDocument, variables: variables };
}
export const V2SecondFactorRequirementDocument = gql`
    query V2SecondFactorRequirement {
  viewer {
    id
    secondFactorRequirement {
      covered
      deadline
      satisfied
      secondWayNeeded
    }
  }
}
    `;

/**
 * __useV2SecondFactorRequirementQuery__
 *
 * To run a query within a React component, call `useV2SecondFactorRequirementQuery` and pass it any options that fit your needs.
 * When your component renders, `useV2SecondFactorRequirementQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useV2SecondFactorRequirementQuery({
 *   variables: {
 *   },
 * });
 */
export function useV2SecondFactorRequirementQuery(
  baseOptions?: Apollo.QueryHookOptions<
    SchemaTypes.V2SecondFactorRequirementQuery,
    SchemaTypes.V2SecondFactorRequirementQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<
    SchemaTypes.V2SecondFactorRequirementQuery,
    SchemaTypes.V2SecondFactorRequirementQueryVariables
  >(V2SecondFactorRequirementDocument, options);
}
export function useV2SecondFactorRequirementLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.V2SecondFactorRequirementQuery,
    SchemaTypes.V2SecondFactorRequirementQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<
    SchemaTypes.V2SecondFactorRequirementQuery,
    SchemaTypes.V2SecondFactorRequirementQueryVariables
  >(V2SecondFactorRequirementDocument, options);
}
// @ts-expect-error
export function useV2SecondFactorRequirementSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.V2SecondFactorRequirementQuery,
    SchemaTypes.V2SecondFactorRequirementQueryVariables
  >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SecondFactorRequirementQuery,
  SchemaTypes.V2SecondFactorRequirementQueryVariables
>;
export function useV2SecondFactorRequirementSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SecondFactorRequirementQuery,
        SchemaTypes.V2SecondFactorRequirementQueryVariables
      >
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.V2SecondFactorRequirementQuery | undefined,
  SchemaTypes.V2SecondFactorRequirementQueryVariables
>;
export function useV2SecondFactorRequirementSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<
        SchemaTypes.V2SecondFactorRequirementQuery,
        SchemaTypes.V2SecondFactorRequirementQueryVariables
      >
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<
    SchemaTypes.V2SecondFactorRequirementQuery,
    SchemaTypes.V2SecondFactorRequirementQueryVariables
  >(V2SecondFactorRequirementDocument, options);
}
export type V2SecondFactorRequirementQueryHookResult = ReturnType<typeof useV2SecondFactorRequirementQuery>;
export type V2SecondFactorRequirementLazyQueryHookResult = ReturnType<typeof useV2SecondFactorRequirementLazyQuery>;
export type V2SecondFactorRequirementSuspenseQueryHookResult = ReturnType<
  typeof useV2SecondFactorRequirementSuspenseQuery
>;
export type V2SecondFactorRequirementQueryResult = Apollo.QueryResult<
  SchemaTypes.V2SecondFactorRequirementQuery,
  SchemaTypes.V2SecondFactorRequirementQueryVariables
>;
export function refetchV2SecondFactorRequirementQuery(variables?: SchemaTypes.V2SecondFactorRequirementQueryVariables) {
  return { query: V2SecondFactorRequirementDocument, variables: variables };
}
export const ResetGuidanceConversationDocument = gql`
    mutation ResetGuidanceConversation($id: UUID!) {
  resetConversation(id: $id) {
    id
  }
}
    `;
export type ResetGuidanceConversationMutationFn = Apollo.MutationFunction<
  SchemaTypes.ResetGuidanceConversationMutation,
  SchemaTypes.ResetGuidanceConversationMutationVariables
>;

/**
 * __useResetGuidanceConversationMutation__
 *
 * To run a mutation, you first call `useResetGuidanceConversationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResetGuidanceConversationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resetGuidanceConversationMutation, { data, loading, error }] = useResetGuidanceConversationMutation({
 *   variables: {
 *      id: // value for 'id'
 *   },
 * });
 */
export function useResetGuidanceConversationMutation(
  baseOptions?: Apollo.MutationHookOptions<
    SchemaTypes.ResetGuidanceConversationMutation,
    SchemaTypes.ResetGuidanceConversationMutationVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useMutation<
    SchemaTypes.ResetGuidanceConversationMutation,
    SchemaTypes.ResetGuidanceConversationMutationVariables
  >(ResetGuidanceConversationDocument, options);
}
export type ResetGuidanceConversationMutationHookResult = ReturnType<typeof useResetGuidanceConversationMutation>;
export type ResetGuidanceConversationMutationResult =
  Apollo.MutationResult<SchemaTypes.ResetGuidanceConversationMutation>;
export type ResetGuidanceConversationMutationOptions = Apollo.BaseMutationOptions<
  SchemaTypes.ResetGuidanceConversationMutation,
  SchemaTypes.ResetGuidanceConversationMutationVariables
>;
export const MessageAuthorFacesDocument = gql`
    query MessageAuthorFaces($ids: [UUID!]!, $withUrl: Boolean! = false, $withMessage: Boolean! = false) {
  actors(filter: {ids: $ids}) {
    edges {
      node {
        id
        url @include(if: $withUrl)
        can @include(if: $withMessage) {
          message
        }
        about {
          displayName
          avatar: facets(namespace: "profile", names: ["avatar"]) {
            namespace
            name
            value
          }
        }
      }
    }
  }
}
    `;

/**
 * __useMessageAuthorFacesQuery__
 *
 * To run a query within a React component, call `useMessageAuthorFacesQuery` and pass it any options that fit your needs.
 * When your component renders, `useMessageAuthorFacesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMessageAuthorFacesQuery({
 *   variables: {
 *      ids: // value for 'ids'
 *      withUrl: // value for 'withUrl'
 *      withMessage: // value for 'withMessage'
 *   },
 * });
 */
export function useMessageAuthorFacesQuery(
  baseOptions: Apollo.QueryHookOptions<
    SchemaTypes.MessageAuthorFacesQuery,
    SchemaTypes.MessageAuthorFacesQueryVariables
  > &
    ({ variables: SchemaTypes.MessageAuthorFacesQueryVariables; skip?: boolean } | { skip: boolean })
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useQuery<SchemaTypes.MessageAuthorFacesQuery, SchemaTypes.MessageAuthorFacesQueryVariables>(
    MessageAuthorFacesDocument,
    options
  );
}
export function useMessageAuthorFacesLazyQuery(
  baseOptions?: Apollo.LazyQueryHookOptions<
    SchemaTypes.MessageAuthorFacesQuery,
    SchemaTypes.MessageAuthorFacesQueryVariables
  >
) {
  const options = { ...defaultOptions, ...baseOptions };
  return Apollo.useLazyQuery<SchemaTypes.MessageAuthorFacesQuery, SchemaTypes.MessageAuthorFacesQueryVariables>(
    MessageAuthorFacesDocument,
    options
  );
}
// @ts-expect-error
export function useMessageAuthorFacesSuspenseQuery(
  baseOptions?: Apollo.SuspenseQueryHookOptions<
    SchemaTypes.MessageAuthorFacesQuery,
    SchemaTypes.MessageAuthorFacesQueryVariables
  >
): Apollo.UseSuspenseQueryResult<SchemaTypes.MessageAuthorFacesQuery, SchemaTypes.MessageAuthorFacesQueryVariables>;
export function useMessageAuthorFacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MessageAuthorFacesQuery, SchemaTypes.MessageAuthorFacesQueryVariables>
): Apollo.UseSuspenseQueryResult<
  SchemaTypes.MessageAuthorFacesQuery | undefined,
  SchemaTypes.MessageAuthorFacesQueryVariables
>;
export function useMessageAuthorFacesSuspenseQuery(
  baseOptions?:
    | Apollo.SkipToken
    | Apollo.SuspenseQueryHookOptions<SchemaTypes.MessageAuthorFacesQuery, SchemaTypes.MessageAuthorFacesQueryVariables>
) {
  const options = baseOptions === Apollo.skipToken ? baseOptions : { ...defaultOptions, ...baseOptions };
  return Apollo.useSuspenseQuery<SchemaTypes.MessageAuthorFacesQuery, SchemaTypes.MessageAuthorFacesQueryVariables>(
    MessageAuthorFacesDocument,
    options
  );
}
export type MessageAuthorFacesQueryHookResult = ReturnType<typeof useMessageAuthorFacesQuery>;
export type MessageAuthorFacesLazyQueryHookResult = ReturnType<typeof useMessageAuthorFacesLazyQuery>;
export type MessageAuthorFacesSuspenseQueryHookResult = ReturnType<typeof useMessageAuthorFacesSuspenseQuery>;
export type MessageAuthorFacesQueryResult = Apollo.QueryResult<
  SchemaTypes.MessageAuthorFacesQuery,
  SchemaTypes.MessageAuthorFacesQueryVariables
>;
export function refetchMessageAuthorFacesQuery(variables: SchemaTypes.MessageAuthorFacesQueryVariables) {
  return { query: MessageAuthorFacesDocument, variables: variables };
}

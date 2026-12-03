import type { LicenseEntitlementType, RoleName } from '../generated-v2/legacy-vocabulary';

export { LicenseEntitlementType, RoleName } from '../generated-v2/legacy-vocabulary';
export type Maybe<T> = T | undefined;
export type InputMaybe<T> = T | undefined;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  /** A date-time string at UTC, such as 2019-12-03T09:54:33Z, compliant with the date-time format. */
  DateTime: { input: Date; output: Date };
  /** An Emoji. */
  Emoji: { input: string; output: string };
  /** A representation of a Lifecycle Definition, based on XState. It is serialized JSON. */
  LifecycleDefinition: { input: string; output: string };
  /** A markdown string. */
  Markdown: { input: string; output: string };
  /** An identifier that originates from the underlying messaging platform. */
  MessageID: { input: string; output: string };
  /** A human readable identifier, 3 <= length <= 28. Used for URL paths in clients. Characters allowed: a-z,A-Z,0-9. */
  NameID: { input: string; output: string };
  /** Cursor used for paginating search results. */
  SearchCursor: { input: string; output: string };
  /** A uuid identifier. Length 36 characters. */
  UUID: { input: string; output: string };
  /** The `Upload` scalar type represents a file upload. */
  Upload: { input: File; output: File };
};

export type Apm = {
  __typename?: 'APM';
  /** Endpoint where events are sent. */
  endpoint: Scalars['String']['output'];
  /** Flag indicating if real user monitoring is enabled. */
  rumEnabled: Scalars['Boolean']['output'];
};

export type Account = ActorFull & {
  __typename?: 'Account';
  /** The type of Account (user or organization hosted). */
  accountType?: Maybe<AccountType>;
  /** The Actor representing this Account. */
  actor: Actor;
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** The base license plan assigned to this Account. Additional entitlements may be added via other means. */
  baselineLicensePlan: AccountLicensePlan;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The external subscription ID for this Account. */
  externalSubscriptionID?: Maybe<Scalars['String']['output']>;
  /** The Account host. */
  host?: Maybe<Actor>;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** The InnovationHubs for this Account. */
  innovationHubs: Array<InnovationHub>;
  /** The InnovationPacks for this Account. */
  innovationPacks: Array<InnovationPack>;
  /** The License operating on this Account. */
  license: License;
  /** A name identifier of the Account, unique within the platform. */
  nameID: Scalars['NameID']['output'];
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** The Spaces within this Account. */
  spaces: Array<Space>;
  /** The StorageAggregator in use by this Account */
  storageAggregator: StorageAggregator;
  /** The subscriptions active for this Account. */
  subscriptions: Array<AccountSubscription>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The virtual contributors for this Account. */
  virtualContributors: Array<VirtualContributor>;
};

export type AccountInnovationHubsArgs = {
  searchVisibility?: InputMaybe<Array<SearchVisibility>>;
};

export type AccountInnovationPacksArgs = {
  searchVisibility?: InputMaybe<Array<SearchVisibility>>;
};

export type AccountAuthorizationResetInput = {
  /** The identifier of the Account whose Authorization Policy should be reset. */
  accountID: Scalars['UUID']['input'];
};

/** One item blocking a user from deleting their own account — a space, virtual contributor, innovation pack, innovation hub, or an organization the user is the sole owner of. */
export type AccountDeletionBlocker = {
  __typename?: 'AccountDeletionBlocker';
  displayName: Scalars['String']['output'];
  kind: AccountDeletionBlockerKind;
  resourceID: Scalars['UUID']['output'];
  /** True when the user can resolve the blocker alone, via the existing account-resources page. False for a sole-owned organization — ownership must be handed over, or support contacted. */
  selfResolvable: Scalars['Boolean']['output'];
  /** Client-navigable URL of the blocking resource, when one exists. */
  url?: Maybe<Scalars['String']['output']>;
};

/** The kind of resource blocking a user from deleting their own account. */
export enum AccountDeletionBlockerKind {
  AccountInnovationHub = 'ACCOUNT_INNOVATION_HUB',
  AccountInnovationPack = 'ACCOUNT_INNOVATION_PACK',
  AccountSpace = 'ACCOUNT_SPACE',
  AccountVirtualContributor = 'ACCOUNT_VIRTUAL_CONTRIBUTOR',
  SoleOrganizationOwner = 'SOLE_ORGANIZATION_OWNER',
}

/** Accurate per-kind total, independent of whether the itemized blocker list was truncated. */
export type AccountDeletionBlockerTotal = {
  __typename?: 'AccountDeletionBlockerTotal';
  kind: AccountDeletionBlockerKind;
  total: Scalars['Int']['output'];
};

/** A hosted Innovation Hub card: its identity, nameID and profile only. */
export type AccountHostedInnovationHub = {
  __typename?: 'AccountHostedInnovationHub';
  /** The ID of the Innovation Hub. */
  id: Scalars['UUID']['output'];
  /** The nameID of the Innovation Hub. */
  nameID: Scalars['NameID']['output'];
  /** The profile of this Innovation Hub. */
  profile: Profile;
};

/** Resources hosted by an Account, as the current viewer may see them. */
export type AccountHostedResources = {
  __typename?: 'AccountHostedResources';
  /** The Innovation Hubs hosted by the Account. */
  innovationHubs: Array<AccountHostedInnovationHub>;
  /** Innovation Packs of the Account that the current viewer may see. */
  innovationPacks: Array<InnovationPack>;
  /** Virtual Contributors of the Account that the current viewer may see. */
  virtualContributors: Array<AccountHostedVirtualContributor>;
};

/** A hosted Virtual Contributor card: its identity and profile only. */
export type AccountHostedVirtualContributor = {
  __typename?: 'AccountHostedVirtualContributor';
  /** The ID of the Virtual Contributor. */
  id: Scalars['UUID']['output'];
  /** The public profile of this Virtual Contributor. */
  profile: Profile;
};

export type AccountLicensePlan = {
  __typename?: 'AccountLicensePlan';
  /** The number of Innovation Packs allowed. */
  innovationPacks: Scalars['Int']['output'];
  /** The number of Free Spaces allowed. */
  spaceFree: Scalars['Int']['output'];
  /** The number of Plus Spaces allowed. */
  spacePlus: Scalars['Int']['output'];
  /** The number of Premium Spaces allowed. */
  spacePremium: Scalars['Int']['output'];
  /** The number of Starting Pages allowed. */
  startingPages: Scalars['Int']['output'];
  /** The number of Virtual Contributors allowed. */
  virtualContributor: Scalars['Int']['output'];
};

export type AccountLicenseResetInput = {
  /** The identifier of the Account whose License and Entitlements should be reset. */
  accountID: Scalars['UUID']['input'];
};

export type AccountSubscription = {
  __typename?: 'AccountSubscription';
  /** The expiry date of this subscription, null if it does never expire. */
  expires?: Maybe<Scalars['DateTime']['output']>;
  /** The name of the Subscription. */
  name: LicensingCredentialBasedCredentialType;
};

export enum AccountType {
  Organization = 'ORGANIZATION',
  User = 'USER',
}

export type ActivityCreatedSubscriptionInput = {
  /** The collaboration on which to subscribe for new activity */
  collaborationID: Scalars['UUID']['input'];
  /** Include activities happened on child Collaborations. */
  includeChild?: InputMaybe<Scalars['Boolean']['input']>;
  /** Which activity types to include in the results. Returns all by default. */
  types?: InputMaybe<Array<ActivityEventType>>;
};

export type ActivityCreatedSubscriptionResult = {
  __typename?: 'ActivityCreatedSubscriptionResult';
  /** The newly created activity */
  activity: ActivityLogEntry;
};

export enum ActivityEventType {
  CalendarEventCreated = 'CALENDAR_EVENT_CREATED',
  CalloutLinkCreated = 'CALLOUT_LINK_CREATED',
  CalloutMemoCreated = 'CALLOUT_MEMO_CREATED',
  CalloutPostComment = 'CALLOUT_POST_COMMENT',
  CalloutPostCreated = 'CALLOUT_POST_CREATED',
  CalloutPublished = 'CALLOUT_PUBLISHED',
  CalloutWhiteboardContentModified = 'CALLOUT_WHITEBOARD_CONTENT_MODIFIED',
  CalloutWhiteboardCreated = 'CALLOUT_WHITEBOARD_CREATED',
  DiscussionComment = 'DISCUSSION_COMMENT',
  MemberJoined = 'MEMBER_JOINED',
  SubspaceCreated = 'SUBSPACE_CREATED',
  UpdateSent = 'UPDATE_SENT',
}

export type ActivityFeed = {
  __typename?: 'ActivityFeed';
  activityFeed: Array<ActivityLogEntry>;
  pageInfo: PageInfo;
  total: Scalars['Float']['output'];
};

export type ActivityFeedGroupedQueryArgs = {
  /** Excludes events that the current user triggered; Includes all by default. Combined with myActivity both filters apply, composing to an empty result; that is not an error. */
  excludeMyActivity?: InputMaybe<Scalars['Boolean']['input']>;
  /** What events to exclude. */
  excludeTypes?: InputMaybe<Array<ActivityEventType>>;
  /** Number of activities to return. */
  limit?: InputMaybe<Scalars['Float']['input']>;
  /** Returns only events that the current user triggered; Includes all by default. */
  myActivity?: InputMaybe<Scalars['Boolean']['input']>;
  /** Activity from which Spaces to include; Includes all by default. */
  roles?: InputMaybe<Array<ActivityFeedRoles>>;
  /** Activity from which Spaces to include; Includes all by default. */
  spaceIds?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** What events to include; Includes all by default. */
  types?: InputMaybe<Array<ActivityEventType>>;
};

export type ActivityFeedQueryArgs = {
  /** Excludes events that the current user triggered; Includes all by default. Combined with myActivity both filters apply, composing to an empty result; that is not an error. */
  excludeMyActivity?: InputMaybe<Scalars['Boolean']['input']>;
  /** What events to exclude. */
  excludeTypes?: InputMaybe<Array<ActivityEventType>>;
  /** Returns only events that the current user triggered; Includes all by default. */
  myActivity?: InputMaybe<Scalars['Boolean']['input']>;
  /** Activity from which Spaces to include; Includes all by default. */
  roles?: InputMaybe<Array<ActivityFeedRoles>>;
  /** Activity from which Spaces to include; Includes all by default. */
  spaceIds?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** What events to include; Includes all by default. */
  types?: InputMaybe<Array<ActivityEventType>>;
};

export enum ActivityFeedRoles {
  Admin = 'ADMIN',
  Lead = 'LEAD',
  Member = 'MEMBER',
}

export type ActivityLogEntry = {
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalendarEventCreated = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalendarEventCreated';
  /** The Calendar in which the CalendarEvent was created. */
  calendar: Calendar;
  /** The CalendarEvent that was created. */
  calendarEvent: CalendarEvent;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutDiscussionComment = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutDiscussionComment';
  /** The Callout in which the comment was added. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutLinkCreated = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutLinkCreated';
  /** The Callout in which the Link was created. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The Link that was created. */
  link: Link;
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutMemoCreated = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutMemoCreated';
  /** The Callout in which the Memo was created. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The Memo that was created. */
  memo: Memo;
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutPostComment = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutPostComment';
  /** The Callout in which the Post was commented. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Post that was commented on. */
  post: Post;
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutPostCreated = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutPostCreated';
  /** The Callout in which the Post was created. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Post that was created. */
  post: Post;
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutPublished = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutPublished';
  /** The Callout that was published. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryCalloutWhiteboardContentModified = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutWhiteboardContentModified';
  /** The Callout in which the Whiteboard was updated. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
  /** The Whiteboard that was updated. */
  whiteboard: Whiteboard;
};

export type ActivityLogEntryCalloutWhiteboardCreated = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryCalloutWhiteboardCreated';
  /** The Callout in which the Whiteboard was created. */
  callout: Callout;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
  /** The Whiteboard that was created. */
  whiteboard: Whiteboard;
};

export type ActivityLogEntryMemberJoined = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryMemberJoined';
  /** The Actor that joined the Community. */
  actor: Actor;
  /** The type of the Actor that joined the Community. */
  actorType: ActorType;
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The community that was joined. */
  community: Community;
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntrySubspaceCreated = ActivityLogEntry & {
  __typename?: 'ActivityLogEntrySubspaceCreated';
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The Subspace that was created. */
  subspace: Space;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
};

export type ActivityLogEntryUpdateSent = ActivityLogEntry & {
  __typename?: 'ActivityLogEntryUpdateSent';
  /** Indicates if this Activity happened on a child Collaboration. Child results can be included via the "includeChild" parameter. */
  child: Scalars['Boolean']['output'];
  /** The id of the Collaboration entity within which the Activity was generated. */
  collaborationID: Scalars['UUID']['output'];
  /** The timestamp for the Activity. */
  createdDate: Scalars['DateTime']['output'];
  /** The text details for this Activity. */
  description: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** The url to the Journey. */
  journeyUrl: Scalars['String']['output'];
  /** The Message that been sent to this Community. */
  message: Scalars['String']['output'];
  /** The display name of the parent */
  parentDisplayName: Scalars['String']['output'];
  /** The Space where the activity happened */
  space?: Maybe<Space>;
  /** The user that triggered this Activity. */
  triggeredBy: User;
  /** The event type for this Activity. */
  type: ActivityEventType;
  /** The Updates for this Community. */
  updates: Room;
};

export type ActivityLogInput = {
  /** Display the activityLog results for the specified Collaboration. */
  collaborationID: Scalars['UUID']['input'];
  /** Include entries happened on child Collaborations. */
  includeChild?: InputMaybe<Scalars['Boolean']['input']>;
  /** The number of ActivityLog entries to return; if omitted return all. */
  limit?: InputMaybe<Scalars['Float']['input']>;
  /** Which activity types to include in the results. Returns all by default. */
  types?: InputMaybe<Array<ActivityEventType>>;
};

/** Lightweight actor data containing only base fields. Use for displays where nameID and child-specific fields are not needed. */
export type Actor = {
  __typename?: 'Actor';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor. */
  credentials?: Maybe<Array<Credential>>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type ActorFilterInput = {
  /** Return actors with credentials in the provided list */
  credentials?: InputMaybe<Array<AuthorizationCredential>>;
};

export type ActorFull = {
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** A name identifier of the Actor, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type ActorRolePolicy = {
  __typename?: 'ActorRolePolicy';
  /** Maximum number of Actors in this role */
  maximum: Scalars['Float']['output'];
  /** Minimum number of Actors in this role */
  minimum: Scalars['Float']['output'];
};

export type ActorRoles = {
  __typename?: 'ActorRoles';
  /** The applications for the specified user; only accessible for platform admins */
  applications: Array<CommunityApplicationForRoleResult>;
  id: Scalars['UUID']['output'];
  /** The invitations for the specified user; only accessible for platform admins */
  invitations: Array<CommunityInvitationForRoleResult>;
  /** Details of the roles the actor has in Organizations */
  organizations: Array<RolesResultOrganization>;
  /** Details of Spaces the User or Organization is a member of, with child memberships - if Space is accessible for the current user. */
  spaces: Array<RolesResultSpace>;
};

export type ActorRolesApplicationsArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type ActorRolesInvitationsArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

/** The type of Actor - determines which entity table the actor belongs to. */
export enum ActorType {
  Account = 'ACCOUNT',
  Organization = 'ORGANIZATION',
  Space = 'SPACE',
  User = 'USER',
  VirtualAssistant = 'VIRTUAL_ASSISTANT',
  VirtualContributor = 'VIRTUAL_CONTRIBUTOR',
}

export type AddClassificationEntryFromTemplateInput = {
  /** Override for the entry's display label. Defaults to the source template's display name. */
  displayLabel?: InputMaybe<Scalars['String']['input']>;
  /** The Space to add the Classification to. */
  spaceID: Scalars['UUID']['input'];
  /** The Classification Template to copy the vocabulary from. */
  templateID: Scalars['UUID']['input'];
};

export type AddPollOptionInput = {
  pollID: Scalars['UUID']['input'];
  text: Scalars['String']['input'];
};

export type AddReactionToCalloutInput = {
  /** The ID of the Callout to react to. */
  calloutID: Scalars['UUID']['input'];
  /** Must be one of the platform allowed emoji slugs; validated server-side (ValidationException on miss). */
  emoji: Scalars['String']['input'];
};

export type AddVisualToMediaGalleryInput = {
  /** The ID of the media gallery. */
  mediaGalleryID: Scalars['String']['input'];
  /** The sort order of the visual within the media gallery. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
  /** The type of visual to add (e.g. MEDIA_GALLERY_IMAGE, MEDIA_GALLERY_VIDEO). */
  visualType: VisualType;
};

export type AdminCommunicationReconcileForumHierarchyInput = {
  /** Report-only when true (the default): compute drift and write nothing. Set false to apply the two-phase convergence. */
  dryRun?: Scalars['Boolean']['input'];
  /** Cumulative adapter write budget for this invocation. When exceeded mid-pass the remaining parents are reported failed rather than attempted, and a re-invocation converges the rest. */
  maxOperations?: Scalars['Int']['input'];
  /** When applying (dryRun=false), also remove extra edges whose child no longer resolves to any Alkemio room (a deleted discussion’s ghost edge). Never removes a space. */
  pruneUnknown?: Scalars['Boolean']['input'];
  /** Opt-in repair of the room-side m.space.parent pointer on touched children, under its own separate and lower write budget. Off by default: the underlying operation can admin-join the bot into rooms people read. */
  repairRoomParentPointers?: Scalars['Boolean']['input'];
};

export type AdminResetUserSecondFactorInput = {
  /** True whenever anyone else may hold the member's password: the password is then replaced with a secret nobody holds. Other first factors (a passkey, a linked social sign-in) and the identity's addresses are not touched and must be checked separately. No default. */
  invalidatePassword: Scalars['Boolean']['input'];
  /** The user whose second factor is reset. */
  userID: Scalars['UUID']['input'];
};

export type AdminResetUserSecondFactorResult = {
  __typename?: 'AdminResetUserSecondFactorResult';
  /** False when it was not asked, or the identity holds no password. */
  passwordInvalidated: Scalars['Boolean']['output'];
  /** The second-factor credential types that were removed (totp, webauthn, lookup_secret). */
  removedCredentialTypes: Array<Scalars['String']['output']>;
  /** How many application sessions of the user were ended. */
  sessionsRevoked: Scalars['Int']['output'];
};

export type AdminRevokeMcpApiKeyInput = {
  keyID: Scalars['UUID']['input'];
  /** Owner of the key. Required — it scopes the revoke and the audit subject. */
  userID: Scalars['UUID']['input'];
};

export type AdminTemplateFileRepairInput = {
  /** List the references without copying anything. Set to false to copy the files the template's owner can read. */
  dryRun?: Scalars['Boolean']['input'];
  /** The templates to process. When omitted, every template is processed. */
  templateIDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
};

export type AdminTemplateFileRepairIssue = {
  __typename?: 'AdminTemplateFileRepairIssue';
  entityID: Scalars['String']['output'];
  location: Scalars['String']['output'];
  reason: Scalars['String']['output'];
  templateID: Scalars['String']['output'];
};

export type AdminTemplateFileRepairResult = {
  __typename?: 'AdminTemplateFileRepairResult';
  copiedReferences: Scalars['Int']['output'];
  dryRun: Scalars['Boolean']['output'];
  failed: Array<AdminTemplateFileRepairIssue>;
  missingFiles: Array<AdminTemplateMissingFileReference>;
  references: Array<AdminTemplateForeignFileReference>;
  templatesScanned: Scalars['Int']['output'];
  templatesWithForeignFiles: Scalars['Int']['output'];
};

/** A file a template references that is stored outside the template entity referencing it. */
export type AdminTemplateForeignFileReference = {
  __typename?: 'AdminTemplateForeignFileReference';
  /** Whether this run copied the file into the template. */
  copied: Scalars['Boolean']['output'];
  /** The entity holding the reference. */
  entityID: Scalars['String']['output'];
  fileID: Scalars['String']['output'];
  /** Where in the template the reference sits, e.g. profileDescription, visualUri, linkUri, whiteboard. */
  location: Scalars['String']['output'];
  /** Whether the template's owner can read the file. Only such files are copied; any other stays referenced as written. */
  ownerCanRead: Scalars['Boolean']['output'];
  /** The bucket the file is stored in today. */
  storageBucketID: Scalars['String']['output'];
  templateID: Scalars['String']['output'];
  templateName: Scalars['String']['output'];
};

/** A reference in a template to a file that no longer exists. It cannot be repaired. */
export type AdminTemplateMissingFileReference = {
  __typename?: 'AdminTemplateMissingFileReference';
  /** The entity holding the reference. */
  entityID: Scalars['String']['output'];
  fileID: Scalars['String']['output'];
  location: Scalars['String']['output'];
  templateID: Scalars['String']['output'];
  templateName: Scalars['String']['output'];
};

export type AdminUpdateInnovationPackPromoteInput = {
  /** The InnovationPack whose promote flag is to be set. */
  innovationPackID: Scalars['UUID']['input'];
  /** True to list this InnovationPack first in the Innovation Library. */
  promote: Scalars['Boolean']['input'];
};

export type AdminUpdateSpacePromoteInput = {
  /** True to list this Space first on Explore Spaces. */
  promote: Scalars['Boolean']['input'];
  /** The Space (any level) whose promote flag is to be set. */
  spaceID: Scalars['UUID']['input'];
};

export type AdminUpdateSpaceVisibilityInput = {
  /** The Space whose visibility is to be updated. */
  spaceID: Scalars['UUID']['input'];
  /** Visibility of the Space, only on L0 spaces. */
  visibility: SpaceVisibility;
};

export type AdminUpdateVirtualContributorPromoteInput = {
  /** True to list this VirtualContributor first on the platform-wide listings. */
  promote: Scalars['Boolean']['input'];
  /** The VirtualContributor whose promote flag is to be set. */
  virtualContributorID: Scalars['UUID']['input'];
};

export type AdminUserEmailChangeDriftResolveInput = {
  /** The admin-chosen canonical email. MUST equal either the old or new email recorded on the drift_detected audit entry. Both sides are force-aligned to this value. */
  canonicalEmail: Scalars['String']['input'];
  /** The subject user whose latest audit entry is drift_detected. */
  userID: Scalars['UUID']['input'];
};

export type AdminUserEmailChangeInput = {
  /** Who authorized the change within the subject user's organization. Distinct from the acting platform admin. */
  approver: EmailChangeApproverInput;
  /** The proposed new email address. */
  newEmail: Scalars['String']['input'];
  /** Admin justification for the change (e.g. support-ticket reference). Recorded on every audit entry for this operation. */
  reason: Scalars['String']['input'];
  /** The subject user whose login email is being changed. */
  userID: Scalars['UUID']['input'];
};

export type AiPersona = {
  __typename?: 'AiPersona';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date when the body of knowledge was last ingested. */
  bodyOfKnowledgeLastUpdated?: Maybe<Scalars['DateTime']['output']>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The AI Persona Engine being used by this AI Persona. */
  engine: AiPersonaEngine;
  /** The external configuration for this AI Persona. */
  externalConfig?: Maybe<ExternalConfig>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The prompt used by this AI Persona */
  prompt: Array<Scalars['String']['output']>;
  /** The prompt graph for this AI Persona. */
  promptGraph?: Maybe<PromptGraph>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum AiPersonaEngine {
  CommunityManager = 'COMMUNITY_MANAGER',
  Expert = 'EXPERT',
  GenericOpenai = 'GENERIC_OPENAI',
  Guidance = 'GUIDANCE',
  LibraFlow = 'LIBRA_FLOW',
  OpenaiAssistant = 'OPENAI_ASSISTANT',
}

export type AiServer = {
  __typename?: 'AiServer';
  /** A particular AiPersona */
  aiPersona: AiPersona;
  /** The AI Personas hosted by this AI Server. */
  aiPersonas: Array<AiPersona>;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The default AiPersona in use on the aiServer. */
  defaultAiPersona: AiPersona;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type AiServerAiPersonaArgs = {
  ID: Scalars['UUID']['input'];
};

export type Application = {
  __typename?: 'Application';
  /** The Actor for this Application. */
  actor: Actor;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Is this lifecycle in a final state (done). */
  isFinalized: Scalars['Boolean']['output'];
  lifecycle: Lifecycle;
  /** The next events of this Lifecycle. */
  nextEvents: Array<Scalars['String']['output']>;
  /** The Questions for this application. */
  questions: Array<Question>;
  /** The current state of this Lifecycle. */
  state: Scalars['String']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The User who submitted this Application. */
  user?: Maybe<User>;
};

export type ApplicationEventInput = {
  applicationID: Scalars['UUID']['input'];
  eventName: Scalars['String']['input'];
};

export type ApplyForEntryRoleOnRoleSetInput = {
  questions: Array<CreateNvpInput>;
  roleSetID: Scalars['UUID']['input'];
};

export type AssignConversationMemberInput = {
  /** The ID of the conversation to add a member to. */
  conversationID: Scalars['UUID']['input'];
  /** The ID of the member (user or VC) to add. */
  memberID: Scalars['UUID']['input'];
};

export type AssignLicensePlanToAccount = {
  /** The ID of the Account to assign the LicensePlan to. */
  accountID: Scalars['UUID']['input'];
  /** The ID of the LicensePlan to assign. */
  licensePlanID: Scalars['UUID']['input'];
  /** The ID of the Licensing to use. */
  licensingID?: InputMaybe<Scalars['UUID']['input']>;
};

export type AssignLicensePlanToSpace = {
  /** The ID of the LicensePlan to assign. */
  licensePlanID: Scalars['UUID']['input'];
  /** The ID of the Licensing to use. */
  licensingID?: InputMaybe<Scalars['UUID']['input']>;
  /** The ID of the Space to assign the LicensePlan to. */
  spaceID: Scalars['UUID']['input'];
};

export type AssignPlatformRoleInput = {
  actorID: Scalars['UUID']['input'];
  role: RoleName;
};

export type AssignRoleOnRoleSetInput = {
  actorID: Scalars['UUID']['input'];
  role: RoleName;
  roleSetID: Scalars['UUID']['input'];
};

export type AssignUserGroupMemberInput = {
  groupID: Scalars['UUID']['input'];
  userID: Scalars['UUID']['input'];
};

export type AssistantCapability = {
  __typename?: 'AssistantCapability';
  /** What the capability does (for the settings UI). */
  description: Scalars['String']['output'];
  /** Human-readable label for the capability toggle. */
  displayName: Scalars['String']['output'];
  /** READ | WRITE_ADDITIVE | WRITE_DESTRUCTIVE — drives the default (READ enabled, WRITE_* disabled) and confirmation behaviour. */
  kind: AssistantCapabilityKind;
  /** The MCP tool name, e.g. "search_content". */
  name: Scalars['String']['output'];
};

/** The kind of an assistant capability — READ is enabled by default; WRITE_* are disabled by default and confirmation-gated. */
export enum AssistantCapabilityKind {
  Read = 'READ',
  WriteAdditive = 'WRITE_ADDITIVE',
  WriteDestructive = 'WRITE_DESTRUCTIVE',
}

export type AssistantCapabilityToggle = {
  __typename?: 'AssistantCapabilityToggle';
  /** The capability (MCP tool name) this toggle controls. */
  capability: Scalars['String']['output'];
  /** Whether the capability is enabled. */
  enabled: Scalars['Boolean']['output'];
};

export type AssistantCapabilityToggleInput = {
  /** The capability (MCP tool name) this toggle controls. */
  capability: Scalars['String']['input'];
  /** Whether the capability is enabled. */
  enabled: Scalars['Boolean']['input'];
};

export type AuthenticationConfig = {
  __typename?: 'AuthenticationConfig';
  /** Alkemio Authentication Providers Config. */
  providers: Array<AuthenticationProviderConfig>;
};

export type AuthenticationProviderConfig = {
  __typename?: 'AuthenticationProviderConfig';
  /** Configuration of the authentication provider */
  config: AuthenticationProviderConfigUnion;
  /** Is the authentication provider enabled? */
  enabled: Scalars['Boolean']['output'];
  /** CDN location of an icon of the authentication provider login button. */
  icon: Scalars['String']['output'];
  /** Label of the authentication provider. */
  label: Scalars['String']['output'];
  /** Name of the authentication provider. */
  name: Scalars['String']['output'];
};

export type AuthenticationProviderConfigUnion = OryConfig;

export enum AuthenticationType {
  Apple = 'APPLE',
  Cleverbase = 'CLEVERBASE',
  Email = 'EMAIL',
  Github = 'GITHUB',
  Linkedin = 'LINKEDIN',
  Microsoft = 'MICROSOFT',
  Passkey = 'PASSKEY',
  Unknown = 'UNKNOWN',
}

export type Authorization = {
  __typename?: 'Authorization';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The set of credential rules that are contained by this Authorization Policy. */
  credentialRules?: Maybe<Array<AuthorizationPolicyRuleCredential>>;
  /** Does the current User have the specified privilege based on this Authorization Policy. */
  hasPrivilege: Scalars['Boolean']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The privileges granted to the current user based on this Authorization Policy. */
  myPrivileges?: Maybe<Array<AuthorizationPrivilege>>;
  /** The set of privilege rules that are contained by this Authorization Policy. */
  privilegeRules?: Maybe<Array<AuthorizationPolicyRulePrivilege>>;
  /** A type of entity that this Authorization Policy is being used with. */
  type?: Maybe<AuthorizationPolicyType>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type AuthorizationHasPrivilegeArgs = {
  privilege: AuthorizationPrivilege;
};

export enum AuthorizationCredential {
  AccountAdmin = 'ACCOUNT_ADMIN',
  FeatureBetaTester = 'FEATURE_BETA_TESTER',
  FeatureOrganizationCreator = 'FEATURE_ORGANIZATION_CREATOR',
  FeatureVcCampaign = 'FEATURE_VC_CAMPAIGN',
  FeatureVirtualAssistant = 'FEATURE_VIRTUAL_ASSISTANT',
  GlobalAnonymous = 'GLOBAL_ANONYMOUS',
  GlobalGuest = 'GLOBAL_GUEST',
  GlobalRegistered = 'GLOBAL_REGISTERED',
  OrganizationAdmin = 'ORGANIZATION_ADMIN',
  OrganizationAssociate = 'ORGANIZATION_ASSOCIATE',
  OrganizationOwner = 'ORGANIZATION_OWNER',
  PlatformAuditReader = 'PLATFORM_AUDIT_READER',
  PlatformContentFullAccess = 'PLATFORM_CONTENT_FULL_ACCESS',
  PlatformLicenseManager = 'PLATFORM_LICENSE_MANAGER',
  PlatformOperationsAdmin = 'PLATFORM_OPERATIONS_ADMIN',
  PlatformResourceAdmin = 'PLATFORM_RESOURCE_ADMIN',
  PlatformRolesAdmin = 'PLATFORM_ROLES_ADMIN',
  PlatformSettingsAdmin = 'PLATFORM_SETTINGS_ADMIN',
  PlatformSpacesReader = 'PLATFORM_SPACES_READER',
  PlatformSupport = 'PLATFORM_SUPPORT',
  PlatformUsersAdmin = 'PLATFORM_USERS_ADMIN',
  SpaceAdmin = 'SPACE_ADMIN',
  SpaceLead = 'SPACE_LEAD',
  SpaceMember = 'SPACE_MEMBER',
  SpaceMemberInvitee = 'SPACE_MEMBER_INVITEE',
  SpaceSubspaceAdmin = 'SPACE_SUBSPACE_ADMIN',
  UserGroupMember = 'USER_GROUP_MEMBER',
  UserSelfManagement = 'USER_SELF_MANAGEMENT',
}

export type AuthorizationPolicyRuleCredential = {
  __typename?: 'AuthorizationPolicyRuleCredential';
  cascade: Scalars['Boolean']['output'];
  criterias: Array<CredentialDefinition>;
  grantedPrivileges: Array<AuthorizationPrivilege>;
  name?: Maybe<Scalars['String']['output']>;
};

export type AuthorizationPolicyRulePrivilege = {
  __typename?: 'AuthorizationPolicyRulePrivilege';
  grantedPrivileges: Array<AuthorizationPrivilege>;
  name?: Maybe<Scalars['String']['output']>;
  sourcePrivilege: AuthorizationPrivilege;
};

export enum AuthorizationPolicyType {
  Account = 'ACCOUNT',
  Agent = 'AGENT',
  AiPersona = 'AI_PERSONA',
  AiServer = 'AI_SERVER',
  Application = 'APPLICATION',
  Calendar = 'CALENDAR',
  CalendarEvent = 'CALENDAR_EVENT',
  Callout = 'CALLOUT',
  CalloutsSet = 'CALLOUTS_SET',
  CalloutContribution = 'CALLOUT_CONTRIBUTION',
  CalloutFraming = 'CALLOUT_FRAMING',
  Classification = 'CLASSIFICATION',
  Collaboration = 'COLLABORATION',
  CollaboraDocument = 'COLLABORA_DOCUMENT',
  Communication = 'COMMUNICATION',
  CommunicationConversation = 'COMMUNICATION_CONVERSATION',
  CommunicationMessaging = 'COMMUNICATION_MESSAGING',
  Community = 'COMMUNITY',
  CommunityGuidelines = 'COMMUNITY_GUIDELINES',
  Discussion = 'DISCUSSION',
  Document = 'DOCUMENT',
  Forum = 'FORUM',
  InnovationFlow = 'INNOVATION_FLOW',
  InnovationFlowState = 'INNOVATION_FLOW_STATE',
  InnovationHub = 'INNOVATION_HUB',
  InnovationPack = 'INNOVATION_PACK',
  Invitation = 'INVITATION',
  InMemory = 'IN_MEMORY',
  KnowledgeBase = 'KNOWLEDGE_BASE',
  Library = 'LIBRARY',
  License = 'LICENSE',
  LicensePolicy = 'LICENSE_POLICY',
  Licensing = 'LICENSING',
  Link = 'LINK',
  MediaGallery = 'MEDIA_GALLERY',
  Memo = 'MEMO',
  Organization = 'ORGANIZATION',
  OrganizationVerification = 'ORGANIZATION_VERIFICATION',
  Platform = 'PLATFORM',
  Poll = 'POLL',
  Post = 'POST',
  Profile = 'PROFILE',
  Reference = 'REFERENCE',
  RoleSet = 'ROLE_SET',
  Room = 'ROOM',
  Space = 'SPACE',
  SpaceAbout = 'SPACE_ABOUT',
  StorageAggregator = 'STORAGE_AGGREGATOR',
  StorageBucket = 'STORAGE_BUCKET',
  Tagset = 'TAGSET',
  Template = 'TEMPLATE',
  TemplatesManager = 'TEMPLATES_MANAGER',
  TemplatesSet = 'TEMPLATES_SET',
  TemplateContentSpace = 'TEMPLATE_CONTENT_SPACE',
  TemplateDefault = 'TEMPLATE_DEFAULT',
  Timeline = 'TIMELINE',
  Unknown = 'UNKNOWN',
  User = 'USER',
  UserGroup = 'USER_GROUP',
  UserSettings = 'USER_SETTINGS',
  VirtualAssistant = 'VIRTUAL_ASSISTANT',
  VirtualContributor = 'VIRTUAL_CONTRIBUTOR',
  Visual = 'VISUAL',
  Whiteboard = 'WHITEBOARD',
}

export enum AuthorizationPrivilege {
  AccessInteractiveGuidance = 'ACCESS_INTERACTIVE_GUIDANCE',
  AccessVirtualAssistant = 'ACCESS_VIRTUAL_ASSISTANT',
  AccountLicenseManage = 'ACCOUNT_LICENSE_MANAGE',
  AuthorizationReset = 'AUTHORIZATION_RESET',
  CommunityAssignVcFromAccount = 'COMMUNITY_ASSIGN_VC_FROM_ACCOUNT',
  Contribute = 'CONTRIBUTE',
  Create = 'CREATE',
  CreateCallout = 'CREATE_CALLOUT',
  CreateDiscussion = 'CREATE_DISCUSSION',
  CreateInnovationHub = 'CREATE_INNOVATION_HUB',
  CreateInnovationPack = 'CREATE_INNOVATION_PACK',
  CreateMessage = 'CREATE_MESSAGE',
  CreateMessageReaction = 'CREATE_MESSAGE_REACTION',
  CreateMessageReply = 'CREATE_MESSAGE_REPLY',
  CreateOrganization = 'CREATE_ORGANIZATION',
  CreatePost = 'CREATE_POST',
  CreateSpace = 'CREATE_SPACE',
  CreateSubspace = 'CREATE_SUBSPACE',
  CreateVirtual = 'CREATE_VIRTUAL',
  CreateWhiteboard = 'CREATE_WHITEBOARD',
  Delete = 'DELETE',
  DeleteOrganization = 'DELETE_ORGANIZATION',
  FeatureRoleAssign = 'FEATURE_ROLE_ASSIGN',
  FeatureRoleHoldersRead = 'FEATURE_ROLE_HOLDERS_READ',
  FileDelete = 'FILE_DELETE',
  FileUpload = 'FILE_UPLOAD',
  Grant = 'GRANT',
  LicenseReset = 'LICENSE_RESET',
  MoveContribution = 'MOVE_CONTRIBUTION',
  MovePost = 'MOVE_POST',
  MoveTask = 'MOVE_TASK',
  PlatformAuditRead = 'PLATFORM_AUDIT_READ',
  PlatformContentFullAccess = 'PLATFORM_CONTENT_FULL_ACCESS',
  PlatformForumManage = 'PLATFORM_FORUM_MANAGE',
  PlatformLicensingListsRead = 'PLATFORM_LICENSING_LISTS_READ',
  PlatformOperationsAdmin = 'PLATFORM_OPERATIONS_ADMIN',
  PlatformPromoteManage = 'PLATFORM_PROMOTE_MANAGE',
  PlatformRolesAssign = 'PLATFORM_ROLES_ASSIGN',
  PlatformRoleHoldersRead = 'PLATFORM_ROLE_HOLDERS_READ',
  PlatformSecondFactorReset = 'PLATFORM_SECOND_FACTOR_RESET',
  PlatformSettingsAdmin = 'PLATFORM_SETTINGS_ADMIN',
  PlatformSupportListsRead = 'PLATFORM_SUPPORT_LISTS_READ',
  PlatformSupportOrgMembership = 'PLATFORM_SUPPORT_ORG_MEMBERSHIP',
  PlatformSupportOrgResources = 'PLATFORM_SUPPORT_ORG_RESOURCES',
  PlatformUsersAdmin = 'PLATFORM_USERS_ADMIN',
  PublicShare = 'PUBLIC_SHARE',
  Read = 'READ',
  ReadAbout = 'READ_ABOUT',
  ReadLicense = 'READ_LICENSE',
  ReadUsers = 'READ_USERS',
  ReadUserPii = 'READ_USER_PII',
  ReadUserSettings = 'READ_USER_SETTINGS',
  ReceiveNotifications = 'RECEIVE_NOTIFICATIONS',
  ReceiveNotificationsAdmin = 'RECEIVE_NOTIFICATIONS_ADMIN',
  ReceiveNotificationsOrganizationAdmin = 'RECEIVE_NOTIFICATIONS_ORGANIZATION_ADMIN',
  ReceiveNotificationsSpaceAdmin = 'RECEIVE_NOTIFICATIONS_SPACE_ADMIN',
  ReceiveNotificationsSpaceLead = 'RECEIVE_NOTIFICATIONS_SPACE_LEAD',
  RolesetEntryRoleApply = 'ROLESET_ENTRY_ROLE_APPLY',
  RolesetEntryRoleAssign = 'ROLESET_ENTRY_ROLE_ASSIGN',
  RolesetEntryRoleAssignOrganization = 'ROLESET_ENTRY_ROLE_ASSIGN_ORGANIZATION',
  RolesetEntryRoleInvite = 'ROLESET_ENTRY_ROLE_INVITE',
  RolesetEntryRoleInviteAccept = 'ROLESET_ENTRY_ROLE_INVITE_ACCEPT',
  RolesetEntryRoleJoin = 'ROLESET_ENTRY_ROLE_JOIN',
  SetServiceProfile = 'SET_SERVICE_PROFILE',
  TransferResourceAccept = 'TRANSFER_RESOURCE_ACCEPT',
  TransferResourceOffer = 'TRANSFER_RESOURCE_OFFER',
  Update = 'UPDATE',
  UpdateCalloutPublisher = 'UPDATE_CALLOUT_PUBLISHER',
  UpdateContent = 'UPDATE_CONTENT',
  UpdateInnovationFlow = 'UPDATE_INNOVATION_FLOW',
  UpdateNameid = 'UPDATE_NAMEID',
}

export type Calendar = {
  __typename?: 'Calendar';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** A single CalendarEvent */
  event?: Maybe<CalendarEvent>;
  /** The list of CalendarEvents for this Calendar. */
  events: Array<CalendarEvent>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CalendarEventArgs = {
  ID: Scalars['UUID']['input'];
};

export type CalendarEvent = {
  __typename?: 'CalendarEvent';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The comments for this CalendarEvent */
  comments: Room;
  /** The user that created this CalendarEvent */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The length of the event in days. */
  durationDays?: Maybe<Scalars['Float']['output']>;
  /** The length of the event in minutes. */
  durationMinutes: Scalars['Float']['output'];
  /** Google Calendar add-event URL for this CalendarEvent. */
  googleCalendarUrl?: Maybe<Scalars['String']['output']>;
  /** ICS download URL for this CalendarEvent. */
  icsDownloadUrl?: Maybe<Scalars['String']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Flag to indicate if this event is for multiple days. */
  multipleDays: Scalars['Boolean']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** Outlook Calendar add-event URL for this CalendarEvent. */
  outlookCalendarUrl?: Maybe<Scalars['String']['output']>;
  /** The Profile for this Post. */
  profile: Profile;
  /** The start time for this CalendarEvent. */
  startDate?: Maybe<Scalars['DateTime']['output']>;
  /** Which Subspace is this event part of. Only applicable if the Space has this option enabled. */
  subspace?: Maybe<Space>;
  /** The event type, e.g. webinar, meetup etc. */
  type: CalendarEventType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Is the event visible on the parent calendar. */
  visibleOnParentCalendar: Scalars['Boolean']['output'];
  /** Flag to indicate if this event is for a whole day. */
  wholeDay: Scalars['Boolean']['output'];
};

export enum CalendarEventType {
  Deadline = 'DEADLINE',
  Event = 'EVENT',
  Meeting = 'MEETING',
  Milestone = 'MILESTONE',
  Other = 'OTHER',
  Training = 'TRAINING',
}

export type Callout = {
  __typename?: 'Callout';
  /** The activity for this Callout. The number of Contributions if the callout allows contributions, or the number of comments if it does not. */
  activity: Scalars['Float']['output'];
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The comments for this Callout. */
  classification?: Maybe<Classification>;
  /** The comments for this Callout. */
  comments?: Maybe<Room>;
  /** The Contribution Defaults for this Callout. */
  contributionDefaults: CalloutContributionDefaults;
  /** The Contributions that have been made to this Callout. */
  contributions: Array<CalloutContribution>;
  /** The Contributions that have been made to this Callout. */
  contributionsCount: CalloutContributionsCountOutput;
  /** The user that created this Callout */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The Callout Framing associated with this Callout. */
  framing: CalloutFraming;
  /** Whether this Callout's SPACES collection is hiding at least one manually selected space from the requesting actor because they may not READ it. Always false for a SPACES collection in AUTO mode and for every other callout kind. A selection entry that has left the host space's account is stale, not hidden, and does NOT raise this flag; no count is exposed. */
  hasHiddenSpaces: Scalars['Boolean']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Whether this callout is a Template or not. */
  isTemplate: Scalars['Boolean']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The Posts associated with this Callout. */
  posts?: Maybe<Array<Post>>;
  /** The user that published this Callout */
  publishedBy?: Maybe<User>;
  /** The Date of the publishing of this Callout. */
  publishedDate?: Maybe<Scalars['DateTime']['output']>;
  /** Who reacted (tier-2). Bounded: 100 most recent by last change, descending. Fetch only on demand. */
  reactions: Array<CalloutReaction>;
  /** Cheap always-shown summary (tier-1). Dataloader-batched; safe to select on feeds. */
  reactionsSummary: CalloutReactionsSummary;
  /** The Callout Settings associated with this Callout. `framing.selection.selectedIds` is returned EMPTY to actors without UPDATE on the Callout, so an empty list is AMBIGUOUS by design: it means either that nothing is selected or that the selection is withheld from you, and the two are deliberately indistinguishable, because a viewer must not learn which or how many spaces are hidden from them. Hold UPDATE and the list is exact. `framing.selection.mode` is always accurate. */
  settings: CalloutSettings;
  /** The sorting order for this Callout. */
  sortOrder: Scalars['Float']['output'];
  /** Per-column task counts for a Tasks board callout, in the board-defined column order and zero-filled; null when the callout is not a Tasks board. */
  taskColumnCounts?: Maybe<Array<TaskColumnCount>>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CalloutContributionsArgs = {
  filter?: InputMaybe<ContributionsFilterInput>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export enum CalloutAllowedActors {
  Admins = 'ADMINS',
  Members = 'MEMBERS',
  None = 'NONE',
}

export type CalloutContribution = {
  __typename?: 'CalloutContribution';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The Classification of this Contribution, present only for a task on a Tasks board (carries the task column). */
  classification?: Maybe<Classification>;
  /** The CollaboraDocument that was contributed. */
  collaboraDocument?: Maybe<CollaboraDocument>;
  /** The user that created this Document */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Link that was contributed. */
  link?: Maybe<Link>;
  /** The Memo that was contributed. */
  memo?: Maybe<Memo>;
  /** The Post that was contributed. */
  post?: Maybe<Post>;
  /** The sorting order for this Contribution. */
  sortOrder: Scalars['Float']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The Whiteboard that was contributed. */
  whiteboard?: Maybe<Whiteboard>;
};

export type CalloutContributionDefaults = {
  __typename?: 'CalloutContributionDefaults';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The default title to use for new contributions. */
  defaultDisplayName?: Maybe<Scalars['String']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The default description to use for new contributions. */
  postDescription?: Maybe<Scalars['Markdown']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Whether this Callout has a non-empty default for Whiteboard contributions. */
  whiteboardContentAvailable: Scalars['Boolean']['output'];
};

export enum CalloutContributionType {
  CollaboraDocument = 'COLLABORA_DOCUMENT',
  Link = 'LINK',
  Memo = 'MEMO',
  Post = 'POST',
  Whiteboard = 'WHITEBOARD',
}

export type CalloutContributionsCountOutput = {
  __typename?: 'CalloutContributionsCountOutput';
  /** The number of contributions of type CollaboraDocument in this callout */
  collaboraDocument: Scalars['Float']['output'];
  /** The number of contributions of type Link in this callout */
  link: Scalars['Float']['output'];
  /** The number of contributions of type Memo in this callout */
  memo: Scalars['Float']['output'];
  /** The number of contributions of type Post in this callout */
  post: Scalars['Float']['output'];
  /** The number of contributions of type Whiteboard in this callout */
  whiteboard: Scalars['Float']['output'];
};

export type CalloutContributorsMapView = {
  __typename?: 'CalloutContributorsMapView';
  /** Map center latitude. Finite, within [-90, 90]. */
  latitude: Scalars['Float']['output'];
  /** Map center longitude. Finite, within [-180, 180]. */
  longitude: Scalars['Float']['output'];
  /** Map zoom level. Finite, within [0, 22]. */
  zoom: Scalars['Float']['output'];
};

export type CalloutContributorsSettings = {
  __typename?: 'CalloutContributorsSettings';
  /** The contributor types included in this contributor-collection callout. At least one. */
  contributorTypes: Array<ActorType>;
  /** The contributor type shown first (the segmented switch opens on it). One of contributorTypes. */
  defaultContributorType: ActorType;
  /** The default display mode (list or map). */
  defaultView: ContributorCollectionView;
  /** Admin-fixed initial map view. Absent/null ⇒ automatic framing (fit to plotted contributors; Europe fallback). */
  mapView?: Maybe<CalloutContributorsMapView>;
};

export enum CalloutDescriptionDisplayMode {
  Collapsed = 'COLLAPSED',
  Expanded = 'EXPANDED',
}

export type CalloutForm = {
  __typename?: 'CalloutForm';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The optional plain-text description of the Form, at most 2048 characters. Null when not set. */
  description?: Maybe<Scalars['String']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The ordered questions of the Form. */
  questions: Array<CalloutFormQuestion>;
  /** The settings of the Form. */
  settings: CalloutFormSettings;
  /** The optional plain-text title of the Form, at most 512 characters. Null when not set. */
  title?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CalloutFormAnswer = {
  __typename?: 'CalloutFormAnswer';
  /** The question text as it was when the response was given (snapshot). */
  prompt: Scalars['String']['output'];
  questionID: Scalars['UUID']['output'];
  /** The selected options of a choice question. */
  selectedOptions?: Maybe<Array<CalloutFormAnswerOption>>;
  /** The answer to a text question. */
  text?: Maybe<Scalars['String']['output']>;
  /** The question type as it was when the response was given (snapshot). */
  type: CalloutFormQuestionType;
};

export type CalloutFormAnswerInput = {
  questionID: Scalars['UUID']['input'];
  /** The selected option IDs of a choice question. */
  selectedOptionIDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** The answer to a text question. */
  text?: InputMaybe<Scalars['String']['input']>;
};

export type CalloutFormAnswerOption = {
  __typename?: 'CalloutFormAnswerOption';
  id: Scalars['UUID']['output'];
  /** The label of the option as it was when the response was given. */
  label: Scalars['String']['output'];
};

export type CalloutFormQuestion = {
  __typename?: 'CalloutFormQuestion';
  /** Optional helper text shown under the question. */
  explanation?: Maybe<Scalars['String']['output']>;
  /** The ID of the question, stable across edits of the Form. */
  id: Scalars['UUID']['output'];
  /** The selectable options. Present for the two choice types, absent for the text types. */
  options?: Maybe<Array<CalloutFormQuestionOption>>;
  /** The question text. */
  prompt: Scalars['String']['output'];
  /** Whether an answer is required to submit a response. */
  required: Scalars['Boolean']['output'];
  /** The answer type of the question. */
  type: CalloutFormQuestionType;
};

export type CalloutFormQuestionOption = {
  __typename?: 'CalloutFormQuestionOption';
  /** The ID of the option, stable across edits of the Form. */
  id: Scalars['UUID']['output'];
  /** The label shown to the respondent. */
  label: Scalars['String']['output'];
};

/** The answer type of a Form question. */
export enum CalloutFormQuestionType {
  LongText = 'LONG_TEXT',
  MultipleChoice = 'MULTIPLE_CHOICE',
  ShortText = 'SHORT_TEXT',
  SingleChoice = 'SINGLE_CHOICE',
}

export type CalloutFormResponse = {
  __typename?: 'CalloutFormResponse';
  /** The answers, snapshotted from the Form definition at submission. Unanswered optional questions have no entry. */
  answers: Array<CalloutFormAnswer>;
  /** The member who submitted the response. Null once that account has been deleted. */
  createdBy?: Maybe<User>;
  /** When the response was submitted. */
  createdDate: Scalars['DateTime']['output'];
  id: Scalars['UUID']['output'];
};

/** Whether a member can submit one or several responses to a Form. */
export enum CalloutFormResponseMode {
  Multiple = 'MULTIPLE',
  Single = 'SINGLE',
}

/** Who can read all responses of a Form. ADMINS: only the space admins. MEMBERS: the members of the space as well. */
export enum CalloutFormResponseVisibility {
  Admins = 'ADMINS',
  Members = 'MEMBERS',
}

export type CalloutFormResponses = {
  __typename?: 'CalloutFormResponses';
  /** The responses the viewer may read: every response when canReadAll, otherwise only their own. */
  all: PaginatedCalloutFormResponses;
  /** Whether the viewer can moderate the Form: edit its definition and delete any response. */
  canModerate: Scalars['Boolean']['output'];
  /** Whether the viewer can read every response of the Form. */
  canReadAll: Scalars['Boolean']['output'];
  formID: Scalars['UUID']['output'];
  /** The viewer's own responses, oldest first; at most the 50 newest. */
  mine: Array<CalloutFormResponse>;
};

export type CalloutFormSettings = {
  __typename?: 'CalloutFormSettings';
  /** Whether the Form box starts collapsed for every viewer. Presentation only. Defaults to false (expanded). */
  defaultCollapsed: Scalars['Boolean']['output'];
  /** Whether a member can submit one or several responses. Defaults to SINGLE. */
  responseMode: CalloutFormResponseMode;
  /** Whether the Form accepts new responses. Defaults to OPEN. */
  state: CalloutFormState;
  /** Who can read all the responses. Defaults to ADMINS. */
  visibility: CalloutFormResponseVisibility;
};

/** Whether a Form accepts new responses. */
export enum CalloutFormState {
  Closed = 'CLOSED',
  Open = 'OPEN',
}

export type CalloutFraming = {
  __typename?: 'CalloutFraming';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The Collabora document attached to this Callout Framing, if any. Present when framing.type = COLLABORA_DOCUMENT. */
  collaboraDocument?: Maybe<CollaboraDocument>;
  /** Per-type counts (users, organizations, virtual contributors) of the total eligible set for a CONTRIBUTORS framing, after type-selection and user-information visibility filtering. Zeroed for non-CONTRIBUTORS framings. */
  contributorCounts: ContributorCollectionCounts;
  /** The full authorized set of contributors of the given type for a CONTRIBUTORS framing, ordered leads/admins first then alphabetically. No server-side pagination or search: the client paginates (list) and name-searches client-side over this set. Empty for non-CONTRIBUTORS framings or deselected types. */
  contributors: Array<ContributorCollectionItem>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The Form attached to this Callout Framing, if any. Present when framing.type = FORM. Only the definition: responses are read through lookup.calloutFormResponses. */
  form?: Maybe<CalloutForm>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Link for framing the associated Callout. */
  link?: Maybe<Link>;
  /** The media gallery associated with the callout framing */
  mediaGallery?: Maybe<MediaGallery>;
  /** The Memo for framing the associated Callout. */
  memo?: Maybe<Memo>;
  /** The Poll attached to this Callout Framing, if any. Present when framing.type = POLL. */
  poll?: Maybe<Poll>;
  /** The Profile for framing the associated Callout. */
  profile: Profile;
  /** The spaces shown by a SPACES framing's collection, filtered to what the requesting actor may READ. In AUTO mode these are the host space's direct subspaces, ordered pinned-first then the space's sortOrder/displayName. In CUSTOM mode the list is the admin's stored selection, which may contain spaces that are NOT subspaces of the host (any space of the host space's account, at any level) and whose ORDER IS NOT MEANINGFUL — pinned/sortOrder are parent-relative, so the client is authoritative for ordering. Returns the existing Space type (no new item type). No server-side pagination/search: the client name-searches and paginates client-side over this set. Empty for non-SPACES framings, for a callout not attached to a space, for a host with no subspaces, and for a CUSTOM selection that is empty or wholly unreadable. */
  subspaces: Array<Space>;
  /** The type of the Callout Framing, the additional content attached to this callout */
  type: CalloutFramingType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The Whiteboard for framing the associated Callout. */
  whiteboard?: Maybe<Whiteboard>;
};

export type CalloutFramingContributorsArgs = {
  type: ActorType;
};

export enum CalloutFramingType {
  CollaboraDocument = 'COLLABORA_DOCUMENT',
  Contributors = 'CONTRIBUTORS',
  Form = 'FORM',
  Link = 'LINK',
  MediaGallery = 'MEDIA_GALLERY',
  Memo = 'MEMO',
  None = 'NONE',
  Poll = 'POLL',
  Spaces = 'SPACES',
  Whiteboard = 'WHITEBOARD',
}

export type CalloutPostCreated = {
  __typename?: 'CalloutPostCreated';
  /** The identifier of the Callout on which the post was created. */
  calloutID: Scalars['String']['output'];
  /** The identifier of the Contribution. */
  contributionID: Scalars['String']['output'];
  /** The Post that has been created. */
  post: Post;
  /** The sorting order for this Contribution. */
  sortOrder: Scalars['Float']['output'];
};

export type CalloutReaction = {
  __typename?: 'CalloutReaction';
  /** Allow-list slug (e.g. "heart"). */
  emoji: Scalars['String']['output'];
  /** The unique identifier. */
  id: Scalars['UUID']['output'];
  /** When this person's reaction was made or last changed (a swap updates this). */
  updatedDate: Scalars['DateTime']['output'];
  /** The reactor. Null only in the deletion race window; clients skip null users. */
  user?: Maybe<User>;
};

export type CalloutReactionsSummary = {
  __typename?: 'CalloutReactionsSummary';
  /** The emoji slugs a user may react with on this Callout. */
  allowedEmojis: Array<Scalars['String']['output']>;
  /** Distinct emoji slugs currently in use, in allow-list order. Never carries counts. */
  emojis: Array<Scalars['String']['output']>;
  /** The requesting user's current reaction slug; null when none or unauthenticated. */
  myReactionEmoji?: Maybe<Scalars['String']['output']>;
  /** Number of distinct people currently holding a reaction on this Callout. */
  total: Scalars['Int']['output'];
};

/** The selection mode for a collection callout (Contributors or Subspaces). AUTO (default) returns the full computed set; CUSTOM restricts to the admin-curated selectedIds list. */
export enum CalloutSelectionMode {
  Auto = 'AUTO',
  Custom = 'CUSTOM',
}

export type CalloutSelectionSettings = {
  __typename?: 'CalloutSelectionSettings';
  /** The selection mode: AUTO (full computed set) or CUSTOM (admin-curated subset). */
  mode: CalloutSelectionMode;
  /** The selected actor/space IDs in CUSTOM mode (0–500 entries). Ignored when mode is AUTO. */
  selectedIds: Array<Scalars['ID']['output']>;
};

export type CalloutSettings = {
  __typename?: 'CalloutSettings';
  /** Callout Contribution Settings. */
  contribution: CalloutSettingsContribution;
  /** Callout Framing Settings. */
  framing: CalloutSettingsFraming;
  /** Callout Visibility. */
  visibility: CalloutVisibility;
};

export type CalloutSettingsContribution = {
  __typename?: 'CalloutSettingsContribution';
  /** The allowed contribution types for this callout. */
  allowedTypes: Array<CalloutContributionType>;
  /** Indicate who can add more contributions to the callout. */
  canAddContributions: CalloutAllowedActors;
  /** Can comment to contributions callout. */
  commentsEnabled: Scalars['Boolean']['output'];
  /** Can add contributions to the Callout. Allowed Contribution types is going to be readOnly, so this field can be used to enable or disable the contribution temporarily instead of setting allowedTypes to None. */
  enabled: Scalars['Boolean']['output'];
};

export type CalloutSettingsFraming = {
  __typename?: 'CalloutSettingsFraming';
  /** Can comment to callout framing. */
  commentsEnabled: Scalars['Boolean']['output'];
  /** Configuration for a contributor-collection callout. Present only when framing.type = CONTRIBUTORS. */
  contributors?: Maybe<CalloutContributorsSettings>;
  /** Manual-selection settings for collection callouts (CONTRIBUTORS or SPACES). Absent / null ⇒ AUTO (full computed set). */
  selection?: Maybe<CalloutSelectionSettings>;
  /** Card-variant settings for a Subspaces collection callout. Present only on SPACES callouts. Absent / null ⇒ COMPACT. */
  spaces?: Maybe<CalloutSpacesSettings>;
};

export type CalloutSpacesSettings = {
  __typename?: 'CalloutSpacesSettings';
  /** The card variant to render for each subspace: COMPACT (default) or EXPANDED. */
  cardVariant: SpaceCollectionCardVariant;
};

export enum CalloutVisibility {
  Draft = 'DRAFT',
  Published = 'PUBLISHED',
}

export type CalloutsSet = {
  __typename?: 'CalloutsSet';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The list of Callouts for this CalloutsSet object. */
  callouts: Array<Callout>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** All the tags of the Callouts and its contributions in this CalloutsSet. Sorted by frequency, then alphabetically. */
  tags: Array<Scalars['String']['output']>;
  /** The tagset templates on this CalloutsSet. */
  tagsetTemplates?: Maybe<Array<TagsetTemplate>>;
  /** The set of CalloutGroups in use in this CalloutsSet. */
  type: CalloutsSetType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CalloutsSetCalloutsArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  classificationTagsets?: InputMaybe<Array<TagsetArgs>>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
  sortByActivity?: InputMaybe<Scalars['Boolean']['input']>;
  withContributionTypes?: InputMaybe<Array<CalloutContributionType>>;
  withTags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CalloutsSetTagsArgs = {
  classificationTagsets?: InputMaybe<Array<TagsetArgs>>;
};

export enum CalloutsSetType {
  Collaboration = 'COLLABORATION',
  KnowledgeBase = 'KNOWLEDGE_BASE',
}

export type CastPollVoteInput = {
  /** The ID of the Poll to vote on. */
  pollID: Scalars['UUID']['input'];
  /** The complete set of selected PollOption IDs. When updating an existing vote, the entire selection set must be provided. Count must be ≥ poll.minResponses and ≤ poll.maxResponses. All IDs must belong to the specified poll. */
  selectedOptionIDs: Array<Scalars['UUID']['input']>;
};

export type Classification = {
  __typename?: 'Classification';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The default or named tagset. */
  tagset?: Maybe<Tagset>;
  /** The classification tagsets. */
  tagsets?: Maybe<Array<Tagset>>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type ClassificationTagsetArgs = {
  tagsetName: TagsetReservedName;
};

export enum ClassificationCardinality {
  MultiSelect = 'MULTI_SELECT',
  SingleSelect = 'SINGLE_SELECT',
}

/** One vocabulary group on a host entity — the spec's 'a Classification'. */
export type ClassificationEntry = {
  __typename?: 'ClassificationEntry';
  /** Whether one or several values may be selected. */
  cardinality: ClassificationCardinality;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Render-only: false means 'not shown on the Space page'. NOT an access control. */
  display: Scalars['Boolean']['output'];
  /** Per-instance display label; defaults to the source template's, overridable to resolve a conflict. */
  displayLabel: Scalars['String']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Ids of the currently selected values. */
  selectedValueIDs: Array<Scalars['String']['output']>;
  /** The selected values resolved against `values`, in authored order. */
  selectedValues: Array<ClassificationValue>;
  /** Render order on the host entity — order of addition, oldest first. */
  sortOrder: Scalars['Float']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The snapshot vocabulary, in authored order. Never re-sorted. */
  values: Array<ClassificationValue>;
};

/** Cardinality + value set of a Classification Template. Null unless type == CLASSIFICATION. */
export type ClassificationTemplateContent = {
  __typename?: 'ClassificationTemplateContent';
  cardinality: ClassificationCardinality;
  values: Array<ClassificationValue>;
};

/** One selectable option in a classification's vocabulary. */
export type ClassificationValue = {
  __typename?: 'ClassificationValue';
  /** Stable identifier — aggregation key. Copied verbatim into every snapshot; never re-derived on rename. */
  id: Scalars['String']['output'];
  /** Human-readable, single-language label. */
  label: Scalars['String']['output'];
};

export type CollaboraDocument = {
  __typename?: 'CollaboraDocument';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The user that created this CollaboraDocument. */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The type of the collaborative document. */
  documentType: CollaboraDocumentType;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** An authorized, same-origin preview image endpoint for the current saved document, or null when there is no backing file to preview. NOT a bearer URL: every request against it is independently authorized against the current document READ policy. */
  previewUrl?: Maybe<Scalars['String']['output']>;
  /** The Profile for this CollaboraDocument. */
  profile: Profile;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum CollaboraDocumentType {
  Drawing = 'DRAWING',
  Pdf = 'PDF',
  Presentation = 'PRESENTATION',
  Spreadsheet = 'SPREADSHEET',
  Wordprocessing = 'WORDPROCESSING',
}

export type CollaboraEditorUrlResult = {
  __typename?: 'CollaboraEditorUrlResult';
  /** When the access token expires, as an absolute Unix timestamp in milliseconds (the WOPI access_token_ttl passed through from the WOPI host); 0 means it does not expire. */
  accessTokenTTL: Scalars['Float']['output'];
  /** The URL to open the document in the Collabora editor. */
  editorUrl: Scalars['String']['output'];
};

export type Collaboration = {
  __typename?: 'Collaboration';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The calloutsSet with Callouts in use by this Space */
  calloutsSet: CalloutsSet;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The InnovationFlow for the Collaboration. */
  innovationFlow: InnovationFlow;
  /** Whether this Collaboration is a Template or not. */
  isTemplate: Scalars['Boolean']['output'];
  /** The License operating on this Collaboration. */
  license: License;
  /** The timeline with events in use by this Space */
  timeline: Timeline;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CollaborationMigrationIssue = {
  __typename?: 'CollaborationMigrationIssue';
  id: Scalars['String']['output'];
  reason: Scalars['String']['output'];
};

export type CollaborationMigrationResult = {
  __typename?: 'CollaborationMigrationResult';
  failed: Scalars['Int']['output'];
  failedDocuments: Array<CollaborationMigrationIssue>;
  flagged: Scalars['Int']['output'];
  flaggedDocuments: Array<CollaborationMigrationIssue>;
  migrated: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  /** Legacy Whiteboard contribution defaults without a complete owning Callout path. */
  unattached: Scalars['Int']['output'];
};

export type Communication = {
  __typename?: 'Communication';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The updates on this Communication. */
  updates: Room;
};

export type CommunicationAdminEnsureAccessInput = {
  communityID: Scalars['UUID']['input'];
};

export type CommunicationAdminMembershipInput = {
  communityID: Scalars['UUID']['input'];
};

export type CommunicationAdminMembershipResult = {
  __typename?: 'CommunicationAdminMembershipResult';
  /** Display name of the result */
  displayName: Scalars['String']['output'];
  /** A unique identifier for this comunication room membership result. */
  id: Scalars['String']['output'];
  /** Rooms in this Communication */
  rooms: Array<CommunicationAdminRoomMembershipResult>;
};

export type CommunicationAdminMigrateRoomsResult = {
  __typename?: 'CommunicationAdminMigrateRoomsResult';
  /** Errors encountered during migration */
  errors: Array<Scalars['String']['output']>;
  /** Number of conversations that failed to have rooms created */
  failed: Scalars['Int']['output'];
  /** Number of conversations that had rooms created */
  migrated: Scalars['Int']['output'];
};

export type CommunicationAdminOrphanedUsageResult = {
  __typename?: 'CommunicationAdminOrphanedUsageResult';
  /** Rooms in the Communication platform that are not used */
  rooms: Array<CommunicationAdminRoomResult>;
};

export type CommunicationAdminRemoveOrphanedRoomInput = {
  roomID: Scalars['String']['input'];
};

export type CommunicationAdminRoomMembershipResult = {
  __typename?: 'CommunicationAdminRoomMembershipResult';
  /** Display name of the entity */
  displayName: Scalars['String']['output'];
  /** Members of the room that are not members of the Community. */
  extraMembers: Array<Scalars['String']['output']>;
  /** A unique identifier for this membership result. */
  id: Scalars['String']['output'];
  /** The access mode for the room. */
  joinRule: Scalars['String']['output'];
  /** Name of the room */
  members: Array<Scalars['String']['output']>;
  /** Members of the community that are missing from the room */
  missingMembers: Array<Scalars['String']['output']>;
  /** The matrix room ID */
  roomID: Scalars['String']['output'];
};

export type CommunicationAdminRoomResult = {
  __typename?: 'CommunicationAdminRoomResult';
  /** Display name of the result */
  displayName: Scalars['String']['output'];
  /** The identifier for the orphaned room. */
  id: Scalars['String']['output'];
  /** The members of the orphaned room */
  members: Array<Scalars['String']['output']>;
};

export type CommunicationAdminUpdateRoomStateInput = {
  isPublic: Scalars['Boolean']['input'];
  isWorldVisible: Scalars['Boolean']['input'];
  roomID: Scalars['String']['input'];
};

export type CommunicationSendMessageToCommunityLeadsInput = {
  /** The Community the message is being sent to */
  communityId: Scalars['UUID']['input'];
  /** The message being sent */
  message: Scalars['String']['input'];
};

export type CommunicationSendMessageToOrganizationInput = {
  /** The message being sent */
  message: Scalars['String']['input'];
  /** The Organization the message is being sent to */
  organizationId: Scalars['UUID']['input'];
};

export type CommunicationSendMessageToUsersInput = {
  /** The message being sent */
  message: Scalars['String']['input'];
  /** All Users the message is being sent to */
  receiverIds: Array<Scalars['UUID']['input']>;
};

export type Community = Groupable & {
  __typename?: 'Community';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The Communications for this Community. */
  communication: Communication;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The user group with the specified id anywhere in the space */
  group: UserGroup;
  /** Groups of users related to a Community. */
  groups: Array<UserGroup>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The RoleSet for this Community. */
  roleSet: RoleSet;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CommunityGroupArgs = {
  ID: Scalars['UUID']['input'];
};

export type CommunityApplicationForRoleResult = {
  __typename?: 'CommunityApplicationForRoleResult';
  /** ID for the community */
  communityID: Scalars['UUID']['output'];
  /** Date of creation */
  createdDate: Scalars['DateTime']['output'];
  /** Display name of the community */
  displayName: Scalars['String']['output'];
  /** ID for the application */
  id: Scalars['UUID']['output'];
  /** ID for the ultimate containing Space */
  spaceID: Scalars['UUID']['output'];
  /** Nesting level of the Space */
  spaceLevel: Scalars['Float']['output'];
  /** The current state of the application. */
  state: Scalars['String']['output'];
  /** Date of last update */
  updatedDate: Scalars['DateTime']['output'];
};

export type CommunityApplicationResult = {
  __typename?: 'CommunityApplicationResult';
  /** The application itself */
  application: Application;
  /** ID for the pending membership */
  id: Scalars['UUID']['output'];
  /** The key information for the Space that the application/invitation is for */
  spacePendingMembershipInfo: SpacePendingMembershipInfo;
};

export type CommunityGuidelines = {
  __typename?: 'CommunityGuidelines';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The details of the guidelines */
  profile: Profile;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CommunityInvitationForRoleResult = {
  __typename?: 'CommunityInvitationForRoleResult';
  /** ID for Actor that is being invited to a community */
  actorID: Scalars['UUID']['output'];
  /** ID for the community */
  communityID: Scalars['UUID']['output'];
  /** ID for the user that created the invitation. */
  createdBy: Scalars['UUID']['output'];
  /** Date of creation */
  createdDate: Scalars['DateTime']['output'];
  /** Display name of the community */
  displayName: Scalars['String']['output'];
  /** ID for the Invitation */
  id: Scalars['UUID']['output'];
  /** ID for the ultimate containing Space */
  spaceID: Scalars['UUID']['output'];
  /** Nesting level of the Space */
  spaceLevel: Scalars['Float']['output'];
  /** The current state of the invitation. */
  state: Scalars['String']['output'];
  /** Date of last update */
  updatedDate: Scalars['DateTime']['output'];
  /** The welcome message of the invitation */
  welcomeMessage?: Maybe<Scalars['UUID']['output']>;
};

export type CommunityInvitationResult = {
  __typename?: 'CommunityInvitationResult';
  /** ID for the pending membership */
  id: Scalars['UUID']['output'];
  /** The invitation itself */
  invitation: Invitation;
  /** The key information for the Space that the application/invitation is for */
  spacePendingMembershipInfo: SpacePendingMembershipInfo;
};

export enum CommunityMembershipPolicy {
  Applications = 'APPLICATIONS',
  Invitations = 'INVITATIONS',
  Open = 'OPEN',
}

export type CommunityMembershipResult = {
  __typename?: 'CommunityMembershipResult';
  /** The child community memberships */
  childMemberships: Array<CommunityMembershipResult>;
  /** ID for the membership */
  id: Scalars['UUID']['output'];
  /** The space for the membership is for */
  space: Space;
};

export enum CommunityMembershipStatus {
  ApplicationPending = 'APPLICATION_PENDING',
  InvitationPending = 'INVITATION_PENDING',
  Member = 'MEMBER',
  NotMember = 'NOT_MEMBER',
}

export type Config = {
  __typename?: 'Config';
  /** Elastic APM (RUM & performance monitoring) related configuration. */
  apm: Apm;
  /** Authentication configuration. */
  authentication: AuthenticationConfig;
  /** Visual constraints for the given type */
  defaultVisualTypeConstraints: VisualConstraints;
  /** The feature flags for the platform */
  featureFlags: Array<PlatformFeatureFlag>;
  /** Integration with a 3rd party Geo information service */
  geo: Geo;
  /** Language configuration: eligible set for proactive offers and the platform default. */
  language: LanguageConfig;
  /** Platform related locations. */
  locations: PlatformLocations;
  /** Sentry (client monitoring) related configuration. */
  sentry: Sentry;
  /** Configuration for storage providers, e.g. file */
  storage: StorageConfig;
};

export type ConfigDefaultVisualTypeConstraintsArgs = {
  type: VisualType;
};

export enum ContentUpdatePolicy {
  Admins = 'ADMINS',
  Contributors = 'CONTRIBUTORS',
  Owner = 'OWNER',
}

export type ContributionsFilterInput = {
  /** The IDs of the Contributions to return. If omitted return all. */
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** The contributions types to return. If omitted return all. */
  types?: InputMaybe<Array<CalloutContributionType>>;
};

export type ContributorCollectionCounts = {
  __typename?: 'ContributorCollectionCounts';
  organizations: Scalars['Int']['output'];
  users: Scalars['Int']['output'];
  virtualContributors: Scalars['Int']['output'];
};

export type ContributorCollectionItem = {
  __typename?: 'ContributorCollectionItem';
  /** Organizations only. The count of platform-wide associates of the organization (distinct users holding its associate role) — the same number as the organization's 'associates' metric; NOT the number of members of this space. Null for Users and Virtual Contributors. */
  associatesCount?: Maybe<Scalars['Int']['output']>;
  avatarUrl?: Maybe<Scalars['String']['output']>;
  displayName: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
  /** Users only. The calendar month in which the user's current membership of the space that owns this callout began ("member since"): the creation date of the member credential, truncated to the first day of the month, 00:00 UTC. Leaving and re-joining restarts it. Null for Organizations and Virtual Contributors, and for a user listed without the member role. */
  joinedDate?: Maybe<Scalars['DateTime']['output']>;
  /** Location of the contributor; null for Virtual Contributors or when not readable. */
  location?: Maybe<ContributorLocation>;
  /** The role label for this contributor (lead/admin/member). */
  roleLabel?: Maybe<Scalars['String']['output']>;
  /** All contributor types. The profile tagline, trimmed; null when empty. */
  tagline?: Maybe<Scalars['String']['output']>;
  /** All contributor types. The profile tagsets merged in order — Users: skills, then keywords; Organizations and Virtual Contributors: keywords, then capabilities. Blank tags removed; duplicates (ignoring case) kept once, first occurrence wins; never the default tagset. Empty list when none. Clients decide how many to show. */
  tags?: Maybe<Array<Scalars['String']['output']>>;
  type: ActorType;
  url?: Maybe<Scalars['String']['output']>;
  /** Organizations only. The organization's website, trimmed; null when empty or when it is not an absolute http/https URL. Null for Users and Virtual Contributors. */
  website?: Maybe<Scalars['String']['output']>;
};

/** The default display mode for a contributor-collection callout framing. */
export enum ContributorCollectionView {
  List = 'LIST',
  Map = 'MAP',
}

export type ContributorFilterInput = {
  displayName?: InputMaybe<Scalars['String']['input']>;
  nameID?: InputMaybe<Scalars['String']['input']>;
};

export type ContributorLocation = {
  __typename?: 'ContributorLocation';
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  /** Whether the location has valid stored coordinates (geoLocation.isValid). City/country alone is false. */
  hasValidCoordinates: Scalars['Boolean']['output'];
  latitude?: Maybe<Scalars['Float']['output']>;
  longitude?: Maybe<Scalars['Float']['output']>;
};

export type Conversation = {
  __typename?: 'Conversation';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** All members of this Conversation, returned as actors with their types. */
  members: Array<Actor>;
  messaging: Messaging;
  /** The room for this Conversation. */
  room: Room;
  /** The storage bucket holding this Conversation's message attachments (feature 013). READ-gated to conversation members; null for a conversation that has no bucket yet (an accepted, backfillable state). */
  storageBucket?: Maybe<StorageBucket>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

/** Event fired when a new conversation is created. All members receive the event with the full conversation and its members list. */
export type ConversationCreatedEvent = {
  __typename?: 'ConversationCreatedEvent';
  /** The conversation that was created. */
  conversation: Conversation;
  /** The first message in the conversation. Null when conversation is created without an initial message. */
  message?: Maybe<Message>;
};

/** The type of conversation to create. Maps to room type: DIRECT → DM room, GROUP → group room. */
export enum ConversationCreationType {
  Direct = 'DIRECT',
  Group = 'GROUP',
}

/** Event fired when a conversation is deleted. All members are notified. */
export type ConversationDeletedEvent = {
  __typename?: 'ConversationDeletedEvent';
  /** The ID of the deleted conversation. UUID only — conversation no longer exists. */
  conversationID: Scalars['UUID']['output'];
};

/** Payload for conversation subscription events. */
export type ConversationEventSubscriptionResult = {
  __typename?: 'ConversationEventSubscriptionResult';
  /** Present when eventType is CONVERSATION_CREATED. */
  conversationCreated?: Maybe<ConversationCreatedEvent>;
  /** Present when eventType is CONVERSATION_DELETED. */
  conversationDeleted?: Maybe<ConversationDeletedEvent>;
  /** Present when eventType is CONVERSATION_UPDATED. */
  conversationUpdated?: Maybe<ConversationUpdatedEvent>;
  /** The type of event. Use this to determine which payload field is populated. */
  eventType: ConversationEventType;
  /** Present when eventType is MEMBER_ADDED. */
  memberAdded?: Maybe<ConversationMemberAddedEvent>;
  /** Present when eventType is MEMBER_REMOVED. */
  memberRemoved?: Maybe<ConversationMemberRemovedEvent>;
  /** Present when eventType is MESSAGE_RECEIVED. */
  messageReceived?: Maybe<ConversationMessageReceivedEvent>;
  /** Present when eventType is MESSAGE_REMOVED. */
  messageRemoved?: Maybe<ConversationMessageRemovedEvent>;
  /** Present when eventType is READ_RECEIPT_UPDATED. */
  readReceiptUpdated?: Maybe<ConversationReadReceiptUpdatedEvent>;
};

/** The type of conversation event. */
export enum ConversationEventType {
  ConversationCreated = 'CONVERSATION_CREATED',
  ConversationDeleted = 'CONVERSATION_DELETED',
  ConversationUpdated = 'CONVERSATION_UPDATED',
  MemberAdded = 'MEMBER_ADDED',
  MemberRemoved = 'MEMBER_REMOVED',
  MessageReceived = 'MESSAGE_RECEIVED',
  MessageRemoved = 'MESSAGE_REMOVED',
  ReadReceiptUpdated = 'READ_RECEIPT_UPDATED',
}

/** Event fired when a member is added to a group conversation. */
export type ConversationMemberAddedEvent = {
  __typename?: 'ConversationMemberAddedEvent';
  /** The actor that was added as a member. */
  addedMember: Actor;
  /** The conversation the member was added to. */
  conversation: Conversation;
};

/** Event fired when a member is removed from or leaves a group conversation. */
export type ConversationMemberRemovedEvent = {
  __typename?: 'ConversationMemberRemovedEvent';
  /** The conversation the member was removed from. */
  conversation: Conversation;
  /** The ID of the removed member. UUID only — removed member may not be resolvable after removal. */
  removedMemberID: Scalars['UUID']['output'];
};

/** Event fired when a new message is received in a conversation. */
export type ConversationMessageReceivedEvent = {
  __typename?: 'ConversationMessageReceivedEvent';
  /** The message that was received. */
  message: Message;
  /** The room ID where the message was received. */
  roomId: Scalars['UUID']['output'];
};

/** Event fired when a message is removed from a conversation. */
export type ConversationMessageRemovedEvent = {
  __typename?: 'ConversationMessageRemovedEvent';
  /** The ID of the message that was removed. */
  messageId: Scalars['MessageID']['output'];
  /** The room ID where the message was removed. */
  roomId: Scalars['UUID']['output'];
};

/** Event fired when a read receipt is updated in a conversation. */
export type ConversationReadReceiptUpdatedEvent = {
  __typename?: 'ConversationReadReceiptUpdatedEvent';
  /** The ID of the last read event (message). */
  lastReadEventId: Scalars['MessageID']['output'];
  /** The room ID where the read receipt was updated. */
  roomId: Scalars['UUID']['output'];
};

/** Event fired when a conversation is updated (displayName, avatarUrl). */
export type ConversationUpdatedEvent = {
  __typename?: 'ConversationUpdatedEvent';
  /** The conversation that was updated. */
  conversation: Conversation;
};

export type ConversationVcResetInput = {
  /** The ID of the Conversation to reset. */
  conversationID: Scalars['UUID']['input'];
};

export type ConversionVcSpaceToVcKnowledgeBaseInput = {
  /** The Virtual Contributor to be converted. */
  virtualContributorID: Scalars['UUID']['input'];
};

export type ConvertSpaceL1ToSpaceL0Input = {
  /** The Space L1 to be promoted to be a new Space L0.  */
  spaceL1ID: Scalars['UUID']['input'];
};

export type ConvertSpaceL1ToSpaceL2Input = {
  /** The Space L1 to be the parent of the Space L1 when it is moved to be L2. */
  parentSpaceL1ID: Scalars['UUID']['input'];
  /** The Space L1 to be moved to be a child of another Space L. Both the L1 Space and the parent Space must be in the same L0 Space. */
  spaceL1ID: Scalars['UUID']['input'];
};

export type ConvertSpaceL2ToSpaceL1Input = {
  /** The Space L2 to be promoted.  */
  spaceL2ID: Scalars['UUID']['input'];
};

export type CreateAiPersonaInput = {
  engine?: InputMaybe<AiPersonaEngine>;
  externalConfig?: InputMaybe<ExternalConfigInput>;
  prompt?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateCalendarEventOnCalendarInput = {
  calendarID: Scalars['UUID']['input'];
  /** The length of the event in days. */
  durationDays?: InputMaybe<Scalars['Float']['input']>;
  /** The length of the event in minutes. */
  durationMinutes: Scalars['Float']['input'];
  /** Flag to indicate if this event is for multiple days. */
  multipleDays: Scalars['Boolean']['input'];
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  /** The start date for the event. */
  startDate: Scalars['DateTime']['input'];
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  type: CalendarEventType;
  /** Is the event visible on the parent calendar. */
  visibleOnParentCalendar: Scalars['Boolean']['input'];
  /** Flag to indicate if this event is for a whole day. */
  wholeDay: Scalars['Boolean']['input'];
};

export type CreateCalloutContributionData = {
  __typename?: 'CreateCalloutContributionData';
  collaboraDocument?: Maybe<CreateCollaboraDocumentData>;
  link?: Maybe<CreateLinkData>;
  memo?: Maybe<CreateMemoData>;
  post?: Maybe<CreatePostData>;
  /** The sort order to assign to this Contribution. */
  sortOrder?: Maybe<Scalars['Float']['output']>;
  /** The Tasks board column this task starts in. Only valid when the parent Callout is a Tasks board; defaults to the first column. */
  taskColumn?: Maybe<Scalars['String']['output']>;
  type: CalloutContributionType;
  whiteboard?: Maybe<CreateWhiteboardData>;
};

export type CreateCalloutContributionDefaultsData = {
  __typename?: 'CreateCalloutContributionDefaultsData';
  /** The default title to use for new contributions. */
  defaultDisplayName?: Maybe<Scalars['String']['output']>;
  /** Use a server-owned live Whiteboard contribution-default draft. Mutually exclusive with either source field. */
  draftWhiteboardID?: Maybe<Scalars['UUID']['output']>;
  /** The default description to use for new Post contributions. */
  postDescription?: Maybe<Scalars['Markdown']['output']>;
  /** Copy the internal Whiteboard contribution default from this source Callout. Mutually exclusive with sourceWhiteboardID. */
  sourceCalloutID?: Maybe<Scalars['UUID']['output']>;
  /** Seed the default from an existing Whiteboard. The server copies its content and media into the owning Callout bucket; the source id is not persisted. */
  sourceWhiteboardID?: Maybe<Scalars['UUID']['output']>;
};

export type CreateCalloutContributionDefaultsInput = {
  /** The default title to use for new contributions. */
  defaultDisplayName?: InputMaybe<Scalars['String']['input']>;
  /** Use a server-owned live Whiteboard contribution-default draft. Mutually exclusive with either source field. */
  draftWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
  /** The default description to use for new Post contributions. */
  postDescription?: InputMaybe<Scalars['Markdown']['input']>;
  /** Copy the internal Whiteboard contribution default from this source Callout. Mutually exclusive with sourceWhiteboardID. */
  sourceCalloutID?: InputMaybe<Scalars['UUID']['input']>;
  /** Seed the default from an existing Whiteboard. The server copies its content and media into the owning Callout bucket; the source id is not persisted. */
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateCalloutContributionInput = {
  collaboraDocument?: InputMaybe<CreateCollaboraDocumentInput>;
  link?: InputMaybe<CreateLinkInput>;
  memo?: InputMaybe<CreateMemoInput>;
  post?: InputMaybe<CreatePostInput>;
  /** The sort order to assign to this Contribution. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
  /** The Tasks board column this task starts in. Only valid when the parent Callout is a Tasks board; defaults to the first column. */
  taskColumn?: InputMaybe<Scalars['String']['input']>;
  type: CalloutContributionType;
  whiteboard?: InputMaybe<CreateWhiteboardInput>;
};

export type CreateCalloutContributorsMapViewData = {
  __typename?: 'CreateCalloutContributorsMapViewData';
  /** Map center latitude. Finite, within [-90, 90]. MapLibre throws on values outside this range. */
  latitude: Scalars['Float']['output'];
  /** Map center longitude. Finite, within [-180, 180]. */
  longitude: Scalars['Float']['output'];
  /** Map zoom level. Finite, within [0, 22]. */
  zoom: Scalars['Float']['output'];
};

export type CreateCalloutContributorsMapViewInput = {
  /** Map center latitude. Finite, within [-90, 90]. MapLibre throws on values outside this range. */
  latitude: Scalars['Float']['input'];
  /** Map center longitude. Finite, within [-180, 180]. */
  longitude: Scalars['Float']['input'];
  /** Map zoom level. Finite, within [0, 22]. */
  zoom: Scalars['Float']['input'];
};

export type CreateCalloutContributorsSettingsData = {
  __typename?: 'CreateCalloutContributorsSettingsData';
  /** The contributor types to include. At least one type is required. */
  contributorTypes: Array<ActorType>;
  /** The default contributor type (one of contributorTypes). Defaults to the first selected type. */
  defaultContributorType?: Maybe<ActorType>;
  /** The default display mode. Defaults to LIST; MAP requires a locatable contributor type. */
  defaultView?: Maybe<ContributorCollectionView>;
  /** Admin-fixed initial map view. When omitted, the callout opens on automatic framing. */
  mapView?: Maybe<CreateCalloutContributorsMapViewData>;
};

export type CreateCalloutContributorsSettingsInput = {
  /** The contributor types to include. At least one type is required. */
  contributorTypes: Array<ActorType>;
  /** The default contributor type (one of contributorTypes). Defaults to the first selected type. */
  defaultContributorType?: InputMaybe<ActorType>;
  /** The default display mode. Defaults to LIST; MAP requires a locatable contributor type. */
  defaultView?: InputMaybe<ContributorCollectionView>;
  /** Admin-fixed initial map view. When omitted, the callout opens on automatic framing. */
  mapView?: InputMaybe<CreateCalloutContributorsMapViewInput>;
};

export type CreateCalloutData = {
  __typename?: 'CreateCalloutData';
  classification?: Maybe<CreateClassificationData>;
  contributionDefaults?: Maybe<CreateCalloutContributionDefaultsData>;
  /** Contributions to be created with this Callout. */
  contributions?: Maybe<Array<CreateCalloutContributionData>>;
  framing: CreateCalloutFramingData;
  /** A readable identifier, unique within the containing scope. */
  nameID?: Maybe<Scalars['NameID']['output']>;
  /** Send notification if this flag is true and visibility is PUBLISHED. Defaults to false. */
  sendNotification?: Maybe<Scalars['Boolean']['output']>;
  settings?: Maybe<CreateCalloutSettingsData>;
  /** The sort order to assign to this Callout. */
  sortOrder?: Maybe<Scalars['Float']['output']>;
  /** When present, creates this Callout as a Tasks board. Requires a POST-only contribution type. */
  taskBoard?: Maybe<CreateCalloutTaskBoardData>;
};

export type CreateCalloutFormData = {
  __typename?: 'CreateCalloutFormData';
  /** The optional plain-text description of the Form, at most 2048 characters. Trimmed; empty or whitespace-only is stored as null. */
  description?: Maybe<Scalars['String']['output']>;
  /** The ordered questions of the Form. Between 1 and 50; the count is enforced with a reason code. */
  questions: Array<CreateCalloutFormQuestionData>;
  /** The Form settings. Defaults: visibility ADMINS, responseMode SINGLE, state OPEN. */
  settings?: Maybe<CreateCalloutFormSettingsData>;
  /** The optional plain-text title of the Form, at most 512 characters. Trimmed; empty or whitespace-only is stored as null. */
  title?: Maybe<Scalars['String']['output']>;
};

export type CreateCalloutFormInput = {
  /** The optional plain-text description of the Form, at most 2048 characters. Trimmed; empty or whitespace-only is stored as null. */
  description?: InputMaybe<Scalars['String']['input']>;
  /** The ordered questions of the Form. Between 1 and 50; the count is enforced with a reason code. */
  questions: Array<CreateCalloutFormQuestionInput>;
  /** The Form settings. Defaults: visibility ADMINS, responseMode SINGLE, state OPEN. */
  settings?: InputMaybe<CreateCalloutFormSettingsInput>;
  /** The optional plain-text title of the Form, at most 512 characters. Trimmed; empty or whitespace-only is stored as null. */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type CreateCalloutFormQuestionData = {
  __typename?: 'CreateCalloutFormQuestionData';
  /** Optional helper text. At most 2048 characters. */
  explanation?: Maybe<Scalars['String']['output']>;
  /** The options of a choice question (2 to 20). Must be absent for the text types. */
  options?: Maybe<Array<CreateCalloutFormQuestionOptionData>>;
  /** The question text. Required, at most 512 characters. */
  prompt: Scalars['String']['output'];
  /** Whether an answer is required. Defaults to false. */
  required?: Maybe<Scalars['Boolean']['output']>;
  type: CalloutFormQuestionType;
};

export type CreateCalloutFormQuestionInput = {
  /** Optional helper text. At most 2048 characters. */
  explanation?: InputMaybe<Scalars['String']['input']>;
  /** The options of a choice question (2 to 20). Must be absent for the text types. */
  options?: InputMaybe<Array<CreateCalloutFormQuestionOptionInput>>;
  /** The question text. Required, at most 512 characters. */
  prompt: Scalars['String']['input'];
  /** Whether an answer is required. Defaults to false. */
  required?: InputMaybe<Scalars['Boolean']['input']>;
  type: CalloutFormQuestionType;
};

export type CreateCalloutFormQuestionOptionData = {
  __typename?: 'CreateCalloutFormQuestionOptionData';
  /** The label of the option. Unique within the question. */
  label: Scalars['String']['output'];
};

export type CreateCalloutFormQuestionOptionInput = {
  /** The label of the option. Unique within the question. */
  label: Scalars['String']['input'];
};

export type CreateCalloutFormSettingsData = {
  __typename?: 'CreateCalloutFormSettingsData';
  /** Whether the Form box starts collapsed for every viewer. Defaults to false (expanded). */
  defaultCollapsed?: Maybe<Scalars['Boolean']['output']>;
  /** One or several responses per member. Defaults to SINGLE. */
  responseMode?: Maybe<CalloutFormResponseMode>;
  /** Whether the Form accepts responses. Defaults to OPEN. */
  state?: Maybe<CalloutFormState>;
  /** Who can read all the responses. Defaults to ADMINS. */
  visibility?: Maybe<CalloutFormResponseVisibility>;
};

export type CreateCalloutFormSettingsInput = {
  /** Whether the Form box starts collapsed for every viewer. Defaults to false (expanded). */
  defaultCollapsed?: InputMaybe<Scalars['Boolean']['input']>;
  /** One or several responses per member. Defaults to SINGLE. */
  responseMode?: InputMaybe<CalloutFormResponseMode>;
  /** Whether the Form accepts responses. Defaults to OPEN. */
  state?: InputMaybe<CalloutFormState>;
  /** Who can read all the responses. Defaults to ADMINS. */
  visibility?: InputMaybe<CalloutFormResponseVisibility>;
};

export type CreateCalloutFramingData = {
  __typename?: 'CreateCalloutFramingData';
  /** Collabora document input. Required when type = COLLABORA_DOCUMENT. */
  collaboraDocument?: Maybe<CreateCollaboraDocumentData>;
  /** Form definition to attach to this Callout Framing. Required when type = FORM; rejected for every other type. */
  form?: Maybe<CreateCalloutFormData>;
  link?: Maybe<CreateLinkData>;
  memo?: Maybe<CreateMemoData>;
  /** Poll definition to attach to this Callout Framing. Required when type = POLL. Ignored for all other framing types. */
  poll?: Maybe<CreatePollData>;
  profile: CreateProfileData;
  tags?: Maybe<Array<Scalars['String']['output']>>;
  /** The type of additional content attached to the framing of the callout. Defaults to None. */
  type?: Maybe<CalloutFramingType>;
  whiteboard?: Maybe<CreateWhiteboardData>;
};

export type CreateCalloutFramingInput = {
  /** Collabora document input. Required when type = COLLABORA_DOCUMENT. */
  collaboraDocument?: InputMaybe<CreateCollaboraDocumentInput>;
  /** Form definition to attach to this Callout Framing. Required when type = FORM; rejected for every other type. */
  form?: InputMaybe<CreateCalloutFormInput>;
  link?: InputMaybe<CreateLinkInput>;
  memo?: InputMaybe<CreateMemoInput>;
  /** Poll definition to attach to this Callout Framing. Required when type = POLL. Ignored for all other framing types. */
  poll?: InputMaybe<CreatePollInput>;
  profile: CreateProfileInput;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  /** The type of additional content attached to the framing of the callout. Defaults to None. */
  type?: InputMaybe<CalloutFramingType>;
  whiteboard?: InputMaybe<CreateWhiteboardInput>;
};

export type CreateCalloutInput = {
  classification?: InputMaybe<CreateClassificationInput>;
  contributionDefaults?: InputMaybe<CreateCalloutContributionDefaultsInput>;
  /** Contributions to be created with this Callout. */
  contributions?: InputMaybe<Array<CreateCalloutContributionInput>>;
  framing: CreateCalloutFramingInput;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** Send notification if this flag is true and visibility is PUBLISHED. Defaults to false. */
  sendNotification?: InputMaybe<Scalars['Boolean']['input']>;
  settings?: InputMaybe<CreateCalloutSettingsInput>;
  /** The sort order to assign to this Callout. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
  /** When present, creates this Callout as a Tasks board. Requires a POST-only contribution type. */
  taskBoard?: InputMaybe<CreateCalloutTaskBoardInput>;
};

export type CreateCalloutOnCalloutsSetInput = {
  calloutsSetID: Scalars['UUID']['input'];
  classification?: InputMaybe<CreateClassificationInput>;
  contributionDefaults?: InputMaybe<CreateCalloutContributionDefaultsInput>;
  /** Contributions to be created with this Callout. */
  contributions?: InputMaybe<Array<CreateCalloutContributionInput>>;
  framing: CreateCalloutFramingInput;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** Send notification if this flag is true and visibility is PUBLISHED. Defaults to false. */
  sendNotification?: InputMaybe<Scalars['Boolean']['input']>;
  settings?: InputMaybe<CreateCalloutSettingsInput>;
  /** The sort order to assign to this Callout. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
  /** When present, creates this Callout as a Tasks board. Requires a POST-only contribution type. */
  taskBoard?: InputMaybe<CreateCalloutTaskBoardInput>;
};

export type CreateCalloutSelectionSettingsData = {
  __typename?: 'CreateCalloutSelectionSettingsData';
  /** The selection mode (AUTO or CUSTOM). Defaults to AUTO when omitted. */
  mode?: Maybe<CalloutSelectionMode>;
  /** The curated selection of actor/space IDs (CUSTOM mode). At most 500. Deduplicated by the server. */
  selectedIds?: Maybe<Array<Scalars['ID']['output']>>;
};

export type CreateCalloutSelectionSettingsInput = {
  /** The selection mode (AUTO or CUSTOM). Defaults to AUTO when omitted. */
  mode?: InputMaybe<CalloutSelectionMode>;
  /** The curated selection of actor/space IDs (CUSTOM mode). At most 500. Deduplicated by the server. */
  selectedIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type CreateCalloutSettingsContributionData = {
  __typename?: 'CreateCalloutSettingsContributionData';
  /** Allowed Contribution types. */
  allowedTypes?: Maybe<Array<CalloutContributionType>>;
  /** Indicate who can add more contributions to the callout. */
  canAddContributions?: Maybe<CalloutAllowedActors>;
  /** Can comment to contributions callout. */
  commentsEnabled?: Maybe<Scalars['Boolean']['output']>;
  /** Can add contributions to the Callout. Allowed Contribution types is going to be readOnly, so this field can be used to enable or disable the contribution temporarily instead of setting allowedTypes to None. */
  enabled?: Maybe<Scalars['Boolean']['output']>;
};

export type CreateCalloutSettingsContributionInput = {
  /** Allowed Contribution types. */
  allowedTypes?: InputMaybe<Array<CalloutContributionType>>;
  /** Indicate who can add more contributions to the callout. */
  canAddContributions?: InputMaybe<CalloutAllowedActors>;
  /** Can comment to contributions callout. */
  commentsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Can add contributions to the Callout. Allowed Contribution types is going to be readOnly, so this field can be used to enable or disable the contribution temporarily instead of setting allowedTypes to None. */
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
};

export type CreateCalloutSettingsData = {
  __typename?: 'CreateCalloutSettingsData';
  contribution?: Maybe<CreateCalloutSettingsContributionData>;
  framing?: Maybe<CreateCalloutSettingsFramingData>;
  /** Visibility of the Callout. Defaults to PUBLISHED. */
  visibility?: Maybe<CalloutVisibility>;
};

export type CreateCalloutSettingsFramingData = {
  __typename?: 'CreateCalloutSettingsFramingData';
  /** Can comment to callout framing. */
  commentsEnabled?: Maybe<Scalars['Boolean']['output']>;
  /** Configuration for a contributor-collection callout. Provide only when framing.type = CONTRIBUTORS. */
  contributors?: Maybe<CreateCalloutContributorsSettingsData>;
  /** Manual-selection settings for collection callouts (CONTRIBUTORS or SPACES). Provide only when framing.type ∈ {CONTRIBUTORS, SPACES}. */
  selection?: Maybe<CreateCalloutSelectionSettingsData>;
  /** Card-variant settings. Provide only when framing.type = SPACES. */
  spaces?: Maybe<CreateCalloutSpacesSettingsData>;
};

export type CreateCalloutSettingsFramingInput = {
  /** Can comment to callout framing. */
  commentsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Configuration for a contributor-collection callout. Provide only when framing.type = CONTRIBUTORS. */
  contributors?: InputMaybe<CreateCalloutContributorsSettingsInput>;
  /** Manual-selection settings for collection callouts (CONTRIBUTORS or SPACES). Provide only when framing.type ∈ {CONTRIBUTORS, SPACES}. */
  selection?: InputMaybe<CreateCalloutSelectionSettingsInput>;
  /** Card-variant settings. Provide only when framing.type = SPACES. */
  spaces?: InputMaybe<CreateCalloutSpacesSettingsInput>;
};

export type CreateCalloutSettingsInput = {
  contribution?: InputMaybe<CreateCalloutSettingsContributionInput>;
  framing?: InputMaybe<CreateCalloutSettingsFramingInput>;
  /** Visibility of the Callout. Defaults to PUBLISHED. */
  visibility?: InputMaybe<CalloutVisibility>;
};

export type CreateCalloutSpacesSettingsData = {
  __typename?: 'CreateCalloutSpacesSettingsData';
  /** The card variant (COMPACT or EXPANDED). Defaults to COMPACT when omitted. */
  cardVariant?: Maybe<SpaceCollectionCardVariant>;
};

export type CreateCalloutSpacesSettingsInput = {
  /** The card variant (COMPACT or EXPANDED). Defaults to COMPACT when omitted. */
  cardVariant?: InputMaybe<SpaceCollectionCardVariant>;
};

export type CreateCalloutTaskBoardData = {
  __typename?: 'CreateCalloutTaskBoardData';
  /** The ordered columns of the Tasks board. The first is the default column. Omit to seed the default set. */
  columns?: Maybe<Array<Scalars['String']['output']>>;
};

export type CreateCalloutTaskBoardInput = {
  /** The ordered columns of the Tasks board. The first is the default column. Omit to seed the default set. */
  columns?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateCalloutsSetData = {
  __typename?: 'CreateCalloutsSetData';
  /** The Callouts to add to this Collaboration. */
  calloutsData?: Maybe<Array<CreateCalloutData>>;
};

export type CreateCalloutsSetInput = {
  /** The Callouts to add to this Collaboration. */
  calloutsData?: InputMaybe<Array<CreateCalloutInput>>;
};

export type CreateClassificationData = {
  __typename?: 'CreateClassificationData';
  tagsets: Array<CreateTagsetData>;
};

export type CreateClassificationEntryInput = {
  cardinality: ClassificationCardinality;
  displayLabel: Scalars['String']['input'];
  /** Optional selection to apply in the same write. Omitted -> selectedValueIDs: []. */
  selectedValueIDs?: InputMaybe<Array<Scalars['String']['input']>>;
  /** The Space to add the Classification to. */
  spaceID: Scalars['UUID']['input'];
  values: Array<CreateClassificationValueInput>;
};

export type CreateClassificationInput = {
  tagsets: Array<CreateTagsetInput>;
};

export type CreateClassificationTemplateContentInput = {
  cardinality: ClassificationCardinality;
  values: Array<CreateClassificationValueInput>;
};

export type CreateClassificationValueInput = {
  /** Optional explicit stable id. Omitted -> slugified from `label` once, at authoring time. */
  id?: InputMaybe<Scalars['String']['input']>;
  label: Scalars['String']['input'];
};

export type CreateCollaboraDocumentData = {
  __typename?: 'CreateCollaboraDocumentData';
  /** Title for the new collaborative document. Required for blank-create. On the upload path, defaulted from the uploaded filename (extension stripped) when absent or empty. */
  displayName?: Maybe<Scalars['String']['output']>;
  /** Type of document to create. Required for blank-create. On the upload path, ignored — the type is derived from the uploaded file's sniffed MIME by file-service-go. */
  documentType?: Maybe<CollaboraDocumentType>;
  /** Copy an existing CollaboraDocument's current content into the new document. The copy owns its own backing file from the moment it is created: editing it never changes the source, and editing the source never changes it. Mutually exclusive with the upload path. documentType, originalMimeType and displayName are inherited from the source. READ on the source is authorized server-side. */
  sourceCollaboraDocumentID?: Maybe<Scalars['UUID']['output']>;
};

export type CreateCollaboraDocumentInput = {
  /** Title for the new collaborative document. Required for blank-create. On the upload path, defaulted from the uploaded filename (extension stripped) when absent or empty. */
  displayName?: InputMaybe<Scalars['String']['input']>;
  /** Type of document to create. Required for blank-create. On the upload path, ignored — the type is derived from the uploaded file's sniffed MIME by file-service-go. */
  documentType?: InputMaybe<CollaboraDocumentType>;
  /** Copy an existing CollaboraDocument's current content into the new document. The copy owns its own backing file from the moment it is created: editing it never changes the source, and editing the source never changes it. Mutually exclusive with the upload path. documentType, originalMimeType and displayName are inherited from the source. READ on the source is authorized server-side. */
  sourceCollaboraDocumentID?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateCollaborationData = {
  __typename?: 'CreateCollaborationData';
  /** The CalloutsSet to use for this Collaboration. */
  calloutsSetData: CreateCalloutsSetData;
  /** The InnovationFlow Template to use for this Collaboration. */
  innovationFlowData?: Maybe<CreateInnovationFlowData>;
};

export type CreateCollaborationInput = {
  /** The CalloutsSet to use for this Collaboration. */
  calloutsSetData: CreateCalloutsSetInput;
  /** The InnovationFlow Template to use for this Collaboration. */
  innovationFlowData?: InputMaybe<CreateInnovationFlowInput>;
};

export type CreateCollaborationOnSpaceInput = {
  /** Add callouts from the template to the Collaboration; defaults to true. */
  addCallouts?: InputMaybe<Scalars['Boolean']['input']>;
  /** Add tutorial callouts to the Collaboration; defaults to false. */
  addTutorialCallouts?: InputMaybe<Scalars['Boolean']['input']>;
  /** The CalloutsSet to use for this Collaboration. */
  calloutsSetData: CreateCalloutsSetInput;
  /** The InnovationFlow Template to use for this Collaboration. */
  innovationFlowData?: InputMaybe<CreateInnovationFlowInput>;
};

export type CreateCommunityGuidelinesData = {
  __typename?: 'CreateCommunityGuidelinesData';
  profile: CreateProfileData;
};

export type CreateCommunityGuidelinesInput = {
  profile: CreateProfileInput;
};

export type CreateContributionOnCalloutInput = {
  calloutID: Scalars['UUID']['input'];
  collaboraDocument?: InputMaybe<CreateCollaboraDocumentInput>;
  link?: InputMaybe<CreateLinkInput>;
  memo?: InputMaybe<CreateMemoInput>;
  post?: InputMaybe<CreatePostInput>;
  /** Send the space-member and space-admin contribution notifications. Defaults to true; only an explicit false suppresses. The activity log entry is written regardless. */
  sendNotification?: InputMaybe<Scalars['Boolean']['input']>;
  /** The sort order to assign to this Contribution. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
  /** The Tasks board column this task starts in. Only valid when the parent Callout is a Tasks board; defaults to the first column. */
  taskColumn?: InputMaybe<Scalars['String']['input']>;
  type: CalloutContributionType;
  whiteboard?: InputMaybe<CreateWhiteboardInput>;
};

export type CreateConversationInput = {
  /** Optional avatar URL for GROUP conversations. Ignored for DIRECT conversations. Accepts mxc:// or https:// URLs. */
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  /** Optional display name for GROUP conversations. Ignored for DIRECT conversations (Synapse uses the other member name automatically). */
  displayName?: InputMaybe<Scalars['String']['input']>;
  /** IDs of members to add. For DIRECT: exactly 1 ID. For GROUP: 1+ IDs, up to 100. Creator is auto-included. */
  memberIDs: Array<Scalars['UUID']['input']>;
  /** The type of conversation to create: DIRECT for 1-on-1, GROUP for multi-party. */
  type: ConversationCreationType;
};

export type CreateInnovationFlowData = {
  __typename?: 'CreateInnovationFlowData';
  profile: CreateProfileData;
  states: Array<CreateInnovationFlowStateData>;
};

export type CreateInnovationFlowInput = {
  profile: CreateProfileInput;
  states: Array<CreateInnovationFlowStateInput>;
};

export type CreateInnovationFlowStateData = {
  __typename?: 'CreateInnovationFlowStateData';
  /** The explanation text to clarify the State. */
  description?: Maybe<Scalars['Markdown']['output']>;
  /** The display name for the State */
  displayName: Scalars['String']['output'];
  settings?: Maybe<CreateInnovationFlowStateSettingsData>;
  /** The sort order for the State; if not specified, it will be set to the next highest order. */
  sortOrder?: Maybe<Scalars['Float']['output']>;
};

export type CreateInnovationFlowStateInput = {
  /** The explanation text to clarify the State. */
  description?: InputMaybe<Scalars['Markdown']['input']>;
  /** The display name for the State */
  displayName: Scalars['String']['input'];
  settings?: InputMaybe<CreateInnovationFlowStateSettingsInput>;
  /** The sort order for the State; if not specified, it will be set to the next highest order. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
};

export type CreateInnovationFlowStateSettingsData = {
  __typename?: 'CreateInnovationFlowStateSettingsData';
  /** The flag to set. */
  allowNewCallouts: Scalars['Boolean']['output'];
  /** Optional. How Post descriptions in this State are displayed in the feed: expanded or collapsed. Defaults to EXPANDED when omitted. */
  descriptionDisplayMode?: Maybe<CalloutDescriptionDisplayMode>;
  /** Optional. Whether Posts in this State show publish details in the feed. Defaults to true when omitted. */
  showPublishDetails?: Maybe<Scalars['Boolean']['output']>;
  /** Optional. Ordered sidebar widgets; defaults to [INTENT, CREATE_POST, APPLICATION_BUTTON, SEARCH, INDEX] when omitted. */
  sidebar?: Maybe<Array<SidebarWidget>>;
  /** Optional. Whether the phase is shown in member-facing navigation. Defaults to true when omitted. */
  visible?: Maybe<Scalars['Boolean']['output']>;
};

export type CreateInnovationFlowStateSettingsInput = {
  /** The flag to set. */
  allowNewCallouts: Scalars['Boolean']['input'];
  /** Optional. How Post descriptions in this State are displayed in the feed: expanded or collapsed. Defaults to EXPANDED when omitted. */
  descriptionDisplayMode?: InputMaybe<CalloutDescriptionDisplayMode>;
  /** Optional. Whether Posts in this State show publish details in the feed. Defaults to true when omitted. */
  showPublishDetails?: InputMaybe<Scalars['Boolean']['input']>;
  /** Optional. Ordered sidebar widgets; defaults to [INTENT, CREATE_POST, APPLICATION_BUTTON, SEARCH, INDEX] when omitted. */
  sidebar?: InputMaybe<Array<SidebarWidget>>;
  /** Optional. Whether the phase is shown in member-facing navigation. Defaults to true when omitted. */
  visible?: InputMaybe<Scalars['Boolean']['input']>;
};

export type CreateInnovationHubOnAccountInput = {
  /** The Account where the InnovationHub is to be created. */
  accountID: Scalars['UUID']['input'];
  /** The Innovation Packs curated for this Innovation Hub. When omitted, the Innovation Hub is created with no Innovation Packs. */
  innovationPackListFilter?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  /** A list of Spaces to include in this Innovation Hub. Only valid when type 'list' is used. */
  spaceListFilter?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** Spaces with which visibility this Innovation Hub will display. Only valid when type 'visibility' is used. */
  spaceVisibilityFilter?: InputMaybe<SpaceVisibility>;
  /** The subdomain to associate the Innovation Hub with. */
  subdomain: Scalars['String']['input'];
  /** The type of Innovation Hub. */
  type: InnovationHubType;
  /** The Virtual Contributors curated for this Innovation Hub. When omitted, the Innovation Hub is created with no Virtual Contributors. */
  virtualContributorListFilter?: InputMaybe<Array<Scalars['UUID']['input']>>;
};

export type CreateInnovationPackOnAccountInput = {
  /** The Account where the InnovationPack is to be created. */
  accountID: Scalars['UUID']['input'];
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateKnowledgeBaseInput = {
  /** The CalloutsSet to use for this KnowledgeBase. */
  calloutsSetData?: InputMaybe<CreateCalloutsSetInput>;
  /** The Profile to use for this KnowledgeBase. */
  profile: CreateProfileInput;
};

export type CreateLicensePlanOnLicensingFrameworkInput = {
  /** Assign this plan to all new Organization accounts */
  assignToNewOrganizationAccounts: Scalars['Boolean']['input'];
  /** Assign this plan to all new User accounts */
  assignToNewUserAccounts: Scalars['Boolean']['input'];
  /** Is this plan enabled? */
  enabled: Scalars['Boolean']['input'];
  /** Is this plan free? */
  isFree: Scalars['Boolean']['input'];
  /** The credential to represent this plan */
  licenseCredential: LicensingCredentialBasedCredentialType;
  licensingFrameworkID: Scalars['UUID']['input'];
  /** The name of the License Plan */
  name: Scalars['String']['input'];
  /** The price per month of this plan. */
  pricePerMonth?: InputMaybe<Scalars['Float']['input']>;
  /** Does this plan require contact support */
  requiresContactSupport: Scalars['Boolean']['input'];
  /** Does this plan require a payment method? */
  requiresPaymentMethod: Scalars['Boolean']['input'];
  /** The sorting order for this Plan. */
  sortOrder: Scalars['Float']['input'];
  /** Is there a trial period enabled */
  trialEnabled: Scalars['Boolean']['input'];
  /** The type of this License Plan. */
  type: LicensingCredentialBasedPlanType;
};

export type CreateLicensePolicyCredentialRuleInput = {
  credentialType: LicensingCredentialBasedCredentialType;
  grantedEntitlements: Array<LicensingGrantedEntitlementInput>;
  name: Scalars['String']['input'];
};

export type CreateLinkData = {
  __typename?: 'CreateLinkData';
  profile: CreateProfileData;
  uri?: Maybe<Scalars['String']['output']>;
};

export type CreateLinkInput = {
  profile: CreateProfileInput;
  uri?: InputMaybe<Scalars['String']['input']>;
};

export type CreateLocationData = {
  __typename?: 'CreateLocationData';
  addressLine1?: Maybe<Scalars['String']['output']>;
  addressLine2?: Maybe<Scalars['String']['output']>;
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  postalCode?: Maybe<Scalars['String']['output']>;
  stateOrProvince?: Maybe<Scalars['String']['output']>;
};

export type CreateLocationInput = {
  addressLine1?: InputMaybe<Scalars['String']['input']>;
  addressLine2?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  postalCode?: InputMaybe<Scalars['String']['input']>;
  stateOrProvince?: InputMaybe<Scalars['String']['input']>;
};

export type CreateMemoData = {
  __typename?: 'CreateMemoData';
  markdown?: Maybe<Scalars['Markdown']['output']>;
  profile?: Maybe<CreateProfileData>;
};

export type CreateMemoInput = {
  markdown?: InputMaybe<Scalars['Markdown']['input']>;
  profile?: InputMaybe<CreateProfileInput>;
};

export type CreateNvpInput = {
  name: Scalars['String']['input'];
  sortOrder: Scalars['Float']['input'];
  value: Scalars['String']['input'];
};

export type CreateOrganizationInput = {
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  domain?: InputMaybe<Scalars['String']['input']>;
  legalEntityName?: InputMaybe<Scalars['String']['input']>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type CreatePollData = {
  __typename?: 'CreatePollData';
  /** Initial options for the poll. Minimum 2 options required. Options appear in the order provided. */
  options: Array<Scalars['String']['output']>;
  /** Poll configuration settings (all immutable after creation). Optional; uses defaults for any unspecified settings. */
  settings?: Maybe<PollSettingsData>;
  /** Poll title. Optional. Maximum length 512 characters. Becomes an empty string if not provided. */
  title?: Maybe<Scalars['String']['output']>;
};

export type CreatePollInput = {
  /** Initial options for the poll. Minimum 2 options required. Options appear in the order provided. */
  options: Array<Scalars['String']['input']>;
  /** Poll configuration settings (all immutable after creation). Optional; uses defaults for any unspecified settings. */
  settings?: InputMaybe<PollSettingsInput>;
  /** Poll title. Optional. Maximum length 512 characters. Becomes an empty string if not provided. */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type CreatePostData = {
  __typename?: 'CreatePostData';
  tags?: Maybe<Array<Scalars['String']['output']>>;
};

export type CreatePostInput = {
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type CreateProfileData = {
  __typename?: 'CreateProfileData';
  description?: Maybe<Scalars['Markdown']['output']>;
  /** The display name for the entity. */
  displayName: Scalars['String']['output'];
  location?: Maybe<CreateLocationData>;
  referencesData?: Maybe<Array<CreateReferenceData>>;
  /** A memorable short description for this entity. */
  tagline?: Maybe<Scalars['String']['output']>;
  tags?: Maybe<Array<Scalars['String']['output']>>;
  tagsets?: Maybe<Array<CreateTagsetData>>;
  /** The visuals URLs */
  visuals?: Maybe<Array<CreateVisualOnProfileData>>;
};

export type CreateProfileInput = {
  description?: InputMaybe<Scalars['Markdown']['input']>;
  /** The display name for the entity. */
  displayName: Scalars['String']['input'];
  location?: InputMaybe<CreateLocationInput>;
  referencesData?: InputMaybe<Array<CreateReferenceInput>>;
  /** A memorable short description for this entity. */
  tagline?: InputMaybe<Scalars['String']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  tagsets?: InputMaybe<Array<CreateTagsetInput>>;
  /** The visuals URLs */
  visuals?: InputMaybe<Array<CreateVisualOnProfileInput>>;
};

export type CreateReferenceData = {
  __typename?: 'CreateReferenceData';
  description?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  uri?: Maybe<Scalars['String']['output']>;
};

export type CreateReferenceInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  uri?: InputMaybe<Scalars['String']['input']>;
};

export type CreateReferenceOnProfileInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  profileID: Scalars['UUID']['input'];
  uri?: InputMaybe<Scalars['String']['input']>;
};

export type CreateSpaceAboutInput = {
  /** The CommunityGuidelines for the Space */
  guidelines?: InputMaybe<CreateCommunityGuidelinesInput>;
  profileData: CreateProfileInput;
  who?: InputMaybe<Scalars['Markdown']['input']>;
  why?: InputMaybe<Scalars['Markdown']['input']>;
};

export type CreateSpaceOnAccountInput = {
  about: CreateSpaceAboutInput;
  /** The Account where the Space is to be created. */
  accountID: Scalars['UUID']['input'];
  collaborationData: CreateCollaborationOnSpaceInput;
  /** The license plan the user wishes to use when creating the space. */
  licensePlanID?: InputMaybe<Scalars['UUID']['input']>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  settings?: InputMaybe<CreateSpaceSettingsInput>;
  /** The Template to use for instantiating the Collaboration. */
  spaceTemplateID?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateSpaceSettingsCollaborationInput = {
  /** Flag to control if events from Subspaces are visible on this Space calendar as well. */
  allowEventsFromSubspaces: Scalars['Boolean']['input'];
  /** Flag to control if guest users can contribute to this Space. */
  allowGuestContributions: Scalars['Boolean']['input'];
  /** Flag to control if members can create callouts. */
  allowMembersToCreateCallouts: Scalars['Boolean']['input'];
  /** Flag to control if members can create subspaces. */
  allowMembersToCreateSubspaces: Scalars['Boolean']['input'];
  /** Flag to control if members can create video calls in this Space. */
  allowMembersToVideoCall: Scalars['Boolean']['input'];
  /** Flag to control if ability to contribute is inherited from parent Space. */
  inheritMembershipRights: Scalars['Boolean']['input'];
};

export type CreateSpaceSettingsInput = {
  collaboration?: InputMaybe<CreateSpaceSettingsCollaborationInput>;
  /** The layout settings for this Space. */
  layout?: InputMaybe<CreateSpaceSettingsLayoutInput>;
  membership?: InputMaybe<CreateSpaceSettingsMembershipInput>;
  privacy?: InputMaybe<CreateSpaceSettingsPrivacyInput>;
  /** The sort mode for subspaces: Alphabetical or Custom. */
  sortMode?: InputMaybe<SpaceSortMode>;
};

export type CreateSpaceSettingsLayoutInput = {
  /** The default display mode for callout descriptions. */
  calloutDescriptionDisplayMode: CalloutDescriptionDisplayMode;
};

export type CreateSpaceSettingsMembershipInput = {
  /** Flag to control if Subspace admins can invite for this Space. */
  allowSubspaceAdminsToInviteMembers: Scalars['Boolean']['input'];
  /** The membership policy in usage for this Space */
  policy: CommunityMembershipPolicy;
  /** The organizations that are trusted to Join as members for this Space */
  trustedOrganizations: Array<Scalars['UUID']['input']>;
};

export type CreateSpaceSettingsPrivacyInput = {
  /** Flag to control if Platform Support has admin rights. */
  allowPlatformSupportAsAdmin?: InputMaybe<Scalars['Boolean']['input']>;
  mode?: InputMaybe<SpacePrivacyMode>;
  /** Controls who may read member-user information. Follows space visibility by default, or restricts it to members only. */
  userInformationVisibility?: InputMaybe<UserInformationVisibility>;
};

export type CreateStateOnInnovationFlowInput = {
  /** The explanation text to clarify the State. */
  description?: InputMaybe<Scalars['Markdown']['input']>;
  /** The display name for the State */
  displayName: Scalars['String']['input'];
  innovationFlowID: Scalars['UUID']['input'];
  settings?: InputMaybe<CreateInnovationFlowStateSettingsInput>;
  /** The sort order for the State; if not specified, it will be set to the next highest order. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
};

export type CreateSubspaceInput = {
  about: CreateSpaceAboutInput;
  collaborationData: CreateCollaborationOnSpaceInput;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  settings?: InputMaybe<CreateSpaceSettingsInput>;
  spaceID: Scalars['UUID']['input'];
  /** The Template to use for instantiating the Collaboration. */
  spaceTemplateID?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateTagsetData = {
  __typename?: 'CreateTagsetData';
  name: Scalars['String']['output'];
  tags?: Maybe<Array<Scalars['String']['output']>>;
  type?: Maybe<TagsetType>;
};

export type CreateTagsetInput = {
  name: Scalars['String']['input'];
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  type?: InputMaybe<TagsetType>;
};

export type CreateTagsetOnProfileInput = {
  name: Scalars['String']['input'];
  profileID?: InputMaybe<Scalars['UUID']['input']>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  type?: InputMaybe<TagsetType>;
};

export type CreateTaskColumnOnCalloutInput = {
  /** The Tasks board Callout to add a column to. */
  calloutID: Scalars['UUID']['input'];
  /** The name of the new column. Appended after the last column. */
  name: Scalars['String']['input'];
};

export type CreateTemplateContentSpaceInput = {
  about: CreateSpaceAboutInput;
  collaborationData: CreateCollaborationInput;
  level: SpaceLevel;
  /** Create the settings for the Space. */
  settings: CreateSpaceSettingsInput;
  subspaces?: InputMaybe<Array<CreateTemplateContentSpaceInput>>;
};

export type CreateTemplateFromContentSpaceOnTemplatesSetInput = {
  /** The ID of the ContentSpace to use as for the Template. */
  contentSpaceID: Scalars['UUID']['input'];
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  templatesSetID: Scalars['UUID']['input'];
};

export type CreateTemplateFromSpaceOnTemplatesSetInput = {
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
  /** Whether to reproduce the hierarchy or just the space. */
  recursive?: InputMaybe<Scalars['Boolean']['input']>;
  /** The ID of the Space to use as the content for the Template. */
  spaceID: Scalars['UUID']['input'];
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  templatesSetID: Scalars['UUID']['input'];
};

export type CreateTemplateOnTemplatesSetInput = {
  /** The Callout to associate with this template. */
  calloutData?: InputMaybe<CreateCalloutInput>;
  /** The cardinality and value set for a Classification Template. */
  classificationData?: InputMaybe<CreateClassificationTemplateContentInput>;
  /** The Community guidelines to associate with this template. */
  communityGuidelinesData?: InputMaybe<CreateCommunityGuidelinesInput>;
  /** The Template Content for a Space to associate with this template. */
  contentSpaceData?: InputMaybe<CreateTemplateContentSpaceInput>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** Post Template: The default description to be pre-filled. */
  postDefaultDescription?: InputMaybe<Scalars['Markdown']['input']>;
  profileData: CreateProfileInput;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  templatesSetID: Scalars['UUID']['input'];
  /** The type of the Template to be created. */
  type: TemplateType;
  /** The Whiteboard to associate with this template. */
  whiteboard?: InputMaybe<CreateWhiteboardInput>;
};

export type CreateUserGroupInput = {
  parentID: Scalars['UUID']['input'];
  profile: CreateProfileInput;
};

export type CreateUserInput = {
  email: Scalars['String']['input'];
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  profileData: CreateProfileInput;
};

export type CreateVirtualContributorOnAccountInput = {
  /** The Account where the VirtualContributor is to be created. */
  accountID: Scalars['UUID']['input'];
  /** The AI Persona to use for this Virtual Contributor. */
  aiPersona: CreateAiPersonaInput;
  /** Description of the body of knowledge for this VC. */
  bodyOfKnowledgeDescription?: InputMaybe<Scalars['String']['input']>;
  /** The ID of the body of knowledge (if any) to use. */
  bodyOfKnowledgeID?: InputMaybe<Scalars['String']['input']>;
  bodyOfKnowledgeType?: InputMaybe<VirtualContributorBodyOfKnowledgeType>;
  dataAccessMode?: InputMaybe<VirtualContributorDataAccessMode>;
  interactionModes?: InputMaybe<Array<VirtualContributorInteractionMode>>;
  /** The KnowledgeBase to use for this Collaboration. */
  knowledgeBaseData?: InputMaybe<CreateKnowledgeBaseInput>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  profileData: CreateProfileInput;
};

export type CreateVisualOnProfileData = {
  __typename?: 'CreateVisualOnProfileData';
  /** The type of visual. */
  name: VisualType;
  /** The URI of the image. Needs to be a url inside Alkemio already uploaded to a StorageBucket. It will be then copied to the Profile holding this Visual. */
  uri: Scalars['String']['output'];
};

export type CreateVisualOnProfileInput = {
  /** The type of visual. */
  name: VisualType;
  /** The URI of the image. Needs to be a url inside Alkemio already uploaded to a StorageBucket. It will be then copied to the Profile holding this Visual. */
  uri: Scalars['String']['input'];
};

export type CreateWhiteboardData = {
  __typename?: 'CreateWhiteboardData';
  /** Use a server-owned live Whiteboard draft as the trusted source for final materialization. Mutually exclusive with sourceWhiteboardID. */
  draftWhiteboardID?: Maybe<Scalars['UUID']['output']>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: Maybe<Scalars['NameID']['output']>;
  /** The preview settings for the whiteboard. */
  previewSettings?: Maybe<CreateWhiteboardPreviewSettingsData>;
  profile?: Maybe<CreateProfileData>;
  /** Seed the new Whiteboard from the stored content of an existing Whiteboard through a server-side authorized copy. Omission creates an empty Whiteboard. */
  sourceWhiteboardID?: Maybe<Scalars['UUID']['output']>;
};

export type CreateWhiteboardDraftOnCalloutsSetInput = {
  calloutsSetID: Scalars['UUID']['input'];
  sourceCalloutID?: InputMaybe<Scalars['UUID']['input']>;
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateWhiteboardDraftOnTemplatesSetInput = {
  sourceCalloutID?: InputMaybe<Scalars['UUID']['input']>;
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
  templatesSetID: Scalars['UUID']['input'];
};

export type CreateWhiteboardInput = {
  /** Use a server-owned live Whiteboard draft as the trusted source for final materialization. Mutually exclusive with sourceWhiteboardID. */
  draftWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
  /** A readable identifier, unique within the containing scope. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The preview settings for the whiteboard. */
  previewSettings?: InputMaybe<CreateWhiteboardPreviewSettingsInput>;
  profile?: InputMaybe<CreateProfileInput>;
  /** Seed the new Whiteboard from the stored content of an existing Whiteboard through a server-side authorized copy. Omission creates an empty Whiteboard. */
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
};

export type CreateWhiteboardPreviewSettingsData = {
  __typename?: 'CreateWhiteboardPreviewSettingsData';
  /** The coordinates for the preview. */
  coordinates?: Maybe<WhiteboardPreviewCoordinatesData>;
  /**
   * The preview mode.
   *       AUTO: Generate Whiteboard preview automatically when closing the dialog
   *       CUSTOM: Generate Whiteboard preview based on user-defined coordinates when closing the dialog
   *       FIXED: Use a fixed Whiteboard preview that does not change when closing the dialog
   *
   */
  mode?: Maybe<WhiteboardPreviewMode>;
};

export type CreateWhiteboardPreviewSettingsInput = {
  /** The coordinates for the preview. */
  coordinates?: InputMaybe<WhiteboardPreviewCoordinatesInput>;
  /**
   * The preview mode.
   *       AUTO: Generate Whiteboard preview automatically when closing the dialog
   *       CUSTOM: Generate Whiteboard preview based on user-defined coordinates when closing the dialog
   *       FIXED: Use a fixed Whiteboard preview that does not change when closing the dialog
   *
   */
  mode?: InputMaybe<WhiteboardPreviewMode>;
};

export type Credential = {
  __typename?: 'Credential';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The timestamp for the expiry of this credential. */
  expires?: Maybe<Scalars['Float']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The User issuing the credential */
  issuer?: Maybe<Scalars['UUID']['output']>;
  resourceID: Scalars['String']['output'];
  type: CredentialType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type CredentialDefinition = {
  __typename?: 'CredentialDefinition';
  /** The resourceID for this CredentialDefinition */
  resourceID: Scalars['String']['output'];
  /** The type for this CredentialDefinition */
  type: Scalars['String']['output'];
};

export enum CredentialType {
  AccountAdmin = 'ACCOUNT_ADMIN',
  AccountLicensePlus = 'ACCOUNT_LICENSE_PLUS',
  FeatureBetaTester = 'FEATURE_BETA_TESTER',
  FeatureOrganizationCreator = 'FEATURE_ORGANIZATION_CREATOR',
  FeatureVcCampaign = 'FEATURE_VC_CAMPAIGN',
  FeatureVirtualAssistant = 'FEATURE_VIRTUAL_ASSISTANT',
  GlobalAnonymous = 'GLOBAL_ANONYMOUS',
  GlobalGuest = 'GLOBAL_GUEST',
  GlobalRegistered = 'GLOBAL_REGISTERED',
  OrganizationAdmin = 'ORGANIZATION_ADMIN',
  OrganizationAssociate = 'ORGANIZATION_ASSOCIATE',
  OrganizationOwner = 'ORGANIZATION_OWNER',
  PlatformAuditReader = 'PLATFORM_AUDIT_READER',
  PlatformContentFullAccess = 'PLATFORM_CONTENT_FULL_ACCESS',
  PlatformLicenseManager = 'PLATFORM_LICENSE_MANAGER',
  PlatformOperationsAdmin = 'PLATFORM_OPERATIONS_ADMIN',
  PlatformResourceAdmin = 'PLATFORM_RESOURCE_ADMIN',
  PlatformRolesAdmin = 'PLATFORM_ROLES_ADMIN',
  PlatformSettingsAdmin = 'PLATFORM_SETTINGS_ADMIN',
  PlatformSpacesReader = 'PLATFORM_SPACES_READER',
  PlatformSupport = 'PLATFORM_SUPPORT',
  PlatformUsersAdmin = 'PLATFORM_USERS_ADMIN',
  SpaceAdmin = 'SPACE_ADMIN',
  SpaceFeatureMemoMultiUser = 'SPACE_FEATURE_MEMO_MULTI_USER',
  SpaceFeatureMemoSigning = 'SPACE_FEATURE_MEMO_SIGNING',
  SpaceFeatureOfficeDocuments = 'SPACE_FEATURE_OFFICE_DOCUMENTS',
  SpaceFeatureSaveAsTemplate = 'SPACE_FEATURE_SAVE_AS_TEMPLATE',
  SpaceFeatureVirtualContributors = 'SPACE_FEATURE_VIRTUAL_CONTRIBUTORS',
  SpaceFeatureWhiteboardMultiUser = 'SPACE_FEATURE_WHITEBOARD_MULTI_USER',
  SpaceLead = 'SPACE_LEAD',
  SpaceLicenseEnterprise = 'SPACE_LICENSE_ENTERPRISE',
  SpaceLicenseFree = 'SPACE_LICENSE_FREE',
  SpaceLicensePlus = 'SPACE_LICENSE_PLUS',
  SpaceLicensePremium = 'SPACE_LICENSE_PREMIUM',
  SpaceMember = 'SPACE_MEMBER',
  SpaceMemberInvitee = 'SPACE_MEMBER_INVITEE',
  SpaceSubspaceAdmin = 'SPACE_SUBSPACE_ADMIN',
  UserGroupMember = 'USER_GROUP_MEMBER',
  UserSelfManagement = 'USER_SELF_MANAGEMENT',
}

export type DeleteAiPersonaInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteApplicationInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteCalendarEventInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteCalloutFormResponseInput = {
  responseID: Scalars['UUID']['input'];
};

export type DeleteCalloutInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteClassificationEntryInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteCollaboraDocumentInput = {
  /** The ID of the CollaboraDocument to delete. */
  ID: Scalars['UUID']['input'];
};

export type DeleteContributionInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteConversationInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteDiscussionInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteDocumentInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteInnovationHubInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteInnovationPackInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteInvitationInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteLicensePlanInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteLicensePolicyCredentialRuleInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteLinkInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteMemoInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteOrganizationInput = {
  ID: Scalars['UUID']['input'];
};

export type DeletePlatformInvitationInput = {
  ID: Scalars['UUID']['input'];
};

export type DeletePostInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteReferenceInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteSpaceInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteStateOnInnovationFlowInput = {
  ID: Scalars['UUID']['input'];
  innovationFlowID: Scalars['UUID']['input'];
};

export type DeleteStorageBuckeetInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteTaskColumnOnCalloutInput = {
  /** The Tasks board Callout to remove a column from. */
  calloutID: Scalars['UUID']['input'];
  /** The column to remove. Matched case-insensitively. The first (default) column cannot be removed; removing any other column reflows its tasks onto the first column. */
  name: Scalars['String']['input'];
};

export type DeleteTemplateInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteUserGroupInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteUserInput = {
  ID: Scalars['UUID']['input'];
  deleteIdentity?: InputMaybe<Scalars['Boolean']['input']>;
};

export type DeleteVirtualContributorInput = {
  ID: Scalars['UUID']['input'];
};

export type DeleteVisualFromMediaGalleryInput = {
  /** The ID of the media gallery. */
  mediaGalleryID: Scalars['String']['input'];
  /** The ID of the visual to delete. */
  visualID: Scalars['String']['input'];
};

export type DeleteWhiteboardInput = {
  ID: Scalars['UUID']['input'];
};

export type DeletedCalloutFormResponse = {
  __typename?: 'DeletedCalloutFormResponse';
  /** The id of the deleted Form response. */
  id: Scalars['UUID']['output'];
};

export type DirectMessageDeliveryResult = {
  __typename?: 'DirectMessageDeliveryResult';
  /** Set when status = SENT — the (existing or newly created) 1:1 conversation the message was delivered to. */
  conversationID?: Maybe<Scalars['UUID']['output']>;
  /** The intended recipient. */
  receiverID: Scalars['UUID']['output'];
  /** The per-recipient delivery outcome. */
  status: DirectMessageDeliveryStatus;
};

/** Per-recipient outcome of sendDirectMessageToUsers. SENT: delivered (a conversation id is returned). BLOCKED_NO_CONSENT: the recipient disabled direct messages. FAILED: an unexpected per-recipient error (other recipients are still processed). */
export enum DirectMessageDeliveryStatus {
  BlockedNoConsent = 'BLOCKED_NO_CONSENT',
  Failed = 'FAILED',
  Sent = 'SENT',
}

export type Discussion = {
  __typename?: 'Discussion';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The category assigned to this Discussion. */
  category: ForumDiscussionCategory;
  /** The comments for this Discussion. */
  comments: Room;
  /** The id of the user that created this discussion */
  createdBy?: Maybe<Scalars['UUID']['output']>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** Privacy mode for the Discussion. Note: this is not yet implemented in the authorization policy. */
  privacy: ForumDiscussionPrivacy;
  /** The Profile for this Discussion. */
  profile: Profile;
  /** The timestamp for the creation of this Discussion. */
  timestamp?: Maybe<Scalars['Float']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type DiscussionDetails = {
  __typename?: 'DiscussionDetails';
  /** The discussion category. */
  category?: Maybe<Scalars['String']['output']>;
  /** The discussion content. */
  description?: Maybe<Scalars['String']['output']>;
  /** The discussion display name. */
  displayName: Scalars['String']['output'];
  /** The discussion ID. */
  id: Scalars['String']['output'];
  /** The discussion URL. */
  url: Scalars['String']['output'];
};

export type DiscussionsInput = {
  /** The number of Discussion entries to return; if omitted return all Discussions. */
  limit?: InputMaybe<Scalars['Float']['input']>;
  /** The sort order of the Discussions to return. */
  orderBy?: InputMaybe<DiscussionsOrderBy>;
};

export enum DiscussionsOrderBy {
  DiscussionsCreatedateAsc = 'DISCUSSIONS_CREATEDATE_ASC',
  DiscussionsCreatedateDesc = 'DISCUSSIONS_CREATEDATE_DESC',
}

export type Document = {
  __typename?: 'Document';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The user that created this Document */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The display name. */
  displayName: Scalars['String']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Mime type for this Document. */
  mimeType: MimeType;
  /** Size of the Document. */
  size: Scalars['Float']['output'];
  /** The tagset in use on this Document. */
  tagset: Tagset;
  /** Whether this Document is in its end location or not. */
  temporaryLocation: Scalars['Boolean']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The uploaded date of this Document */
  uploadedDate: Scalars['DateTime']['output'];
  /** The URL to be used to retrieve the Document */
  url: Scalars['String']['output'];
};

/** Who authorized an email change within the subject user’s organization. */
export type EmailChangeApprover = {
  __typename?: 'EmailChangeApprover';
  /** Name of the person who authorized the change. */
  name: Scalars['String']['output'];
  /** The organization within which the change was authorized. */
  organization?: Maybe<Scalars['String']['output']>;
  /** The approver's role or title within the organization. */
  role: Scalars['String']['output'];
};

export type EmailChangeApproverInput = {
  /** Name of the person who authorized the change. */
  name: Scalars['String']['input'];
  /** The organization within which the change was authorized, if applicable. */
  organization?: InputMaybe<Scalars['String']['input']>;
  /** The approver's role or title within the organization (e.g. 'Organization Administrator'). */
  role: Scalars['String']['input'];
};

export type ExploreSpacesInput = {
  /** Take into account only the activity in the past X days. */
  daysOld?: InputMaybe<Scalars['Float']['input']>;
  /** Amount of Spaces returned. */
  limit?: InputMaybe<Scalars['Float']['input']>;
};

export type ExternalConfig = {
  __typename?: 'ExternalConfig';
  /** The API key for the external LLM provider. */
  apiKey?: Maybe<Scalars['String']['output']>;
  /** The assistant ID backing the service in OpenAI`s assistant API */
  assistantId?: Maybe<Scalars['String']['output']>;
  /** The OpenAI model to use for the service */
  model: OpenAiModel;
};

export type ExternalConfigInput = {
  /** The API key for the external LLM provider. */
  apiKey?: InputMaybe<Scalars['String']['input']>;
  /** The assistant ID backing the service in OpenAI`s assistant API */
  assistantId?: InputMaybe<Scalars['String']['input']>;
  /** The OpenAI model to use for the service */
  model?: OpenAiModel;
};

export type FileStorageConfig = {
  __typename?: 'FileStorageConfig';
  /** Max file size, in bytes. */
  maxFileSize: Scalars['Float']['output'];
};

export type Form = {
  __typename?: 'Form';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** A description of the purpose of this Form. */
  description?: Maybe<Scalars['Markdown']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The set of Questions in this Form. */
  questions: Array<FormQuestion>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type FormQuestion = {
  __typename?: 'FormQuestion';
  /** The explation text to clarify the question. */
  explanation: Scalars['String']['output'];
  /** The maxiumum length of the answer, in characters, up to a limit of 512. */
  maxLength: Scalars['Float']['output'];
  /** The question to be answered */
  question: Scalars['String']['output'];
  /** Whether this Question requires an answer or not. */
  required: Scalars['Boolean']['output'];
  /** The sort order of this question in a wider set of questions. */
  sortOrder: Scalars['Float']['output'];
};

export type Forum = {
  __typename?: 'Forum';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** A particular Discussions active in this Forum. */
  discussion?: Maybe<Discussion>;
  discussionCategories: Array<ForumDiscussionCategory>;
  /** The Discussions active in this Forum. */
  discussions?: Maybe<Array<Discussion>>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Capped list of Contributors (Users, Virtual Contributors, …) that may be @mentioned in the platform Forum. The Forum is platform-wide, so all platform Contributors of the requested types are returned. Use `filter` for typeahead search and `types` to restrict which Contributor kinds are returned. */
  mentionableContributors: Array<ActorFull>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type ForumDiscussionArgs = {
  ID: Scalars['UUID']['input'];
};

export type ForumDiscussionsArgs = {
  queryData?: InputMaybe<DiscussionsInput>;
};

export type ForumMentionableContributorsArgs = {
  filter?: InputMaybe<ContributorFilterInput>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  types?: InputMaybe<Array<ActorType>>;
};

export type ForumCreateDiscussionInput = {
  /** The category for the Discussion */
  category: ForumDiscussionCategory;
  /** The identifier for the Forum entity the Discussion is being created on. */
  forumID: Scalars['UUID']['input'];
  profile: CreateProfileInput;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export enum ForumDiscussionCategory {
  ChallengeCentric = 'CHALLENGE_CENTRIC',
  CommunityBuilding = 'COMMUNITY_BUILDING',
  Help = 'HELP',
  Newsletter = 'NEWSLETTER',
  Other = 'OTHER',
  PlatformFunctionalities = 'PLATFORM_FUNCTIONALITIES',
  Releases = 'RELEASES',
  TipsAndTricks = 'TIPS_AND_TRICKS',
}

export enum ForumDiscussionPrivacy {
  Authenticated = 'AUTHENTICATED',
  Author = 'AUTHOR',
  Public = 'PUBLIC',
}

export type ForumRemoveDiscussionCategoryInput = {
  /** The category to remove from the platform Forum active category list. */
  category: ForumDiscussionCategory;
};

export type Geo = {
  __typename?: 'Geo';
  /** Is the geo functionality enabled. */
  enabled: Scalars['Boolean']['output'];
  /** Endpoint where geo information is consumed from. */
  endpoint: Scalars['String']['output'];
};

export type GeoLocation = {
  __typename?: 'GeoLocation';
  /** The Latitude for this Location, derived from (City, Country) if those are set. */
  latitude?: Maybe<Scalars['Float']['output']>;
  /** The Longitude for this Location, derived from (City, Country) if those are set. */
  longitude?: Maybe<Scalars['Float']['output']>;
};

export type GrantAssistantActorCapabilitiesInput = {
  /** Per-capability enable/disable toggles governing what the assistant may do system-invoked (default read-only). */
  enabledCapabilities: Array<AssistantCapabilityToggleInput>;
  /** The VirtualAssistant actor whose admin grant is being set. */
  virtualAssistantID: Scalars['UUID']['input'];
};

export type Groupable = {
  /** The groups contained by this entity. */
  groups?: Maybe<Array<UserGroup>>;
};

export type ISearchCategoryResult = {
  __typename?: 'ISearchCategoryResult';
  /** Provide this with your next search query to fetch the next set of results. */
  cursor?: Maybe<Scalars['SearchCursor']['output']>;
  /** The ranked search results for this category, sorted by relevance */
  results: Array<SearchResult>;
  /** The total number of results the requester may see in this category. Only computed for spaceResults when the SPACES filter sets `countTotal` and the search is not scoped to a Space; -1 otherwise, or when the count failed. Only the 1000 best ranked Space / Subspace matches are counted (and reachable by the cursor), so the total never exceeds 1000. */
  total: Scalars['Float']['output'];
};

export type ISearchResults = {
  __typename?: 'ISearchResults';
  /** The search results for actors (Users, Organizations). */
  actorResults: ISearchCategoryResult;
  /** The search results for Callouts. */
  calloutResults: ISearchCategoryResult;
  /** The search results for contributions (Posts, Whiteboards, Memos). */
  contributionResults: ISearchCategoryResult;
  /** The search results callout framings (Whiteboards, Memos as additional content). */
  framingResults: ISearchCategoryResult;
  /** The search results for Spaces / Subspaces. */
  spaceResults: ISearchCategoryResult;
};

/** Filter for identity verification status */
export enum IdentityVerificationStatusFilter {
  All = 'ALL',
  Unverified = 'UNVERIFIED',
  Verified = 'VERIFIED',
}

export type ImportCollaboraDocumentInput = {
  /** The ID of the Callout to attach the imported document to as a new contribution. */
  calloutID: Scalars['UUID']['input'];
  /** Optional title override. If absent, derived from the uploaded filename (extension stripped). */
  displayName?: InputMaybe<Scalars['String']['input']>;
  /** Optional sortOrder for the new contribution. Defaults to one less than the current minimum (new contribution appears first). */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
};

export type InAppNotification = {
  __typename?: 'InAppNotification';
  /** The category of the notification event. */
  category: NotificationEventCategory;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The payload of the notification. */
  payload: InAppNotificationPayload;
  /** The receiver of the notification. */
  receiver: Actor;
  /** The state of the notification event. */
  state: NotificationEventInAppState;
  /** The triggered date of the notification event. */
  triggeredAt: Scalars['DateTime']['output'];
  /** The Actor who triggered the notification. */
  triggeredBy?: Maybe<Actor>;
  /** The type of the notification event. */
  type: NotificationEvent;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

/** An in-app notification payload. To not be queried directly */
export type InAppNotificationPayload = {
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadOrganizationAssociateActor = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadOrganizationAssociateActor';
  /** The user who applied, responded to an invitation, or joined. */
  actor?: Maybe<Actor>;
  /** The underlying application — set for the three application events. */
  application?: Maybe<Application>;
  /** Offered extra roles that could not be granted (set only on the accepted-invitation event). */
  extraRolesWithheld?: Maybe<Array<RoleName>>;
  /** The underlying invitation — set for the two response events. */
  invitation?: Maybe<Invitation>;
  /** The organization the actor is associated with. */
  organization?: Maybe<Organization>;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadOrganizationAssociateInvitation = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadOrganizationAssociateInvitation';
  /** The underlying invitation — offered role(s) and message. Null once the invitation record no longer resolves (e.g. the organization was deleted). */
  invitation?: Maybe<Invitation>;
  /** The organization the invitation is for. */
  organization?: Maybe<Organization>;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadOrganizationMessageDirect = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadOrganizationMessageDirect';
  /** The message content. */
  message: Scalars['String']['output'];
  /** The organization. */
  organization?: Maybe<Organization>;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadOrganizationMessageRoom = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadOrganizationMessageRoom';
  /** The comment that mentioned the organization. */
  comment?: Maybe<Scalars['String']['output']>;
  /** The organization. */
  organization: Organization;
  /** The Room ID with of the comment. */
  roomID?: Maybe<Scalars['String']['output']>;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadPlatformForumDiscussion = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadPlatformForumDiscussion';
  /** The comment message. */
  comment?: Maybe<Scalars['String']['output']>;
  /** The discussion details. */
  discussion: DiscussionDetails;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadPlatformGlobalRoleChange = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadPlatformGlobalRoleChange';
  /** Whether the role was added or removed; absent on records written before this field existed. */
  changeType?: Maybe<RoleChangeType>;
  /** The new role. */
  role: Scalars['String']['output'];
  /** The payload type. */
  type: NotificationEventPayload;
  /** The User whose role was changed. */
  user?: Maybe<User>;
};

export type InAppNotificationPayloadPlatformUser = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadPlatformUser';
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadPlatformUserMessageRoom = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadPlatformUserMessageRoom';
  /** The details of the message. */
  messageDetails?: Maybe<MessageDetails>;
  /** The payload type. */
  type: NotificationEventPayload;
  /** The User receiver of the message. */
  user: User;
};

export type InAppNotificationPayloadPlatformUserProfileRemoved = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadPlatformUserProfileRemoved';
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpace = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpace';
  /** The space details. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCollaborationCallout = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCollaborationCallout';
  /** The Callout that was published. */
  callout: Callout;
  /** Where the callout is located. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCollaborationCalloutComment = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCollaborationCalloutComment';
  /** The Callout that was published. */
  callout: Callout;
  /** The details of the message. */
  messageDetails?: Maybe<MessageDetails>;
  /** The Space where the comment was made. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCollaborationCalloutPostComment = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCollaborationCalloutPostComment';
  /** The Callout that was published. */
  callout: Callout;
  /** The details of the message. */
  messageDetails?: Maybe<MessageDetails>;
  /** The Space where the comment was made. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCollaborationCalloutReaction = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCollaborationCalloutReaction';
  /** The Callout that was reacted to. */
  callout: Callout;
  /** The emoji slug from the platform allow-list. Clients own slug-to-glyph rendering. */
  emoji: Scalars['String']['output'];
  /** The Space where the reaction was made. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCollaborationPoll = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCollaborationPoll';
  /** The Callout that contains the poll. */
  callout: Callout;
  /** The Poll this notification relates to. */
  poll: Poll;
  /** The ID of the Poll this notification relates to. */
  pollID: Scalars['UUID']['output'];
  /** Where the callout is located. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunicationMessageDirect = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunicationMessageDirect';
  /** The message content. */
  message: Scalars['String']['output'];
  /** The Space where the message was sent. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunicationUpdate = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunicationUpdate';
  /** The Space where the update was sent. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
  /** The update content. */
  update: Scalars['String']['output'];
};

export type InAppNotificationPayloadSpaceCommunityActor = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunityActor';
  /** The Actor that joined. */
  actor: Actor;
  /** The Space that was joined. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunityApplication = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunityApplication';
  /** The Application that the notification is related to. */
  application: Application;
  /** The Space that the application was made to. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunityCalendarEvent = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunityCalendarEvent';
  /** The CalendarEvent that was created. */
  calendarEvent: CalendarEvent;
  /** The Space where the calendar event was created. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunityCalendarEventComment = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunityCalendarEventComment';
  /** The calendar event that was commented on. */
  calendarEvent: CalendarEvent;
  /** Preview text of the comment */
  commentText: Scalars['String']['output'];
  /** The space details. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunityInvitation = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunityInvitation';
  /** The underlying invitation — role(s) offered, whether the parent Space is also joined, and the Spaces that will be joined on acceptance. */
  invitation?: Maybe<Invitation>;
  /** The organization the invitation is for, when the invitee is an organization. */
  organization?: Maybe<Organization>;
  /** The Space that the invitation is for. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadSpaceCommunityInvitationPlatform = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadSpaceCommunityInvitationPlatform';
  /** The Space that the invitation is for. */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InAppNotificationPayloadUserMessageDirect = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadUserMessageDirect';
  /** The message content. */
  message: Scalars['String']['output'];
  /** The payload type. */
  type: NotificationEventPayload;
  /** The User that was sent the message. */
  user?: Maybe<User>;
};

export type InAppNotificationPayloadVirtualContributor = InAppNotificationPayload & {
  __typename?: 'InAppNotificationPayloadVirtualContributor';
  actor: VirtualContributor;
  /** The Space related to the notification */
  space: Space;
  /** The payload type. */
  type: NotificationEventPayload;
};

export type InnovationFlow = {
  __typename?: 'InnovationFlow';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The currently selected State in this Flow. */
  currentState?: Maybe<InnovationFlowState>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Profile for this InnovationFlow. */
  profile: Profile;
  /** The settings for this InnovationFlow. */
  settings: InnovationFlowSettings;
  /** The States for this InnovationFlow. */
  states: Array<InnovationFlowState>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type InnovationFlowSettings = {
  __typename?: 'InnovationFlowSettings';
  /** The maximum number of allowed states. */
  maximumNumberOfStates: Scalars['Float']['output'];
  /** The minimum number of allowed states */
  minimumNumberOfStates: Scalars['Float']['output'];
};

export type InnovationFlowState = {
  __typename?: 'InnovationFlowState';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Default callout template applied to this flow state (nullable, optional). */
  defaultCalloutTemplate?: Maybe<Template>;
  /** The explanation text to clarify the state. */
  description?: Maybe<Scalars['Markdown']['output']>;
  /** The display name for the State */
  displayName: Scalars['String']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Settings associated with this InnovationFlowState. */
  settings: InnovationFlowStateSettings;
  /** The sorting order for this State. */
  sortOrder: Scalars['Float']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type InnovationFlowStateSettings = {
  __typename?: 'InnovationFlowStateSettings';
  /** Whether new callouts can be added to this State. */
  allowNewCallouts: Scalars['Boolean']['output'];
  /** How Post descriptions in this State are displayed in the feed: expanded or collapsed. Default expanded. */
  descriptionDisplayMode: CalloutDescriptionDisplayMode;
  /** Whether Posts in this State show publish details (publisher, publish date, avatar) in the feed. Presentation only — does not restrict access to publisher data. Default true. */
  showPublishDetails: Scalars['Boolean']['output'];
  /** Ordered widgets shown in the Space sidepanel for this State. May be empty. */
  sidebar: Array<SidebarWidget>;
  /** Whether this State/phase is shown in the member-facing navigation. Default true. UI-affordance only: it does NOT gate access to the phase content. */
  visible: Scalars['Boolean']['output'];
};

export type InnovationHub = {
  __typename?: 'InnovationHub';
  /** The Innovation Hub account. */
  account: Account;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Innovation Packs curated for this Innovation Hub, in stored (curated) order, filtered to those the requesting agent may read. */
  innovationPackListFilter?: Maybe<Array<InnovationPack>>;
  /** Flag to control if this InnovationHub is listed in the platform store. */
  listedInStore: Scalars['Boolean']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The Innovation Hub profile. */
  profile: Profile;
  /** The InnovationHub provider. */
  provider: Actor;
  /** Visibility of the InnovationHub in searches. */
  searchVisibility: SearchVisibility;
  spaceListFilter?: Maybe<Array<Space>>;
  /** If defined, what type of visibility to filter the Spaces on. You can have only one type of filter active at any given time. */
  spaceVisibilityFilter?: Maybe<SpaceVisibility>;
  /** The subdomain associated with this Innovation Hub. */
  subdomain: Scalars['String']['output'];
  /** Type of Innovation Hub */
  type: InnovationHubType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The Virtual Contributors curated for this Innovation Hub, in stored (curated) order, filtered to those the requesting agent may read. */
  virtualContributorListFilter?: Maybe<Array<VirtualContributor>>;
};

export enum InnovationHubType {
  List = 'LIST',
  Visibility = 'VISIBILITY',
}

export type InnovationPack = {
  __typename?: 'InnovationPack';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Flag to control if this InnovationPack is listed in the platform store. */
  listedInStore: Scalars['Boolean']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The Profile for this InnovationPack. */
  profile: Profile;
  /** Whether this InnovationPack is platform-promoted (listed first). Null unless the caller may manage promotion (Platform Content Full Access or Platform License Manager). */
  promote?: Maybe<Scalars['Boolean']['output']>;
  /** The InnovationPack provider. */
  provider: Actor;
  /** Visibility of the InnovationPack in searches. */
  searchVisibility: SearchVisibility;
  /** The templatesSet in use by this InnovationPack */
  templatesSet?: Maybe<TemplatesSet>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type InnovationPacksInput = {
  /** The number of Discussion entries to return; if omitted return all InnovationPacks. */
  limit?: InputMaybe<Scalars['Float']['input']>;
  /** The sort order of the InnovationPacks to return. Defaults to number of templates Descending. */
  orderBy?: InputMaybe<InnovationPacksOrderBy>;
};

export enum InnovationPacksOrderBy {
  NumberOfTemplatesAsc = 'NUMBER_OF_TEMPLATES_ASC',
  NumberOfTemplatesDesc = 'NUMBER_OF_TEMPLATES_DESC',
  Random = 'RANDOM',
}

export type InputCreatorQueryResults = {
  __typename?: 'InputCreatorQueryResults';
  /** Create an input based on the provided Callout */
  callout?: Maybe<CreateCalloutData>;
  /** Create an input based on the provided Collaboration */
  collaboration?: Maybe<CreateCollaborationData>;
  /** Create an input based on the provided Community Guidelines */
  communityGuidelines?: Maybe<CreateCommunityGuidelinesData>;
  /** Create an input based on the provided InnovationFlow */
  innovationFlow?: Maybe<CreateInnovationFlowData>;
  /** Create an input based on the provided Whiteboard */
  whiteboard?: Maybe<CreateWhiteboardData>;
};

export type InputCreatorQueryResultsCalloutArgs = {
  ID: Scalars['UUID']['input'];
};

export type InputCreatorQueryResultsCollaborationArgs = {
  ID: Scalars['UUID']['input'];
};

export type InputCreatorQueryResultsCommunityGuidelinesArgs = {
  ID: Scalars['UUID']['input'];
};

export type InputCreatorQueryResultsInnovationFlowArgs = {
  ID: Scalars['UUID']['input'];
};

export type InputCreatorQueryResultsWhiteboardArgs = {
  ID: Scalars['UUID']['input'];
};

export type Invitation = {
  __typename?: 'Invitation';
  /** The Actor who is invited. */
  actor: Actor;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The User who triggered the invitation. */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Additional roles to assign to the Actor, in addition to the entry Role. */
  extraRoles: Array<RoleName>;
  /** Offered extra roles that could not be granted when this invitation was accepted (organizations only, cap consumed in the meantime). Transient: set only on the object returned by the accept mutation, never persisted, and null everywhere else. */
  extraRolesWithheld?: Maybe<Array<RoleName>>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Whether to also add the invited actor to the parent community. */
  invitedToParent: Scalars['Boolean']['output'];
  /** Is this lifecycle in a final state (done). */
  isFinalized: Scalars['Boolean']['output'];
  lifecycle: Lifecycle;
  /** The next events of this Lifecycle. */
  nextEvents: Array<Scalars['String']['output']>;
  /** The Spaces that will be joined if this invitation is accepted, root Space first; null when the caller may not answer this invitation on the invited Actor's behalf. */
  spacesToJoinOnAccept?: Maybe<Array<SpaceJoinPreview>>;
  /** The current state of this Lifecycle. */
  state: Scalars['String']['output'];
  /** Optional language the inviter expects the invitee to prefer; recorded per invitation. */
  suggestedLanguage?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  welcomeMessage?: Maybe<Scalars['String']['output']>;
};

export type InvitationEventInput = {
  eventName: Scalars['String']['input'];
  invitationID: Scalars['UUID']['input'];
};

export type InviteForEntryRoleOnRoleSetInput = {
  /** Additional roles to assign in addition to the entry Role. */
  extraRoles: Array<RoleName>;
  /** The identifiers for the actors being invited. */
  invitedActorIDs: Array<Scalars['UUID']['input']>;
  invitedUserEmails: Array<Scalars['String']['input']>;
  roleSetID: Scalars['UUID']['input'];
  /** Optional language the inviter expects the invitees to prefer (single value for the whole batch). Must be in the eligible set at compose time. Recorded per-invitation so per-invitee granularity later is a UI change, not a migration. */
  suggestedLanguage?: InputMaybe<Scalars['String']['input']>;
  /** The welcome message to send */
  welcomeMessage?: InputMaybe<Scalars['String']['input']>;
};

export type JoinAsEntryRoleOnRoleSetInput = {
  roleSetID: Scalars['UUID']['input'];
};

export type KnowledgeBase = {
  __typename?: 'KnowledgeBase';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The calloutsSet with Callouts in use by this KnowledgeBase */
  calloutsSet: CalloutsSet;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Profile for describing this KnowledgeBase. */
  profile: Profile;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type KratosIdentity = {
  __typename?: 'KratosIdentity';
  /** The creation date of the identity. */
  createdAt: Scalars['DateTime']['output'];
  /** The email address of the identity. */
  email: Scalars['String']['output'];
  /** The first name of the user. */
  firstName?: Maybe<Scalars['String']['output']>;
  /** The unique identifier of the identity. */
  id: Scalars['String']['output'];
  /** Indicates whether the email address is verified. */
  isVerified: Scalars['Boolean']['output'];
  /** The last name of the user. */
  lastName?: Maybe<Scalars['String']['output']>;
  /** The current verification status of the email address. */
  verificationStatus: Scalars['String']['output'];
};

export type LanguageConfig = {
  __typename?: 'LanguageConfig';
  /** The platform-wide default interface language. */
  default: Scalars['String']['output'];
  /** Languages the platform proactively detects, offers, and allows as invitation suggestions — subset of the supported set; empty = all proactive offers disabled. */
  eligible: Array<Scalars['String']['output']>;
};

export type LatestReleaseDiscussion = {
  __typename?: 'LatestReleaseDiscussion';
  /** Id of the latest release discussion. */
  id: Scalars['String']['output'];
  /** NameID of the latest release discussion. */
  nameID: Scalars['String']['output'];
};

export type LeaveConversationInput = {
  /** The ID of the conversation to leave. */
  conversationID: Scalars['UUID']['input'];
};

export type Library = {
  __typename?: 'Library';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The InnovationHub listed on this platform */
  innovationHubs: Array<InnovationHub>;
  /** The Innovation Packs in the platform Innovation Library. */
  innovationPacks: Array<InnovationPack>;
  /** Paginated Innovation Packs in the platform Innovation Library (newest first). */
  innovationPacksPaginated: PaginatedInnovationPacks;
  /** The Templates in the Innovation Library, together with information about the InnovationPack. */
  templates: Array<TemplateResult>;
  /** Paginated Templates in the Innovation Library, each with the InnovationPack that contributes it (newest first). */
  templatesPaginated: PaginatedLibraryTemplateResults;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The VirtualContributors listed on this platform */
  virtualContributors: Array<VirtualContributor>;
};

export type LibraryInnovationPacksArgs = {
  queryData?: InputMaybe<InnovationPacksInput>;
};

export type LibraryInnovationPacksPaginatedArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<LibraryInnovationPacksFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type LibraryTemplatesArgs = {
  filter?: InputMaybe<LibraryTemplatesFilterInput>;
};

export type LibraryTemplatesPaginatedArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<LibraryTemplatesFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type LibraryInnovationPacksFilterInput = {
  /** Return Innovation Packs whose title, description or tags contain this term (case-insensitive). */
  searchTerm?: InputMaybe<Scalars['String']['input']>;
};

export type LibraryTemplatesFilterInput = {
  /** Return Templates whose title, description or tags contain this term (case-insensitive). */
  searchTerm?: InputMaybe<Scalars['String']['input']>;
  /** Return Templates within the Library matching the specified Template Types. */
  types?: InputMaybe<Array<TemplateType>>;
};

export type License = {
  __typename?: 'License';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The set of License Entitlement Types on that entity. */
  availableEntitlements?: Maybe<Array<LicenseEntitlementType>>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The set of Entitlements associated with the License applicable to this entity. */
  entitlements: Array<LicenseEntitlement>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The type of entity that this License is being used with. */
  type?: Maybe<LicenseType>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type LicenseEntitlement = {
  __typename?: 'LicenseEntitlement';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Data type of the entitlement, e.g. Limit, Feature flag etc. */
  dataType: LicenseEntitlementDataType;
  /** If the Entitlement is enabled */
  enabled: Scalars['Boolean']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Whether the specified entitlement is available. */
  isAvailable: Scalars['Boolean']['output'];
  /** Limit of the entitlement */
  limit: Scalars['Float']['output'];
  /** Type of the entitlement, e.g. Space, Whiteboard contributors etc. */
  type: LicenseEntitlementType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The amount of the spcified entitlement used. */
  usage: Scalars['Float']['output'];
};

export enum LicenseEntitlementDataType {
  Flag = 'FLAG',
  Limit = 'LIMIT',
}

export type LicensePlan = {
  __typename?: 'LicensePlan';
  /** Assign this plan to all new Organization accounts */
  assignToNewOrganizationAccounts: Scalars['Boolean']['output'];
  /** Assign this plan to all new User accounts */
  assignToNewUserAccounts: Scalars['Boolean']['output'];
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Is this plan enabled? */
  enabled: Scalars['Boolean']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Is this plan free? */
  isFree: Scalars['Boolean']['output'];
  /** The credential to represent this plan */
  licenseCredential: LicensingCredentialBasedCredentialType;
  /** The name of the License Plan */
  name: Scalars['String']['output'];
  /** The price per month of this plan. */
  pricePerMonth?: Maybe<Scalars['Float']['output']>;
  /** Does this plan require contact support */
  requiresContactSupport: Scalars['Boolean']['output'];
  /** Does this plan require a payment method? */
  requiresPaymentMethod: Scalars['Boolean']['output'];
  /** The sorting order for this Plan. */
  sortOrder: Scalars['Float']['output'];
  /** Is there a trial period enabled */
  trialEnabled: Scalars['Boolean']['output'];
  /** The type of this License Plan. */
  type: LicensingCredentialBasedPlanType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type LicensePolicy = {
  __typename?: 'LicensePolicy';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The set of credential rules that are contained by this License Policy. */
  credentialRules: Array<LicensingCredentialBasedPolicyCredentialRule>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum LicenseType {
  Account = 'ACCOUNT',
  Collaboration = 'COLLABORATION',
  Roleset = 'ROLESET',
  Space = 'SPACE',
  TemplateContentSpace = 'TEMPLATE_CONTENT_SPACE',
  Whiteboard = 'WHITEBOARD',
}

export type Licensing = {
  __typename?: 'Licensing';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The License Plans in use on the platform. */
  plans: Array<LicensePlan>;
  /** The LicensePolicy in use by the Licensing setup. */
  policy: LicensePolicy;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum LicensingCredentialBasedCredentialType {
  AccountLicensePlus = 'ACCOUNT_LICENSE_PLUS',
  SpaceFeatureMemoMultiUser = 'SPACE_FEATURE_MEMO_MULTI_USER',
  SpaceFeatureMemoSigning = 'SPACE_FEATURE_MEMO_SIGNING',
  SpaceFeatureOfficeDocuments = 'SPACE_FEATURE_OFFICE_DOCUMENTS',
  SpaceFeatureSaveAsTemplate = 'SPACE_FEATURE_SAVE_AS_TEMPLATE',
  SpaceFeatureVirtualContributors = 'SPACE_FEATURE_VIRTUAL_CONTRIBUTORS',
  SpaceFeatureWhiteboardMultiUser = 'SPACE_FEATURE_WHITEBOARD_MULTI_USER',
  SpaceLicenseEnterprise = 'SPACE_LICENSE_ENTERPRISE',
  SpaceLicenseFree = 'SPACE_LICENSE_FREE',
  SpaceLicensePlus = 'SPACE_LICENSE_PLUS',
  SpaceLicensePremium = 'SPACE_LICENSE_PREMIUM',
}

export enum LicensingCredentialBasedPlanType {
  AccountFeatureFlag = 'ACCOUNT_FEATURE_FLAG',
  AccountPlan = 'ACCOUNT_PLAN',
  SpaceFeatureFlag = 'SPACE_FEATURE_FLAG',
  SpacePlan = 'SPACE_PLAN',
}

export type LicensingCredentialBasedPolicyCredentialRule = {
  __typename?: 'LicensingCredentialBasedPolicyCredentialRule';
  credentialType: LicensingCredentialBasedCredentialType;
  grantedEntitlements: Array<LicensingGrantedEntitlement>;
  id: Scalars['String']['output'];
  name?: Maybe<Scalars['String']['output']>;
};

export type LicensingGrantedEntitlement = {
  __typename?: 'LicensingGrantedEntitlement';
  limit: Scalars['Float']['output'];
  /** The entitlement that is granted. */
  type: LicenseEntitlementType;
};

export type LicensingGrantedEntitlementInput = {
  limit: Scalars['Float']['input'];
  /** The entitlement that is granted. */
  type: LicenseEntitlementType;
};

export type Lifecycle = {
  __typename?: 'Lifecycle';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type Link = {
  __typename?: 'Link';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Profile for framing the associated Link Contribution. */
  profile: Profile;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** URI of the Link */
  uri: Scalars['String']['output'];
};

export type Location = {
  __typename?: 'Location';
  addressLine1?: Maybe<Scalars['String']['output']>;
  addressLine2?: Maybe<Scalars['String']['output']>;
  /** City of the location. */
  city?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The GeoLocation for this Location, derived from (City, Country) if those are set. */
  geoLocation: GeoLocation;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  postalCode?: Maybe<Scalars['String']['output']>;
  stateOrProvince?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type LookupByNameQueryResults = {
  __typename?: 'LookupByNameQueryResults';
  /** Lookup the ID of the specified InnovationHub using a NameID */
  innovationHub?: Maybe<Scalars['String']['output']>;
  /** Lookup the ID of the specified InnovationPack using a NameID */
  innovationPack?: Maybe<Scalars['String']['output']>;
  /** Lookup the ID of the specified Organization using a NameID */
  organization?: Maybe<Scalars['String']['output']>;
  /** Lookup a Space using a NameID */
  space?: Maybe<Space>;
  /** Lookup the ID of the specified Template using a templatesSetId and the template NameID */
  template?: Maybe<Scalars['String']['output']>;
  /** Lookup the ID of the specified User using a NameID */
  user?: Maybe<Scalars['String']['output']>;
  /** Lookup the ID of the specified Virtual Contributor using a NameID */
  virtualContributor?: Maybe<Scalars['String']['output']>;
};

export type LookupByNameQueryResultsInnovationHubArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type LookupByNameQueryResultsInnovationPackArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type LookupByNameQueryResultsOrganizationArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type LookupByNameQueryResultsSpaceArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type LookupByNameQueryResultsTemplateArgs = {
  NAMEID: Scalars['NameID']['input'];
  templatesSetID: Scalars['UUID']['input'];
};

export type LookupByNameQueryResultsUserArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type LookupByNameQueryResultsVirtualContributorArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type LookupMyPrivilegesQueryResults = {
  __typename?: 'LookupMyPrivilegesQueryResults';
  /** Lookup myPrivileges on the specified Account */
  account?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Application */
  application?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Calendar */
  calendar?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified CalendarEvent */
  calendarEvent?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Callout */
  callout?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Collaboration */
  collaboration?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Community */
  community?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Community guidelines */
  communityGuidelines?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Document */
  document?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified InnovationFlow */
  innovationFlow?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified InnovationHub */
  innovationHub?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified InnovationPack */
  innovationPack?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Invitation */
  invitation?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified License */
  license?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Post */
  post?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Profile */
  profile?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified RoleSet */
  roleSet?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Room */
  room?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Space */
  space?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified SpaceAbout */
  spaceAbout?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified StorageAggregator */
  storageAggregator?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified StorageBucket */
  storageBucket?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Template */
  template?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified TemplatesManager */
  templatesManager?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified TemplatesSet */
  templatesSet?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified User */
  user?: Maybe<Array<AuthorizationPrivilege>>;
  /** A particular VirtualContributor */
  virtualContributor?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup myPrivileges on the specified Whiteboard */
  whiteboard?: Maybe<Array<AuthorizationPrivilege>>;
};

export type LookupMyPrivilegesQueryResultsAccountArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsApplicationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsCalendarArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsCalendarEventArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsCalloutArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsCollaborationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsCommunityArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsCommunityGuidelinesArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsDocumentArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsInnovationFlowArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsInnovationHubArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsInnovationPackArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsInvitationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsLicenseArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsPostArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsProfileArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsRoleSetArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsRoomArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsSpaceArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsSpaceAboutArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsStorageAggregatorArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsStorageBucketArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsTemplateArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsTemplatesManagerArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsTemplatesSetArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsUserArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsVirtualContributorArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupMyPrivilegesQueryResultsWhiteboardArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResults = {
  __typename?: 'LookupQueryResults';
  /** Lookup the specified SpaceAbout */
  about?: Maybe<SpaceAbout>;
  /** Lookup the specified Account */
  account?: Maybe<Account>;
  /** Lookup the specified Application */
  application?: Maybe<Application>;
  /** Lookup the specified Authorization Policy */
  authorizationPolicy?: Maybe<Authorization>;
  /** The privileges granted to the specified user based on this Authorization Policy. */
  authorizationPrivilegesForUser?: Maybe<Array<AuthorizationPrivilege>>;
  /** Lookup the specified Calendar */
  calendar?: Maybe<Calendar>;
  /** Lookup the specified CalendarEvent */
  calendarEvent?: Maybe<CalendarEvent>;
  /** Lookup the specified Callout */
  callout?: Maybe<Callout>;
  /** Lookup the responses of the specified Form, as far as the current user may read them: every response for a space admin (and for members when the Form shows responses to members), otherwise only the current user's own. Requires READ on the Post that holds the Form. This is the only way to read Form responses. */
  calloutFormResponses: CalloutFormResponses;
  /** Lookup the specified CalloutsSet */
  calloutsSet?: Maybe<CalloutsSet>;
  /** Lookup the specified Collaboration */
  collaboration?: Maybe<Collaboration>;
  /** Lookup the specified Community */
  community?: Maybe<Community>;
  /** Lookup the specified Community guidelines */
  communityGuidelines?: Maybe<CommunityGuidelines>;
  /** Lookup the specified CalloutContribution */
  contribution?: Maybe<CalloutContribution>;
  /** Lookup the specified Conversation */
  conversation?: Maybe<Conversation>;
  /** Lookup the specified Document */
  document?: Maybe<Document>;
  /** Lookup the specified InnovationFlow */
  innovationFlow?: Maybe<InnovationFlow>;
  /** Lookup the specified InnovationHub */
  innovationHub?: Maybe<InnovationHub>;
  /** Lookup the specified InnovationPack */
  innovationPack?: Maybe<InnovationPack>;
  /** Lookup the specified Invitation */
  invitation?: Maybe<Invitation>;
  /** Lookup as specific KnowledgeBase */
  knowledgeBase: KnowledgeBase;
  /** Lookup the specified License */
  license?: Maybe<License>;
  /** Lookup the specified Memo */
  memo?: Maybe<Memo>;
  /** Lookup myPrivileges on the specified entity. */
  myPrivileges?: Maybe<LookupMyPrivilegesQueryResults>;
  /** Lookup the specified Organization using a ID */
  organization?: Maybe<Organization>;
  /** Lookup the specified PlatformInvitation */
  platformInvitation?: Maybe<PlatformInvitation>;
  /** Lookup the specified Post */
  post?: Maybe<Post>;
  /** Lookup the specified Profile */
  profile?: Maybe<Profile>;
  /** Lookup the specified RoleSet */
  roleSet?: Maybe<RoleSet>;
  /** Lookup the specified Room */
  room?: Maybe<Room>;
  /** Lookup the specified Space */
  space?: Maybe<Space>;
  /** Lookup the specified StorageAggregator */
  storageAggregator?: Maybe<StorageAggregator>;
  /** Lookup the specified StorageBucket */
  storageBucket?: Maybe<StorageBucket>;
  /** Lookup the specified Template */
  template?: Maybe<Template>;
  /** Lookup the specified Space Content Template */
  templateContentSpace?: Maybe<TemplateContentSpace>;
  /** Lookup the specified TemplatesManager */
  templatesManager?: Maybe<TemplatesManager>;
  /** Lookup the specified TemplatesSet */
  templatesSet?: Maybe<TemplatesSet>;
  /** A particular User */
  user?: Maybe<User>;
  /** A particular VirtualContributor */
  virtualContributor?: Maybe<VirtualContributor>;
  /** Lookup the specified Whiteboard */
  whiteboard?: Maybe<Whiteboard>;
};

export type LookupQueryResultsAboutArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsAccountArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsApplicationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsAuthorizationPolicyArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsAuthorizationPrivilegesForUserArgs = {
  authorizationPolicyID: Scalars['UUID']['input'];
  userID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCalendarArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCalendarEventArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCalloutArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCalloutFormResponsesArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
  formID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCalloutsSetArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCollaborationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCommunityArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsCommunityGuidelinesArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsContributionArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsConversationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsDocumentArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsInnovationFlowArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsInnovationHubArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsInnovationPackArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsInvitationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsKnowledgeBaseArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsLicenseArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsMemoArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsOrganizationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsPlatformInvitationArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsPostArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsProfileArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsRoleSetArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsRoomArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsSpaceArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsStorageAggregatorArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsStorageBucketArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsTemplateArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsTemplateContentSpaceArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsTemplatesManagerArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsTemplatesSetArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsUserArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsVirtualContributorArgs = {
  ID: Scalars['UUID']['input'];
};

export type LookupQueryResultsWhiteboardArgs = {
  ID: Scalars['UUID']['input'];
};

/** Credentials for one Matrix chat session belonging to the current user's own actor. */
export type MatrixSessionCredentials = {
  __typename?: 'MatrixSessionCredentials';
  /** A LIVE Matrix access token for this session, returned once per mint. It is not stored by the platform and cannot be re-read. */
  accessToken: Scalars['String']['output'];
  /** The Matrix device id Synapse generated for this session. A fresh device per mint. */
  deviceId: Scalars['String']['output'];
  /** The actor's Matrix user id (MXID), e.g. `@uuid:matrix.host`. */
  userId: Scalars['String']['output'];
};

/** Metadata for one MCP API key. The key value itself is never exposed here. */
export type McpApiKey = {
  __typename?: 'McpApiKey';
  createdDate: Scalars['DateTime']['output'];
  /** Optional expiry chosen at mint. */
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['UUID']['output'];
  /** When this key last authenticated a request. */
  lastUsedAt?: Maybe<Scalars['DateTime']['output']>;
  /** Source address of the last request this key authenticated. */
  lastUsedFromIp?: Maybe<Scalars['String']['output']>;
  /** User-supplied label. Not unique. */
  name: Scalars['String']['output'];
  /** Granted operations, flattened from the stored scope. */
  operations: Array<McpApiKeyOperation>;
  status: McpApiKeyStatus;
};

/** Result of minting a key. The only place the plaintext is ever returned. */
export type McpApiKeyMintResult = {
  __typename?: 'McpApiKeyMintResult';
  /** The plaintext key. Returned EXACTLY ONCE — it is not stored and cannot be re-derived. */
  apiKey: Scalars['String']['output'];
  /** Metadata for the key just created. */
  key: McpApiKey;
};

/** Operations an MCP API key may perform. */
export enum McpApiKeyOperation {
  Read = 'READ',
  Tools = 'TOOLS',
}

/** Lifecycle status of an MCP API key. REVOKED takes precedence over EXPIRED. */
export enum McpApiKeyStatus {
  Active = 'ACTIVE',
  Expired = 'EXPIRED',
  Revoked = 'REVOKED',
}

/** Self-scoped pre-flight read for account deletion: whether the calling user can delete their own account right now, and if not, exactly what blocks them. Computed by the same predicate the deleteUser mutation's self-branch guard uses, so the two can never drift. Not gated on session freshness — see sessionFresh. */
export type MeAccountDeletionStatus = {
  __typename?: 'MeAccountDeletionStatus';
  /** Itemized blockers, capped at 25. */
  blockers: Array<AccountDeletionBlocker>;
  /** True iff no blockers exist for the self branch. */
  canDelete: Scalars['Boolean']['output'];
  /** True when the account carries a stored external billing linkage. Surfaced for transparency and captured in the audit record on deletion — never a blocker. */
  externalSubscriptionLinked: Scalars['Boolean']['output'];
  /** True iff the calling session currently satisfies the privileged freshness window. Advisory for client routing; the deleteUser mutation re-enforces this authoritatively at mutation time. */
  sessionFresh: Scalars['Boolean']['output'];
  /** Accurate per-kind totals, independent of truncation. */
  totals: Array<AccountDeletionBlockerTotal>;
  /** True when the blocker list above was truncated at the cap. */
  truncated: Scalars['Boolean']['output'];
};

export type MeConversationsResult = {
  __typename?: 'MeConversationsResult';
  /** All conversations (direct and group) for the current authenticated user. Client handles categorization by room type and member actor types. */
  conversations: Array<Conversation>;
};

export type MeQueryResults = {
  __typename?: 'MeQueryResults';
  /** Self-scoped pre-flight read for account deletion: whether the calling user can delete their own account right now, and if not, exactly what blocks them. */
  accountDeletion: MeAccountDeletionStatus;
  /** The community applications current authenticated user can act on. */
  communityApplications: Array<CommunityApplicationResult>;
  /** The invitations the current authenticated user can act on. */
  communityInvitations: Array<CommunityInvitationResult>;
  /** The number of invitations the current authenticated user can act on. */
  communityInvitationsCount: Scalars['Float']['output'];
  /** The conversations the current authenticated user is part of. */
  conversations: MeConversationsResult;
  /** The query id */
  id: Scalars['String']['output'];
  /** The current user's MCP API keys, newest first. Includes revoked and expired keys so last-used evidence survives revocation. */
  mcpApiKeys: Array<McpApiKey>;
  /** The Spaces I am contributing to */
  mySpaces: Array<MySpaceResults>;
  /** Get all notifications for the logged in user. */
  notifications: PaginatedInAppNotifications;
  /** The total number of unread notifications for the current authenticated user across all notification types. */
  notificationsUnreadCount: Scalars['Float']['output'];
  /** The current authenticated user's own pending organization applications. */
  organizationApplications: Array<OrganizationApplicationResult>;
  /** The current authenticated user's own pending organization invitations. */
  organizationInvitations: Array<OrganizationInvitationResult>;
  /** The number of the current authenticated user's own pending organization invitations. */
  organizationInvitationsCount: Scalars['Float']['output'];
  /** Whether a second-factor rule covers the current user, its deadline, whether this session meets it, and whether the account needs a second way to pass the second step. */
  secondFactorRequirement: MeSecondFactorRequirement;
  /** The Spaces the current user is a member of as a flat list. */
  spaceMembershipsFlat: Array<CommunityMembershipResult>;
  /** The hierarchy of the Spaces the current user is a member. */
  spaceMembershipsHierarchical: Array<CommunityMembershipResult>;
  /** The current authenticated User;  null if not yet registered on the platform */
  user?: Maybe<User>;
};

export type MeQueryResultsCommunityApplicationsArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type MeQueryResultsCommunityInvitationsArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type MeQueryResultsCommunityInvitationsCountArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type MeQueryResultsMySpacesArgs = {
  limit?: InputMaybe<Scalars['Float']['input']>;
};

export type MeQueryResultsNotificationsArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<NotificationEventsFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type MeQueryResultsOrganizationApplicationsArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type MeQueryResultsOrganizationInvitationsArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type MeQueryResultsOrganizationInvitationsCountArgs = {
  states?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type MeQueryResultsSpaceMembershipsHierarchicalArgs = {
  limit?: InputMaybe<Scalars['Float']['input']>;
};

export type MeSecondFactorRequirement = {
  __typename?: 'MeSecondFactorRequirement';
  /** False for any caller whose credential is not a person's sign-in (API key, delegation token, non-interactive token, service account), whatever its roles. A cookie session and a Hydra bearer read their real coverage. */
  covered: Scalars['Boolean']['output'];
  /** When a covering rule starts refusing a sign-in that does not meet it; the earliest of the rules that cover the user. */
  deadline?: Maybe<Scalars['DateTime']['output']>;
  /** Whether this session's sign-in meets a second-factor rule: it completed a second factor, and the account held at least two ways to pass the second step when they were counted at sign-in. */
  satisfied: Scalars['Boolean']['output'];
  /** True when a covering rule applies and this session signed in with a second factor, but the account held fewer than two ways to pass the second step at sign-in. An authenticator app, each security key and recovery codes count one each; a passkey does not count. Signing in again after adding a way updates it. */
  secondWayNeeded: Scalars['Boolean']['output'];
};

export type MediaGallery = {
  __typename?: 'MediaGallery';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  createdBy?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The storage bucket associated with this media gallery. */
  storageBucket?: Maybe<StorageBucket>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The visuals contained in this media gallery. */
  visuals: Array<Visual>;
};

export type Memo = {
  __typename?: 'Memo';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The policy governing who can update the Memo content. */
  contentUpdatePolicy: ContentUpdatePolicy;
  /** The user that created this Memo */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Whether the Memo is multi-user enabled on Space level. */
  isMultiUser: Scalars['Boolean']['output'];
  /** The last saved content of the Memo, represented in Markdown. */
  markdown?: Maybe<Scalars['Markdown']['output']>;
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The Profile for this Memo. */
  profile: Profile;
  /** Signed copies of this Memo visible to readers of the Memo. */
  signatures: Array<MemoSignature>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type MemoSignature = {
  __typename?: 'MemoSignature';
  /** The Alkemio user who initiated this signed copy. */
  actor?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The immutable PDF produced for this signed copy. */
  document?: Maybe<Document>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The terminal outcome of this Memo signing attempt. */
  status: SigningAttemptStatus;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum MemoSignatureVerificationStatus {
  Invalid = 'INVALID',
  Unavailable = 'UNAVAILABLE',
  Verified = 'VERIFIED',
}

export type MemoSignatureVerifyInput = {
  /** The signed Memo attempt to verify. */
  attemptID: Scalars['UUID']['input'];
};

export type MemoSigningContinueInput = {
  /** The prepared signing attempt to start. */
  attemptID: Scalars['UUID']['input'];
};

export type MemoSigningContinueResult = {
  __typename?: 'MemoSigningContinueResult';
  authorizeUrl: Scalars['String']['output'];
};

export type MemoSigningPrepareInput = {
  /** The Memo to prepare for signing. */
  memoID: Scalars['UUID']['input'];
};

export type MemoSigningPrepareResult = {
  __typename?: 'MemoSigningPrepareResult';
  attemptId: Scalars['UUID']['output'];
  previewUrl: Scalars['String']['output'];
};

/** A message that was sent in a chat room */
export type Message = {
  __typename?: 'Message';
  /** Matrix media references and event metadata. */
  attachments: Array<MessageAttachment>;
  /** The id for the message event. */
  id: Scalars['MessageID']['output'];
  /** The message being sent */
  message: Scalars['Markdown']['output'];
  /** Reactions on this message */
  reactions: Array<Reaction>;
  /** The User or Virtual Contributor that created this Message */
  sender?: Maybe<Actor>;
  /** The message being replied to */
  threadID?: Maybe<Scalars['MessageID']['output']>;
  /** The server timestamp in UTC */
  timestamp: Scalars['Float']['output'];
};

export type MessageAttachment = {
  __typename?: 'MessageAttachment';
  displayName: Scalars['String']['output'];
  /** The local Matrix media reference. */
  externalReference?: Maybe<Scalars['String']['output']>;
  height?: Maybe<Scalars['Int']['output']>;
  mimeType?: Maybe<Scalars['String']['output']>;
  size?: Maybe<Scalars['Int']['output']>;
  width?: Maybe<Scalars['Int']['output']>;
};

/** Details about a message, including the room it was sent in and the parent entity that is using the room. */
export type MessageDetails = {
  __typename?: 'MessageDetails';
  /** The message that was sent. */
  message: Scalars['String']['output'];
  /** The parent entity that is using the room the message was sent in. */
  parent: MessageParent;
  /** The Room in which the message that was sent. */
  room: Room;
};

/** Details about the parent entity that is using the room the message was sent in. */
export type MessageParent = {
  __typename?: 'MessageParent';
  /** The display name of the parent entity. */
  displayName: Scalars['String']['output'];
  /** The ID of the parent entity. */
  id: Scalars['String']['output'];
  /** The URL of the parent entity. */
  url: Scalars['String']['output'];
};

export type Messaging = {
  __typename?: 'Messaging';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type Metadata = {
  __typename?: 'Metadata';
  /** Collection of metadata about Alkemio services. */
  services: Array<ServiceMetadata>;
};

export type MigrateEmbeddings = {
  __typename?: 'MigrateEmbeddings';
  /** Result from the mutation execution. */
  success: Scalars['Boolean']['output'];
};

export enum MimeType {
  Aac = 'AAC',
  Avif = 'AVIF',
  Bmp = 'BMP',
  Csv = 'CSV',
  Doc = 'DOC',
  Docx = 'DOCX',
  Flac = 'FLAC',
  Gif = 'GIF',
  Heic = 'HEIC',
  Heif = 'HEIF',
  Ics = 'ICS',
  Jpeg = 'JPEG',
  Jpg = 'JPG',
  Mp3 = 'MP3',
  Mp4 = 'MP4',
  Odg = 'ODG',
  Odp = 'ODP',
  Ods = 'ODS',
  Odt = 'ODT',
  Oga = 'OGA',
  Ogv = 'OGV',
  Pdf = 'PDF',
  Png = 'PNG',
  Potm = 'POTM',
  Potx = 'POTX',
  Ppsm = 'PPSM',
  Ppsx = 'PPSX',
  Ppt = 'PPT',
  Pptm = 'PPTM',
  Pptx = 'PPTX',
  Quicktime = 'QUICKTIME',
  Rtf = 'RTF',
  Svg = 'SVG',
  Wav = 'WAV',
  Weba = 'WEBA',
  Webm = 'WEBM',
  Webp = 'WEBP',
  Xls = 'XLS',
  Xlsx = 'XLSX',
  Xpng = 'XPNG',
}

export type MintMcpApiKeyInput = {
  /** Optional expiry. MUST be in the future when supplied. */
  expiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  /** Label for the key. 1..128 characters after trimming. */
  name: Scalars['String']['input'];
  /** At least one operation. Duplicates are removed; order is not significant. */
  operations: Array<McpApiKeyOperation>;
};

export type ModelCardAiEngineResult = {
  __typename?: 'ModelCardAiEngineResult';
  /** Access to detailed information on the underlying models specifications */
  additionalTechnicalDetails: Scalars['String']['output'];
  /** Is the VC prompted to limit the responses to a specific body of knowledge? */
  areAnswersRestrictedToBodyOfKnowledge: Scalars['String']['output'];
  /** Can the VC access or search the web? */
  canAccessWebWhenAnswering: Scalars['Boolean']['output'];
  /** Where is the AI service hosted? */
  hostingLocation: Scalars['String']['output'];
  /** Is the AI Persona using an AI Engine not provided by Alkemio? */
  isExternal: Scalars['Boolean']['output'];
  /** Is interaction data used in any way for model training? Null means Unknown. */
  isInteractionDataUsedForTraining?: Maybe<Scalars['Boolean']['output']>;
  /** Does the VC use an open-weight model? */
  isUsingOpenWeightsModel: Scalars['Boolean']['output'];
};

export type ModelCardMonitoringResult = {
  __typename?: 'ModelCardMonitoringResult';
  /** Since Alkemio facilitates the interaction with the external provider, it holds an operational responsibility to monitor the service. As with all data and interactions on the platform, these are governed by our <a href="https://welcome.alkem.io/legal/#tc" target="_blank" ref="noreferer">Terms & Conditions</a>. */
  isUsageMonitoredByAlkemio: Scalars['Boolean']['output'];
};

export type ModelCardSpaceUsageResult = {
  __typename?: 'ModelCardSpaceUsageResult';
  /** The Flags for this Model Card Entry. */
  flags: Array<VirtualContributorModelCardFlag>;
  /** The Model Card Entry type. */
  modelCardEntry: VirtualContributorModelCardEntry;
};

export type MoveCalloutContributionInput = {
  /** ID of the Callout to move the Contribution to. */
  calloutID: Scalars['UUID']['input'];
  /** ID of the Contribution to move. */
  contributionID: Scalars['UUID']['input'];
};

export type MoveSpaceL1ToSpaceL0Input = {
  /** Send invitations to former community members who are also in the target L0 community. */
  autoInvite?: InputMaybe<Scalars['Boolean']['input']>;
  /** Custom invitation message. Used only when autoInvite is true. */
  invitationMessage?: InputMaybe<Scalars['String']['input']>;
  /** The L1 subspace to move to a different L0 space. */
  spaceL1ID: Scalars['UUID']['input'];
  /** The target L0 space (must be different from the current parent L0). */
  targetSpaceL0ID: Scalars['UUID']['input'];
};

export type MoveSpaceL1ToSpaceL2Input = {
  /** Send invitations to former community members who are also in the target L0 community. */
  autoInvite?: InputMaybe<Scalars['Boolean']['input']>;
  /** Custom invitation message. Used only when autoInvite is true. */
  invitationMessage?: InputMaybe<Scalars['String']['input']>;
  /** The L1 subspace to move and demote to L2. */
  spaceL1ID: Scalars['UUID']['input'];
  /** The target L1 subspace in a different L0 (new parent for the demoted space). */
  targetSpaceL1ID: Scalars['UUID']['input'];
};

export type MoveSpaceL2ToSpaceL1Input = {
  /** Send invitations to former community members who are also in the target L0 community. */
  autoInvite?: InputMaybe<Scalars['Boolean']['input']>;
  /** Custom invitation message. Used only when autoInvite is true. */
  invitationMessage?: InputMaybe<Scalars['String']['input']>;
  /** The L2 subspace to move (stays L2). */
  spaceL2ID: Scalars['UUID']['input'];
  /** The target L1 subspace in a different L0 (new parent for the moved L2). */
  targetSpaceL1ID: Scalars['UUID']['input'];
};

export type MoveTaskToColumnInput = {
  /** The destination column on the Tasks board. Matched case-insensitively to an existing column. */
  column: Scalars['String']['input'];
  /** The task (Callout Contribution) to move. */
  contributionID: Scalars['UUID']['input'];
};

export type Mutation = {
  __typename?: 'Mutation';
  /** Adds a Classification to a Space by copying a Classification Template (Step A). */
  addClassificationEntryFromTemplate: ClassificationEntry;
  /** Adds an Iframe Allowed URL to the Platform Settings */
  addIframeAllowedURL: Array<Scalars['String']['output']>;
  /** Adds a full email address to the platform notification blacklist */
  addNotificationEmailToBlacklist: Array<Scalars['String']['output']>;
  /** Add a new option to a Poll. Requires UPDATE privilege, or CONTRIBUTE privilege when the poll setting allowContributorsAddOptions is enabled. The new option is appended with the next available sort order. */
  addPollOption: Poll;
  /** Adds or swaps the requesting user's single reaction on a Callout. Requires CONTRIBUTE on the Callout. The Callout must be published and not a template. The emoji must be on the platform allow-list. */
  addReactionToCallout: Callout;
  /** Add a reaction to a message from the specified Room. */
  addReactionToMessageInRoom: Reaction;
  /** Adds a new visual to the specified media gallery. */
  addVisualToMediaGallery: Visual;
  /** Ensure all community members are registered for communications. */
  adminCommunicationEnsureAccessToCommunications: Scalars['Boolean']['output'];
  /** Create rooms for legacy conversations that were created without one (from lazy room creation era). */
  adminCommunicationMigrateOrphanedConversations: CommunicationAdminMigrateRoomsResult;
  /** Reconcile the Matrix space hierarchy that mirrors the forum against the current forum/discussion state — report-first (dryRun defaults true), scoped to categories + the forum space, never a delete. Returns a task id; the pass runs asynchronously and the task completes with the summary. */
  adminCommunicationReconcileForumHierarchy: Scalars['String']['output'];
  /** Remove an orphaned room from messaging platform. */
  adminCommunicationRemoveOrphanedRoom: Scalars['Boolean']['output'];
  /** Synchronize all Alkemio spaces into the Matrix space hierarchy. Idempotent — safe to call multiple times. */
  adminCommunicationSyncSpaceHierarchy: Scalars['Boolean']['output'];
  /** Allow updating the state flags of a particular rule. */
  adminCommunicationUpdateRoomState: Scalars['Boolean']['output'];
  /** Removes one category from the platform Forum's active discussionCategories list. Refuses while any Discussion still carries the category. Idempotent for an already-absent category. The enum member is never removed. Requires PLATFORM_FORUM_MANAGE. Audited (PLATFORM_OPERATIONS). */
  adminForumRemoveDiscussionCategory: Forum;
  /** Delete a Kratos identity by ID. */
  adminIdentityDeleteKratosIdentity: Scalars['Boolean']['output'];
  /** Prunes InAppNotifications according to the platform defined criteria. The effects of the pruning are returned. */
  adminInAppNotificationsPrune: PruneInAppNotificationAdminResult;
  /** Creates a CredentialRule on the LicensePolicy. */
  adminLicensePolicyCreateCredentialRule: LicensingCredentialBasedPolicyCredentialRule;
  /** Deletes the specified LicensePolicy. */
  adminLicensePolicyDeleteCredentialRule: LicensingCredentialBasedPolicyCredentialRule;
  /** Updates a CredentialRule on the LicensePolicy. */
  adminLicensePolicyUpdateCredentialRule: LicensingCredentialBasedPolicyCredentialRule;
  /** Lists, and on request copies, the files templates reference but do not store. A file is copied only when the template's owner can read it. A dry run by default. */
  adminRepairTemplateFiles: AdminTemplateFileRepairResult;
  /** Platform Support or Platform Users Admin: remove a user's second factor (authenticator app, security keys, recovery codes) and end their identity-provider sessions and their platform sign-in sessions. A bearer token issued to an application outside the platform's own sign-in is not ended and stays valid until it expires. Audited fail-closed. Refuses self-targeting. */
  adminResetUserSecondFactor: AdminResetUserSecondFactorResult;
  /** Platform Users Admin: revoke a named user's MCP API key. Idempotent. */
  adminRevokeMcpApiKey: McpApiKey;
  /** Ingests new data into Elasticsearch from scratch. This will delete all existing data and ingest new data from the source. This is an admin only operation. */
  adminSearchIngestFromScratch: Scalars['String']['output'];
  /** Update the Avatar on the Profile with the spedified profileID to be stored as a Document. */
  adminUpdateContributorAvatars: Profile;
  /** Updates the GeoLocation data where required on the platform. */
  adminUpdateGeoLocationData: Scalars['Boolean']['output'];
  /** Sets the platform-promote flag of an InnovationPack. Platform Content Full Access or Platform License Manager only. */
  adminUpdateInnovationPackPromote: InnovationPack;
  /** Sets the platform-promote flag of a Space (any level). Platform Content Full Access or Platform License Manager only. */
  adminUpdateSpacePromote: Space;
  /** Update the visibility of the specified Space. */
  adminUpdateSpaceVisibility: Space;
  /** Sets the platform-promote flag of a VirtualContributor. Platform Content Full Access or Platform License Manager only. */
  adminUpdateVirtualContributorPromote: VirtualContributor;
  /** Remove the Kratos account associated with the specified User. Note: the Users profile on the platform is not deleted. */
  adminUserAccountDelete: User;
  /** Change a user's login email synchronously, acting as a platform administrator. The admin is responsible for verifying the subject user's identity out-of-band — the platform does NOT send a confirmation message to the new mailbox and does NOT require the new mailbox to prove ownership. Validates uniqueness, commits Kratos → Alkemio with bounded retry, invalidates the subject's existing sessions, and sends a security-signal notification to the old address. Requires PLATFORM_USERS_ADMIN. */
  adminUserEmailChange: UserEmailChangeResult;
  /** Reconcile an outstanding drift-detected state for a subject user by force-aligning Alkemio and Kratos to a canonical email chosen by the admin. Requires PLATFORM_USERS_ADMIN. */
  adminUserEmailChangeDriftResolve: UserEmailChangeResult;
  /** Reset the Authorization Policy on the specified AiServer. */
  aiServerAuthorizationPolicyReset: AiServer;
  /** Creates a new AiPersona on the aiServer. */
  aiServerCreateAiPersona: AiPersona;
  /** Deletes the specified AiPersona. */
  aiServerDeleteAiPersona: AiPersona;
  /** Updates the specified AI Persona. */
  aiServerUpdateAiPersona: AiPersona;
  /** Apply to join the specified RoleSet in the entry Role. */
  applyForEntryRoleOnRoleSet: Application;
  /** Assign a member to a group conversation. Returns true when the RPC is sent. Actual membership change arrives via MEMBER_ADDED subscription event. */
  assignConversationMember: Scalars['Boolean']['output'];
  /** Assign the specified LicensePlan to an Account. */
  assignLicensePlanToAccount: Account;
  /** Assign the specified LicensePlan to a Space. */
  assignLicensePlanToSpace: Space;
  /** Assigns an Organization to a role on the Platform. */
  assignPlatformRoleToOrganization: Organization;
  /** Assigns a User to a role on the Platform. */
  assignPlatformRoleToUser: User;
  /** Assigns an Actor (User, Organization, or Virtual Contributor) to a role in the specified RoleSet. */
  assignRole: Actor;
  /** Assigns an Organization a Role in the specified Community. */
  assignRoleToOrganization: Organization;
  /** Assigns a User to a role in the specified Community. */
  assignRoleToUser: User;
  /** Assigns a Virtual Contributor to a role in the specified Community. */
  assignRoleToVirtualContributor: VirtualContributor;
  /** Assigns a User as a member of the specified User Group. */
  assignUserToGroup: UserGroup;
  /** Ensure all access privileges for the platform roles are re-calculated */
  authorizationPlatformRolesAccessReset: Scalars['Boolean']['output'];
  /** Reset the Authorization Policy on all entities */
  authorizationPolicyResetAll: Scalars['String']['output'];
  /** Reset the Authorization Policy on the specified Account. */
  authorizationPolicyResetOnAccount: Account;
  /** Reset the Authorization Policy on the specified Organization. */
  authorizationPolicyResetOnOrganization: Organization;
  /** Reset the Authorization Policy on the specified Platform. */
  authorizationPolicyResetOnPlatform: Platform;
  /** Reset the Authorization policy on the specified User. */
  authorizationPolicyResetOnUser: User;
  /** Reset the specified Authorization Policy to global admin privileges */
  authorizationPolicyResetToGlobalAdminsAccess: Authorization;
  /** Cast or update a vote on a Poll. Requires CONTRIBUTE privilege on the Poll (space member). If the calling user has already voted, their vote is REPLACED ENTIRELY with the new selection set. */
  castPollVote: Poll;
  /** Deletes collections nameID-... */
  cleanupCollections: MigrateEmbeddings;
  /** Starts signing the prepared Memo copy. */
  continueMemoSigning: MemoSigningContinueResult;
  /** Move an L1 Space up in the hierarchy, to be a L0 Space. */
  convertSpaceL1ToSpaceL0: Space;
  /** Move an L1 Space down in the hierarchy within the same L0 Space, to be a L2 Space.       Restrictions: the Space L1 must remain within the same L0 Space.       Roles: all user, organization and virtual contributor role assignments are removed, with       the exception of Admin role assignments for Users. */
  convertSpaceL1ToSpaceL2: Space;
  /** Move an L2 Space up in the hierarchy, to be a L1 Space. */
  convertSpaceL2ToSpaceL1: Space;
  /** Convert a VC of type ALKEMIO_SPACE to be of type KNOWLEDGE_BASE. All Callouts from the Space currently being used are moved to the Knowledge Base. Note: only allowed for VCs using a Space within the same Account. */
  convertVirtualContributorToUseKnowledgeBase: VirtualContributor;
  /** Create a new Callout on the CalloutsSet. When `file` is supplied alongside a COLLABORA_DOCUMENT framing, the new callout is framed with a Collabora document populated from the uploaded bytes (file-service-go sniffs MIME, validates format and size, and derives the document type; any documentType in the input is ignored on the upload path; displayName defaults from the filename when absent). When `file` is omitted, the existing blank-create behaviour applies and framing.collaboraDocument must specify both displayName and documentType. */
  createCalloutOnCalloutsSet: Callout;
  /** Creates a Classification on a Space ad hoc, without a Template (API-only). */
  createClassificationEntry: ClassificationEntry;
  /** Create a new Contribution on the Callout. */
  createContributionOnCallout: CalloutContribution;
  /** Create a new Conversation. Use type DIRECT for 1-on-1, GROUP for multi-party. */
  createConversation: Conversation;
  /** Creates a new Discussion as part of this Forum. */
  createDiscussion: Discussion;
  /** Create a new CalendarEvent on the Calendar. */
  createEventOnCalendar: CalendarEvent;
  /** Creates a new User Group in the specified Community. */
  createGroupOnCommunity: UserGroup;
  /** Creates a new User Group for the specified Organization. */
  createGroupOnOrganization: UserGroup;
  /** Create an Innovation Hub on the specified account */
  createInnovationHub: InnovationHub;
  /** Creates a new InnovationPack on an Account. */
  createInnovationPack: InnovationPack;
  /** Create a new LicensePlan on the Licensing. */
  createLicensePlan: LicensePlan;
  /** Creates a new Organization on the platform. */
  createOrganization: Organization;
  /** Creates a new Reference on the specified Profile. */
  createReferenceOnProfile: Reference;
  /** Creates a new Level Zero Space within the specified Account. */
  createSpace: Space;
  /** Create a new State on the InnovationFlow. */
  createStateOnInnovationFlow: InnovationFlowState;
  /** Creates a new Subspace within the specified Space. */
  createSubspace: Space;
  /** Creates a new Tagset on the specified Profile */
  createTagsetOnProfile: Tagset;
  /** Add a column to a Tasks board Callout. */
  createTaskColumnOnCallout: Callout;
  /** Creates a new Template on the specified TemplatesSet. When `file` is supplied alongside a COLLABORA_DOCUMENT callout framing, the template is framed with a Collabora document populated from the uploaded bytes (file-service-go sniffs MIME, validates format and size, and derives the document type; any documentType in the input is ignored on the upload path; displayName defaults from the filename when absent). When `file` is omitted, the existing behaviour applies. */
  createTemplate: Template;
  /** Creates a new Template on the specified TemplatesSet using the provided ContentSpace as content. */
  createTemplateFromContentSpace: Template;
  /** Creates a new Template on the specified TemplatesSet using the provided Space as content. */
  createTemplateFromSpace: Template;
  /** Creates a new User on the platform. */
  createUser: User;
  /** Creates a new VirtualContributor on an Account. */
  createVirtualContributor: VirtualContributor;
  /** Materializes a server-owned live Whiteboard draft for a Callout form. Content remains on the collaboration transport; GraphQL returns identifiers only. */
  createWhiteboardDraftOnCalloutsSet: Scalars['UUID']['output'];
  /** Materializes a server-owned live Whiteboard draft for a Template form. GraphQL returns identifiers only. */
  createWhiteboardDraftOnTemplatesSet: Scalars['UUID']['output'];
  /** Removes the specified Application. */
  deleteApplication: Application;
  /** Deletes the specified CalendarEvent. */
  deleteCalendarEvent: CalendarEvent;
  /** Delete a Callout. */
  deleteCallout: Callout;
  /** Delete a Form response. The member who submitted it can always withdraw it (also on a closed Form); otherwise the privilege to create callouts on the collection the Post is in (space admin) is required. */
  deleteCalloutFormResponse: DeletedCalloutFormResponse;
  /** Permanently removes a Classification from a Space. No template and no other Space is affected. */
  deleteClassificationEntry: ClassificationEntry;
  /** Deletes the specified CollaboraDocument. */
  deleteCollaboraDocument: CollaboraDocument;
  /** Deletes a contribution. */
  deleteContribution: CalloutContribution;
  /** Deletes a Conversation. All members are notified via CONVERSATION_DELETED event. */
  deleteConversation: Conversation;
  /** Deletes the specified Discussion. */
  deleteDiscussion: Discussion;
  /** Deletes the specified Document. */
  deleteDocument: Document;
  /** Delete Innovation Hub. */
  deleteInnovationHub: InnovationHub;
  /** Deletes the specified InnovationPack. */
  deleteInnovationPack: InnovationPack;
  /** Removes the specified User invitation. */
  deleteInvitation: Invitation;
  /** Deletes the specified LicensePlan. */
  deleteLicensePlan: LicensePlan;
  /** Deletes the specified Link. */
  deleteLink: Link;
  /** Deletes the specified Memo. */
  deleteMemo: Memo;
  /** Deletes the specified Organization. */
  deleteOrganization: Organization;
  /** Removes the specified User platformInvitation. */
  deletePlatformInvitation: PlatformInvitation;
  /** Deletes the specified Post. */
  deletePost: Post;
  /** Deletes the specified Reference. */
  deleteReference: Reference;
  /** Deletes the specified Space. */
  deleteSpace: Space;
  /** Delete a  State on the InnovationFlow. */
  deleteStateOnInnovationFlow: InnovationFlowState;
  /** Deletes a Storage Bucket */
  deleteStorageBucket: StorageBucket;
  /** Remove a column from a Tasks board Callout. */
  deleteTaskColumnOnCallout: Callout;
  /** Deletes the specified Template. */
  deleteTemplate: Template;
  /** Deletes the specified User. */
  deleteUser: User;
  /** Deletes the specified User Group. */
  deleteUserGroup: UserGroup;
  /** Deletes the specified VirtualContributor. */
  deleteVirtualContributor: VirtualContributor;
  /** Deletes a visual from the specified media gallery. */
  deleteVisualFromMediaGallery: Visual;
  /** Deletes the specified Whiteboard. */
  deleteWhiteboard: Whiteboard;
  /** Idempotently discards a server-owned live Whiteboard draft through the canonical Whiteboard deletion path. */
  deleteWhiteboardDraft: Scalars['UUID']['output'];
  /** Re-enable a previously disabled push notification subscription for the current user. */
  enablePushSubscription: PushSubscription;
  /** Trigger an event on the Application. */
  eventOnApplication: Application;
  /** Trigger an event on the Invitation. */
  eventOnInvitation: Invitation;
  /** Trigger an event on the Organization Verification. */
  eventOnOrganizationVerification: OrganizationVerification;
  /** Grant a credential to an Actor. */
  grantCredentialToActor: Credential;
  /** Import an existing file as a CollaboraDocument contribution on the callout. file-service-go sniffs the MIME from content and rejects formats Collabora cannot edit. */
  importCollaboraDocument: CalloutContribution;
  /** Invite new Contributors or users by email to join the specified RoleSet in the Entry Role. */
  inviteForEntryRoleOnRoleSet: Array<RoleSetInvitationResult>;
  /** Join the specified RoleSet using the entry Role, without going through an approval process. */
  joinRoleSet: RoleSet;
  /** Leave a group conversation. Awaits the Matrix removal rather than reporting success merely because the RPC was sent: true means Matrix accepted it (the member leaves the room), and the membership is then removed asynchronously — observe MEMBER_REMOVED for completion. If the Matrix removal fails (rejected — e.g. the member is no longer in the Matrix room — or the RPC times out) this still returns true, because Alkemio is authoritative for its own membership and applies the removal locally instead; on that path the Matrix-side room membership may diverge until an operator reconciles it. If the last member leaves, the conversation is auto-deleted and a CONVERSATION_DELETED event follows. */
  leaveConversation: Scalars['Boolean']['output'];
  /** Reset the License with Entitlements on the specified Account. */
  licenseResetOnAccount: Account;
  /** Marks a message as read for the current user. */
  markMessageAsReadInRoom: Scalars['Boolean']['output'];
  /** Mark notifications as read. If no filter is provided, marks all user notifications as read. If filter with types is provided, marks only those notification types as read. */
  markNotificationsAsRead: Scalars['Boolean']['output'];
  /** Mark notifications as unread. If no filter is provided, marks all user notifications as unread. If filter with types is provided, marks only those notification types as unread. */
  markNotificationsAsUnread: Scalars['Boolean']['output'];
  /** Migrates all pending legacy memo content. Idempotent: repeated calls process only rows whose migrated marker is false. */
  migrateLegacyMemoContent: CollaborationMigrationResult;
  /** Migrates pending legacy Whiteboard documents and independently normalizes every legacy Whiteboard contribution default, including defaults stored by Callout templates. Idempotent: repeated calls process only unmigrated documents and non-canonical defaults. */
  migrateLegacyWhiteboardContent: CollaborationMigrationResult;
  /** Mint a Matrix access token for the current user's own chat session. Takes no subject: the actor is the authenticated caller. */
  mintMatrixSession: MatrixSessionCredentials;
  /** Mint a new MCP API key for the current user. Returns the plaintext exactly once. */
  mintMcpApiKey: McpApiKeyMintResult;
  /** Moves the specified Contribution to another Callout. */
  moveContributionToCallout: CalloutContribution;
  /** Move an L1 subspace to a different L0 space. The subspace remains at level 1       but changes parent. All content moves with it. All community memberships are cleared.       Requires platform admin privileges. */
  moveSpaceL1ToSpaceL0: Space;
  /** Move an L1 subspace to become an L2 sub-subspace under a target L1 in a different L0 space.       The space is demoted from level 1 to level 2. All community roles are cleared.       Requires platform admin privileges. */
  moveSpaceL1ToSpaceL2: Space;
  /** Move an L2 sub-subspace to become an L2 subspace under a target L1 in a different L0 space.       The subspace stays at level 2 but changes both its parent L1 and its top-level L0.       All community roles (including admins) are cleared and pending invitations dropped.       Platform access rules are recomputed from the new parent hierarchy.       Requires platform admin privileges. */
  moveSpaceL2ToSpaceL1: Space;
  /** Moves a task to another column on its Tasks board. Authorized as MOVE_TASK on the parent Callout, so a board member can move any task. */
  moveTaskToColumn: CalloutContribution;
  /** Prepares an exact PDF preview for signing the specified Memo. */
  prepareMemoSigning: MemoSigningPrepareResult;
  /** Refresh the Bodies of Knowledge on All VCs */
  refreshAllBodiesOfKnowledge: Scalars['Boolean']['output'];
  /** Triggers a request to the backing AI Service to refresh the knowledge that is available to it. */
  refreshVirtualContributorBodyOfKnowledge: Scalars['Boolean']['output'];
  /** Bind a native device push token (FCM on Android, APNs on iOS) to the current user. If the token is already bound to another user, it is rebound to the caller. */
  registerDevicePushToken: Scalars['Boolean']['output'];
  /** Empties the CommunityGuidelines. */
  removeCommunityGuidelinesContent: CommunityGuidelines;
  /** Remove a member from a group conversation. Awaits the Matrix removal rather than reporting success merely because the RPC was sent: true means Matrix accepted it (the member leaves the room), and the membership is then removed asynchronously — observe MEMBER_REMOVED for completion. If the Matrix removal fails (rejected — e.g. the member is no longer in the Matrix room — or the RPC times out) this still returns true, because Alkemio is authoritative for its own membership and applies the removal locally instead; on that path the Matrix-side room membership may diverge until an operator reconciles it. */
  removeConversationMember: Scalars['Boolean']['output'];
  /** Remove the default callout template from an InnovationFlowState. */
  removeDefaultCalloutTemplateOnInnovationFlowState: InnovationFlowState;
  /** Removes an Iframe Allowed URL from the Platform Settings */
  removeIframeAllowedURL: Array<Scalars['String']['output']>;
  /** Removes a message. */
  removeMessageOnRoom: Scalars['MessageID']['output'];
  /** Removes an email address from the platform notification blacklist */
  removeNotificationEmailFromBlacklist: Array<Scalars['String']['output']>;
  /** Removes an Organization from a Role on the Platform. */
  removePlatformRoleFromOrganization: Organization;
  /** Removes a User from a Role on the Platform. */
  removePlatformRoleFromUser: User;
  /** Remove an option from a Poll. Requires UPDATE privilege. Poll must retain at least 2 options. Votes that selected this option are deleted and affected voters are notified. */
  removePollOption: Poll;
  /** Remove the current user vote from a Poll. Requires CONTRIBUTE privilege on the Poll. If the user has not voted, returns a validation error. */
  removePollVote: Poll;
  /** Removes the requesting user's reaction from a Callout. Idempotent — no error when no reaction exists. Self-scoped; requires only authentication (not CONTRIBUTE). Returns the Callout only when the caller retains READ access on it. */
  removeReactionFromCallout: Callout;
  /** Remove a reaction on a message from the specified Room. */
  removeReactionToMessageInRoom: Scalars['Boolean']['output'];
  /** Removes an Actor (User, Organization, or Virtual Contributor) from a role in the specified RoleSet. */
  removeRole: Actor;
  /** Removes an Organization from a Role in the specified Community. */
  removeRoleFromOrganization: Organization;
  /** Removes a User from a Role in the specified Community. */
  removeRoleFromUser: User;
  /** Removes a Virtual from a Role in the specified Community. */
  removeRoleFromVirtualContributor: VirtualContributor;
  /** Removes the specified User from specified user group */
  removeUserFromGroup: UserGroup;
  /** Reorder Poll options. Requires UPDATE privilege. The provided list must contain exactly the same option IDs as the current poll options. */
  reorderPollOptions: Poll;
  /** Replace the backing file of an existing CollaboraDocument in place, preserving its identity. Requires UPDATE on the document. The replacement must be an allowed OfficeDocs format, within the size cap, and the SAME document type as the current file. Refused while the document is being edited. */
  replaceCollaboraDocument: CollaboraDocument;
  /** Replace a Whiteboard from another Whiteboard through the live collaboration room. Content and media are copied server-side; snapshot bytes never pass through GraphQL. */
  replaceWhiteboardContentFromSource: Whiteboard;
  /** Sends the invitation email of an open platform invitation again (Space or Organization role sets); throttled per role set and address, and counted against an hourly email budget. */
  resendPlatformInvitation: PlatformInvitation;
  /** Resets the interaction with the VC by recreating the room. */
  resetConversationVc: Conversation;
  /** Reset all license plans on Accounts */
  resetLicenseOnAccounts: Scalars['Boolean']['output'];
  /** Reset the current user’s app icon badge counter to zero. Called by the iOS app when it is opened. */
  resetPushBadgeCount: Scalars['Boolean']['output'];
  /** Revoke a credential from an Actor. */
  revokeCredentialFromActor: Scalars['Boolean']['output'];
  /** Revokes the specified LicensePlan on an Account. */
  revokeLicensePlanFromAccount: Account;
  /** Revokes the specified LicensePlan on a Space. */
  revokeLicensePlanFromSpace: Space;
  /** Revoke one of the current user's own MCP API keys. Idempotent. */
  revokeMcpApiKey: McpApiKey;
  /** Send a private (1:1) chat message to each of the given Users individually. Does NOT create a group conversation. Each recipient is processed independently and reported on; partial success is possible. */
  sendDirectMessageToUsers: Array<DirectMessageDeliveryResult>;
  /** Sends a reply to a message from the specified Room. */
  sendMessageReplyToRoom: Message;
  /** Send message to Community Leads. */
  sendMessageToCommunityLeads: Scalars['Boolean']['output'];
  /** Send message to an Organization. */
  sendMessageToOrganization: Scalars['Boolean']['output'];
  /** Sends an comment message. Returns the id of the new Update message. */
  sendMessageToRoom: Message;
  /** Send message to multiple Users. */
  sendMessageToUsers: Scalars['Boolean']['output'];
  /** Set the default callout template for an InnovationFlowState. */
  setDefaultCalloutTemplateOnInnovationFlowState: InnovationFlowState;
  /** Set the mapping of a well-known Virtual Contributor to a specific Virtual Contributor UUID. */
  setPlatformWellKnownVirtualContributor: PlatformWellKnownVirtualContributors;
  /** Submit a response to a Form. Requires CONTRIBUTE on the Post. The Post must be published and the Form open; a single-response Form rejects the submission while the member holds any response; a Form that is part of a template never accepts responses. acknowledgedVisibility is the audience the respondent was shown. */
  submitCalloutFormResponse: CalloutFormResponse;
  /** Subscribe the current user's device to push notifications. If the subscription endpoint already exists, it is updated. If the user has reached the maximum number of subscriptions (10), the oldest subscription is automatically replaced. */
  subscribeToPushNotifications: PushSubscription;
  /** Transfer the specified Callout from its current CalloutsSet to the target CalloutsSet. Note: this is experimental, and only for GlobalAdmins. The user that executes the transfer becomes the creator of the Callout. */
  transferCallout: Callout;
  /** Transfer the specified InnovationHub to another Account. */
  transferInnovationHubToAccount: InnovationHub;
  /** Transfer the specified Innovation Pack to another Account. */
  transferInnovationPackToAccount: InnovationPack;
  /** Transfer the specified Space to another Account. */
  transferSpaceToAccount: Space;
  /** Transfer the specified Virtual Contributor to another Account. */
  transferVirtualContributorToAccount: InnovationPack;
  /** Unbind a native device push token from the current user. Unknown tokens, and tokens bound to another user, are no-ops. */
  unregisterDevicePushToken: Scalars['Boolean']['output'];
  /** Disable a push notification subscription for the current user. The subscription is retained but will not receive notifications until re-enabled. */
  unsubscribeFromPushNotifications: PushSubscription;
  /** Update the nameID (URL path) of the specified Actor. A protected update: renaming repoints every inbound link to the entity. */
  updateActorNameID: Actor;
  /** Update the Application Form used by this RoleSet. */
  updateApplicationFormOnRoleSet: RoleSet;
  /** Set the admin per-capability grant on the virtual-assistant actor, governing what it may do system-invoked (default read-only). Requires the platform-operations-admin privilege. */
  updateAssistantActorCapabilities: VirtualAssistant;
  /** Update the baseline License Plan on the specified Account. */
  updateBaselineLicensePlanOnAccount: Account;
  /** Updates the specified CalendarEvent. */
  updateCalendarEvent: CalendarEvent;
  /** Update a Callout. */
  updateCallout: Callout;
  /** Update the definition and/or the settings of a Form. Requires the privilege to create callouts on the collection the Post is in (space admin), the same as creating a Form; for a Form in a standalone callout template, the privilege to update that template callout instead. Serialized against submissions. */
  updateCalloutForm: CalloutForm;
  /** Update the information describing the publishing of the specified Callout. */
  updateCalloutPublishInfo: Callout;
  /** Update the visibility of the specified Callout. */
  updateCalloutVisibility: Callout;
  /** Update the sortOrder field of the supplied Callouts to increase as per the order that they are provided in. */
  updateCalloutsSortOrder: Array<Callout>;
  /** Updates a Classification's definition — label, cardinality and/or value set (API-only). */
  updateClassificationEntry: ClassificationEntry;
  /** Toggles a Classification's shown/hidden state on the Space's About page. */
  updateClassificationEntryDisplay: ClassificationEntry;
  /** Replaces the selected values of a Classification (Step B). */
  updateClassificationEntrySelection: ClassificationEntry;
  /** Updates a Tagset on a Classification. */
  updateClassificationTagset: Tagset;
  /** Updates the specified CollaboraDocument. */
  updateCollaboraDocument: CollaboraDocument;
  /** Updates a Collaboration using the Space content from the specified Template. Behavior depends on parameter combinations: (1) Flow Only: deleteExistingCallouts=false, addCallouts=false - updates only InnovationFlow states; (2) Add Posts: deleteExistingCallouts=false, addCallouts=true - keeps existing and adds template callouts; (3) Replace All: deleteExistingCallouts=true, addCallouts=true - deletes existing then adds template callouts; (4) Delete Only: deleteExistingCallouts=true, addCallouts=false - deletes existing callouts and updates InnovationFlow states. Execution order: delete (if requested) → update flow states (always) → add (if requested). */
  updateCollaborationFromSpaceTemplate: Collaboration;
  /** Updates the CommunityGuidelines. */
  updateCommunityGuidelines: CommunityGuidelines;
  /** Update the sortOrder field of the Contributions of s Callout. */
  updateContributionsSortOrder: Array<CalloutContribution>;
  /** Update a group conversation (display name, avatar). Returns true when the RPC is sent. Actual changes arrive via CONVERSATION_UPDATED subscription events. When both fields are provided, clients may receive separate update events for each. */
  updateConversation: Scalars['Boolean']['output'];
  /** Updates the specified Discussion. */
  updateDiscussion: Discussion;
  /** Updates the specified Document. */
  updateDocument: Document;
  /** Updates the InnovationFlow. */
  updateInnovationFlow: InnovationFlow;
  /** Updates the InnovationFlow. */
  updateInnovationFlowCurrentState: InnovationFlow;
  /** Updates the specified InnovationFlowState. */
  updateInnovationFlowState: InnovationFlowState;
  /** Update the sortOrder field of the supplied InnovationFlowStates to increase as per the order that they are provided in. */
  updateInnovationFlowStatesSortOrder: Array<InnovationFlowState>;
  /** Update Innovation Hub. */
  updateInnovationHub: InnovationHub;
  /** Updates the InnovationPack. */
  updateInnovationPack: InnovationPack;
  /** Updates the LicensePlan. */
  updateLicensePlan: LicensePlan;
  /** Updates the specified Link. */
  updateLink: Link;
  /** Updates the specified Memo. */
  updateMemo: Memo;
  /** Update notification state and return the notification. */
  updateNotificationState: NotificationEventInAppState;
  /** Updates the specified Organization. */
  updateOrganization: Organization;
  /** Updates one of the Setting on an Organization */
  updateOrganizationSettings: Organization;
  /** Updates one of the Setting on the Platform */
  updatePlatformSettings: PlatformSettings;
  /** Update the text of an existing Poll option. Requires UPDATE privilege. Votes that selected this option are deleted and affected voters are notified. */
  updatePollOption: Poll;
  /** Change the status of a Poll (OPEN ↔ CLOSED). Requires UPDATE privilege on the parent Callout. When a poll is CLOSED, all state-mutating operations are rejected. Idempotent: setting to current status succeeds without error. */
  updatePollStatus: Poll;
  /** Updates the specified Post. */
  updatePost: Post;
  /** Updates the specified Profile. */
  updateProfile: Profile;
  /** Updates the specified Reference. */
  updateReference: Reference;
  /** Updates the Space. */
  updateSpace: Space;
  /** Updates one of the Setting on a Space */
  updateSpaceSettings: Space;
  /** Updates the pinned state of a Subspace within the specified Space. Returns the updated Subspace. */
  updateSubspacePinned: Space;
  /** Update the sortOrder field of the supplied Subspaces to increase as per the order that they are provided in. */
  updateSubspacesSortOrder: Array<Space>;
  /** Updates the specified Tagset. */
  updateTagset: Tagset;
  /** Rename a column on a Tasks board Callout. */
  updateTaskColumnOnCallout: Callout;
  /** Reorder the columns of a Tasks board Callout. */
  updateTaskColumnsSortOrderOnCallout: Callout;
  /** Updates the specified Template. */
  updateTemplate: Template;
  /** Updates the TemplateContentSpace. */
  updateTemplateContentSpace: TemplateContentSpace;
  /** Updates the specified Template Defaults. */
  updateTemplateDefault: TemplateDefault;
  /** Updates the specified Space Content Template using the provided Space. */
  updateTemplateFromSpace: Template;
  /** Updates the User. */
  updateUser: User;
  /** Updates the specified User Group. */
  updateUserGroup: UserGroup;
  /** Updates one of the Setting on a User */
  updateUserSettings: User;
  /** Updates the specified VirtualContributor. */
  updateVirtualContributor: VirtualContributor;
  /** Updates platform-level settings of a VirtualContributor (platform admins only). */
  updateVirtualContributorPlatformSettings: VirtualContributor;
  /** Updates one of the Setting on an Virtual Contributor */
  updateVirtualContributorSettings: VirtualContributor;
  /** Updates the image URI, alternative text and/or display aspect ratio for the specified Visual. */
  updateVisual: Visual;
  /** Updates the specified Whiteboard. */
  updateWhiteboard: Whiteboard;
  /** Grants or revokes GLOBAL_GUEST permissions for a whiteboard using a single toggle. */
  updateWhiteboardGuestAccess: UpdateWhiteboardGuestAccessResult;
  /** Create a new Document on the Storage and return the value as part of the returned Link. */
  uploadFileOnLink: Link;
  /** Create a new Document on the Storage and return the value as part of the returned Reference. */
  uploadFileOnReference: Reference;
  /** Create a new Document on the Storage and return the ID and public URL. */
  uploadFileOnStorageBucket: StorageBucketUploadFileResult;
  /** Uploads and sets an image for the specified Visual. */
  uploadImageOnVisual: Visual;
};

export type MutationAddClassificationEntryFromTemplateArgs = {
  classificationData: AddClassificationEntryFromTemplateInput;
};

export type MutationAddIframeAllowedUrlArgs = {
  whitelistedURL: Scalars['String']['input'];
};

export type MutationAddNotificationEmailToBlacklistArgs = {
  input: NotificationEmailAddressInput;
};

export type MutationAddPollOptionArgs = {
  optionData: AddPollOptionInput;
};

export type MutationAddReactionToCalloutArgs = {
  reactionData: AddReactionToCalloutInput;
};

export type MutationAddReactionToMessageInRoomArgs = {
  reactionData: RoomAddReactionToMessageInput;
};

export type MutationAddVisualToMediaGalleryArgs = {
  addData: AddVisualToMediaGalleryInput;
};

export type MutationAdminCommunicationEnsureAccessToCommunicationsArgs = {
  communicationData: CommunicationAdminEnsureAccessInput;
};

export type MutationAdminCommunicationReconcileForumHierarchyArgs = {
  reconcileData: AdminCommunicationReconcileForumHierarchyInput;
};

export type MutationAdminCommunicationRemoveOrphanedRoomArgs = {
  orphanedRoomData: CommunicationAdminRemoveOrphanedRoomInput;
};

export type MutationAdminCommunicationUpdateRoomStateArgs = {
  roomStateData: CommunicationAdminUpdateRoomStateInput;
};

export type MutationAdminForumRemoveDiscussionCategoryArgs = {
  removeData: ForumRemoveDiscussionCategoryInput;
};

export type MutationAdminIdentityDeleteKratosIdentityArgs = {
  kratosIdentityId: Scalars['UUID']['input'];
};

export type MutationAdminLicensePolicyCreateCredentialRuleArgs = {
  createData: CreateLicensePolicyCredentialRuleInput;
};

export type MutationAdminLicensePolicyDeleteCredentialRuleArgs = {
  deleteData: DeleteLicensePolicyCredentialRuleInput;
};

export type MutationAdminLicensePolicyUpdateCredentialRuleArgs = {
  updateData: UpdateLicensePolicyCredentialRuleInput;
};

export type MutationAdminRepairTemplateFilesArgs = {
  repairData: AdminTemplateFileRepairInput;
};

export type MutationAdminResetUserSecondFactorArgs = {
  resetData: AdminResetUserSecondFactorInput;
};

export type MutationAdminRevokeMcpApiKeyArgs = {
  revokeData: AdminRevokeMcpApiKeyInput;
};

export type MutationAdminUpdateContributorAvatarsArgs = {
  profileID: Scalars['UUID']['input'];
};

export type MutationAdminUpdateInnovationPackPromoteArgs = {
  promoteData: AdminUpdateInnovationPackPromoteInput;
};

export type MutationAdminUpdateSpacePromoteArgs = {
  promoteData: AdminUpdateSpacePromoteInput;
};

export type MutationAdminUpdateSpaceVisibilityArgs = {
  updateData: AdminUpdateSpaceVisibilityInput;
};

export type MutationAdminUpdateVirtualContributorPromoteArgs = {
  promoteData: AdminUpdateVirtualContributorPromoteInput;
};

export type MutationAdminUserAccountDeleteArgs = {
  userID: Scalars['UUID']['input'];
};

export type MutationAdminUserEmailChangeArgs = {
  adminUserEmailChangeData: AdminUserEmailChangeInput;
};

export type MutationAdminUserEmailChangeDriftResolveArgs = {
  adminUserEmailChangeDriftResolveData: AdminUserEmailChangeDriftResolveInput;
};

export type MutationAiServerCreateAiPersonaArgs = {
  aiPersonaData: CreateAiPersonaInput;
};

export type MutationAiServerDeleteAiPersonaArgs = {
  deleteData: DeleteAiPersonaInput;
};

export type MutationAiServerUpdateAiPersonaArgs = {
  aiPersonaData: UpdateAiPersonaInput;
};

export type MutationApplyForEntryRoleOnRoleSetArgs = {
  applicationData: ApplyForEntryRoleOnRoleSetInput;
};

export type MutationAssignConversationMemberArgs = {
  memberData: AssignConversationMemberInput;
};

export type MutationAssignLicensePlanToAccountArgs = {
  planData: AssignLicensePlanToAccount;
};

export type MutationAssignLicensePlanToSpaceArgs = {
  planData: AssignLicensePlanToSpace;
};

export type MutationAssignPlatformRoleToOrganizationArgs = {
  roleData: AssignPlatformRoleInput;
};

export type MutationAssignPlatformRoleToUserArgs = {
  roleData: AssignPlatformRoleInput;
};

export type MutationAssignRoleArgs = {
  roleData: AssignRoleOnRoleSetInput;
};

export type MutationAssignRoleToOrganizationArgs = {
  roleData: AssignRoleOnRoleSetInput;
};

export type MutationAssignRoleToUserArgs = {
  roleData: AssignRoleOnRoleSetInput;
};

export type MutationAssignRoleToVirtualContributorArgs = {
  roleData: AssignRoleOnRoleSetInput;
};

export type MutationAssignUserToGroupArgs = {
  membershipData: AssignUserGroupMemberInput;
};

export type MutationAuthorizationPolicyResetOnAccountArgs = {
  authorizationResetData: AccountAuthorizationResetInput;
};

export type MutationAuthorizationPolicyResetOnOrganizationArgs = {
  authorizationResetData: OrganizationAuthorizationResetInput;
};

export type MutationAuthorizationPolicyResetOnUserArgs = {
  authorizationResetData: UserAuthorizationResetInput;
};

export type MutationAuthorizationPolicyResetToGlobalAdminsAccessArgs = {
  authorizationID: Scalars['String']['input'];
};

export type MutationCastPollVoteArgs = {
  voteData: CastPollVoteInput;
};

export type MutationContinueMemoSigningArgs = {
  signingData: MemoSigningContinueInput;
};

export type MutationConvertSpaceL1ToSpaceL0Args = {
  convertData: ConvertSpaceL1ToSpaceL0Input;
};

export type MutationConvertSpaceL1ToSpaceL2Args = {
  convertData: ConvertSpaceL1ToSpaceL2Input;
};

export type MutationConvertSpaceL2ToSpaceL1Args = {
  convertData: ConvertSpaceL2ToSpaceL1Input;
};

export type MutationConvertVirtualContributorToUseKnowledgeBaseArgs = {
  conversionData: ConversionVcSpaceToVcKnowledgeBaseInput;
};

export type MutationCreateCalloutOnCalloutsSetArgs = {
  calloutData: CreateCalloutOnCalloutsSetInput;
  file?: InputMaybe<Scalars['Upload']['input']>;
};

export type MutationCreateClassificationEntryArgs = {
  classificationData: CreateClassificationEntryInput;
};

export type MutationCreateContributionOnCalloutArgs = {
  contributionData: CreateContributionOnCalloutInput;
};

export type MutationCreateConversationArgs = {
  conversationData: CreateConversationInput;
};

export type MutationCreateDiscussionArgs = {
  createData: ForumCreateDiscussionInput;
};

export type MutationCreateEventOnCalendarArgs = {
  eventData: CreateCalendarEventOnCalendarInput;
};

export type MutationCreateGroupOnCommunityArgs = {
  groupData: CreateUserGroupInput;
};

export type MutationCreateGroupOnOrganizationArgs = {
  groupData: CreateUserGroupInput;
};

export type MutationCreateInnovationHubArgs = {
  createData: CreateInnovationHubOnAccountInput;
};

export type MutationCreateInnovationPackArgs = {
  innovationPackData: CreateInnovationPackOnAccountInput;
};

export type MutationCreateLicensePlanArgs = {
  planData: CreateLicensePlanOnLicensingFrameworkInput;
};

export type MutationCreateOrganizationArgs = {
  organizationData: CreateOrganizationInput;
};

export type MutationCreateReferenceOnProfileArgs = {
  referenceInput: CreateReferenceOnProfileInput;
};

export type MutationCreateSpaceArgs = {
  spaceData: CreateSpaceOnAccountInput;
};

export type MutationCreateStateOnInnovationFlowArgs = {
  stateData: CreateStateOnInnovationFlowInput;
};

export type MutationCreateSubspaceArgs = {
  subspaceData: CreateSubspaceInput;
};

export type MutationCreateTagsetOnProfileArgs = {
  tagsetData: CreateTagsetOnProfileInput;
};

export type MutationCreateTaskColumnOnCalloutArgs = {
  columnData: CreateTaskColumnOnCalloutInput;
};

export type MutationCreateTemplateArgs = {
  file?: InputMaybe<Scalars['Upload']['input']>;
  templateData: CreateTemplateOnTemplatesSetInput;
};

export type MutationCreateTemplateFromContentSpaceArgs = {
  templateData: CreateTemplateFromContentSpaceOnTemplatesSetInput;
};

export type MutationCreateTemplateFromSpaceArgs = {
  templateData: CreateTemplateFromSpaceOnTemplatesSetInput;
};

export type MutationCreateUserArgs = {
  userData: CreateUserInput;
};

export type MutationCreateVirtualContributorArgs = {
  virtualContributorData: CreateVirtualContributorOnAccountInput;
};

export type MutationCreateWhiteboardDraftOnCalloutsSetArgs = {
  draftData: CreateWhiteboardDraftOnCalloutsSetInput;
};

export type MutationCreateWhiteboardDraftOnTemplatesSetArgs = {
  draftData: CreateWhiteboardDraftOnTemplatesSetInput;
};

export type MutationDeleteApplicationArgs = {
  deleteData: DeleteApplicationInput;
};

export type MutationDeleteCalendarEventArgs = {
  deleteData: DeleteCalendarEventInput;
};

export type MutationDeleteCalloutArgs = {
  deleteData: DeleteCalloutInput;
};

export type MutationDeleteCalloutFormResponseArgs = {
  deleteData: DeleteCalloutFormResponseInput;
};

export type MutationDeleteClassificationEntryArgs = {
  classificationData: DeleteClassificationEntryInput;
};

export type MutationDeleteCollaboraDocumentArgs = {
  deleteData: DeleteCollaboraDocumentInput;
};

export type MutationDeleteContributionArgs = {
  deleteData: DeleteContributionInput;
};

export type MutationDeleteConversationArgs = {
  deleteData: DeleteConversationInput;
};

export type MutationDeleteDiscussionArgs = {
  deleteData: DeleteDiscussionInput;
};

export type MutationDeleteDocumentArgs = {
  deleteData: DeleteDocumentInput;
};

export type MutationDeleteInnovationHubArgs = {
  deleteData: DeleteInnovationHubInput;
};

export type MutationDeleteInnovationPackArgs = {
  deleteData: DeleteInnovationPackInput;
};

export type MutationDeleteInvitationArgs = {
  deleteData: DeleteInvitationInput;
};

export type MutationDeleteLicensePlanArgs = {
  deleteData: DeleteLicensePlanInput;
};

export type MutationDeleteLinkArgs = {
  deleteData: DeleteLinkInput;
};

export type MutationDeleteMemoArgs = {
  memoData: DeleteMemoInput;
};

export type MutationDeleteOrganizationArgs = {
  deleteData: DeleteOrganizationInput;
};

export type MutationDeletePlatformInvitationArgs = {
  deleteData: DeletePlatformInvitationInput;
};

export type MutationDeletePostArgs = {
  deleteData: DeletePostInput;
};

export type MutationDeleteReferenceArgs = {
  deleteData: DeleteReferenceInput;
};

export type MutationDeleteSpaceArgs = {
  deleteData: DeleteSpaceInput;
};

export type MutationDeleteStateOnInnovationFlowArgs = {
  stateData: DeleteStateOnInnovationFlowInput;
};

export type MutationDeleteStorageBucketArgs = {
  deleteData: DeleteStorageBuckeetInput;
};

export type MutationDeleteTaskColumnOnCalloutArgs = {
  columnData: DeleteTaskColumnOnCalloutInput;
};

export type MutationDeleteTemplateArgs = {
  deleteData: DeleteTemplateInput;
};

export type MutationDeleteUserArgs = {
  deleteData: DeleteUserInput;
};

export type MutationDeleteUserGroupArgs = {
  deleteData: DeleteUserGroupInput;
};

export type MutationDeleteVirtualContributorArgs = {
  deleteData: DeleteVirtualContributorInput;
};

export type MutationDeleteVisualFromMediaGalleryArgs = {
  deleteData: DeleteVisualFromMediaGalleryInput;
};

export type MutationDeleteWhiteboardArgs = {
  whiteboardData: DeleteWhiteboardInput;
};

export type MutationDeleteWhiteboardDraftArgs = {
  whiteboardID: Scalars['UUID']['input'];
};

export type MutationEnablePushSubscriptionArgs = {
  subscriptionData: UnsubscribeFromPushNotificationsInput;
};

export type MutationEventOnApplicationArgs = {
  eventData: ApplicationEventInput;
};

export type MutationEventOnInvitationArgs = {
  eventData: InvitationEventInput;
};

export type MutationEventOnOrganizationVerificationArgs = {
  eventData: OrganizationVerificationEventInput;
};

export type MutationGrantCredentialToActorArgs = {
  actorID: Scalars['UUID']['input'];
  credentialType: CredentialType;
  resourceID?: InputMaybe<Scalars['UUID']['input']>;
};

export type MutationImportCollaboraDocumentArgs = {
  file: Scalars['Upload']['input'];
  uploadData: ImportCollaboraDocumentInput;
};

export type MutationInviteForEntryRoleOnRoleSetArgs = {
  invitationData: InviteForEntryRoleOnRoleSetInput;
};

export type MutationJoinRoleSetArgs = {
  joinData: JoinAsEntryRoleOnRoleSetInput;
};

export type MutationLeaveConversationArgs = {
  leaveData: LeaveConversationInput;
};

export type MutationLicenseResetOnAccountArgs = {
  resetData: AccountLicenseResetInput;
};

export type MutationMarkMessageAsReadInRoomArgs = {
  messageData: RoomMarkMessageReadInput;
};

export type MutationMarkNotificationsAsReadArgs = {
  filter?: InputMaybe<NotificationEventsFilterInput>;
};

export type MutationMarkNotificationsAsUnreadArgs = {
  filter?: InputMaybe<NotificationEventsFilterInput>;
};

export type MutationMintMcpApiKeyArgs = {
  mintData: MintMcpApiKeyInput;
};

export type MutationMoveContributionToCalloutArgs = {
  moveContributionData: MoveCalloutContributionInput;
};

export type MutationMoveSpaceL1ToSpaceL0Args = {
  moveData: MoveSpaceL1ToSpaceL0Input;
};

export type MutationMoveSpaceL1ToSpaceL2Args = {
  moveData: MoveSpaceL1ToSpaceL2Input;
};

export type MutationMoveSpaceL2ToSpaceL1Args = {
  moveData: MoveSpaceL2ToSpaceL1Input;
};

export type MutationMoveTaskToColumnArgs = {
  moveData: MoveTaskToColumnInput;
};

export type MutationPrepareMemoSigningArgs = {
  signingData: MemoSigningPrepareInput;
};

export type MutationRefreshVirtualContributorBodyOfKnowledgeArgs = {
  refreshData: RefreshVirtualContributorBodyOfKnowledgeInput;
};

export type MutationRegisterDevicePushTokenArgs = {
  registrationData: RegisterDevicePushTokenInput;
};

export type MutationRemoveCommunityGuidelinesContentArgs = {
  communityGuidelinesData: RemoveCommunityGuidelinesContentInput;
};

export type MutationRemoveConversationMemberArgs = {
  memberData: RemoveConversationMemberInput;
};

export type MutationRemoveDefaultCalloutTemplateOnInnovationFlowStateArgs = {
  removeData: RemoveDefaultCalloutTemplateOnInnovationFlowStateInput;
};

export type MutationRemoveIframeAllowedUrlArgs = {
  whitelistedURL: Scalars['String']['input'];
};

export type MutationRemoveMessageOnRoomArgs = {
  messageData: RoomRemoveMessageInput;
};

export type MutationRemoveNotificationEmailFromBlacklistArgs = {
  input: NotificationEmailAddressInput;
};

export type MutationRemovePlatformRoleFromOrganizationArgs = {
  roleData: RemovePlatformRoleInput;
};

export type MutationRemovePlatformRoleFromUserArgs = {
  roleData: RemovePlatformRoleInput;
};

export type MutationRemovePollOptionArgs = {
  optionData: RemovePollOptionInput;
};

export type MutationRemovePollVoteArgs = {
  voteData: RemovePollVoteInput;
};

export type MutationRemoveReactionFromCalloutArgs = {
  reactionData: RemoveReactionFromCalloutInput;
};

export type MutationRemoveReactionToMessageInRoomArgs = {
  reactionData: RoomRemoveReactionToMessageInput;
};

export type MutationRemoveRoleArgs = {
  roleData: RemoveRoleOnRoleSetInput;
};

export type MutationRemoveRoleFromOrganizationArgs = {
  roleData: RemoveRoleOnRoleSetInput;
};

export type MutationRemoveRoleFromUserArgs = {
  roleData: RemoveRoleOnRoleSetInput;
};

export type MutationRemoveRoleFromVirtualContributorArgs = {
  roleData: RemoveRoleOnRoleSetInput;
};

export type MutationRemoveUserFromGroupArgs = {
  membershipData: RemoveUserGroupMemberInput;
};

export type MutationReorderPollOptionsArgs = {
  optionData: ReorderPollOptionsInput;
};

export type MutationReplaceCollaboraDocumentArgs = {
  file: Scalars['Upload']['input'];
  replaceData: ReplaceCollaboraDocumentInput;
};

export type MutationReplaceWhiteboardContentFromSourceArgs = {
  input: ReplaceWhiteboardContentFromSourceInput;
};

export type MutationResendPlatformInvitationArgs = {
  resendData: ResendPlatformInvitationInput;
};

export type MutationResetConversationVcArgs = {
  input: ConversationVcResetInput;
};

export type MutationRevokeCredentialFromActorArgs = {
  actorID: Scalars['UUID']['input'];
  credentialType: CredentialType;
  resourceID?: InputMaybe<Scalars['UUID']['input']>;
};

export type MutationRevokeLicensePlanFromAccountArgs = {
  planData: RevokeLicensePlanFromAccount;
};

export type MutationRevokeLicensePlanFromSpaceArgs = {
  planData: RevokeLicensePlanFromSpace;
};

export type MutationRevokeMcpApiKeyArgs = {
  revokeData: RevokeMcpApiKeyInput;
};

export type MutationSendDirectMessageToUsersArgs = {
  messageData: SendDirectMessageToUsersInput;
};

export type MutationSendMessageReplyToRoomArgs = {
  messageData: RoomSendMessageReplyInput;
};

export type MutationSendMessageToCommunityLeadsArgs = {
  messageData: CommunicationSendMessageToCommunityLeadsInput;
};

export type MutationSendMessageToOrganizationArgs = {
  messageData: CommunicationSendMessageToOrganizationInput;
};

export type MutationSendMessageToRoomArgs = {
  messageData: RoomSendMessageInput;
};

export type MutationSendMessageToUsersArgs = {
  messageData: CommunicationSendMessageToUsersInput;
};

export type MutationSetDefaultCalloutTemplateOnInnovationFlowStateArgs = {
  setData: SetDefaultCalloutTemplateOnInnovationFlowStateInput;
};

export type MutationSetPlatformWellKnownVirtualContributorArgs = {
  mappingData: SetPlatformWellKnownVirtualContributorInput;
};

export type MutationSubmitCalloutFormResponseArgs = {
  responseData: SubmitCalloutFormResponseInput;
};

export type MutationSubscribeToPushNotificationsArgs = {
  subscriptionData: SubscribeToPushNotificationsInput;
};

export type MutationTransferCalloutArgs = {
  transferData: TransferCalloutInput;
};

export type MutationTransferInnovationHubToAccountArgs = {
  transferData: TransferAccountInnovationHubInput;
};

export type MutationTransferInnovationPackToAccountArgs = {
  transferData: TransferAccountInnovationPackInput;
};

export type MutationTransferSpaceToAccountArgs = {
  transferData: TransferAccountSpaceInput;
};

export type MutationTransferVirtualContributorToAccountArgs = {
  transferData: TransferAccountVirtualContributorInput;
};

export type MutationUnregisterDevicePushTokenArgs = {
  registrationData: UnregisterDevicePushTokenInput;
};

export type MutationUnsubscribeFromPushNotificationsArgs = {
  subscriptionData: UnsubscribeFromPushNotificationsInput;
};

export type MutationUpdateActorNameIdArgs = {
  updateData: UpdateActorNameIdInput;
};

export type MutationUpdateApplicationFormOnRoleSetArgs = {
  applicationFormData: UpdateApplicationFormOnRoleSetInput;
};

export type MutationUpdateAssistantActorCapabilitiesArgs = {
  grantData: GrantAssistantActorCapabilitiesInput;
};

export type MutationUpdateBaselineLicensePlanOnAccountArgs = {
  updateData: UpdateBaselineLicensePlanOnAccount;
};

export type MutationUpdateCalendarEventArgs = {
  eventData: UpdateCalendarEventInput;
};

export type MutationUpdateCalloutArgs = {
  calloutData: UpdateCalloutEntityInput;
};

export type MutationUpdateCalloutFormArgs = {
  formData: UpdateCalloutFormInput;
};

export type MutationUpdateCalloutPublishInfoArgs = {
  calloutData: UpdateCalloutPublishInfoInput;
};

export type MutationUpdateCalloutVisibilityArgs = {
  calloutData: UpdateCalloutVisibilityInput;
};

export type MutationUpdateCalloutsSortOrderArgs = {
  sortOrderData: UpdateCalloutsSortOrderInput;
};

export type MutationUpdateClassificationEntryArgs = {
  classificationData: UpdateClassificationEntryInput;
};

export type MutationUpdateClassificationEntryDisplayArgs = {
  classificationData: UpdateClassificationEntryDisplayInput;
};

export type MutationUpdateClassificationEntrySelectionArgs = {
  classificationData: UpdateClassificationEntrySelectionInput;
};

export type MutationUpdateClassificationTagsetArgs = {
  updateData: UpdateClassificationSelectTagsetValueInput;
};

export type MutationUpdateCollaboraDocumentArgs = {
  updateData: UpdateCollaboraDocumentInput;
};

export type MutationUpdateCollaborationFromSpaceTemplateArgs = {
  updateData: UpdateCollaborationFromSpaceTemplateInput;
};

export type MutationUpdateCommunityGuidelinesArgs = {
  communityGuidelinesData: UpdateCommunityGuidelinesEntityInput;
};

export type MutationUpdateContributionsSortOrderArgs = {
  sortOrderData: UpdateContributionCalloutsSortOrderInput;
};

export type MutationUpdateConversationArgs = {
  updateData: UpdateConversationInput;
};

export type MutationUpdateDiscussionArgs = {
  updateData: UpdateDiscussionInput;
};

export type MutationUpdateDocumentArgs = {
  documentData: UpdateDocumentInput;
};

export type MutationUpdateInnovationFlowArgs = {
  innovationFlowData: UpdateInnovationFlowInput;
};

export type MutationUpdateInnovationFlowCurrentStateArgs = {
  innovationFlowStateData: UpdateInnovationFlowCurrentStateInput;
};

export type MutationUpdateInnovationFlowStateArgs = {
  stateData: UpdateInnovationFlowStateInput;
};

export type MutationUpdateInnovationFlowStatesSortOrderArgs = {
  sortOrderData: UpdateInnovationFlowStatesSortOrderInput;
};

export type MutationUpdateInnovationHubArgs = {
  updateData: UpdateInnovationHubInput;
};

export type MutationUpdateInnovationPackArgs = {
  innovationPackData: UpdateInnovationPackInput;
};

export type MutationUpdateLicensePlanArgs = {
  updateData: UpdateLicensePlanInput;
};

export type MutationUpdateLinkArgs = {
  linkData: UpdateLinkInput;
};

export type MutationUpdateMemoArgs = {
  memoData: UpdateMemoEntityInput;
};

export type MutationUpdateNotificationStateArgs = {
  notificationData: UpdateNotificationStateInput;
};

export type MutationUpdateOrganizationArgs = {
  organizationData: UpdateOrganizationInput;
};

export type MutationUpdateOrganizationSettingsArgs = {
  settingsData: UpdateOrganizationSettingsInput;
};

export type MutationUpdatePlatformSettingsArgs = {
  settingsData: UpdatePlatformSettingsInput;
};

export type MutationUpdatePollOptionArgs = {
  optionData: UpdatePollOptionInput;
};

export type MutationUpdatePollStatusArgs = {
  statusData: UpdatePollStatusInput;
};

export type MutationUpdatePostArgs = {
  postData: UpdatePostInput;
};

export type MutationUpdateProfileArgs = {
  profileData: UpdateProfileDirectInput;
};

export type MutationUpdateReferenceArgs = {
  referenceData: UpdateReferenceInput;
};

export type MutationUpdateSpaceArgs = {
  spaceData: UpdateSpaceInput;
};

export type MutationUpdateSpaceSettingsArgs = {
  settingsData: UpdateSpaceSettingsInput;
};

export type MutationUpdateSubspacePinnedArgs = {
  pinnedData: UpdateSubspacePinnedInput;
};

export type MutationUpdateSubspacesSortOrderArgs = {
  sortOrderData: UpdateSubspacesSortOrderInput;
};

export type MutationUpdateTagsetArgs = {
  updateData: UpdateTagsetInput;
};

export type MutationUpdateTaskColumnOnCalloutArgs = {
  columnData: UpdateTaskColumnOnCalloutInput;
};

export type MutationUpdateTaskColumnsSortOrderOnCalloutArgs = {
  sortOrderData: UpdateTaskColumnsSortOrderOnCalloutInput;
};

export type MutationUpdateTemplateArgs = {
  updateData: UpdateTemplateInput;
};

export type MutationUpdateTemplateContentSpaceArgs = {
  templateContentSpaceData: UpdateTemplateContentSpaceInput;
};

export type MutationUpdateTemplateDefaultArgs = {
  templateDefaultData: UpdateTemplateDefaultTemplateInput;
};

export type MutationUpdateTemplateFromSpaceArgs = {
  updateData: UpdateTemplateFromSpaceInput;
};

export type MutationUpdateUserArgs = {
  userData: UpdateUserInput;
};

export type MutationUpdateUserGroupArgs = {
  userGroupData: UpdateUserGroupInput;
};

export type MutationUpdateUserSettingsArgs = {
  settingsData: UpdateUserSettingsInput;
};

export type MutationUpdateVirtualContributorArgs = {
  virtualContributorData: UpdateVirtualContributorInput;
};

export type MutationUpdateVirtualContributorPlatformSettingsArgs = {
  settingsData: UpdateVirtualContributorPlatformSettingsInput;
};

export type MutationUpdateVirtualContributorSettingsArgs = {
  settingsData: UpdateVirtualContributorSettingsInput;
};

export type MutationUpdateVisualArgs = {
  updateData: UpdateVisualInput;
};

export type MutationUpdateWhiteboardArgs = {
  whiteboardData: UpdateWhiteboardEntityInput;
};

export type MutationUpdateWhiteboardGuestAccessArgs = {
  input: UpdateWhiteboardGuestAccessInput;
};

export type MutationUploadFileOnLinkArgs = {
  file: Scalars['Upload']['input'];
  uploadData: StorageBucketUploadFileOnLinkInput;
};

export type MutationUploadFileOnReferenceArgs = {
  file: Scalars['Upload']['input'];
  uploadData: StorageBucketUploadFileOnReferenceInput;
};

export type MutationUploadFileOnStorageBucketArgs = {
  file: Scalars['Upload']['input'];
  uploadData: StorageBucketUploadFileInput;
};

export type MutationUploadImageOnVisualArgs = {
  file: Scalars['Upload']['input'];
  uploadData: VisualUploadImageInput;
};

export enum MutationType {
  Create = 'CREATE',
  Delete = 'DELETE',
  Update = 'UPDATE',
}

export type MySpaceResults = {
  __typename?: 'MySpaceResults';
  latestActivity?: Maybe<ActivityLogEntry>;
  space: Space;
};

export type Nvp = {
  __typename?: 'NVP';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  name: Scalars['String']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  value: Scalars['String']['output'];
};

export type NotificationEmailAddressInput = {
  /** Full email address to add/remove; lowercase enforced by server */
  email: Scalars['String']['input'];
};

export enum NotificationEvent {
  OrganizationAdminAssociateApplication = 'ORGANIZATION_ADMIN_ASSOCIATE_APPLICATION',
  OrganizationAdminAssociateInvitationAccepted = 'ORGANIZATION_ADMIN_ASSOCIATE_INVITATION_ACCEPTED',
  OrganizationAdminAssociateInvitationDeclined = 'ORGANIZATION_ADMIN_ASSOCIATE_INVITATION_DECLINED',
  OrganizationAdminAssociateJoined = 'ORGANIZATION_ADMIN_ASSOCIATE_JOINED',
  OrganizationAdminMentioned = 'ORGANIZATION_ADMIN_MENTIONED',
  OrganizationAdminMessage = 'ORGANIZATION_ADMIN_MESSAGE',
  OrganizationAdminSpaceCommunityInvitation = 'ORGANIZATION_ADMIN_SPACE_COMMUNITY_INVITATION',
  OrganizationAdminSpaceCommunityJoined = 'ORGANIZATION_ADMIN_SPACE_COMMUNITY_JOINED',
  OrganizationAssociateInvitationUserPlatform = 'ORGANIZATION_ASSOCIATE_INVITATION_USER_PLATFORM',
  OrganizationMessageSender = 'ORGANIZATION_MESSAGE_SENDER',
  PlatformAdminGlobalRoleChanged = 'PLATFORM_ADMIN_GLOBAL_ROLE_CHANGED',
  PlatformAdminSpaceCreated = 'PLATFORM_ADMIN_SPACE_CREATED',
  PlatformAdminUserProfileCreated = 'PLATFORM_ADMIN_USER_PROFILE_CREATED',
  PlatformAdminUserProfileRemoved = 'PLATFORM_ADMIN_USER_PROFILE_REMOVED',
  PlatformForumDiscussionComment = 'PLATFORM_FORUM_DISCUSSION_COMMENT',
  PlatformForumDiscussionCreated = 'PLATFORM_FORUM_DISCUSSION_CREATED',
  SpaceAdminCollaborationCalloutContribution = 'SPACE_ADMIN_COLLABORATION_CALLOUT_CONTRIBUTION',
  SpaceAdminCollaborationCalloutFormResponse = 'SPACE_ADMIN_COLLABORATION_CALLOUT_FORM_RESPONSE',
  SpaceAdminCommunityApplication = 'SPACE_ADMIN_COMMUNITY_APPLICATION',
  SpaceAdminCommunityNewMember = 'SPACE_ADMIN_COMMUNITY_NEW_MEMBER',
  SpaceAdminOrganizationCommunityInvitationAccepted = 'SPACE_ADMIN_ORGANIZATION_COMMUNITY_INVITATION_ACCEPTED',
  SpaceAdminOrganizationCommunityInvitationDeclined = 'SPACE_ADMIN_ORGANIZATION_COMMUNITY_INVITATION_DECLINED',
  SpaceAdminUserCommunityInvitationAccepted = 'SPACE_ADMIN_USER_COMMUNITY_INVITATION_ACCEPTED',
  SpaceAdminUserCommunityInvitationDeclined = 'SPACE_ADMIN_USER_COMMUNITY_INVITATION_DECLINED',
  SpaceAdminVirtualCommunityInvitationDeclined = 'SPACE_ADMIN_VIRTUAL_COMMUNITY_INVITATION_DECLINED',
  SpaceCollaborationCalloutComment = 'SPACE_COLLABORATION_CALLOUT_COMMENT',
  SpaceCollaborationCalloutContribution = 'SPACE_COLLABORATION_CALLOUT_CONTRIBUTION',
  SpaceCollaborationCalloutPostContributionComment = 'SPACE_COLLABORATION_CALLOUT_POST_CONTRIBUTION_COMMENT',
  SpaceCollaborationCalloutPublished = 'SPACE_COLLABORATION_CALLOUT_PUBLISHED',
  SpaceCollaborationCalloutReaction = 'SPACE_COLLABORATION_CALLOUT_REACTION',
  SpaceCollaborationPollModifiedOnPollIVotedOn = 'SPACE_COLLABORATION_POLL_MODIFIED_ON_POLL_I_VOTED_ON',
  SpaceCollaborationPollVoteAffectedByOptionChange = 'SPACE_COLLABORATION_POLL_VOTE_AFFECTED_BY_OPTION_CHANGE',
  SpaceCollaborationPollVoteCastOnOwnPoll = 'SPACE_COLLABORATION_POLL_VOTE_CAST_ON_OWN_POLL',
  SpaceCollaborationPollVoteCastOnPollIVotedOn = 'SPACE_COLLABORATION_POLL_VOTE_CAST_ON_POLL_I_VOTED_ON',
  SpaceCommunicationUpdate = 'SPACE_COMMUNICATION_UPDATE',
  SpaceCommunityCalendarEventComment = 'SPACE_COMMUNITY_CALENDAR_EVENT_COMMENT',
  SpaceCommunityCalendarEventCreated = 'SPACE_COMMUNITY_CALENDAR_EVENT_CREATED',
  SpaceCommunityInvitationUserPlatform = 'SPACE_COMMUNITY_INVITATION_USER_PLATFORM',
  SpaceLeadCommunicationMessage = 'SPACE_LEAD_COMMUNICATION_MESSAGE',
  UserCollaborationCalloutFormResponseReceipt = 'USER_COLLABORATION_CALLOUT_FORM_RESPONSE_RECEIPT',
  UserCommentReply = 'USER_COMMENT_REPLY',
  UserConversationMessageDirect = 'USER_CONVERSATION_MESSAGE_DIRECT',
  UserConversationMessageGroup = 'USER_CONVERSATION_MESSAGE_GROUP',
  UserEmailChangeGlobalAdminNotification = 'USER_EMAIL_CHANGE_GLOBAL_ADMIN_NOTIFICATION',
  UserEmailChangeNewAddressNotification = 'USER_EMAIL_CHANGE_NEW_ADDRESS_NOTIFICATION',
  UserEmailChangeSecuritySignal = 'USER_EMAIL_CHANGE_SECURITY_SIGNAL',
  UserEmailChangeSpaceAdminNotification = 'USER_EMAIL_CHANGE_SPACE_ADMIN_NOTIFICATION',
  UserMentioned = 'USER_MENTIONED',
  UserMessage = 'USER_MESSAGE',
  UserOrganizationAssociateApplicationApproved = 'USER_ORGANIZATION_ASSOCIATE_APPLICATION_APPROVED',
  UserOrganizationAssociateApplicationDeclined = 'USER_ORGANIZATION_ASSOCIATE_APPLICATION_DECLINED',
  UserOrganizationAssociateInvitation = 'USER_ORGANIZATION_ASSOCIATE_INVITATION',
  UserPasswordChangeSecuritySignal = 'USER_PASSWORD_CHANGE_SECURITY_SIGNAL',
  UserSecondFactorChangeSecuritySignal = 'USER_SECOND_FACTOR_CHANGE_SECURITY_SIGNAL',
  UserSignUpWelcome = 'USER_SIGN_UP_WELCOME',
  UserSpaceCommunityApplicationDeclined = 'USER_SPACE_COMMUNITY_APPLICATION_DECLINED',
  UserSpaceCommunityInvitation = 'USER_SPACE_COMMUNITY_INVITATION',
  UserSpaceCommunityJoined = 'USER_SPACE_COMMUNITY_JOINED',
  VirtualAdminSpaceCommunityInvitation = 'VIRTUAL_ADMIN_SPACE_COMMUNITY_INVITATION',
}

/** A categorization of notification type. */
export enum NotificationEventCategory {
  Organization = 'ORGANIZATION',
  Platform = 'PLATFORM',
  SpaceAdmin = 'SPACE_ADMIN',
  SpaceMember = 'SPACE_MEMBER',
  User = 'USER',
  VirtualContributor = 'VIRTUAL_CONTRIBUTOR',
}

export enum NotificationEventInAppState {
  Archived = 'ARCHIVED',
  Read = 'READ',
  Unread = 'UNREAD',
}

export enum NotificationEventPayload {
  OrganizationAssociateActor = 'ORGANIZATION_ASSOCIATE_ACTOR',
  OrganizationAssociateInvitation = 'ORGANIZATION_ASSOCIATE_INVITATION',
  OrganizationMessageDirect = 'ORGANIZATION_MESSAGE_DIRECT',
  OrganizationMessageRoom = 'ORGANIZATION_MESSAGE_ROOM',
  PlatformForumDiscussion = 'PLATFORM_FORUM_DISCUSSION',
  PlatformGlobalRoleChange = 'PLATFORM_GLOBAL_ROLE_CHANGE',
  PlatformUserProfileRemoved = 'PLATFORM_USER_PROFILE_REMOVED',
  Space = 'SPACE',
  SpaceCollaborationCallout = 'SPACE_COLLABORATION_CALLOUT',
  SpaceCollaborationCalloutComment = 'SPACE_COLLABORATION_CALLOUT_COMMENT',
  SpaceCollaborationCalloutPostComment = 'SPACE_COLLABORATION_CALLOUT_POST_COMMENT',
  SpaceCollaborationCalloutReaction = 'SPACE_COLLABORATION_CALLOUT_REACTION',
  SpaceCollaborationPoll = 'SPACE_COLLABORATION_POLL',
  SpaceCommunicationMessageDirect = 'SPACE_COMMUNICATION_MESSAGE_DIRECT',
  SpaceCommunicationUpdate = 'SPACE_COMMUNICATION_UPDATE',
  SpaceCommunityActor = 'SPACE_COMMUNITY_ACTOR',
  SpaceCommunityApplication = 'SPACE_COMMUNITY_APPLICATION',
  SpaceCommunityCalendarEvent = 'SPACE_COMMUNITY_CALENDAR_EVENT',
  SpaceCommunityCalendarEventComment = 'SPACE_COMMUNITY_CALENDAR_EVENT_COMMENT',
  SpaceCommunityInvitation = 'SPACE_COMMUNITY_INVITATION',
  SpaceCommunityInvitationUserPlatform = 'SPACE_COMMUNITY_INVITATION_USER_PLATFORM',
  User = 'USER',
  UserEmailChangeGlobalAdminNotification = 'USER_EMAIL_CHANGE_GLOBAL_ADMIN_NOTIFICATION',
  UserEmailChangeNewAddressNotification = 'USER_EMAIL_CHANGE_NEW_ADDRESS_NOTIFICATION',
  UserEmailChangeSecuritySignal = 'USER_EMAIL_CHANGE_SECURITY_SIGNAL',
  UserMessageDirect = 'USER_MESSAGE_DIRECT',
  UserMessageRoom = 'USER_MESSAGE_ROOM',
  VirtualContributor = 'VIRTUAL_CONTRIBUTOR',
}

export type NotificationEventsFilterInput = {
  /** Return Notifications with a type matching one of the provided types. */
  types?: InputMaybe<Array<NotificationEvent>>;
};

export type NotificationRecipientResult = {
  __typename?: 'NotificationRecipientResult';
  /** The email recipients for the notification. */
  emailRecipients: Array<User>;
  /** The in-app recipients for the notification. */
  inAppRecipients: Array<User>;
  /** The push recipients for the notification. */
  pushRecipients: Array<User>;
  /** The user that triggered the event. */
  triggeredBy?: Maybe<User>;
};

export type NotificationRecipientsInput = {
  /** The type of notification setting to look up recipients for. */
  eventType: NotificationEvent;
  /** The ID of the Organization to use to determine recipients. */
  organizationID?: InputMaybe<Scalars['UUID']['input']>;
  /** The ID of the space to retrieve the recipients for. */
  spaceID?: InputMaybe<Scalars['UUID']['input']>;
  /** The ID of the User that triggered the event. */
  triggeredBy?: InputMaybe<Scalars['UUID']['input']>;
  /** The ID of the specific user recipient for user-related notifications (e.g., invitations, mentions). */
  userID?: InputMaybe<Scalars['UUID']['input']>;
  /** Plural recipient user IDs (e.g. conversation-message events) — resolved via a single OR-combined credentials query. Bounded to at most 100 entries; larger conversations must be fanned out by the caller in bounded batches. */
  userIDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** The ID of the Virtual Contributor to use to determine recipients. */
  virtualContributorID?: InputMaybe<Scalars['UUID']['input']>;
};

export type NotificationSettingInput = {
  /** Enable email notifications for this setting */
  email?: InputMaybe<Scalars['Boolean']['input']>;
  /** Enable in-app notifications for this setting */
  inApp?: InputMaybe<Scalars['Boolean']['input']>;
  /** Enable push notifications for this setting */
  push?: InputMaybe<Scalars['Boolean']['input']>;
};

export enum OpenAiModel {
  Gpt_5 = 'GPT_5',
  Gpt_5_1 = 'GPT_5_1',
  Gpt_5_1Mini = 'GPT_5_1_MINI',
  Gpt_5_2 = 'GPT_5_2',
  Gpt_5_2Pro = 'GPT_5_2_PRO',
  Gpt_5_4 = 'GPT_5_4',
  Gpt_5_4Mini = 'GPT_5_4_MINI',
  Gpt_5_4Nano = 'GPT_5_4_NANO',
  Gpt_5_4Pro = 'GPT_5_4_PRO',
  Gpt_5_5 = 'GPT_5_5',
  Gpt_5_5Pro = 'GPT_5_5_PRO',
  Gpt_5Mini = 'GPT_5_MINI',
  Gpt_5Nano = 'GPT_5_NANO',
  Gpt_5Pro = 'GPT_5_PRO',
  O3 = 'O3',
  O3Mini = 'O3_MINI',
  O3Pro = 'O3_PRO',
  O4Mini = 'O4_MINI',
}

export type Organization = ActorFull &
  Groupable & {
    __typename?: 'Organization';
    /** The account hosted by this Organization. */
    account?: Maybe<Account>;
    /** The Actor representing this User. */
    actor: Actor;
    /** The authorization rules for the Actor */
    authorization?: Maybe<Authorization>;
    /** Organization contact email */
    contactEmail?: Maybe<Scalars['String']['output']>;
    /** The date at which the entity was created. */
    createdDate: Scalars['DateTime']['output'];
    /** The credentials held by this Actor */
    credentials?: Maybe<Array<Credential>>;
    /** Domain name; what is verified, eg. alkem.io */
    domain?: Maybe<Scalars['String']['output']>;
    /** Group defined on this organization. */
    group?: Maybe<UserGroup>;
    /** Groups defined on this organization. */
    groups?: Maybe<Array<UserGroup>>;
    /** Viewer-scoped hosted resources, null if anonymous. Single-profile use. */
    hostedResources?: Maybe<AccountHostedResources>;
    /** The ID of the Actor */
    id: Scalars['UUID']['output'];
    /** Legal name - required if hosting an Space */
    legalEntityName?: Maybe<Scalars['String']['output']>;
    /** Metrics about the activity within this Organization. */
    metrics?: Maybe<Array<Nvp>>;
    /** The viewer's eligibility to apply to, or join, this organization as an associate. */
    myAssociateEligibility: OrganizationAssociateEligibility;
    /** A name identifier of the entity, unique within a given scope. */
    nameID: Scalars['NameID']['output'];
    /** The profile for this Actor. */
    profile?: Maybe<Profile>;
    /** The RoleSet for this Organization. */
    roleSet: RoleSet;
    /** The settings for this Organization. */
    settings: OrganizationSettings;
    /** The StorageAggregator for managing storage buckets in use by this Organization */
    storageAggregator?: Maybe<StorageAggregator>;
    /** The type of Actor */
    type: ActorType;
    /** The date at which the entity was last updated. */
    updatedDate: Scalars['DateTime']['output'];
    verification: OrganizationVerification;
    /** Organization website */
    website?: Maybe<Scalars['String']['output']>;
  };

export type OrganizationGroupArgs = {
  ID: Scalars['UUID']['input'];
};

export type OrganizationApplicationResult = {
  __typename?: 'OrganizationApplicationResult';
  /** The application itself */
  application: Application;
  /** ID for the pending organization application */
  id: Scalars['UUID']['output'];
  /** The organization the application is for */
  organization: Organization;
};

export type OrganizationAssociateEligibility = {
  __typename?: 'OrganizationAssociateEligibility';
  /** Whether the viewer may apply to associate with this organization right now. */
  canApply: Scalars['Boolean']['output'];
  /** Whether the viewer may join this organization directly, with one click (domain match). */
  canJoinDirectly: Scalars['Boolean']['output'];
  /** Why the viewer is (or is not) eligible, precedence-ordered. */
  reason: OrganizationAssociateEligibilityReason;
};

export enum OrganizationAssociateEligibilityReason {
  AlreadyAssociate = 'ALREADY_ASSOCIATE',
  ApplicationsNotAccepted = 'APPLICATIONS_NOT_ACCEPTED',
  ApplicationPending = 'APPLICATION_PENDING',
  ApplyNotGranted = 'APPLY_NOT_GRANTED',
  EligibleToApply = 'ELIGIBLE_TO_APPLY',
  EligibleToJoin = 'ELIGIBLE_TO_JOIN',
  InvitationPending = 'INVITATION_PENDING',
  NotAuthenticated = 'NOT_AUTHENTICATED',
}

export type OrganizationAuthorizationResetInput = {
  /** The identifier of the Organization whose Authorization Policy should be reset. */
  organizationID: Scalars['UUID']['input'];
};

export type OrganizationFilterInput = {
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  displayName?: InputMaybe<Scalars['String']['input']>;
  domain?: InputMaybe<Scalars['String']['input']>;
  nameID?: InputMaybe<Scalars['String']['input']>;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type OrganizationInvitationResult = {
  __typename?: 'OrganizationInvitationResult';
  /** ID for the pending organization invitation */
  id: Scalars['UUID']['output'];
  /** The invitation itself */
  invitation: Invitation;
  /** The organization the invitation is for */
  organization: Organization;
};

export type OrganizationSettings = {
  __typename?: 'OrganizationSettings';
  /** The membership settings for this Organization. */
  membership: OrganizationSettingsMembership;
  /** The privacy settings for this Organization */
  privacy: OrganizationSettingsPrivacy;
  /** The security settings for this Organization. */
  security: OrganizationSettingsSecurity;
};

export type OrganizationSettingsMembership = {
  __typename?: 'OrganizationSettingsMembership';
  /** Allow registered users to apply to associate with this Organization. */
  allowApplications: Scalars['Boolean']['output'];
  /** Allow Spaces to invite this Organization to join them. */
  allowSpaceInvitations: Scalars['Boolean']['output'];
  /** Allow Users with email addresses matching the domain of this Organization to join. */
  allowUsersMatchingDomainToJoin: Scalars['Boolean']['output'];
};

export type OrganizationSettingsPrivacy = {
  __typename?: 'OrganizationSettingsPrivacy';
  /** Allow contribution roles (membership, lead etc) in Spaces to be visible. */
  contributionRolesPubliclyVisible: Scalars['Boolean']['output'];
};

export type OrganizationSettingsSecurity = {
  __typename?: 'OrganizationSettingsSecurity';
  /** Holders of an organization role (owner, admin, associate) must use a second factor. */
  secondFactorRequired: Scalars['Boolean']['output'];
};

export type OrganizationVerification = {
  __typename?: 'OrganizationVerification';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Is this lifecycle in a final state (done). */
  isFinalized: Scalars['Boolean']['output'];
  lifecycle: Lifecycle;
  /** The next events of this Lifecycle. */
  nextEvents: Array<Scalars['String']['output']>;
  /** The current state of this Lifecycle. */
  state: Scalars['String']['output'];
  /** Organization verification type */
  status: OrganizationVerificationEnum;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum OrganizationVerificationEnum {
  NotVerified = 'NOT_VERIFIED',
  VerifiedManualAttestation = 'VERIFIED_MANUAL_ATTESTATION',
}

export type OrganizationVerificationEventInput = {
  eventName: Scalars['String']['input'];
  organizationVerificationID: Scalars['UUID']['input'];
};

export type OrganizationsInRolesResponse = {
  __typename?: 'OrganizationsInRolesResponse';
  organizations: Array<Organization>;
  role: RoleName;
};

export type OryConfig = {
  __typename?: 'OryConfig';
  /** Ory Issuer. */
  issuer: Scalars['String']['output'];
  /** Ory Kratos Public Base URL. Used by all Kratos Public Clients. */
  kratosPublicBaseURL: Scalars['String']['output'];
};

export type PageInfo = {
  __typename?: 'PageInfo';
  /** The last cursor of the page result */
  endCursor?: Maybe<Scalars['String']['output']>;
  /** Indicate whether more items exist after the returned ones */
  hasNextPage: Scalars['Boolean']['output'];
  /** Indicate whether more items exist before the returned ones */
  hasPreviousPage: Scalars['Boolean']['output'];
  /** The first cursor of the page result */
  startCursor?: Maybe<Scalars['String']['output']>;
};

export type PaginatedCalloutFormResponses = {
  __typename?: 'PaginatedCalloutFormResponses';
  pageInfo: PageInfo;
  responses: Array<CalloutFormResponse>;
  total: Scalars['Float']['output'];
};

export type PaginatedInAppNotifications = {
  __typename?: 'PaginatedInAppNotifications';
  inAppNotifications: Array<InAppNotification>;
  pageInfo: PageInfo;
  total: Scalars['Float']['output'];
};

export type PaginatedInnovationPacks = {
  __typename?: 'PaginatedInnovationPacks';
  innovationPacks: Array<InnovationPack>;
  pageInfo: PageInfo;
  total: Scalars['Float']['output'];
};

export type PaginatedLibraryTemplateResults = {
  __typename?: 'PaginatedLibraryTemplateResults';
  pageInfo: PageInfo;
  templateResults: Array<TemplateResult>;
  total: Scalars['Float']['output'];
};

export type PaginatedOrganization = {
  __typename?: 'PaginatedOrganization';
  organization: Array<Organization>;
  pageInfo: PageInfo;
  total: Scalars['Float']['output'];
};

export type PaginatedSpaces = {
  __typename?: 'PaginatedSpaces';
  pageInfo: PageInfo;
  spaces: Array<Space>;
  total: Scalars['Float']['output'];
};

export type PaginatedUsers = {
  __typename?: 'PaginatedUsers';
  pageInfo: PageInfo;
  total: Scalars['Float']['output'];
  users: Array<User>;
};

export type PaginatedVirtualContributor = {
  __typename?: 'PaginatedVirtualContributor';
  pageInfo: PageInfo;
  total: Scalars['Float']['output'];
  virtualContributors: Array<VirtualContributor>;
};

export type Platform = {
  __typename?: 'Platform';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** Alkemio configuration. Provides configuration to external services in the Alkemio ecosystem. */
  configuration: Config;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The Forum for the platform */
  forum: Forum;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Details about the current Innovation Hub you are in. */
  innovationHub?: Maybe<InnovationHub>;
  /** The latest release discussion. */
  latestReleaseDiscussion?: Maybe<LatestReleaseDiscussion>;
  /** The Innovation Library for the platform */
  library: Library;
  /** The Licensing in use by the platform. */
  licensingFramework: Licensing;
  messaging?: Maybe<Messaging>;
  /** Alkemio Services Metadata. */
  metadata: Metadata;
  /** The RoleSet for this Platform. */
  roleSet: RoleSet;
  /** The settings of the Platform. */
  settings: PlatformSettings;
  /** The StorageAggregator with documents in use by Users + Organizations on the Platform. */
  storageAggregator: StorageAggregator;
  /** The TemplatesManager in use by the Platform */
  templatesManager?: Maybe<TemplatesManager>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Whether the current user may use the web AI assistant (the ACCESS_VIRTUAL_ASSISTANT privilege, 004-web-ai-assistant). client-web reads this to gate every assistant UI cue. */
  virtualAssistantAccess: Scalars['Boolean']['output'];
  /** The mappings of well-known Virtual Contributors to their UUIDs. */
  wellKnownVirtualContributors: PlatformWellKnownVirtualContributors;
};

export type PlatformInnovationHubArgs = {
  id?: InputMaybe<Scalars['UUID']['input']>;
  subdomain?: InputMaybe<Scalars['String']['input']>;
};

export type PlatformAccessRole = {
  __typename?: 'PlatformAccessRole';
  /** The privileges to be granted for this Platform Access Role. */
  grantedPrivileges: Array<AuthorizationPrivilege>;
  /** The role name for this Platform Access Role. */
  roleName: RoleName;
};

export type PlatformAdminCommunicationQueryResults = {
  __typename?: 'PlatformAdminCommunicationQueryResults';
  /** All Users that are members of a given room */
  adminCommunicationMembership: CommunicationAdminMembershipResult;
  /** Usage of the messaging platform that are not tied to the domain model. */
  adminCommunicationOrphanedUsage: CommunicationAdminOrphanedUsageResult;
};

export type PlatformAdminCommunicationQueryResultsAdminCommunicationMembershipArgs = {
  communicationData: CommunicationAdminMembershipInput;
};

export type PlatformAdminIdentityQueryResults = {
  __typename?: 'PlatformAdminIdentityQueryResults';
  /** Get identities from Kratos with optional filtering. */
  identities: Array<KratosIdentity>;
};

export type PlatformAdminIdentityQueryResultsIdentitiesArgs = {
  filter?: InputMaybe<IdentityVerificationStatusFilter>;
};

export type PlatformAdminQueryResults = {
  __typename?: 'PlatformAdminQueryResults';
  /** Retrieve all Accounts on the Platform. This is only available to Platform Admins. */
  accounts: Array<Account>;
  /** Lookup Communication related information. */
  communication: PlatformAdminCommunicationQueryResults;
  /** Lookup Identity related information. */
  identity: PlatformAdminIdentityQueryResults;
  /** Retrieve all Innovation Hubs on the Platform. This is only available to Platform Admins. */
  innovationHubs: Array<InnovationHub>;
  /** Retrieve all Innovation Packs on the Platform. This is only available to Platform Admins. */
  innovationPacks: Array<InnovationPack>;
  /** The most recent email-change audit entry for the named subject user. Returns null if no audit entry exists. */
  latestUserEmailChangeAuditEntry?: Maybe<UserEmailChangeAuditEntry>;
  /** MCP API keys belonging to the named user. Platform Users Admin only. Keys bound to a system actor are never returned. */
  mcpApiKeys: Array<McpApiKey>;
  /** Retrieve all Organizations on the Platform. This is only available to Platform Admins. */
  organizations: PaginatedOrganization;
  /** Retrieve all Spaces on the Platform. This is only available to Platform Admins. */
  spaces: Array<Space>;
  /** Paginated email-change audit-entry history for the named subject user, ordered by timestamp descending. Cursor pagination per docs/Pagination.md. */
  userEmailChangeAuditEntries: UserEmailChangeAuditEntries;
  /** Retrieve all Users on the Platform. This is only available to Platform Admins. */
  users: PaginatedUsers;
  /** The singleton virtual-assistant actor, including its current admin capability grant and ID. Only available to Platform Operations Admins; the discovery path for updateAssistantActorCapabilities. */
  virtualAssistant: VirtualAssistant;
  /** Retrieve all Virtual Contributors on the Platform. This is only available to Platform Admins. */
  virtualContributors: Array<VirtualContributor>;
};

export type PlatformAdminQueryResultsInnovationPacksArgs = {
  queryData?: InputMaybe<InnovationPacksInput>;
};

export type PlatformAdminQueryResultsLatestUserEmailChangeAuditEntryArgs = {
  userID: Scalars['UUID']['input'];
};

export type PlatformAdminQueryResultsMcpApiKeysArgs = {
  userID: Scalars['UUID']['input'];
};

export type PlatformAdminQueryResultsOrganizationsArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<OrganizationFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<OrganizationVerificationEnum>;
};

export type PlatformAdminQueryResultsSpacesArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  filter?: InputMaybe<SpaceFilterInput>;
};

export type PlatformAdminQueryResultsUserEmailChangeAuditEntriesArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  before?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Float']['input']>;
  last?: InputMaybe<Scalars['Float']['input']>;
  userID: Scalars['UUID']['input'];
};

export type PlatformAdminQueryResultsUsersArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<UserFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
  withTags?: InputMaybe<Scalars['Boolean']['input']>;
};

export type PlatformAdminQueryResultsVirtualContributorsArgs = {
  filter?: InputMaybe<ActorFilterInput>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export type PlatformFeatureFlag = {
  __typename?: 'PlatformFeatureFlag';
  /** Is this feature flag enabled? */
  enabled: Scalars['Boolean']['output'];
  /** The name of the feature flag */
  name: PlatformFeatureFlagName;
};

export enum PlatformFeatureFlagName {
  Communications = 'COMMUNICATIONS',
  CommunicationsDiscussions = 'COMMUNICATIONS_DISCUSSIONS',
  GuidenceEngine = 'GUIDENCE_ENGINE',
  LandingPage = 'LANDING_PAGE',
  Memo = 'MEMO',
  Notifications = 'NOTIFICATIONS',
  Subscriptions = 'SUBSCRIPTIONS',
  Whiteboards = 'WHITEBOARDS',
}

export type PlatformIntegrationSettings = {
  __typename?: 'PlatformIntegrationSettings';
  /** The list of allowed URLs for iFrames within Markdown content. */
  iframeAllowedUrls: Array<Scalars['String']['output']>;
  /** List of fully-qualified email addresses blocked from receiving notifications */
  notificationEmailBlacklist: Array<Scalars['String']['output']>;
};

export type PlatformInvitation = {
  __typename?: 'PlatformInvitation';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The User who created the platformInvitation. */
  createdBy: User;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The email address of the external user being invited */
  email: Scalars['String']['output'];
  firstName?: Maybe<Scalars['String']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  lastName?: Maybe<Scalars['String']['output']>;
  /** The platform role the user will receive when they sign up */
  platformRole?: Maybe<RoleName>;
  /** Whether a new user profile has been created. */
  profileCreated: Scalars['Boolean']['output'];
  /** Additional roles to assign to the Actor, in addition to the entry Role. */
  roleSetExtraRoles: Array<RoleName>;
  /** Whether to also add the invited user to the parent community. */
  roleSetInvitedToParent: Scalars['Boolean']['output'];
  /** Optional language the inviter expects the invitee to prefer; recorded per invitation. */
  suggestedLanguage?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  welcomeMessage?: Maybe<Scalars['String']['output']>;
};

export type PlatformLocations = {
  __typename?: 'PlatformLocations';
  /** URL to a page about the platform */
  about: Scalars['String']['output'];
  /** URL where users can get tips and tricks */
  aup: Scalars['String']['output'];
  /** URL to the blog of the platform */
  blog: Scalars['String']['output'];
  /** URL where users can see the community forum */
  community: Scalars['String']['output'];
  /** URL for the link Contact in the HomePage and to create a new space with Enterprise plan */
  contactsupport: Scalars['String']['output'];
  /** URL for the documentation site */
  documentation: Scalars['String']['output'];
  /** Main domain of the environment */
  domain: Scalars['String']['output'];
  /** Name of the environment */
  environment: Scalars['String']['output'];
  /** URL to a form for providing feedback */
  feedback: Scalars['String']['output'];
  /** URL to latest forum release discussion where users can get information about the latest release */
  forumreleases: Scalars['String']['output'];
  /** URL for the link Foundation in the HomePage of the application */
  foundation: Scalars['String']['output'];
  /** URL where users can get help */
  help: Scalars['String']['output'];
  /** URL for the link Impact in the HomePage of the application */
  impact: Scalars['String']['output'];
  /** URL to a page about the innovation library */
  innovationLibrary: Scalars['String']['output'];
  /** URL to a page about the collaboration tools */
  inspiration: Scalars['String']['output'];
  /** URL to the landing page of the platform */
  landing: Scalars['String']['output'];
  /** URL where new users can get onboarding help */
  newuser: Scalars['String']['output'];
  /** URL for the link Opensource in the HomePage of the application */
  opensource: Scalars['String']['output'];
  /** URL to the privacy policy for the platform */
  privacy: Scalars['String']['output'];
  /** URL where users can get information about previous releases */
  releases: Scalars['String']['output'];
  /** URL to the security policy for the platform */
  security: Scalars['String']['output'];
  /** URL where users can get support for the platform */
  support: Scalars['String']['output'];
  /** URL for the link Contact in the HomePage to switch between plans */
  switchplan: Scalars['String']['output'];
  /** URL to the terms of usage for the platform */
  terms: Scalars['String']['output'];
  /** URL where users can get tips and tricks */
  tips: Scalars['String']['output'];
};

export type PlatformRolesAccess = {
  __typename?: 'PlatformRolesAccess';
  /** The platform roles with their associated privileges. */
  roles: Array<PlatformAccessRole>;
};

export type PlatformSettings = {
  __typename?: 'PlatformSettings';
  /** The integration settings for this Platform */
  integration: PlatformIntegrationSettings;
  /** The second-factor rule for platform roles. Null unless the reader holds the platform-settings privilege. */
  security?: Maybe<PlatformSettingsSecurity>;
};

export type PlatformSettingsSecurity = {
  __typename?: 'PlatformSettingsSecurity';
  /** Holders of a Platform … role must use a second factor. */
  secondFactorRequiredForPlatformRoles: Scalars['Boolean']['output'];
  /** When the rule was last switched on; null while it has never been on. */
  secondFactorRequiredForPlatformRolesSince?: Maybe<Scalars['DateTime']['output']>;
};

export type PlatformWellKnownVirtualContributorMapping = {
  __typename?: 'PlatformWellKnownVirtualContributorMapping';
  /** The UUID of the Virtual Contributor. */
  virtualContributorID: Scalars['UUID']['output'];
  /** The well-known identifier for the Virtual Contributor. */
  wellKnown: VirtualContributorWellKnown;
};

export type PlatformWellKnownVirtualContributors = {
  __typename?: 'PlatformWellKnownVirtualContributors';
  /** The mappings of well-known Virtual Contributors to their UUIDs. */
  mappings: Array<PlatformWellKnownVirtualContributorMapping>;
};

export type Poll = {
  __typename?: 'Poll';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** Whether the current user can see detailed results (visibility gate passed). */
  canSeeDetailedResults: Scalars['Boolean']['output'];
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** [Future] Date/time after which the poll automatically closes. Always null in this iteration. */
  deadline?: Maybe<Scalars['DateTime']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The current user's vote on this poll, or null if the current user has not voted. */
  myVote?: Maybe<PollVote>;
  /** The selectable options for this poll, always ordered by sortOrder ascending. */
  options: Array<PollOption>;
  /** Configuration settings for this poll (immutable after creation). */
  settings: PollSettings;
  /** Current lifecycle status of this poll. Always OPEN in this iteration; CLOSED reserved for future use. */
  status: PollStatus;
  /** Poll title. */
  title: Scalars['String']['output'];
  /** Total number of votes cast on this poll. Null when resultsVisibility = HIDDEN and the current user has not voted. */
  totalVotes?: Maybe<Scalars['Int']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

/** The type of event that occurred on a poll. */
export enum PollEventType {
  PollOptionsChanged = 'POLL_OPTIONS_CHANGED',
  PollStatusChanged = 'POLL_STATUS_CHANGED',
  PollVoteUpdated = 'POLL_VOTE_UPDATED',
}

export type PollOption = {
  __typename?: 'PollOption';
  createdDate: Scalars['DateTime']['output'];
  id: Scalars['UUID']['output'];
  /** Position of this option in the creation order (used for tie-breaking in results). */
  sortOrder: Scalars['Int']['output'];
  text: Scalars['String']['output'];
  updatedDate: Scalars['DateTime']['output'];
  /** Number of votes this option has received. Null when results are hidden or resultsDetail = PERCENTAGE. */
  voteCount?: Maybe<Scalars['Int']['output']>;
  /** Percentage of total votes this option has received (0–100). Null when results are hidden or resultsDetail = COUNT. Null when totalVotes = 0. */
  votePercentage?: Maybe<Scalars['Float']['output']>;
  /** List of space members who voted for this option. Null when results are hidden or resultsDetail is not FULL. */
  voters?: Maybe<Array<User>>;
};

export type PollOptionsChangedSubscriptionResult = {
  __typename?: 'PollOptionsChangedSubscriptionResult';
  /** The updated Poll. Fields are filtered per subscriber's visibility context. */
  poll: Poll;
  /** The type of poll event. */
  pollEventType: PollEventType;
};

/** Controls the level of detail shown in poll results. */
export enum PollResultsDetail {
  /** Vote count per option; no voter identities. */
  Count = 'COUNT',
  /** Counts and voter list per option — fully transparent (default). */
  Full = 'FULL',
  /** Only percentage per option; no vote counts or voter identities. */
  Percentage = 'PERCENTAGE',
}

/** Controls when poll results become visible to voters. */
export enum PollResultsVisibility {
  /** Results hidden until the viewer has cast their own vote. */
  Hidden = 'HIDDEN',
  /** Only the total vote count is shown before voting; details (depending on PollResultsDetail) become available after voting. */
  TotalOnly = 'TOTAL_ONLY',
  /** Full results always visible regardless of whether the viewer has voted (default). */
  Visible = 'VISIBLE',
}

export type PollSettings = {
  __typename?: 'PollSettings';
  /** Whether users with CONTRIBUTE privilege can add new options to the poll. Immutable after poll creation. Default: false. */
  allowContributorsAddOptions: Scalars['Boolean']['output'];
  /** Maximum number of options a voter may select (0 = unlimited). Immutable after poll creation. */
  maxResponses: Scalars['Int']['output'];
  /** Minimum number of options a voter must select (≥ 1). Immutable after poll creation. */
  minResponses: Scalars['Int']['output'];
  /** Controls how much detail is shown in results. Immutable after poll creation. */
  resultsDetail: PollResultsDetail;
  /** Controls when results become visible to voters. Immutable after poll creation. */
  resultsVisibility: PollResultsVisibility;
};

export type PollSettingsData = {
  __typename?: 'PollSettingsData';
  /** Whether voters can add new options to the poll. Defaults to false. */
  allowContributorsAddOptions?: Maybe<Scalars['Boolean']['output']>;
  /** Maximum selections allowed. Defaults to 1. Set to 0 for unlimited. */
  maxResponses?: Maybe<Scalars['Int']['output']>;
  /** Minimum selections required. Defaults to 1. */
  minResponses?: Maybe<Scalars['Int']['output']>;
  /** How much detail is shown. Defaults to FULL. */
  resultsDetail?: Maybe<PollResultsDetail>;
  /** When results become visible. Defaults to VISIBLE. */
  resultsVisibility?: Maybe<PollResultsVisibility>;
};

export type PollSettingsInput = {
  /** Whether voters can add new options to the poll. Defaults to false. */
  allowContributorsAddOptions?: InputMaybe<Scalars['Boolean']['input']>;
  /** Maximum selections allowed. Defaults to 1. Set to 0 for unlimited. */
  maxResponses?: InputMaybe<Scalars['Int']['input']>;
  /** Minimum selections required. Defaults to 1. */
  minResponses?: InputMaybe<Scalars['Int']['input']>;
  /** How much detail is shown. Defaults to FULL. */
  resultsDetail?: InputMaybe<PollResultsDetail>;
  /** When results become visible. Defaults to VISIBLE. */
  resultsVisibility?: InputMaybe<PollResultsVisibility>;
};

/** Lifecycle status of a Poll. OPEN allows voting and option management; CLOSED prevents all state-mutating operations. */
export enum PollStatus {
  Closed = 'CLOSED',
  Open = 'OPEN',
}

export type PollVote = {
  __typename?: 'PollVote';
  /** ID of the user who cast this vote. */
  createdBy: Scalars['UUID']['output'];
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The options selected in this vote. */
  selectedOptions: Array<PollOption>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type PollVoteUpdatedSubscriptionResult = {
  __typename?: 'PollVoteUpdatedSubscriptionResult';
  /** The updated Poll. Fields are filtered per subscriber's visibility context. */
  poll: Poll;
  /** The type of poll event. */
  pollEventType: PollEventType;
};

export type Post = {
  __typename?: 'Post';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The comments on this Post. */
  comments: Room;
  /** The user that created this Post */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The Profile for this Post. */
  profile: Profile;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type Profile = {
  __typename?: 'Profile';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** A description of the entity associated with this profile. */
  description?: Maybe<Scalars['Markdown']['output']>;
  /** The display name. */
  displayName: Scalars['String']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The location for this Profile. */
  location?: Maybe<Location>;
  /** A list of URLs to relevant information. */
  references?: Maybe<Array<Reference>>;
  /** The storage bucket for this Profile. */
  storageBucket: StorageBucket;
  /** The tagline for this entity. */
  tagline?: Maybe<Scalars['String']['output']>;
  /** The default or named tagset. */
  tagset?: Maybe<Tagset>;
  /** A list of named tagsets, each of which has a list of tags. */
  tagsets?: Maybe<Array<Tagset>>;
  /** A type of entity that this Profile is being used with. */
  type?: Maybe<ProfileType>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The URL at which this profile can be viewed. */
  url: Scalars['String']['output'];
  /** A particular type of visual for this Profile. */
  visual?: Maybe<Visual>;
  /** A list of visuals for this Profile. */
  visuals: Array<Visual>;
};

export type ProfileTagsetArgs = {
  tagsetName?: InputMaybe<TagsetReservedName>;
};

export type ProfileVisualArgs = {
  type: VisualType;
};

export enum ProfileType {
  Account = 'ACCOUNT',
  CalendarEvent = 'CALENDAR_EVENT',
  CalloutFraming = 'CALLOUT_FRAMING',
  CollaboraDocument = 'COLLABORA_DOCUMENT',
  CommunityGuidelines = 'COMMUNITY_GUIDELINES',
  ContributionLink = 'CONTRIBUTION_LINK',
  Discussion = 'DISCUSSION',
  InnovationFlow = 'INNOVATION_FLOW',
  InnovationHub = 'INNOVATION_HUB',
  InnovationPack = 'INNOVATION_PACK',
  KnowledgeBase = 'KNOWLEDGE_BASE',
  Memo = 'MEMO',
  Organization = 'ORGANIZATION',
  Post = 'POST',
  Space = 'SPACE',
  SpaceAbout = 'SPACE_ABOUT',
  Template = 'TEMPLATE',
  User = 'USER',
  UserGroup = 'USER_GROUP',
  VirtualContributor = 'VIRTUAL_CONTRIBUTOR',
  VirtualPersona = 'VIRTUAL_PERSONA',
  Whiteboard = 'WHITEBOARD',
}

export type PromptGraph = {
  __typename?: 'PromptGraph';
  edges?: Maybe<Array<PromptGraphEdge>>;
  end?: Maybe<Scalars['String']['output']>;
  nodes?: Maybe<Array<PromptGraphNode>>;
  start?: Maybe<Scalars['String']['output']>;
  state?: Maybe<PromptGraphDataStruct>;
};

export type PromptGraphDataPoint = {
  __typename?: 'PromptGraphDataPoint';
  description?: Maybe<Scalars['String']['output']>;
  items?: Maybe<PromptGraphDataStruct>;
  name: Scalars['String']['output'];
  optional?: Maybe<Scalars['Boolean']['output']>;
  type?: Maybe<Scalars['String']['output']>;
};

export type PromptGraphDataPointInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  items?: InputMaybe<PromptGraphDataStructInput>;
  name: Scalars['String']['input'];
  optional?: InputMaybe<Scalars['Boolean']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
};

export type PromptGraphDataStruct = {
  __typename?: 'PromptGraphDataStruct';
  properties?: Maybe<Array<PromptGraphDataPoint>>;
  title?: Maybe<Scalars['String']['output']>;
  type?: Maybe<Scalars['String']['output']>;
};

export type PromptGraphDataStructInput = {
  properties?: InputMaybe<Array<PromptGraphDataPointInput>>;
  title?: InputMaybe<Scalars['String']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
};

export type PromptGraphDefinition = {
  __typename?: 'PromptGraphDefinition';
  edges?: Maybe<Array<PromptGraphDefinitionEdge>>;
  end?: Maybe<Scalars['String']['output']>;
  nodes?: Maybe<Array<PromptGraphDefinitionNode>>;
  start?: Maybe<Scalars['String']['output']>;
  state?: Maybe<PromptGraphDefinitionDataStruct>;
};

export type PromptGraphDefinitionDataPoint = {
  __typename?: 'PromptGraphDefinitionDataPoint';
  description?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  optional?: Maybe<Scalars['Boolean']['output']>;
  type?: Maybe<Scalars['String']['output']>;
};

export type PromptGraphDefinitionDataStruct = {
  __typename?: 'PromptGraphDefinitionDataStruct';
  properties?: Maybe<Array<PromptGraphDefinitionDataPoint>>;
  title?: Maybe<Scalars['String']['output']>;
  type?: Maybe<Scalars['String']['output']>;
};

export type PromptGraphDefinitionEdge = {
  __typename?: 'PromptGraphDefinitionEdge';
  from?: Maybe<Scalars['String']['output']>;
  to?: Maybe<Scalars['String']['output']>;
};

export type PromptGraphDefinitionNode = {
  __typename?: 'PromptGraphDefinitionNode';
  input_variables?: Maybe<Array<Scalars['String']['output']>>;
  name: Scalars['String']['output'];
  output?: Maybe<PromptGraphDefinitionDataStruct>;
  prompt?: Maybe<Scalars['String']['output']>;
  system: Scalars['Boolean']['output'];
};

export type PromptGraphEdge = {
  __typename?: 'PromptGraphEdge';
  from?: Maybe<Scalars['String']['output']>;
  to?: Maybe<Scalars['String']['output']>;
};

export type PromptGraphEdgeInput = {
  from?: InputMaybe<Scalars['String']['input']>;
  to?: InputMaybe<Scalars['String']['input']>;
};

export type PromptGraphInput = {
  edges?: InputMaybe<Array<PromptGraphEdgeInput>>;
  end?: InputMaybe<Scalars['String']['input']>;
  nodes?: InputMaybe<Array<PromptGraphNodeInput>>;
  start?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<PromptGraphDataStructInput>;
};

export type PromptGraphNode = {
  __typename?: 'PromptGraphNode';
  input_variables?: Maybe<Array<Scalars['String']['output']>>;
  name: Scalars['String']['output'];
  output?: Maybe<PromptGraphDataStruct>;
  prompt?: Maybe<Scalars['String']['output']>;
  system: Scalars['Boolean']['output'];
};

export type PromptGraphNodeInput = {
  input_variables?: InputMaybe<Array<Scalars['String']['input']>>;
  name: Scalars['String']['input'];
  output?: InputMaybe<PromptGraphDataStructInput>;
  prompt?: InputMaybe<Scalars['String']['input']>;
  system: Scalars['Boolean']['input'];
};

export type PruneInAppNotificationAdminResult = {
  __typename?: 'PruneInAppNotificationAdminResult';
  /** The number of InAppNotifications that were removed due to exceeding the maximum allowed per user. */
  removedCountExceedingUserLimit: Scalars['Int']['output'];
  /** The number of InAppNotifications that were removed due to being outside the retention period. */
  removedCountOutsideRetentionPeriod: Scalars['Int']['output'];
};

/** Represents a user's push notification subscription for a specific device/browser. */
export type PushSubscription = {
  __typename?: 'PushSubscription';
  /** When this subscription was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Unique identifier for this subscription. */
  id: Scalars['UUID']['output'];
  /** Last time a notification was successfully delivered to this subscription. */
  lastActiveDate?: Maybe<Scalars['DateTime']['output']>;
  /** Current status of the subscription. */
  status: PushSubscriptionStatus;
  /** Browser/device user agent string for display purposes. */
  userAgent?: Maybe<Scalars['String']['output']>;
};

/** Status of a push notification subscription. */
export enum PushSubscriptionStatus {
  Active = 'ACTIVE',
  Disabled = 'DISABLED',
  Expired = 'EXPIRED',
}

export type Query = {
  __typename?: 'Query';
  /** Activity events related to the current user. */
  activityFeed: ActivityFeed;
  /** Activity events related to the current user grouped by Activity type and resource. */
  activityFeedGrouped: Array<ActivityLogEntry>;
  /** Retrieve the ActivityLog for the specified Collaboration */
  activityLogOnCollaboration: Array<ActivityLogEntry>;
  /** Get an Actor by ID. Returns null if not found. */
  actor?: Maybe<ActorFull>;
  /** All Actors that hold credentials matching the supplied criteria. */
  actorsWithCredential: Array<ActorFull>;
  /** Get all unverified identities from Kratos. */
  adminIdentitiesUnverified: Array<KratosIdentity>;
  /** Alkemio AiServer */
  aiServer: AiServer;
  /** Retrieves the editor URL for the specified CollaboraDocument. */
  collaboraEditorUrl: CollaboraEditorUrlResult;
  /** Whether the WOPI save service backing this CollaboraDocument is currently reachable. A side-effect-free health check — unlike collaboraEditorUrl it issues no access token and records no analytics — used to surface a save-path outage in the editor. */
  collaboraServiceAvailable: Scalars['Boolean']['output'];
  /** Active Spaces only, order by most active in the past X days. */
  exploreSpaces: Array<Space>;
  /** Allow creation of inputs based on existing entities in the domain model */
  inputCreator: InputCreatorQueryResults;
  /** Allow direct lookup of entities from the domain model */
  lookup: LookupQueryResults;
  /** Allow direct lookup of entities using their NameIDs */
  lookupByName: LookupByNameQueryResults;
  /** Information about the current authenticated user */
  me: MeQueryResults;
  /** Returns the current user's push notification subscriptions (active and disabled). Requires authentication. */
  myPushSubscriptions: Array<PushSubscription>;
  /** The notificationRecipients for the provided event on the given entity. */
  notificationRecipients: NotificationRecipientResult;
  /** A particular Organization */
  organization: Organization;
  /** The Organizations on this platform */
  organizations: Array<Organization>;
  /** The Organizations on this platform in paginated format */
  organizationsPaginated: PaginatedOrganization;
  /** Alkemio Platform */
  platform: Platform;
  /** Allow looking up of information for Platform administration. */
  platformAdmin: PlatformAdminQueryResults;
  /** The enumerable assistant capability surface (one per MCP tool), with each tool classified READ / WRITE_ADDITIVE / WRITE_DESTRUCTIVE. */
  platformCapabilities: Array<AssistantCapability>;
  /** Get the list of restricted space names. */
  restrictedSpaceNames: Array<Scalars['String']['output']>;
  /** The roles that the specified Organization has. */
  rolesOrganization: ActorRoles;
  /** The roles that that the specified User has. */
  rolesUser: ActorRoles;
  /** The roles that the specified VirtualContributor has. */
  rolesVirtualContributor: ActorRoles;
  /** Search the platform for terms supplied */
  search: ISearchResults;
  /** A Memo signing attempt belonging to the current actor. */
  signingAttempt: MemoSignature;
  /** The Spaces on this platform; If accessed through an Innovation Hub will return ONLY the Spaces defined in it. */
  spaces: Array<Space>;
  /** The Spaces on this platform */
  spacesPaginated: PaginatedSpaces;
  /** Information about a specific task */
  task: Task;
  /** All tasks with filtering applied */
  tasks: Array<Task>;
  /** Allow resolving of a URL into a set of IDs. */
  urlResolver: UrlResolverQueryResults;
  /** A particular user, identified by the ID or by email */
  user: User;
  /** The users who have profiles on this platform */
  users: Array<User>;
  /** The users who have profiles on this platform */
  usersPaginated: PaginatedUsers;
  /** All Users that hold credentials matching the supplied criteria. */
  usersWithAuthorizationCredential: Array<User>;
  /** Returns the VAPID public key needed by clients to subscribe to push notifications. Returns null if push notifications are not enabled on this server. */
  vapidPublicKey?: Maybe<Scalars['String']['output']>;
  /** Checks the stored integrity of a signed Memo copy. */
  verifyMemoSignature: MemoSignatureVerificationStatus;
  /** A particular VirtualContributor */
  virtualContributor: VirtualContributor;
  /** The VirtualContributors on this platform; only accessible to platform admins */
  virtualContributors: Array<VirtualContributor>;
};

export type QueryActivityFeedArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  args?: InputMaybe<ActivityFeedQueryArgs>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryActivityFeedGroupedArgs = {
  args?: InputMaybe<ActivityFeedGroupedQueryArgs>;
};

export type QueryActivityLogOnCollaborationArgs = {
  queryData: ActivityLogInput;
};

export type QueryActorArgs = {
  id: Scalars['UUID']['input'];
};

export type QueryActorsWithCredentialArgs = {
  credentialType: CredentialType;
  resourceID?: InputMaybe<Scalars['UUID']['input']>;
};

export type QueryCollaboraEditorUrlArgs = {
  collaboraDocumentID: Scalars['UUID']['input'];
};

export type QueryCollaboraServiceAvailableArgs = {
  collaboraDocumentID: Scalars['UUID']['input'];
};

export type QueryExploreSpacesArgs = {
  options?: InputMaybe<ExploreSpacesInput>;
};

export type QueryNotificationRecipientsArgs = {
  eventData: NotificationRecipientsInput;
};

export type QueryOrganizationArgs = {
  ID: Scalars['UUID']['input'];
};

export type QueryOrganizationsArgs = {
  filter?: InputMaybe<ActorFilterInput>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export type QueryOrganizationsPaginatedArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<OrganizationFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
  status?: InputMaybe<OrganizationVerificationEnum>;
};

export type QueryRolesOrganizationArgs = {
  rolesData: RolesActorInput;
};

export type QueryRolesUserArgs = {
  rolesData: RolesActorInput;
};

export type QueryRolesVirtualContributorArgs = {
  rolesData: RolesActorInput;
};

export type QuerySearchArgs = {
  searchData: SearchInput;
};

export type QuerySigningAttemptArgs = {
  ID: Scalars['UUID']['input'];
};

export type QuerySpacesArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  filter?: InputMaybe<SpaceFilterInput>;
};

export type QuerySpacesPaginatedArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<SpaceFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryTaskArgs = {
  id: Scalars['UUID']['input'];
};

export type QueryTasksArgs = {
  status?: InputMaybe<TaskStatus>;
};

export type QueryUrlResolverArgs = {
  url: Scalars['String']['input'];
};

export type QueryUserArgs = {
  ID: Scalars['UUID']['input'];
};

export type QueryUsersArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  filter?: InputMaybe<ActorFilterInput>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export type QueryUsersPaginatedArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<UserFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
  withTags?: InputMaybe<Scalars['Boolean']['input']>;
};

export type QueryUsersWithAuthorizationCredentialArgs = {
  credentialsCriteriaData: UsersWithAuthorizationCredentialInput;
};

export type QueryVerifyMemoSignatureArgs = {
  verificationData: MemoSignatureVerifyInput;
};

export type QueryVirtualContributorArgs = {
  ID: Scalars['UUID']['input'];
};

export type QueryVirtualContributorsArgs = {
  filter?: InputMaybe<ActorFilterInput>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export type Question = {
  __typename?: 'Question';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  name: Scalars['String']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  value: Scalars['String']['output'];
};

/** A reaction to a message. */
export type Reaction = {
  __typename?: 'Reaction';
  /** The reaction Emoji */
  emoji: Scalars['Emoji']['output'];
  /** The id for the reaction. */
  id: Scalars['MessageID']['output'];
  /** The user that reacted */
  sender?: Maybe<User>;
  /** The server timestamp in UTC */
  timestamp: Scalars['Float']['output'];
};

export type Reference = {
  __typename?: 'Reference';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Description of this reference */
  description?: Maybe<Scalars['String']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Name of the reference, e.g. Linkedin, Twitter etc. */
  name: Scalars['String']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** URI of the reference */
  uri: Scalars['String']['output'];
};

export type RefreshVirtualContributorBodyOfKnowledgeInput = {
  /** The ID of the Virtual Contributor to update. */
  virtualContributorID: Scalars['UUID']['input'];
};

export type RegisterDevicePushTokenInput = {
  /** The native platform of the device: 'ios' or 'android'. */
  platform: Scalars['String']['input'];
  /** The native push token for this device (FCM registration token on Android, APNs device token on iOS). */
  token: Scalars['String']['input'];
};

export type RelayPaginatedSpace = ActorFull & {
  __typename?: 'RelayPaginatedSpace';
  /** About this space. */
  about: SpaceAbout;
  /** The Account that this Space is part of. */
  account: Account;
  /** Spaces of THIS Space's account, at any level, on which the current actor holds READ - candidates for a Spaces callout's manual selection. READ, not READ_ABOUT: for a level-zero Space READ_ABOUT is granted to every actor including anonymous, so a READ_ABOUT filter would return the account's whole level-zero set to anyone. Capped at 500 as an unordered resource bound - no order is guaranteed and the picker sorts by ancestor path. Requires UPDATE on this Space. */
  accountSpaces: Array<SpaceSelectionCandidate>;
  /** The "highest" subscription active for this Space. */
  activeSubscription?: Maybe<SpaceSubscription>;
  /** Count of visible activity events on this Space over the last 7 days, across all actors (excludes whiteboard-content-modified). Used to rank Spaces on the dashboard. */
  activityScore: Scalars['Int']['output'];
  /** The Actor representing this Space. */
  actor: Actor;
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** The collaboration for the Space. */
  collaboration: Collaboration;
  /** Get the Community for the Space.  */
  community: Community;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** The layout settings for this Space. Accessible without READ privilege. */
  layout: SpaceSettingsLayout;
  /** The level of this Space, representing the number of Spaces above this one. */
  level: SpaceLevel;
  /** The ID of the level zero space for this tree. */
  levelZeroSpaceID: Scalars['String']['output'];
  /** The License operating on this Space. */
  license: License;
  /** Capped list of Contributors (Users, Virtual Contributors, …) that may be @mentioned in this Space. Scope adapts to the Space's privacy and the privacy of its ancestors: a private Space yields only its own Members; a public Space includes its Members plus the Members of each ancestor, walking up until the first private ancestor (inclusive) or until the public L0 root is reached, in which case all platform Contributors of the requested types are returned. Use `filter` for typeahead search and `types` to restrict which Contributor kinds are returned. */
  mentionableContributors: Array<ActorFull>;
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** Whether this Space is pinned in its parent Space. */
  pinned: Scalars['Boolean']['output'];
  /** The calculated platform access for this Space. */
  platformAccess: PlatformRolesAccess;
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** Whether this Space is platform-promoted (listed first). Null unless the caller may manage promotion (Platform Content Full Access or Platform License Manager). */
  promote?: Maybe<Scalars['Boolean']['output']>;
  /** The settings for this Space. */
  settings: SpaceSettings;
  /** The sort mode for subspaces of this Space: Alphabetical or Custom. Accessible without READ privilege. */
  sortMode: SpaceSortMode;
  /** The sorting order for this Space within its parent. */
  sortOrder: Scalars['Int']['output'];
  /** The StorageAggregator in use by this Space */
  storageAggregator: StorageAggregator;
  /** The subscriptions active for this Space. */
  subscriptions: Array<SpaceSubscription>;
  /** A particular subspace by its nameID */
  subspaceByNameID: Space;
  /** The subspaces for the space. */
  subspaces: Array<Space>;
  /** The TemplatesManager in use by this Space */
  templatesManager?: Maybe<TemplatesManager>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Visibility of the Space. */
  visibility: SpaceVisibility;
};

export type RelayPaginatedSpaceMentionableContributorsArgs = {
  filter?: InputMaybe<ContributorFilterInput>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  types?: InputMaybe<Array<ActorType>>;
};

export type RelayPaginatedSpaceSubspaceByNameIdArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type RelayPaginatedSpaceSubspacesArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export type RelayPaginatedSpaceEdge = {
  __typename?: 'RelayPaginatedSpaceEdge';
  node: RelayPaginatedSpace;
};

export type RelayPaginatedSpacePageInfo = {
  __typename?: 'RelayPaginatedSpacePageInfo';
  /** The last cursor of the page result */
  endCursor?: Maybe<Scalars['String']['output']>;
  /** Indicate whether more items exist after the returned ones */
  hasNextPage: Scalars['Boolean']['output'];
  /** Indicate whether more items exist before the returned ones */
  hasPreviousPage: Scalars['Boolean']['output'];
  /** The first cursor of the page result */
  startCursor?: Maybe<Scalars['String']['output']>;
};

export type RemoveCommunityGuidelinesContentInput = {
  /** ID of the CommunityGuidelines that will be emptied */
  communityGuidelinesID: Scalars['UUID']['input'];
};

export type RemoveConversationMemberInput = {
  /** The ID of the conversation to remove a member from. */
  conversationID: Scalars['UUID']['input'];
  /** The ID of the member (user or VC) to remove. */
  memberID: Scalars['UUID']['input'];
};

export type RemoveDefaultCalloutTemplateOnInnovationFlowStateInput = {
  flowStateID: Scalars['UUID']['input'];
};

export type RemovePlatformRoleInput = {
  actorID: Scalars['UUID']['input'];
  role: RoleName;
};

export type RemovePollOptionInput = {
  optionID: Scalars['UUID']['input'];
  pollID: Scalars['UUID']['input'];
};

export type RemovePollVoteInput = {
  /** The ID of the Poll from which to remove the current user vote. */
  pollID: Scalars['UUID']['input'];
};

export type RemoveReactionFromCalloutInput = {
  /** The ID of the Callout to remove the reaction from. */
  calloutID: Scalars['UUID']['input'];
};

export type RemoveRoleOnRoleSetInput = {
  actorID: Scalars['UUID']['input'];
  role: RoleName;
  roleSetID: Scalars['UUID']['input'];
};

export type RemoveUserGroupMemberInput = {
  groupID: Scalars['UUID']['input'];
  userID: Scalars['UUID']['input'];
};

export type ReorderPollOptionsInput = {
  optionIDs: Array<Scalars['UUID']['input']>;
  pollID: Scalars['UUID']['input'];
};

export type ReplaceCollaboraDocumentInput = {
  /** The ID of the CollaboraDocument whose backing file is being replaced. */
  ID: Scalars['UUID']['input'];
  /** Optional title chosen in the replace dialog (defaults to the incoming file title). When supplied it is persisted as the CollaboraDocument display name (the same entity), propagating to the editor title and the download filename. Omit to leave the current name unchanged. */
  displayName?: InputMaybe<Scalars['String']['input']>;
};

export type ReplaceWhiteboardContentFromSourceInput = {
  /** The Whiteboard whose content and media are copied into the target. */
  sourceWhiteboardID: Scalars['UUID']['input'];
  /** The Whiteboard whose content is replaced. */
  targetWhiteboardID: Scalars['UUID']['input'];
};

export type ResendPlatformInvitationInput = {
  /** The open platform invitation whose email is sent again. */
  ID: Scalars['UUID']['input'];
};

export type RevokeLicensePlanFromAccount = {
  /** The ID of the Account to assign the LicensePlan to. */
  accountID: Scalars['UUID']['input'];
  /** The ID of the LicensePlan to assign. */
  licensePlanID: Scalars['UUID']['input'];
  /** The ID of the Licensing to use. */
  licensingID?: InputMaybe<Scalars['UUID']['input']>;
};

export type RevokeLicensePlanFromSpace = {
  /** The ID of the LicensePlan to assign. */
  licensePlanID: Scalars['UUID']['input'];
  /** The ID of the Licensing to use. */
  licensingID?: InputMaybe<Scalars['UUID']['input']>;
  /** The ID of the Space to assign the LicensePlan to. */
  spaceID: Scalars['UUID']['input'];
};

export type RevokeMcpApiKeyInput = {
  keyID: Scalars['UUID']['input'];
};

export type Role = {
  __typename?: 'Role';
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The Credential associated with this Role. */
  credential: CredentialDefinition;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The CommunityRole that this role definition is for. */
  name: RoleName;
  /** The role policy that applies for Organizations in this Role. */
  organizationPolicy: ActorRolePolicy;
  /** The Credential associated with this Role. */
  parentCredentials: Array<CredentialDefinition>;
  /** Flag to indicate if this Role requires the entry level role to be held. */
  requiresEntryRole: Scalars['Boolean']['output'];
  /** Flag to indicate if this Role requires having the same role in the Parent RoleSet. */
  requiresSameRoleInParentRoleSet: Scalars['Boolean']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The role policy that applies for Users in this Role. */
  userPolicy: ActorRolePolicy;
  /** The role policy that applies for VirtualContributors in this Role. */
  virtualContributorPolicy: ActorRolePolicy;
};

/** Whether a role was added or removed. */
export enum RoleChangeType {
  Added = 'ADDED',
  Removed = 'REMOVED',
}

export type RoleSet = {
  __typename?: 'RoleSet';
  /** The Form used for Applications to this roleSet. */
  applicationForm: Form;
  /** Applications available for this RoleSet. */
  applications: Array<Application>;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** All users that have the entryRole in the RoleSet, minus those already in the specified role. */
  availableUsersForElevatedRole: PaginatedUsers;
  /** All available users that are could join this RoleSet in the entry role. */
  availableUsersForEntryRole: PaginatedUsers;
  /** All available VirtualContributors that are eligible to invite to this RoleSet in the entry role. */
  availableVirtualContributorsForEntryRole: PaginatedVirtualContributor;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The Role that acts as the entry Role for the RoleSet, so other roles potentially require it. */
  entryRoleName: RoleName;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Invitations for this roleSet. */
  invitations: Array<Invitation>;
  /** The License operating on this RoleSet. */
  license: License;
  /** The membership status of the currently logged in user. */
  myMembershipStatus?: Maybe<CommunityMembershipStatus>;
  /** The roles on this community for the currently logged in user. */
  myRoles: Array<RoleName>;
  /** The implicit roles on this community for the currently logged in user. */
  myRolesImplicit: Array<RoleSetRoleImplicit>;
  /** All Organizations that have the specified Role in this Community. */
  organizationsInRole: Array<Organization>;
  /** All organizations that have a role in this RoleSet in the specified Roles. */
  organizationsInRoles: Array<OrganizationsInRolesResponse>;
  /** Open (not yet consumed) invitations to join this RoleSet in an entry role for people not yet on the Alkemio platform. */
  platformInvitations: Array<PlatformInvitation>;
  /** The Role Definitions from this RoleSet to return. */
  roleDefinition: Role;
  /** The Role Definitions included in this roleSet. */
  roleDefinitions: Array<Role>;
  /** The Roles available in this roleSet. */
  roleNames: Array<RoleName>;
  /** A type of entity that this RoleSet is being used with. */
  type?: Maybe<RoleSetType>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** All users that are contributing to this Community in the specified Role. */
  usersInRole: Array<User>;
  /** All users that have a Role in this RoleSet in the specified Roles. */
  usersInRoles: Array<UsersInRolesResponse>;
  /** All Virtual Contributors that have the specified Role in this Community. */
  virtualContributorsInRole: Array<VirtualContributor>;
  /** All Virtual Contributors that are available from the current or parent RoleSets. */
  virtualContributorsInRoleInHierarchy: Array<VirtualContributor>;
  /** All VirtualContributors that have a role in this RoleSet in the specified Roles. */
  virtualContributorsInRoles: Array<VirtualContributorsInRolesResponse>;
};

export type RoleSetAvailableUsersForElevatedRoleArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<UserFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
  role: RoleName;
};

export type RoleSetAvailableUsersForEntryRoleArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<UserFilterInput>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type RoleSetAvailableVirtualContributorsForEntryRoleArgs = {
  after?: InputMaybe<Scalars['UUID']['input']>;
  before?: InputMaybe<Scalars['UUID']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
  last?: InputMaybe<Scalars['Int']['input']>;
};

export type RoleSetOrganizationsInRoleArgs = {
  role: RoleName;
};

export type RoleSetOrganizationsInRolesArgs = {
  roles: Array<RoleName>;
};

export type RoleSetRoleDefinitionArgs = {
  role: RoleName;
};

export type RoleSetRoleDefinitionsArgs = {
  roles?: InputMaybe<Array<RoleName>>;
};

export type RoleSetUsersInRoleArgs = {
  limit?: InputMaybe<Scalars['Float']['input']>;
  role: RoleName;
};

export type RoleSetUsersInRolesArgs = {
  limit?: InputMaybe<Scalars['Float']['input']>;
  roles: Array<RoleName>;
};

export type RoleSetVirtualContributorsInRoleArgs = {
  role: RoleName;
};

export type RoleSetVirtualContributorsInRoleInHierarchyArgs = {
  role: RoleName;
};

export type RoleSetVirtualContributorsInRolesArgs = {
  roles: Array<RoleName>;
};

export type RoleSetInvitationResult = {
  __typename?: 'RoleSetInvitationResult';
  /** The existing open application that blocks this invitation, when the result type is ALREADY_HAS_OPEN_APPLICATION. */
  application?: Maybe<Application>;
  invitation?: Maybe<Invitation>;
  /** The id of the invited actor this result belongs to, when the invitee was an actor or an email that resolved to an existing user. */
  invitedActorID?: Maybe<Scalars['UUID']['output']>;
  /** The email address this result belongs to, when the invitee was submitted as an email address. */
  invitedEmail?: Maybe<Scalars['String']['output']>;
  /** An informational addendum to the result, set only alongside a successful invite outcome. */
  notice?: Maybe<RoleSetInvitationResultNotice>;
  platformInvitation?: Maybe<PlatformInvitation>;
  type: RoleSetInvitationResultType;
};

export enum RoleSetInvitationResultNotice {
  OrganizationHasNoAdministrators = 'ORGANIZATION_HAS_NO_ADMINISTRATORS',
}

export enum RoleSetInvitationResultType {
  AlreadyHasOpenApplication = 'ALREADY_HAS_OPEN_APPLICATION',
  AlreadyInvitedToPlatformAndRoleSet = 'ALREADY_INVITED_TO_PLATFORM_AND_ROLE_SET',
  AlreadyInvitedToRoleSet = 'ALREADY_INVITED_TO_ROLE_SET',
  AlreadyMemberOfRoleSet = 'ALREADY_MEMBER_OF_ROLE_SET',
  ExtraRoleLimitReached = 'EXTRA_ROLE_LIMIT_REACHED',
  InvitationToParentNotAuthorized = 'INVITATION_TO_PARENT_NOT_AUTHORIZED',
  InvitedToPlatformAndRoleSet = 'INVITED_TO_PLATFORM_AND_ROLE_SET',
  InvitedToRoleSet = 'INVITED_TO_ROLE_SET',
  OrganizationLeadRoleLimitReached = 'ORGANIZATION_LEAD_ROLE_LIMIT_REACHED',
  OrganizationNotAcceptingInvitations = 'ORGANIZATION_NOT_ACCEPTING_INVITATIONS',
}

export enum RoleSetRoleImplicit {
  AccountAdmin = 'ACCOUNT_ADMIN',
  SubspaceAdmin = 'SUBSPACE_ADMIN',
}

export enum RoleSetType {
  Organization = 'ORGANIZATION',
  Platform = 'PLATFORM',
  Space = 'SPACE',
}

export type RolesActorInput = {
  /** The ID of the actor to retrieve the roles of. */
  actorID: Scalars['UUID']['input'];
  /** Return membership in Spaces matching the provided filter. */
  filter?: InputMaybe<SpaceFilterInput>;
};

export type RolesResult = {
  __typename?: 'RolesResult';
  /** Display name of the entity */
  displayName: Scalars['String']['output'];
  /** A unique identifier for this membership result. */
  id: Scalars['String']['output'];
  /** Name Identifier of the entity */
  nameID: Scalars['NameID']['output'];
  /** The roles held by the actor */
  roles: Array<Scalars['String']['output']>;
};

export type RolesResultCommunity = {
  __typename?: 'RolesResultCommunity';
  /** Display name of the entity */
  displayName: Scalars['String']['output'];
  /** A unique identifier for this membership result. */
  id: Scalars['String']['output'];
  /** The level of the Space e.g. L0/L1/L2. */
  level: SpaceLevel;
  /** Name Identifier of the entity */
  nameID: Scalars['NameID']['output'];
  /** The roles held by the actor */
  roles: Array<Scalars['String']['output']>;
};

export type RolesResultOrganization = {
  __typename?: 'RolesResultOrganization';
  /** Display name of the entity */
  displayName: Scalars['String']['output'];
  /** A unique identifier for this membership result. */
  id: Scalars['String']['output'];
  /** Name Identifier of the entity */
  nameID: Scalars['NameID']['output'];
  /** The Organization ID. */
  organizationID: Scalars['String']['output'];
  /** The roles held by the actor */
  roles: Array<Scalars['String']['output']>;
  /** Details of the Groups in the Organizations the user is a member of */
  userGroups: Array<RolesResult>;
};

export type RolesResultSpace = {
  __typename?: 'RolesResultSpace';
  /** Display name of the entity */
  displayName: Scalars['String']['output'];
  /** A unique identifier for this membership result. */
  id: Scalars['String']['output'];
  /** The level of the Space e.g. L0/L1/L2. */
  level: SpaceLevel;
  /** Name Identifier of the entity */
  nameID: Scalars['NameID']['output'];
  /** The roles held by the actor */
  roles: Array<Scalars['String']['output']>;
  /** The Space ID */
  spaceID: Scalars['String']['output'];
  /** Details of the Subspace the user is a member of */
  subspaces: Array<RolesResultCommunity>;
  /** Visibility of the Space. */
  visibility: SpaceVisibility;
};

export type Room = {
  __typename?: 'Room';
  /** The owning bucket for reference-based attachments. */
  attachmentBucketId?: Maybe<Scalars['UUID']['output']>;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The avatar URL of the Room (mxc:// or https://). Fetched from Matrix. */
  avatarUrl?: Maybe<Scalars['String']['output']>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The display name of the Room. */
  displayName: Scalars['String']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The last message sent to the Room. Useful for conversation previews. */
  lastMessage?: Maybe<Message>;
  /** Messages in this Room. */
  messages: Array<Message>;
  /** The number of messages in the Room. */
  messagesCount: Scalars['Int']['output'];
  /** The type of room (e.g., post, callout, conversation_direct, conversation_group). */
  type: RoomType;
  /** Simple unread message count for the current user. Use unreadCounts for per-thread breakdown. */
  unreadCount: Scalars['Int']['output'];
  /** Unread message counts for the current user in this Room. */
  unreadCounts: RoomUnreadCounts;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Virtual Contributor Interactions in this Room. */
  vcInteractions: Array<VcInteraction>;
};

export type RoomUnreadCountsArgs = {
  threadIds?: InputMaybe<Array<Scalars['MessageID']['input']>>;
};

export type RoomAddReactionToMessageInput = {
  /** The reaction to the message. */
  emoji: Scalars['Emoji']['input'];
  /** The message id that is being reacted to */
  messageID: Scalars['MessageID']['input'];
  /** The Room to remove a message from. */
  roomID: Scalars['UUID']['input'];
};

/** The event happened in the subscribed room */
export type RoomEventSubscriptionResult = {
  __typename?: 'RoomEventSubscriptionResult';
  /** A message related event. */
  message?: Maybe<RoomMessageEventSubscriptionResult>;
  /** A message reaction related event. */
  reaction?: Maybe<RoomMessageReactionEventSubscriptionResult>;
  /** The Room on which the event happened. */
  room: Room;
  /** The identifier for the Room on which the event happened. */
  roomID: Scalars['String']['output'];
};

export type RoomMarkMessageReadInput = {
  /** The message id that should be marked as read. */
  messageID: Scalars['MessageID']['input'];
  /** The Room to mark message as read in. */
  roomID: Scalars['UUID']['input'];
  /** The thread id if the message is in a thread. */
  threadID?: InputMaybe<Scalars['MessageID']['input']>;
};

export type RoomMessageAttachmentInput = {
  /** The filename to use in this message. */
  displayName: Scalars['String']['input'];
  /** The completed local Matrix media reference. */
  externalReference: Scalars['String']['input'];
};

/** A message event happened in the subscribed room */
export type RoomMessageEventSubscriptionResult = {
  __typename?: 'RoomMessageEventSubscriptionResult';
  /** A message related event. */
  data: Message;
  /** The type of event. */
  type: MutationType;
};

/** A message reaction event happened in the subscribed room */
export type RoomMessageReactionEventSubscriptionResult = {
  __typename?: 'RoomMessageReactionEventSubscriptionResult';
  /** A message related event. */
  data: Reaction;
  /** The message on which the reaction event happened. */
  messageID?: Maybe<Scalars['String']['output']>;
  /** The type of event. */
  type: MutationType;
};

export type RoomRemoveMessageInput = {
  /** The message id that should be removed */
  messageID: Scalars['MessageID']['input'];
  /** The Room to remove a message from. */
  roomID: Scalars['UUID']['input'];
};

export type RoomRemoveReactionToMessageInput = {
  /** The reaction that is being removed */
  reactionID: Scalars['MessageID']['input'];
  /** The Room to remove a message from. */
  roomID: Scalars['UUID']['input'];
};

export type RoomSendMessageInput = {
  /** An already-uploaded Matrix media reference. */
  attachmentUpload?: InputMaybe<RoomMessageAttachmentInput>;
  /** The message being sent */
  message: Scalars['String']['input'];
  /** The Room the message is being sent to */
  roomID: Scalars['UUID']['input'];
};

export type RoomSendMessageReplyInput = {
  /** An already-uploaded Matrix media reference. */
  attachmentUpload?: InputMaybe<RoomMessageAttachmentInput>;
  /** The message being sent */
  message: Scalars['String']['input'];
  /** The Room the message is being sent to */
  roomID: Scalars['UUID']['input'];
  /** The message starting the thread being replied to */
  threadID: Scalars['MessageID']['input'];
};

/** Unread message count for a specific thread in a Room. */
export type RoomThreadUnreadCount = {
  __typename?: 'RoomThreadUnreadCount';
  /** The number of unread messages in the thread. */
  count: Scalars['Int']['output'];
  /** The thread ID. */
  threadId: Scalars['MessageID']['output'];
};

/** The type of room. */
export enum RoomType {
  CalendarEvent = 'CALENDAR_EVENT',
  Callout = 'CALLOUT',
  Conversation = 'CONVERSATION',
  ConversationDirect = 'CONVERSATION_DIRECT',
  ConversationGroup = 'CONVERSATION_GROUP',
  DiscussionForum = 'DISCUSSION_FORUM',
  Post = 'POST',
  Updates = 'UPDATES',
}

/** Unread message counts for a Room. */
export type RoomUnreadCounts = {
  __typename?: 'RoomUnreadCounts';
  /** The total number of unread messages in the Room. */
  roomUnreadCount: Scalars['Int']['output'];
  /** Unread counts per thread, if thread IDs were requested. */
  threadUnreadCounts?: Maybe<Array<RoomThreadUnreadCount>>;
};

/** The category in which to search. A category may include a couple of entity types, e.g. "contributions" include posts, whiteboard, etc. */
export enum SearchCategory {
  CollaborationTools = 'COLLABORATION_TOOLS',
  Contributions = 'CONTRIBUTIONS',
  Contributors = 'CONTRIBUTORS',
  Framings = 'FRAMINGS',
  Spaces = 'SPACES',
}

export type SearchFilterInput = {
  /** Include this category in the search results. */
  category: SearchCategory;
  /** Count the Space and Subspace results the requester may see among the 1000 best ranked matches, and paginate over them exactly (see `total`); lower ranked matches are neither counted nor reachable. Only honoured for the SPACES category in a search that is not scoped to a Space. Costs a scan of up to 1000 matches, so only ask for it when the total is shown. */
  countTotal?: InputMaybe<Scalars['Boolean']['input']>;
  /** The cursor after which we want results (offset) - pass this from your previous search to request additional results. Useful for paginating results. */
  cursor?: InputMaybe<Scalars['SearchCursor']['input']>;
  /** How many results per category to return. Useful for paginating results. */
  size?: InputMaybe<Scalars['Float']['input']>;
  /** Which types to include. Defaults to all in the category. */
  types?: InputMaybe<Array<SearchResultType>>;
};

export type SearchInput = {
  /** Return results that satisfy these conditions. */
  filters?: InputMaybe<Array<SearchFilterInput>>;
  /** When searching Callouts (COLLABORATION_TOOLS / CALLOUT), also match in the Callout framing resources (whiteboard, memo) and its contributions (post, whiteboard, memo). Any match folds up to the containing Callout, deduped, in calloutResults. */
  foldCalloutResources?: InputMaybe<Scalars['Boolean']['input']>;
  /** Restrict the search to a single flow state, identified by the InnovationFlowState UUID. The state UUID is globally unique and transitively identifies its Collaboration, so no separate CalloutsSet filter is needed. Default is all flow states. */
  searchInFlowStateFilter?: InputMaybe<Scalars['UUID']['input']>;
  /** Restrict the search to only the specified Space. Default is all Spaces. */
  searchInSpaceFilter?: InputMaybe<Scalars['UUID']['input']>;
  /** Expand the search to includes Tagsets with the provided names. Max 2. */
  tagsetNames?: InputMaybe<Array<Scalars['String']['input']>>;
  /** The terms to be searched for within this Space. Max 5. */
  terms: Array<Scalars['String']['input']>;
};

export type SearchResult = {
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

export type SearchResultCallout = SearchResult & {
  __typename?: 'SearchResultCallout';
  /** The Callout that was found. */
  callout: Callout;
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The parent Space of the Callout. */
  space: Space;
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

export type SearchResultCollaboraDocument = SearchResult & {
  __typename?: 'SearchResultCollaboraDocument';
  /** The Callout of the Collabora document. */
  callout: Callout;
  /** The Collabora document that was found. */
  collaboraDocument: CollaboraDocument;
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** Whether the Collabora document is a contribution (response) or part of the framing. */
  isContribution: Scalars['Boolean']['output'];
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The Space of the Collabora document. */
  space: Space;
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

export type SearchResultMemo = SearchResult & {
  __typename?: 'SearchResultMemo';
  /** The Callout of the Memo. */
  callout: Callout;
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** Whether the Memo is a contribution (response) or part of the framing. */
  isContribution: Scalars['Boolean']['output'];
  /** The Memo that was found. */
  memo: Memo;
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The Space of the Memo. */
  space: Space;
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

export type SearchResultOrganization = SearchResult & {
  __typename?: 'SearchResultOrganization';
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** The Organization that was found. */
  organization: Organization;
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

export type SearchResultPost = SearchResult & {
  __typename?: 'SearchResultPost';
  /** The Callout of the Post. */
  callout: Callout;
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** The Post that was found. */
  post: Post;
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The Space of the Post. */
  space: Space;
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

export type SearchResultSpace = SearchResult & {
  __typename?: 'SearchResultSpace';
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** The parent of this Space, if any. */
  parentSpace?: Maybe<Space>;
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The Space that was found. */
  space: Space;
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
};

/** The different types of available search results. */
export enum SearchResultType {
  Callout = 'CALLOUT',
  CollaboraDocument = 'COLLABORA_DOCUMENT',
  Memo = 'MEMO',
  Organization = 'ORGANIZATION',
  Post = 'POST',
  Space = 'SPACE',
  Subspace = 'SUBSPACE',
  User = 'USER',
  Whiteboard = 'WHITEBOARD',
}

export type SearchResultUser = SearchResult & {
  __typename?: 'SearchResultUser';
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
  /** The User that was found. */
  user: User;
};

export type SearchResultWhiteboard = SearchResult & {
  __typename?: 'SearchResultWhiteboard';
  /** The Callout of the Whiteboard. */
  callout: Callout;
  /** The identifier of the search result. Does not represent the entity in Alkemio. */
  id: Scalars['UUID']['output'];
  /** Whether the Whiteboard is a contribution (response) or part of the framing. */
  isContribution: Scalars['Boolean']['output'];
  /** The score for this search result; more matches means a higher score. */
  score: Scalars['Float']['output'];
  /** The Space of the Whiteboard. */
  space: Space;
  /** The terms that were matched for this result. Empty when they could not be determined, e.g. when highlighting the matches failed. */
  terms: Array<Scalars['String']['output']>;
  /** The type of returned result for this search. */
  type: SearchResultType;
  /** The Whiteboard that was found. */
  whiteboard: Whiteboard;
};

export enum SearchVisibility {
  Account = 'ACCOUNT',
  Hidden = 'HIDDEN',
  Public = 'PUBLIC',
}

export type SendDirectMessageToUsersInput = {
  /** The message being sent to each recipient. */
  message: Scalars['String']['input'];
  /** The Users (1..N) the message is sent to, each as an individual 1:1 chat. No group conversation is created. */
  receiverIDs: Array<Scalars['UUID']['input']>;
};

export type Sentry = {
  __typename?: 'Sentry';
  /** Flag indicating if the client should use Sentry for monitoring. */
  enabled: Scalars['Boolean']['output'];
  /** URL to the Sentry endpoint. */
  endpoint: Scalars['String']['output'];
  /** The Sentry environment to report to. */
  environment: Scalars['String']['output'];
  /** Flag indicating if PII should be submitted on Sentry events. */
  submitPII: Scalars['Boolean']['output'];
};

export type ServiceMetadata = {
  __typename?: 'ServiceMetadata';
  /** Service name e.g. CT Server */
  name?: Maybe<Scalars['String']['output']>;
  /** Version in the format {major.minor.patch} - using SemVer. */
  version?: Maybe<Scalars['String']['output']>;
};

export type SetDefaultCalloutTemplateOnInnovationFlowStateInput = {
  flowStateID: Scalars['UUID']['input'];
  templateID: Scalars['UUID']['input'];
};

export type SetPlatformWellKnownVirtualContributorInput = {
  /** The UUID of the Virtual Contributor. */
  virtualContributorID: Scalars['UUID']['input'];
  /** The well-known Virtual Contributor type. */
  wellKnown: VirtualContributorWellKnown;
};

/** The widgets available for the Space sidepanel, per InnovationFlow state (tab/phase). */
export enum SidebarWidget {
  About = 'ABOUT',
  Activity = 'ACTIVITY',
  AddUser = 'ADD_USER',
  ApplicationButton = 'APPLICATION_BUTTON',
  Community = 'COMMUNITY',
  ContactLeads = 'CONTACT_LEADS',
  CreatePost = 'CREATE_POST',
  CreateSubspace = 'CREATE_SUBSPACE',
  Events = 'EVENTS',
  Guidelines = 'GUIDELINES',
  Index = 'INDEX',
  Intent = 'INTENT',
  Search = 'SEARCH',
  SubspaceLinks = 'SUBSPACE_LINKS',
  Updates = 'UPDATES',
  VirtualContributors = 'VIRTUAL_CONTRIBUTORS',
}

export enum SigningAttemptStatus {
  Cancelled = 'CANCELLED',
  Expired = 'EXPIRED',
  Failed = 'FAILED',
  Pending = 'PENDING',
  Signed = 'SIGNED',
}

export type Space = ActorFull & {
  __typename?: 'Space';
  /** About this space. */
  about: SpaceAbout;
  /** The Account that this Space is part of. */
  account: Account;
  /** Spaces of THIS Space's account, at any level, on which the current actor holds READ - candidates for a Spaces callout's manual selection. READ, not READ_ABOUT: for a level-zero Space READ_ABOUT is granted to every actor including anonymous, so a READ_ABOUT filter would return the account's whole level-zero set to anyone. Capped at 500 as an unordered resource bound - no order is guaranteed and the picker sorts by ancestor path. Requires UPDATE on this Space. */
  accountSpaces: Array<SpaceSelectionCandidate>;
  /** The "highest" subscription active for this Space. */
  activeSubscription?: Maybe<SpaceSubscription>;
  /** Count of visible activity events on this Space over the last 7 days, across all actors (excludes whiteboard-content-modified). Used to rank Spaces on the dashboard. */
  activityScore: Scalars['Int']['output'];
  /** The Actor representing this Space. */
  actor: Actor;
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** The collaboration for the Space. */
  collaboration: Collaboration;
  /** Get the Community for the Space.  */
  community: Community;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** The layout settings for this Space. Accessible without READ privilege. */
  layout: SpaceSettingsLayout;
  /** The level of this Space, representing the number of Spaces above this one. */
  level: SpaceLevel;
  /** The ID of the level zero space for this tree. */
  levelZeroSpaceID: Scalars['String']['output'];
  /** The License operating on this Space. */
  license: License;
  /** Capped list of Contributors (Users, Virtual Contributors, …) that may be @mentioned in this Space. Scope adapts to the Space's privacy and the privacy of its ancestors: a private Space yields only its own Members; a public Space includes its Members plus the Members of each ancestor, walking up until the first private ancestor (inclusive) or until the public L0 root is reached, in which case all platform Contributors of the requested types are returned. Use `filter` for typeahead search and `types` to restrict which Contributor kinds are returned. */
  mentionableContributors: Array<ActorFull>;
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** Whether this Space is pinned in its parent Space. */
  pinned: Scalars['Boolean']['output'];
  /** The calculated platform access for this Space. */
  platformAccess: PlatformRolesAccess;
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** Whether this Space is platform-promoted (listed first). Null unless the caller may manage promotion (Platform Content Full Access or Platform License Manager). */
  promote?: Maybe<Scalars['Boolean']['output']>;
  /** The settings for this Space. */
  settings: SpaceSettings;
  /** The sort mode for subspaces of this Space: Alphabetical or Custom. Accessible without READ privilege. */
  sortMode: SpaceSortMode;
  /** The sorting order for this Space within its parent. */
  sortOrder: Scalars['Int']['output'];
  /** The StorageAggregator in use by this Space */
  storageAggregator: StorageAggregator;
  /** The subscriptions active for this Space. */
  subscriptions: Array<SpaceSubscription>;
  /** A particular subspace by its nameID */
  subspaceByNameID: Space;
  /** The subspaces for the space. */
  subspaces: Array<Space>;
  /** The TemplatesManager in use by this Space */
  templatesManager?: Maybe<TemplatesManager>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Visibility of the Space. */
  visibility: SpaceVisibility;
};

export type SpaceMentionableContributorsArgs = {
  filter?: InputMaybe<ContributorFilterInput>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  types?: InputMaybe<Array<ActorType>>;
};

export type SpaceSubspaceByNameIdArgs = {
  NAMEID: Scalars['NameID']['input'];
};

export type SpaceSubspacesArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  limit?: InputMaybe<Scalars['Float']['input']>;
  shuffle?: InputMaybe<Scalars['Boolean']['input']>;
};

export type SpaceAbout = {
  __typename?: 'SpaceAbout';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The classification entries on this About, in sortOrder. Empty array when none exist — never null, never an error. */
  classifications: Array<ClassificationEntry>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The guidelines for members of this Community. */
  guidelines: CommunityGuidelines;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Is the content of this Space visible to non-Members?. */
  isContentPublic: Scalars['Boolean']['output'];
  /** The membership information for this Space. */
  membership: SpaceAboutMembership;
  /** Metrics about activity within this Space. */
  metrics?: Maybe<Array<Nvp>>;
  /** The Profile for the Space. */
  profile: Profile;
  /** The Space provider (host). */
  provider?: Maybe<Actor>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** Who should get involved in this challenge */
  who?: Maybe<Scalars['Markdown']['output']>;
  /** The goal that is being pursued */
  why?: Maybe<Scalars['Markdown']['output']>;
};

export type SpaceAboutMembership = {
  __typename?: 'SpaceAboutMembership';
  /** The Form used for Applications to this Space. */
  applicationForm: Form;
  /** The identifier of the Community within the Space. */
  communityID: Scalars['UUID']['output'];
  /** The Lead Organizations that are associated with this Space. */
  leadOrganizations: Array<Organization>;
  /** The Lead Users that are associated with this Space. */
  leadUsers: Array<User>;
  /** The membership status of the currently logged in user. */
  myMembershipStatus?: Maybe<CommunityMembershipStatus>;
  /** The privileges granted to the current user based on the Space membership policy. */
  myPrivileges?: Maybe<Array<AuthorizationPrivilege>>;
  /** The identifier of the RoleSet within the Space. */
  roleSetID: Scalars['UUID']['output'];
};

/** The card variant of a Subspaces (SPACES) collection callout. COMPACT (default) shows the identity block only; EXPANDED adds the What/Why/Who excerpts. */
export enum SpaceCollectionCardVariant {
  Compact = 'COMPACT',
  Expanded = 'EXPANDED',
}

export type SpaceFilterInput = {
  /** Return Spaces with a Visibility matching one of the provided types. */
  visibilities?: InputMaybe<Array<SpaceVisibility>>;
};

export type SpaceJoinPreview = {
  __typename?: 'SpaceJoinPreview';
  /** The display name of the Space that will be joined. */
  displayName: Scalars['String']['output'];
  /** The ID of the Space that will be joined. */
  id: Scalars['UUID']['output'];
  /** The URL of the Space that will be joined. */
  url: Scalars['String']['output'];
};

export enum SpaceLevel {
  L0 = 'L0',
  L1 = 'L1',
  L2 = 'L2',
}

export type SpacePendingMembershipInfo = {
  __typename?: 'SpacePendingMembershipInfo';
  /** About the Space */
  about: SpaceAbout;
  /** The CommunityGuidelines for the Space */
  communityGuidelines: CommunityGuidelines;
  /** The Space ID */
  id: Scalars['UUID']['output'];
  /** The Level of the Space */
  level: SpaceLevel;
};

export enum SpacePrivacyMode {
  Private = 'PRIVATE',
  Public = 'PUBLIC',
}

/** A space of an account, reduced to what the Spaces-callout selection picker needs. */
export type SpaceSelectionCandidate = {
  __typename?: 'SpaceSelectionCandidate';
  /** This Space's current display name, from its About profile (never the actor-level profile, which is a creation-time snapshot that is not re-synced on rename). */
  displayName: Scalars['String']['output'];
  /** The unique identifier of this Space. */
  id: Scalars['UUID']['output'];
  /** The level of this Space (L0, L1 or L2). */
  level: SpaceLevel;
  /** The parent Space's id; NULL for a level-zero Space. */
  parentSpaceID?: Maybe<Scalars['UUID']['output']>;
};

export type SpaceSettings = {
  __typename?: 'SpaceSettings';
  /** The collaboration settings for this Space. */
  collaboration: SpaceSettingsCollaboration;
  /** The layout settings for this Space. */
  layout: SpaceSettingsLayout;
  /** The membership settings for this Space. */
  membership: SpaceSettingsMembership;
  /** The privacy settings for this Space */
  privacy: SpaceSettingsPrivacy;
  /** The sort mode for subspaces of this Space: Alphabetical or Custom. */
  sortMode: SpaceSortMode;
};

export type SpaceSettingsCollaboration = {
  __typename?: 'SpaceSettingsCollaboration';
  /** Flag to control if events from Subspaces are visible on this Space calendar as well. */
  allowEventsFromSubspaces: Scalars['Boolean']['output'];
  /** Flag to control if guest users can contribute to this Space. */
  allowGuestContributions: Scalars['Boolean']['output'];
  /** Flag to control if members can create callouts. */
  allowMembersToCreateCallouts: Scalars['Boolean']['output'];
  /** Flag to control if members can create subspaces. */
  allowMembersToCreateSubspaces: Scalars['Boolean']['output'];
  /** Flag to control if members can create video calls in this Space. */
  allowMembersToVideoCall: Scalars['Boolean']['output'];
  /** Flag to control if ability to contribute is inherited from parent Space. */
  inheritMembershipRights: Scalars['Boolean']['output'];
};

export type SpaceSettingsLayout = {
  __typename?: 'SpaceSettingsLayout';
  /**
   * The default display mode for callout descriptions in this Space.
   * @deprecated REMOVE_AFTER=2026-10-31 | superseded by InnovationFlowStateSettings.descriptionDisplayMode
   */
  calloutDescriptionDisplayMode: CalloutDescriptionDisplayMode;
};

export type SpaceSettingsMembership = {
  __typename?: 'SpaceSettingsMembership';
  /** Allow subspace admins to invite to this Space. */
  allowSubspaceAdminsToInviteMembers: Scalars['Boolean']['output'];
  /** The membership policy in usage for this Space */
  policy: CommunityMembershipPolicy;
  /** The organizations that are trusted to Join as members for this Space */
  trustedOrganizations: Array<Scalars['UUID']['output']>;
};

export type SpaceSettingsPrivacy = {
  __typename?: 'SpaceSettingsPrivacy';
  /** Flag to control if Platform Support has admin rights. */
  allowPlatformSupportAsAdmin: Scalars['Boolean']['output'];
  /** The privacy mode for this Space */
  mode: SpacePrivacyMode;
  /** Controls who may read member-user information. Follows space visibility by default, or restricts it to members only. Absent is treated as follow-space-visibility. */
  userInformationVisibility?: Maybe<UserInformationVisibility>;
};

export enum SpaceSortMode {
  Alphabetical = 'ALPHABETICAL',
  Custom = 'CUSTOM',
}

export type SpaceSubscription = {
  __typename?: 'SpaceSubscription';
  /** The expiry date of this subscription, null if it does never expire. */
  expires?: Maybe<Scalars['DateTime']['output']>;
  /** The name of the Subscription. */
  name: LicensingCredentialBasedCredentialType;
};

export enum SpaceVisibility {
  Active = 'ACTIVE',
  Archived = 'ARCHIVED',
  Demo = 'DEMO',
  Inactive = 'INACTIVE',
}

export type StorageAggregator = {
  __typename?: 'StorageAggregator';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The Storage Bucket for files directly on this Storage Aggregator (legacy). */
  directStorageBucket: StorageBucket;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The key information about the entity using this StorageAggregator, if any. */
  parentEntity?: Maybe<StorageAggregatorParent>;
  /** The aggregate size of all StorageBuckets for this StorageAggregator. */
  size: Scalars['Float']['output'];
  /** The list of child storageAggregators for this StorageAggregator. */
  storageAggregators: Array<StorageAggregator>;
  /** The Storage Buckets that are being managed via this StorageAggregators. */
  storageBuckets: Array<StorageBucket>;
  /** A type of entity that this StorageAggregator is being used with. */
  type?: Maybe<StorageAggregatorType>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

/** Valid parent is Account, Space, User, Organization, Platform */
export type StorageAggregatorParent = {
  __typename?: 'StorageAggregatorParent';
  /** The display name. */
  displayName: Scalars['String']['output'];
  /** The UUID of the parent entity. */
  id: Scalars['UUID']['output'];
  /** If the parent entity is a Space, then the level of the Space. */
  level?: Maybe<SpaceLevel>;
  /** The URL that can be used to access the parent entity. */
  url: Scalars['String']['output'];
};

export enum StorageAggregatorType {
  Account = 'ACCOUNT',
  Conversation = 'CONVERSATION',
  Organization = 'ORGANIZATION',
  Platform = 'PLATFORM',
  Space = 'SPACE',
  User = 'USER',
}

export type StorageBucket = {
  __typename?: 'StorageBucket';
  /** Mime types allowed to be stored on this StorageBucket. */
  allowedMimeTypes: Array<Scalars['String']['output']>;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** A single Document */
  document?: Maybe<Document>;
  /** The list of Documents for this StorageBucket. */
  documents: Array<Document>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Maximum allowed file size on this StorageBucket. */
  maxFileSize: Scalars['Float']['output'];
  /** The key information about the entity using this StorageBucket, if any. */
  parentEntity?: Maybe<StorageBucketParent>;
  /** The aggregate size of all Documents for this StorageBucket. */
  size: Scalars['Float']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type StorageBucketDocumentArgs = {
  ID: Scalars['UUID']['input'];
};

export type StorageBucketDocumentsArgs = {
  IDs?: InputMaybe<Array<Scalars['UUID']['input']>>;
  limit?: InputMaybe<Scalars['Float']['input']>;
};

export type StorageBucketParent = {
  __typename?: 'StorageBucketParent';
  /** The display name. */
  displayName: Scalars['String']['output'];
  /** The UUID of the parent entity. */
  id: Scalars['UUID']['output'];
  /** The type of entity that this StorageBucket is being used with. */
  type: ProfileType;
  /** The URL that can be used to access the parent entity. */
  url: Scalars['String']['output'];
};

export type StorageBucketUploadFileInput = {
  storageBucketId: Scalars['String']['input'];
  /** Is this a temporary Document that will be moved later to another StorageBucket. */
  temporaryLocation?: InputMaybe<Scalars['Boolean']['input']>;
};

export type StorageBucketUploadFileOnLinkInput = {
  linkID: Scalars['String']['input'];
};

export type StorageBucketUploadFileOnReferenceInput = {
  referenceID: Scalars['String']['input'];
};

export type StorageBucketUploadFileResult = {
  __typename?: 'StorageBucketUploadFileResult';
  /** The ID of the uploaded Document. */
  id: Scalars['UUID']['output'];
  /** The publicly accessible URL for the uploaded file. */
  url: Scalars['String']['output'];
};

export type StorageConfig = {
  __typename?: 'StorageConfig';
  /** Config for uploading files to Alkemio. */
  file: FileStorageConfig;
};

export type SubmitCalloutFormResponseInput = {
  /** The response visibility the respondent was shown before submitting. The submission is rejected when the Form is now visible to a wider audience. */
  acknowledgedVisibility: CalloutFormResponseVisibility;
  answers: Array<CalloutFormAnswerInput>;
  formID: Scalars['UUID']['input'];
};

export type SubscribeToPushNotificationsInput = {
  /** The auth key from PushSubscription.getKey('auth'), Base64URL-encoded */
  auth: Scalars['String']['input'];
  /** The push service endpoint URL from PushSubscription.endpoint */
  endpoint: Scalars['String']['input'];
  /** The p256dh key from PushSubscription.getKey('p256dh'), Base64URL-encoded */
  p256dh: Scalars['String']['input'];
  /** Optional browser/device user agent for display in subscription management UI */
  userAgent?: InputMaybe<Scalars['String']['input']>;
};

export type Subscription = {
  __typename?: 'Subscription';
  activityCreated: ActivityCreatedSubscriptionResult;
  /** Receive new Update messages on Communities the currently authenticated User is a member of. */
  calloutPostCreated: CalloutPostCreated;
  /** Receive conversation events for the authenticated user. Includes conversation lifecycle (created, updated, deleted), messages (received, removed), membership changes (member added, removed), and read receipts. */
  conversationEvents: ConversationEventSubscriptionResult;
  /** Receive updates on Discussions */
  forumDiscussionUpdated: Discussion;
  /** New in-app notification received for the currently authenticated user. */
  inAppNotificationReceived: InAppNotification;
  /** Counter of unread in-app notifications for the currently authenticated user. */
  notificationsUnreadCount: Scalars['Int']['output'];
  /** Subscribe to option changes on a specific Poll. Fires when options are added, removed, updated, or reordered. Always delivered regardless of resultsVisibility. */
  pollOptionsChanged: PollOptionsChangedSubscriptionResult;
  /** Subscribe to vote updates on a specific Poll. Fires when votes are cast or updated. When resultsVisibility = HIDDEN and the subscriber has not voted, events are suppressed. */
  pollVoteUpdated: PollVoteUpdatedSubscriptionResult;
  /** Receive Room event */
  roomEvents: RoomEventSubscriptionResult;
  /** Receive new Subspaces created on the Space. */
  subspaceCreated: SubspaceCreated;
  /** Receive updates on virtual contributors */
  virtualContributorUpdated: VirtualContributorUpdatedSubscriptionResult;
};

export type SubscriptionActivityCreatedArgs = {
  input: ActivityCreatedSubscriptionInput;
};

export type SubscriptionCalloutPostCreatedArgs = {
  calloutID: Scalars['UUID']['input'];
};

export type SubscriptionForumDiscussionUpdatedArgs = {
  forumID: Scalars['UUID']['input'];
};

export type SubscriptionPollOptionsChangedArgs = {
  pollID: Scalars['UUID']['input'];
};

export type SubscriptionPollVoteUpdatedArgs = {
  pollID: Scalars['UUID']['input'];
};

export type SubscriptionRoomEventsArgs = {
  roomID: Scalars['UUID']['input'];
};

export type SubscriptionSubspaceCreatedArgs = {
  spaceID: Scalars['UUID']['input'];
};

export type SubscriptionVirtualContributorUpdatedArgs = {
  virtualContributorID: Scalars['UUID']['input'];
};

export type SubspaceCreated = {
  __typename?: 'SubspaceCreated';
  /** The identifier for the Space on which the subspace was created. */
  spaceID: Scalars['UUID']['output'];
  /** The subspace that has been created. */
  subspace: Space;
};

export type Tagset = {
  __typename?: 'Tagset';
  /** The allowed values for this Tagset. */
  allowedValues: Array<Scalars['String']['output']>;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  name: Scalars['String']['output'];
  tags: Array<Scalars['String']['output']>;
  type: TagsetType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type TagsetArgs = {
  /** Return only Callouts that match one of the tagsets and any of the tags in them. */
  name: TagsetReservedName;
  /** A list of tags to include. */
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
};

export enum TagsetReservedName {
  Capabilities = 'CAPABILITIES',
  Default = 'DEFAULT',
  FlowState = 'FLOW_STATE',
  Keywords = 'KEYWORDS',
  Skills = 'SKILLS',
  Task = 'TASK',
}

export type TagsetTemplate = {
  __typename?: 'TagsetTemplate';
  allowedValues: Array<Scalars['String']['output']>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** For Tagsets of type SELECT_ONE, the default selected value. */
  defaultSelectedValue?: Maybe<Scalars['String']['output']>;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  name: Scalars['String']['output'];
  type: TagsetType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum TagsetType {
  Freeform = 'FREEFORM',
  SelectMany = 'SELECT_MANY',
  SelectOne = 'SELECT_ONE',
}

export type Task = {
  __typename?: 'Task';
  /** The timestamp when the task was created */
  created: Scalars['Float']['output'];
  /** the timestamp when the task was completed */
  end?: Maybe<Scalars['Float']['output']>;
  /** info about the errors of the task */
  errors?: Maybe<Array<Scalars['String']['output']>>;
  /** The UUID of the task */
  id: Scalars['UUID']['output'];
  /** Amount of items that need to be processed */
  itemsCount?: Maybe<Scalars['Float']['output']>;
  /** Amount of items that are already processed */
  itemsDone?: Maybe<Scalars['Float']['output']>;
  /** The progress  of the task if the total item count is defined */
  progress?: Maybe<Scalars['Float']['output']>;
  /** info about the completed part of the task */
  results?: Maybe<Array<Scalars['String']['output']>>;
  /** The timestamp when the task was started */
  start: Scalars['Float']['output'];
  /** The current status of the task */
  status: TaskStatus;
  /** TBD */
  type?: Maybe<Scalars['String']['output']>;
};

export type TaskColumnCount = {
  __typename?: 'TaskColumnCount';
  /** The Tasks board column, in the board-defined order. */
  column: Scalars['String']['output'];
  /** The number of tasks currently in this column. */
  count: Scalars['Int']['output'];
};

/** The current status of the task */
export enum TaskStatus {
  Completed = 'COMPLETED',
  Errored = 'ERRORED',
  InProgress = 'IN_PROGRESS',
}

export type Template = {
  __typename?: 'Template';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The Callout for this Template. */
  callout?: Maybe<Callout>;
  /** The classification vocabulary; null unless this Template is of type CLASSIFICATION — and never null when it is. */
  classification?: Maybe<ClassificationTemplateContent>;
  /** The Community Guidelines for this Template. */
  communityGuidelines?: Maybe<CommunityGuidelines>;
  /** The Space for this Template. */
  contentSpace?: Maybe<TemplateContentSpace>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The description for Post Templates to users filling out a new Post based on this Template. */
  postDefaultDescription?: Maybe<Scalars['Markdown']['output']>;
  /** The Profile for this Template. */
  profile: Profile;
  /** The type for this Template. */
  type: TemplateType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The Whiteboard for this Template. */
  whiteboard?: Maybe<Whiteboard>;
};

export type TemplateContentSpace = {
  __typename?: 'TemplateContentSpace';
  /** Template to be used to tell About a new Space. */
  about: SpaceAbout;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The collaboration for the TemplateContentSpace. */
  collaboration: Collaboration;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The level of this TemplateContentSpace */
  level: SpaceLevel;
  /** The settings for this TemplateContentSpace. */
  settings: SpaceSettings;
  /** The template subspaces for the Template Content Space. */
  subspaces: Array<TemplateContentSpace>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type TemplateDefault = {
  __typename?: 'TemplateDefault';
  /** The type of any Template stored here. */
  allowedTemplateType: TemplateType;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The template accessible via this TemplateDefault, if any. */
  template?: Maybe<Template>;
  /** The type of this TemplateDefault. */
  type: TemplateDefaultType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export enum TemplateDefaultType {
  PlatformSpace = 'PLATFORM_SPACE',
  PlatformSpaceTutorials = 'PLATFORM_SPACE_TUTORIALS',
  PlatformSubspace = 'PLATFORM_SUBSPACE',
  PlatformSubspaceKnowledge = 'PLATFORM_SUBSPACE_KNOWLEDGE',
  SpaceSubspace = 'SPACE_SUBSPACE',
}

export type TemplateResult = {
  __typename?: 'TemplateResult';
  /** The InnovationPack where this Template is being returned from. */
  innovationPack: InnovationPack;
  /** The Template that is being returned. */
  template: Template;
};

export enum TemplateType {
  Callout = 'CALLOUT',
  Classification = 'CLASSIFICATION',
  CommunityGuidelines = 'COMMUNITY_GUIDELINES',
  Post = 'POST',
  Space = 'SPACE',
  Whiteboard = 'WHITEBOARD',
}

export type TemplatesManager = {
  __typename?: 'TemplatesManager';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The TemplateDefaults in this TemplatesManager. */
  templateDefaults: Array<TemplateDefault>;
  /** The templatesSet in use by this TemplatesManager. */
  templatesSet?: Maybe<TemplatesSet>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type TemplatesSet = {
  __typename?: 'TemplatesSet';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The CalloutTemplates in this TemplatesSet. */
  calloutTemplates: Array<Template>;
  /** The total number of CalloutTemplates in this TemplatesSet. */
  calloutTemplatesCount: Scalars['Float']['output'];
  /** The Classification Templates in this TemplatesSet. */
  classificationTemplates: Array<Template>;
  /** The total number of Classification Templates in this TemplatesSet. */
  classificationTemplatesCount: Scalars['Float']['output'];
  /** The CommunityGuidelines in this TemplatesSet. */
  communityGuidelinesTemplates: Array<Template>;
  /** The total number of CommunityGuidelinesTemplates in this TemplatesSet. */
  communityGuidelinesTemplatesCount: Scalars['Float']['output'];
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Post Templates in this TemplatesSet. */
  postTemplates: Array<Template>;
  /** The total number of Post Templates in this TemplatesSet. */
  postTemplatesCount: Scalars['Float']['output'];
  /** The Space Templates in this TemplatesSet. */
  spaceTemplates: Array<Template>;
  /** The total number of Space Templates in this TemplatesSet. */
  spaceTemplatesCount: Scalars['Float']['output'];
  /** The Templates in this TemplatesSet. */
  templates: Array<Template>;
  /** The total number of Templates in this TemplatesSet. */
  templatesCount: Scalars['Float']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The WhiteboardTemplates in this TemplatesSet. */
  whiteboardTemplates: Array<Template>;
  /** The total number of WhiteboardTemplates in this TemplatesSet. */
  whiteboardTemplatesCount: Scalars['Float']['output'];
};

export type Timeline = {
  __typename?: 'Timeline';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The Innovation Library for the timeline */
  calendar: Calendar;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type TransferAccountInnovationHubInput = {
  /** The Innovation Hub to be transferred. */
  innovationHubID: Scalars['UUID']['input'];
  /** The Account to which the Innovation Hub will be transferred. */
  targetAccountID: Scalars['UUID']['input'];
};

export type TransferAccountInnovationPackInput = {
  /** The InnovationPack to be transferred. */
  innovationPackID: Scalars['UUID']['input'];
  /** The Account to which the Innovation Pack will be transferred. */
  targetAccountID: Scalars['UUID']['input'];
};

export type TransferAccountSpaceInput = {
  /** The Space to be transferred. */
  spaceID: Scalars['UUID']['input'];
  /** The Account to which the Space will be transferred. */
  targetAccountID: Scalars['UUID']['input'];
};

export type TransferAccountVirtualContributorInput = {
  /** The Account to which the Virtual Contributor will be transferred. */
  targetAccountID: Scalars['UUID']['input'];
  /** The Virtual Contributor to be transferred. */
  virtualContributorID: Scalars['UUID']['input'];
};

export type TransferCalloutInput = {
  /** The Callout to be transferred. */
  calloutID: Scalars['UUID']['input'];
  /** The target CalloutsSet to which the Callout will be transferred. */
  targetCalloutsSetID: Scalars['UUID']['input'];
};

export type UnregisterDevicePushTokenInput = {
  /** The native push token to unbind from the current user. */
  token: Scalars['String']['input'];
};

export type UnsubscribeFromPushNotificationsInput = {
  /** The ID of the push subscription to remove. */
  subscriptionID: Scalars['UUID']['input'];
};

export type UpdateActorNameIdInput = {
  /** The Actor (User, Organization or VirtualContributor) to rename. */
  actorID: Scalars['UUID']['input'];
  /** The new URL path (nameID) for the Actor. */
  nameID: Scalars['NameID']['input'];
};

export type UpdateAiPersonaInput = {
  ID: Scalars['UUID']['input'];
  engine?: InputMaybe<AiPersonaEngine>;
  externalConfig?: InputMaybe<ExternalConfigInput>;
  prompt?: InputMaybe<Array<Scalars['String']['input']>>;
  promptGraph?: InputMaybe<PromptGraphInput>;
};

export type UpdateApplicationFormOnRoleSetInput = {
  formData: UpdateFormInput;
  roleSetID: Scalars['UUID']['input'];
};

export type UpdateBaselineLicensePlanOnAccount = {
  /** The Account to update the Baseline License Plan. */
  accountID: Scalars['UUID']['input'];
  /** The number of Innovation Packs allowed. */
  innovationPacks?: InputMaybe<Scalars['Int']['input']>;
  /** The number of Free Spaces allowed. */
  spaceFree?: InputMaybe<Scalars['Int']['input']>;
  /** The number of Plus Spaces allowed. */
  spacePlus?: InputMaybe<Scalars['Int']['input']>;
  /** The number of Premium Spaces allowed. */
  spacePremium?: InputMaybe<Scalars['Int']['input']>;
  /** The number of Starting Pages allowed. */
  startingPages?: InputMaybe<Scalars['Int']['input']>;
  /** The number of Virtual Contributors allowed. */
  virtualContributor?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateCalendarEventInput = {
  ID: Scalars['UUID']['input'];
  /** The length of the event in days. */
  durationDays?: InputMaybe<Scalars['Float']['input']>;
  /** The length of the event in minutes. */
  durationMinutes: Scalars['Float']['input'];
  /** Flag to indicate if this event is for multiple days. */
  multipleDays: Scalars['Boolean']['input'];
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
  /** The state date for the event. */
  startDate: Scalars['DateTime']['input'];
  type?: InputMaybe<CalendarEventType>;
  /** Is the event visible on the parent calendar. */
  visibleOnParentCalendar?: InputMaybe<Scalars['Boolean']['input']>;
  /** Flag to indicate if this event is for a whole day. */
  wholeDay: Scalars['Boolean']['input'];
};

export type UpdateCalloutContributionDefaultsInput = {
  /** Remove the stored Whiteboard contribution default. Mutually exclusive with sourceWhiteboardID and sourceCalloutID. */
  clearWhiteboardContent?: InputMaybe<Scalars['Boolean']['input']>;
  /** The default title to use for new contributions. */
  defaultDisplayName?: InputMaybe<Scalars['String']['input']>;
  /** Replace the default from a server-owned live Whiteboard contribution-default draft. Mutually exclusive with either source field and clearWhiteboardContent. */
  draftWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
  /** The default description to use for new Post contributions. */
  postDescription?: InputMaybe<Scalars['Markdown']['input']>;
  /** Copy the internal Whiteboard contribution default from this source Callout. Mutually exclusive with sourceWhiteboardID and clearWhiteboardContent. */
  sourceCalloutID?: InputMaybe<Scalars['UUID']['input']>;
  /** Replace the default from an existing Whiteboard. The server copies its content and media into the owning Callout bucket; the source id is not persisted. */
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
};

export type UpdateCalloutContributorsSettingsInput = {
  /** When provided, replaces the selected contributor types (at least one). */
  contributorTypes?: InputMaybe<Array<ActorType>>;
  /** The default contributor type (one of contributorTypes). Defaults to the first selected type. */
  defaultContributorType?: InputMaybe<ActorType>;
  /** The default display mode. Defaults to LIST; MAP requires a locatable contributor type. */
  defaultView?: InputMaybe<ContributorCollectionView>;
  /** Admin-fixed initial map view. Omitted ⇒ stored view unchanged; explicit null ⇒ clear to automatic framing. */
  mapView?: InputMaybe<CreateCalloutContributorsMapViewInput>;
};

export type UpdateCalloutEntityInput = {
  ID: Scalars['UUID']['input'];
  classification?: InputMaybe<UpdateClassificationInput>;
  contributionDefaults?: InputMaybe<UpdateCalloutContributionDefaultsInput>;
  framing?: InputMaybe<UpdateCalloutFramingInput>;
  /** Set Group for this Callout. */
  groupName?: InputMaybe<Scalars['String']['input']>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  settings?: InputMaybe<UpdateCalloutSettingsInput>;
  /** The sort order to assign to this Callout. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
};

export type UpdateCalloutFormInput = {
  /** The optional plain-text description of the Form, at most 2048 characters. Trimmed; empty or whitespace-only (or null) clears it; omit to leave it unchanged. */
  description?: InputMaybe<Scalars['String']['input']>;
  formID: Scalars['UUID']['input'];
  /** The complete ordered list of questions. Omit to leave the questions unchanged. */
  questions?: InputMaybe<Array<UpdateCalloutFormQuestionInput>>;
  settings?: InputMaybe<UpdateCalloutFormSettingsInput>;
  /** The optional plain-text title of the Form, at most 512 characters. Trimmed; empty or whitespace-only (or null) clears it; omit to leave it unchanged. */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCalloutFormQuestionInput = {
  explanation?: InputMaybe<Scalars['String']['input']>;
  /** The ID of an existing question. Absent for a new question; an unknown ID is rejected. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  options?: InputMaybe<Array<UpdateCalloutFormQuestionOptionInput>>;
  prompt: Scalars['String']['input'];
  required: Scalars['Boolean']['input'];
  type: CalloutFormQuestionType;
};

export type UpdateCalloutFormQuestionOptionInput = {
  /** The ID of an existing option. Absent for a new option; an unknown ID is rejected. */
  id?: InputMaybe<Scalars['UUID']['input']>;
  label: Scalars['String']['input'];
};

export type UpdateCalloutFormSettingsInput = {
  /** Whether the Form box starts collapsed for every viewer. Omit (or null) to leave it unchanged. */
  defaultCollapsed?: InputMaybe<Scalars['Boolean']['input']>;
  responseMode?: InputMaybe<CalloutFormResponseMode>;
  state?: InputMaybe<CalloutFormState>;
  visibility?: InputMaybe<CalloutFormResponseVisibility>;
};

export type UpdateCalloutFramingInput = {
  /** Collabora document input. Used when switching framing type to COLLABORA_DOCUMENT. */
  collaboraDocument?: InputMaybe<CreateCollaboraDocumentInput>;
  link?: InputMaybe<UpdateLinkInput>;
  /** The new markdown content for the Memo. */
  memoContent?: InputMaybe<Scalars['Markdown']['input']>;
  /** Updates for the Poll attached to this Framing. Only applies when type = POLL. */
  poll?: InputMaybe<UpdatePollInput>;
  /** The Profile of the Template. */
  profile?: InputMaybe<UpdateProfileInput>;
  /** Replace the framing Whiteboard from another Whiteboard through a server-side authorized copy. */
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
  /** The type of additional content attached to the framing of the callout. */
  type?: InputMaybe<CalloutFramingType>;
  /** The new preview settings for the Whiteboard. */
  whiteboardPreviewSettings?: InputMaybe<UpdateWhiteboardPreviewSettingsInput>;
};

export type UpdateCalloutPublishInfoInput = {
  /** The identifier for the Callout whose publisher is to be updated. */
  calloutID: Scalars['UUID']['input'];
  /** The timestamp to set for the publishing of the Callout. */
  publishDate?: InputMaybe<Scalars['Float']['input']>;
  /** The identifier of the publisher of the Callout. */
  publisherID?: InputMaybe<Scalars['UUID']['input']>;
};

export type UpdateCalloutSelectionSettingsInput = {
  /** The selection mode (AUTO or CUSTOM). When omitted, the stored mode is unchanged. */
  mode?: InputMaybe<CalloutSelectionMode>;
  /** Replaces the curated selection in full (CUSTOM mode). At most 500 entries. Deduplicated by the server. When omitted, the stored list is unchanged. */
  selectedIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type UpdateCalloutSettingsContributionInput = {
  /** Indicate who can add more contributions to the callout. */
  canAddContributions?: InputMaybe<CalloutAllowedActors>;
  /** Can comment to contributions callout. */
  commentsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Can add contributions to the Callout. Allowed Contribution types is going to be readOnly, so this field can be used to enable or disable the contribution temporarily instead of setting allowedTypes to None. */
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateCalloutSettingsFramingInput = {
  /** Can comment to callout framing. */
  commentsEnabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Configuration for a contributor-collection callout. Provide only when framing.type = CONTRIBUTORS. */
  contributors?: InputMaybe<UpdateCalloutContributorsSettingsInput>;
  /** Manual-selection settings for collection callouts (CONTRIBUTORS or SPACES). Provide only when framing.type ∈ {CONTRIBUTORS, SPACES}. */
  selection?: InputMaybe<UpdateCalloutSelectionSettingsInput>;
  /** Card-variant settings. Provide only when framing.type = SPACES. */
  spaces?: InputMaybe<UpdateCalloutSpacesSettingsInput>;
};

export type UpdateCalloutSettingsInput = {
  contribution?: InputMaybe<UpdateCalloutSettingsContributionInput>;
  framing?: InputMaybe<UpdateCalloutSettingsFramingInput>;
  /** Visibility of the Callout. */
  visibility?: InputMaybe<CalloutVisibility>;
};

export type UpdateCalloutSpacesSettingsInput = {
  /** The card variant (COMPACT or EXPANDED). When omitted, the stored value is unchanged. */
  cardVariant?: InputMaybe<SpaceCollectionCardVariant>;
};

export type UpdateCalloutVisibilityInput = {
  /** The identifier for the Callout whose visibility is to be updated. */
  calloutID: Scalars['String']['input'];
  /** Send a notification on publishing. */
  sendNotification?: InputMaybe<Scalars['Boolean']['input']>;
  /** Visibility of the Callout. */
  visibility: CalloutVisibility;
};

export type UpdateCalloutsSortOrderInput = {
  /** The IDs of the callouts to update the sort order on */
  calloutIDs: Array<Scalars['UUID']['input']>;
  calloutsSetID: Scalars['UUID']['input'];
};

export type UpdateClassificationEntryDisplayInput = {
  classificationEntryID: Scalars['UUID']['input'];
  display: Scalars['Boolean']['input'];
};

export type UpdateClassificationEntryInput = {
  cardinality?: InputMaybe<ClassificationCardinality>;
  classificationEntryID: Scalars['UUID']['input'];
  displayLabel?: InputMaybe<Scalars['String']['input']>;
  values?: InputMaybe<Array<CreateClassificationValueInput>>;
};

export type UpdateClassificationEntrySelectionInput = {
  classificationEntryID: Scalars['UUID']['input'];
  /** The complete set of selected value ids. An empty list clears the selection. */
  selectedValueIDs: Array<Scalars['String']['input']>;
};

export type UpdateClassificationInput = {
  tagsets?: InputMaybe<Array<UpdateTagsetInput>>;
};

export type UpdateClassificationSelectTagsetValueInput = {
  classificationID: Scalars['UUID']['input'];
  selectedValue: Scalars['String']['input'];
  tagsetName: Scalars['String']['input'];
};

export type UpdateCollaboraDocumentInput = {
  /** The ID of the CollaboraDocument to update. */
  ID: Scalars['UUID']['input'];
  /** Updated display name for the document. */
  displayName?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCollaborationFromSpaceTemplateInput = {
  /** Add the Callouts from the Collaboration Template */
  addCallouts?: InputMaybe<Scalars['Boolean']['input']>;
  /** ID of the Collaboration to be updated */
  collaborationID: Scalars['UUID']['input'];
  /** Delete existing Callouts before applying template. When combined with addCallouts=true, enables Replace All behavior. */
  deleteExistingCallouts?: InputMaybe<Scalars['Boolean']['input']>;
  /** The Space Template whose Collaboration that will be used for updates to the target Collaboration */
  spaceTemplateID: Scalars['UUID']['input'];
};

export type UpdateCommunityGuidelinesEntityInput = {
  /** ID of the CommunityGuidelines */
  communityGuidelinesID: Scalars['UUID']['input'];
  /** The Profile for this community guidelines. */
  profile: UpdateProfileInput;
};

export type UpdateContributionCalloutsSortOrderInput = {
  calloutID: Scalars['UUID']['input'];
  /** The IDs of the contributions to update the sort order on */
  contributionIDs: Array<Scalars['UUID']['input']>;
};

export type UpdateConversationInput = {
  /** Avatar URL for the conversation. Accepts mxc:// or https:// URLs. Pass empty string to remove. */
  avatarUrl?: InputMaybe<Scalars['String']['input']>;
  /** The ID of the conversation to update. */
  conversationID: Scalars['UUID']['input'];
  /** New display name for the conversation. Only GROUP conversations support custom names. */
  displayName?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateDiscussionInput = {
  ID: Scalars['UUID']['input'];
  /** The category for the Discussion */
  category?: InputMaybe<ForumDiscussionCategory>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
};

export type UpdateDocumentInput = {
  ID: Scalars['UUID']['input'];
  /** Display name. Currently rejected with a ValidationException — for documents owned by a parent entity (e.g., CollaboraDocument, Profile), use the parent's update mutation, which carries the context (file extension, MIME, profile coupling) needed to keep editor titles, download names, and the file-service row in sync. Direct rename via updateDocument will be wired when documents become a directly-managed resource (e.g., a per-space documents collection). */
  displayName?: InputMaybe<Scalars['String']['input']>;
  tagset?: InputMaybe<UpdateTagsetInput>;
};

export type UpdateFormInput = {
  description: Scalars['Markdown']['input'];
  questions: Array<UpdateFormQuestionInput>;
};

export type UpdateFormQuestionInput = {
  /** The explation text to clarify the question. */
  explanation: Scalars['String']['input'];
  /** The maxiumum length of the answer, in characters, up to a limit of 512. */
  maxLength: Scalars['Float']['input'];
  /** The question to be answered */
  question: Scalars['String']['input'];
  /** Whether an answer is required for this Question. */
  required: Scalars['Boolean']['input'];
  /** The sort order of this question in a wider set of questions. */
  sortOrder: Scalars['Float']['input'];
};

export type UpdateInnovationFlowCurrentStateInput = {
  /** ID of the Innovation Flow State to be selected as the current one. */
  currentStateID: Scalars['UUID']['input'];
  /** ID of the Innovation Flow */
  innovationFlowID: Scalars['UUID']['input'];
};

export type UpdateInnovationFlowInput = {
  /** ID of the Innovation Flow */
  innovationFlowID: Scalars['UUID']['input'];
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
};

export type UpdateInnovationFlowStateInput = {
  /** Optional. The explanation text to clarify the State; omission leaves the stored value unchanged. */
  description?: InputMaybe<Scalars['Markdown']['input']>;
  /** Optional. The display name for the State; omission leaves the stored value unchanged. */
  displayName?: InputMaybe<Scalars['String']['input']>;
  /** ID of the Innovation Flow */
  innovationFlowStateID: Scalars['UUID']['input'];
  settings?: InputMaybe<UpdateInnovationFlowStateSettingsInput>;
};

export type UpdateInnovationFlowStateSettingsInput = {
  /** Optional. Sets whether new callouts can be added to this State; omission leaves the stored value unchanged. */
  allowNewCallouts?: InputMaybe<Scalars['Boolean']['input']>;
  /** Optional. Sets how Post descriptions in this State are displayed in the feed; omission leaves the stored value unchanged. */
  descriptionDisplayMode?: InputMaybe<CalloutDescriptionDisplayMode>;
  /** Optional. Sets whether Posts in this State show publish details (publisher, publish date, avatar) in the feed; omission leaves the stored value unchanged. */
  showPublishDetails?: InputMaybe<Scalars['Boolean']['input']>;
  /** Optional. Ordered sidebar widgets for this State; omission leaves the stored value unchanged. Duplicates rejected; max 20 entries. */
  sidebar?: InputMaybe<Array<SidebarWidget>>;
  /** Optional. Sets whether the phase is shown in member-facing navigation; omission leaves the stored value unchanged. */
  visible?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateInnovationFlowStatesSortOrderInput = {
  innovationFlowID: Scalars['UUID']['input'];
  /** The IDs of the states to update the sort order on */
  stateIDs: Array<Scalars['UUID']['input']>;
};

export type UpdateInnovationHubInput = {
  ID: Scalars['UUID']['input'];
  /** The Innovation Packs curated for this Innovation Hub; full replace. An empty list is allowed and hides the section. Omit to leave unchanged. */
  innovationPackListFilter?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** Flag to control the visibility of the InnovationHub in the platform store. */
  listedInStore?: InputMaybe<Scalars['Boolean']['input']>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
  /** Visibility of the InnovationHub in searches. */
  searchVisibility?: InputMaybe<SearchVisibility>;
  /** A list of Spaces to include in this Innovation Hub; full replace. An empty list is allowed and hides the Spaces listing. Only valid when type 'list' is used. */
  spaceListFilter?: InputMaybe<Array<Scalars['UUID']['input']>>;
  /** Spaces with which visibility this Innovation Hub will display. Only valid when type 'visibility' is used. */
  spaceVisibilityFilter?: InputMaybe<SpaceVisibility>;
  /** The Virtual Contributors curated for this Innovation Hub; full replace. An empty list is allowed and hides the section. Omit to leave unchanged. */
  virtualContributorListFilter?: InputMaybe<Array<Scalars['UUID']['input']>>;
};

export type UpdateInnovationPackInput = {
  ID: Scalars['UUID']['input'];
  /** Flag to control the visibility of the InnovationPack in the platform Library. */
  listedInStore?: InputMaybe<Scalars['Boolean']['input']>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
  /** Visibility of the InnovationPack in searches. */
  searchVisibility?: InputMaybe<SearchVisibility>;
};

export type UpdateKnowledgeBaseInput = {
  /** The Profile of the Template. */
  profile?: InputMaybe<UpdateProfileInput>;
};

export type UpdateLicensePlanInput = {
  ID: Scalars['UUID']['input'];
  /** Assign this plan to all new Organization accounts */
  assignToNewOrganizationAccounts?: InputMaybe<Scalars['Boolean']['input']>;
  /** Assign this plan to all new User accounts */
  assignToNewUserAccounts?: InputMaybe<Scalars['Boolean']['input']>;
  /** Is this plan enabled? */
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  /** Is this plan free? */
  isFree?: InputMaybe<Scalars['Boolean']['input']>;
  /** The credential to represent this plan */
  licenseCredential?: InputMaybe<LicensingCredentialBasedCredentialType>;
  /** The price per month of this plan. */
  pricePerMonth?: InputMaybe<Scalars['Float']['input']>;
  /** Does this plan require contact support */
  requiresContactSupport?: InputMaybe<Scalars['Boolean']['input']>;
  /** Does this plan require a payment method? */
  requiresPaymentMethod?: InputMaybe<Scalars['Boolean']['input']>;
  /** The sorting order for this Plan. */
  sortOrder?: InputMaybe<Scalars['Float']['input']>;
  /** Is there a trial period enabled */
  trialEnabled?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateLicensePolicyCredentialRuleInput = {
  ID: Scalars['UUID']['input'];
  credentialType: LicensingCredentialBasedCredentialType;
  grantedEntitlements: Array<LicensingGrantedEntitlementInput>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateLinkInput = {
  ID: Scalars['UUID']['input'];
  /** The Profile of the Link. */
  profile?: InputMaybe<UpdateProfileInput>;
  uri?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateLocationInput = {
  addressLine1?: InputMaybe<Scalars['String']['input']>;
  addressLine2?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  country?: InputMaybe<Scalars['String']['input']>;
  postalCode?: InputMaybe<Scalars['String']['input']>;
  stateOrProvince?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMemoEntityInput = {
  ID: Scalars['UUID']['input'];
  contentUpdatePolicy?: InputMaybe<ContentUpdatePolicy>;
  /** The Profile of this entity. */
  profile?: InputMaybe<UpdateProfileInput>;
};

export type UpdateNotificationStateInput = {
  /** The ID of the notification to update. */
  ID: Scalars['UUID']['input'];
  /** The new state of the notification. */
  state: NotificationEventInAppState;
};

export type UpdateOrganizationInput = {
  ID: Scalars['UUID']['input'];
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  domain?: InputMaybe<Scalars['String']['input']>;
  legalEntityName?: InputMaybe<Scalars['String']['input']>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
  website?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateOrganizationSettingsEntityInput = {
  membership?: InputMaybe<UpdateOrganizationSettingsMembershipInput>;
  privacy?: InputMaybe<UpdateOrganizationSettingsPrivacyInput>;
  /** The second-factor rule for the members of this Organization. */
  security?: InputMaybe<UpdateOrganizationSettingsSecurityInput>;
};

export type UpdateOrganizationSettingsInput = {
  /** The identifier for the Organization whose settings are to be updated. */
  organizationID: Scalars['UUID']['input'];
  /** Update the settings for the Organization. */
  settings: UpdateOrganizationSettingsEntityInput;
};

export type UpdateOrganizationSettingsMembershipInput = {
  /** Allow registered users to apply to associate with this Organization. */
  allowApplications?: InputMaybe<Scalars['Boolean']['input']>;
  /** Allow Spaces to invite this Organization to join them. */
  allowSpaceInvitations?: InputMaybe<Scalars['Boolean']['input']>;
  /** Allow Users with email addresses matching the domain of this Organization to join. */
  allowUsersMatchingDomainToJoin?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateOrganizationSettingsPrivacyInput = {
  /** Allow contribution roles (membership, lead etc) in Spaces to be visible. */
  contributionRolesPubliclyVisible: Scalars['Boolean']['input'];
};

export type UpdateOrganizationSettingsSecurityInput = {
  /** Require holders of an organization role (owner, admin, associate) to use a second factor. Switching it on starts a fourteen-day grace. */
  secondFactorRequired?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdatePlatformSettingsInput = {
  integration?: InputMaybe<UpdatePlatformSettingsIntegrationInput>;
  /** The second-factor rule for platform roles. */
  security?: InputMaybe<UpdatePlatformSettingsSecurityInput>;
};

export type UpdatePlatformSettingsIntegrationInput = {
  /** Update the list of allowed URLs for iFrames within Markdown content. */
  iframeAllowedUrls: Array<Scalars['String']['input']>;
  /** Update the list of email addresses blocked from receiving notifications. */
  notificationEmailBlacklist?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdatePlatformSettingsSecurityInput = {
  /** Require holders of a Platform … role to use a second factor. Switching it on starts a fourteen-day grace. */
  secondFactorRequiredForPlatformRoles?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdatePollInput = {
  /** Updated title for the Poll (max 512 chars). This is the only mutable property once a poll is created; options are managed via separate mutations. */
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePollOptionInput = {
  optionID: Scalars['UUID']['input'];
  pollID: Scalars['UUID']['input'];
  text: Scalars['String']['input'];
};

export type UpdatePollStatusInput = {
  /** The ID of the Poll to update. */
  pollID: Scalars['UUID']['input'];
  /** The new status for the poll. */
  status: PollStatus;
};

export type UpdatePostInput = {
  ID: Scalars['UUID']['input'];
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
};

export type UpdateProfileDirectInput = {
  description?: InputMaybe<Scalars['Markdown']['input']>;
  /** The display name for the entity. */
  displayName?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<UpdateLocationInput>;
  profileID: Scalars['UUID']['input'];
  references?: InputMaybe<Array<UpdateReferenceInput>>;
  /** A memorable short description for this entity. */
  tagline?: InputMaybe<Scalars['String']['input']>;
  tagsets?: InputMaybe<Array<UpdateTagsetInput>>;
};

export type UpdateProfileInput = {
  description?: InputMaybe<Scalars['Markdown']['input']>;
  /** The display name for the entity. */
  displayName?: InputMaybe<Scalars['String']['input']>;
  location?: InputMaybe<UpdateLocationInput>;
  references?: InputMaybe<Array<UpdateReferenceInput>>;
  /** A memorable short description for this entity. */
  tagline?: InputMaybe<Scalars['String']['input']>;
  tagsets?: InputMaybe<Array<UpdateTagsetInput>>;
};

export type UpdateReferenceInput = {
  ID: Scalars['UUID']['input'];
  description?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  uri?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateSpaceAboutInput = {
  /** The Profile of this Space. */
  profile?: InputMaybe<UpdateProfileInput>;
  who?: InputMaybe<Scalars['Markdown']['input']>;
  why?: InputMaybe<Scalars['Markdown']['input']>;
};

export type UpdateSpaceInput = {
  ID: Scalars['UUID']['input'];
  /** Update the Space About information. */
  about?: InputMaybe<UpdateSpaceAboutInput>;
  /** Update the URL path (nameID) for the Space. Protected: additionally requires the UPDATE_NAMEID privilege. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
};

export type UpdateSpaceSettingsCollaborationInput = {
  /** Flag to control if events from Subspaces are visible on this Space calendar as well. */
  allowEventsFromSubspaces?: InputMaybe<Scalars['Boolean']['input']>;
  /** Flag to control if guest users can contribute to this Space. */
  allowGuestContributions?: InputMaybe<Scalars['Boolean']['input']>;
  /** Flag to control if members can create callouts. */
  allowMembersToCreateCallouts?: InputMaybe<Scalars['Boolean']['input']>;
  /** Flag to control if members can create subspaces. */
  allowMembersToCreateSubspaces?: InputMaybe<Scalars['Boolean']['input']>;
  /** Flag to control if members can create video calls in this Space. */
  allowMembersToVideoCall?: InputMaybe<Scalars['Boolean']['input']>;
  /** Flag to control if ability to contribute is inherited from parent Space. */
  inheritMembershipRights?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateSpaceSettingsEntityInput = {
  collaboration?: InputMaybe<UpdateSpaceSettingsCollaborationInput>;
  /** The layout settings for this Space. */
  layout?: InputMaybe<UpdateSpaceSettingsLayoutInput>;
  membership?: InputMaybe<UpdateSpaceSettingsMembershipInput>;
  privacy?: InputMaybe<UpdateSpaceSettingsPrivacyInput>;
  /** The sort mode for subspaces: Alphabetical or Custom. */
  sortMode?: InputMaybe<SpaceSortMode>;
};

export type UpdateSpaceSettingsInput = {
  /** Update the settings for the Space. */
  settings: UpdateSpaceSettingsEntityInput;
  /** The identifier for the Space whose settings are to be updated. */
  spaceID: Scalars['String']['input'];
};

export type UpdateSpaceSettingsLayoutInput = {
  /** The default display mode for callout descriptions. */
  calloutDescriptionDisplayMode: CalloutDescriptionDisplayMode;
};

export type UpdateSpaceSettingsMembershipInput = {
  /** Flag to control if Subspace admins can invite for this Space. */
  allowSubspaceAdminsToInviteMembers: Scalars['Boolean']['input'];
  /** The membership policy in usage for this Space */
  policy: CommunityMembershipPolicy;
  /** The organizations that are trusted to Join as members for this Space */
  trustedOrganizations: Array<Scalars['UUID']['input']>;
};

export type UpdateSpaceSettingsPrivacyInput = {
  /** Flag to control if Platform Support has admin rights. */
  allowPlatformSupportAsAdmin?: InputMaybe<Scalars['Boolean']['input']>;
  mode?: InputMaybe<SpacePrivacyMode>;
  /** Controls who may read member-user information. Follows space visibility by default, or restricts it to members only. */
  userInformationVisibility?: InputMaybe<UserInformationVisibility>;
};

export type UpdateSubspacePinnedInput = {
  /** Whether the subspace should be pinned (true) or unpinned (false). */
  pinned: Scalars['Boolean']['input'];
  /** The ID of the parent Space containing the subspace. */
  spaceID: Scalars['UUID']['input'];
  /** The ID of the subspace to pin or unpin. */
  subspaceID: Scalars['UUID']['input'];
};

export type UpdateSubspacesSortOrderInput = {
  spaceID: Scalars['UUID']['input'];
  /** The IDs of the subspaces to update the sort order on */
  subspaceIDs: Array<Scalars['UUID']['input']>;
};

export type UpdateTagsetInput = {
  ID: Scalars['UUID']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
  tags: Array<Scalars['String']['input']>;
};

export type UpdateTaskColumnOnCalloutInput = {
  /** The Tasks board Callout whose column is being renamed. */
  calloutID: Scalars['UUID']['input'];
  /** The current column name. Matched case-insensitively to an existing column. */
  currentName: Scalars['String']['input'];
  /** The new column name. Tasks in the column follow the rename. */
  newName: Scalars['String']['input'];
};

export type UpdateTaskColumnsSortOrderOnCalloutInput = {
  /** The Tasks board Callout whose columns are being reordered. */
  calloutID: Scalars['UUID']['input'];
  /** Every existing column exactly once, in the new left-to-right order. Matched case-insensitively. */
  columnNames: Array<Scalars['String']['input']>;
};

export type UpdateTemplateContentSpaceInput = {
  ID: Scalars['UUID']['input'];
  /** Update the TemplateContentSpace About information. */
  about?: InputMaybe<UpdateSpaceAboutInput>;
  /** Update the settings for the Space. */
  settings: UpdateSpaceSettingsEntityInput;
};

export type UpdateTemplateDefaultTemplateInput = {
  /** The identifier for the TemplateDefault to be updated. */
  templateDefaultID: Scalars['UUID']['input'];
  /** The ID for the Template to use. */
  templateID: Scalars['UUID']['input'];
};

export type UpdateTemplateFromSpaceInput = {
  /** Whether to reproduce the hierarchy or just the space. */
  recursive?: InputMaybe<Scalars['Boolean']['input']>;
  /** The Space whose content should be copied to this Template. */
  spaceID: Scalars['UUID']['input'];
  /** The ID of the Template. */
  templateID: Scalars['UUID']['input'];
};

export type UpdateTemplateInput = {
  ID: Scalars['UUID']['input'];
  /** The cardinality and value set for a Classification Template. */
  classificationData?: InputMaybe<CreateClassificationTemplateContentInput>;
  /** The default description to be pre-filled when users create Posts based on this template. */
  postDefaultDescription?: InputMaybe<Scalars['Markdown']['input']>;
  /** The Profile of the Template. */
  profile?: InputMaybe<UpdateProfileInput>;
  /** Replace this Whiteboard Template from an existing Whiteboard through a server-side authorized copy. */
  sourceWhiteboardID?: InputMaybe<Scalars['UUID']['input']>;
};

export type UpdateUserGroupInput = {
  ID: Scalars['UUID']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
  profileData?: InputMaybe<UpdateProfileInput>;
};

export type UpdateUserInput = {
  ID: Scalars['UUID']['input'];
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  phone?: InputMaybe<Scalars['String']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
  /** Set this user profile as being used as a service account or not. */
  serviceProfile?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateUserSettingsAssistantInput = {
  /** Per-capability enable/disable toggles bounding what the assistant may do on behalf of this user. */
  enabledCapabilities?: InputMaybe<Array<AssistantCapabilityToggleInput>>;
};

export type UpdateUserSettingsCommunicationInput = {
  /** Allow other Users to be offered an email contact route to this User (using the account email; the address is never exposed). */
  allowOtherUsersToContactViaEmail?: InputMaybe<Scalars['Boolean']['input']>;
  /** Allow Users to send messages to this User. */
  allowOtherUsersToSendMessages?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateUserSettingsDashboardInput = {
  /** Whether the activity-feed view is shown on the home dashboard (true) or the non-activity Spaces view (false). */
  activityView?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateUserSettingsEntityInput = {
  /** Settings related to the AI assistant authority for this User. */
  assistant?: InputMaybe<UpdateUserSettingsAssistantInput>;
  /** Settings related to this users Communication preferences. */
  communication?: InputMaybe<UpdateUserSettingsCommunicationInput>;
  /** Settings related to the home dashboard view. */
  dashboard?: InputMaybe<UpdateUserSettingsDashboardInput>;
  /** Update the user's design version. Any integer accepted (1 = legacy design generation, deprecated and scheduled for removal; 2 = current default design generation; 3+ reserved for future generations). */
  designVersion?: InputMaybe<Scalars['Int']['input']>;
  /** Settings related to Home Space. */
  homeSpace?: InputMaybe<UpdateUserSettingsHomeSpaceInput>;
  /** Set the user's interface language preference. Must be a value from the supported languages set. Any language write also latches languageOfferAnswered=true. */
  language?: InputMaybe<Scalars['String']['input']>;
  /** Mark that this User has answered the one-time language offer. One-way latch: setting false is rejected. */
  languageOfferAnswered?: InputMaybe<Scalars['Boolean']['input']>;
  /** Settings related to this users Notifications preferences. */
  notification?: InputMaybe<UpdateUserSettingsNotificationInput>;
  /** Settings related to Privacy. */
  privacy?: InputMaybe<UpdateUserSettingsPrivacyInput>;
};

export type UpdateUserSettingsHomeSpaceInput = {
  /** Automatically redirect to home space instead of the dashboard. */
  autoRedirect?: InputMaybe<Scalars['Boolean']['input']>;
  /** The ID of the Space to use as home. Set to null to clear. */
  spaceID?: InputMaybe<Scalars['UUID']['input']>;
};

export type UpdateUserSettingsInput = {
  /** Update the settings for the User. */
  settings: UpdateUserSettingsEntityInput;
  /** The identifier for the User whose settings are to be updated. */
  userID: Scalars['UUID']['input'];
};

export type UpdateUserSettingsNotificationInput = {
  /** Settings related to Organization Notifications. */
  organization?: InputMaybe<UpdateUserSettingsNotificationOrganizationInput>;
  /** Settings related to Platform Notifications. */
  platform?: InputMaybe<UpdateUserSettingsNotificationPlatformInput>;
  /** Settings related to notification sound playback. */
  sound?: InputMaybe<UpdateUserSettingsNotificationSoundInput>;
  /** Settings related to Space Notifications. */
  space?: InputMaybe<UpdateUserSettingsNotificationSpaceInput>;
  /** Settings related to User Notifications. */
  user?: InputMaybe<UpdateUserSettingsNotificationUserInput>;
  /** Settings related to Virtual Contributor Notifications. */
  virtualContributor?: InputMaybe<UpdateUserSettingsNotificationVirtualContributorInput>;
};

export type UpdateUserSettingsNotificationOrganizationInput = {
  /** Receive a notification when someone applies to associate with an organisation you administer */
  adminAssociateApplicationReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when someone responds to an invitation to associate with an organisation you administer */
  adminAssociateInvitationResponse?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when someone joins an organisation you administer as an associate */
  adminAssociateJoined?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when the organization you are admin of is mentioned */
  adminMentioned?: InputMaybe<NotificationSettingInput>;
  /** Receive notification when the organization you are admin of is messaged */
  adminMessageReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when an organization you administer is invited to a Space */
  adminSpaceCommunityInvitation?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationPlatformAdminInput = {
  /** [Admin] Receive a notification when a new L0 Space is created */
  spaceCreated?: InputMaybe<NotificationSettingInput>;
  /** [Admin] Receive a notification when a user changes their login email address */
  userEmailChanged?: InputMaybe<NotificationSettingInput>;
  /** [Admin] Receive a notification when a user is assigned to or removed from a global role */
  userGlobalRoleChanged?: InputMaybe<NotificationSettingInput>;
  /** [Admin] Receive notification when a new user signs up */
  userProfileCreated?: InputMaybe<NotificationSettingInput>;
  /** [Admin] Receive a notification when a user profile is removed */
  userProfileRemoved?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationPlatformInput = {
  /** Settings related to Platform Admin Notifications. */
  admin?: InputMaybe<UpdateUserSettingsNotificationPlatformAdminInput>;
  /** Receive a notification when a new comment is added to a Discussion I created in the Forum */
  forumDiscussionComment?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a new Discussion is created in the Forum */
  forumDiscussionCreated?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationSoundInput = {
  /** Play a sound when a chat message is received. Default true. */
  chatMessage?: InputMaybe<Scalars['Boolean']['input']>;
  /** Play a sound when a non-chat in-app notification is received. Default true. */
  inAppNotification?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateUserSettingsNotificationSpaceAdminInput = {
  /** Receive a notification when a contribution is added (admin) */
  collaborationCalloutContributionCreated?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a Form response is submitted (admin) */
  collaborationCalloutFormResponseReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a message is sent to a Space I lead */
  communicationMessageReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when an application is received */
  communityApplicationReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when someone responds to an invitation you sent (admin) */
  communityInvitationResponse?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a new member joins the community (admin) */
  communityNewMember?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when the login email of an admin or lead of a Space I administer is changed (admin) */
  userEmailChanged?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationSpaceInput = {
  /** Settings related to Space Admin Notifications. */
  admin?: InputMaybe<UpdateUserSettingsNotificationSpaceAdminInput>;
  /** Receive a notification when a comment is added to a Callout */
  collaborationCalloutComment?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a contribution is added */
  collaborationCalloutContributionCreated?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a comment is created on a contribution */
  collaborationCalloutPostContributionComment?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a callout is published */
  collaborationCalloutPublished?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when someone reacts to a callout you published */
  collaborationCalloutReaction?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a poll you voted on is modified */
  collaborationPollModifiedOnPollIVotedOn?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a poll option you voted for is changed or removed */
  collaborationPollVoteAffectedByOptionChange?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a vote is cast on a poll you created */
  collaborationPollVoteCastOnOwnPoll?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when another user votes on a poll you already voted on */
  collaborationPollVoteCastOnPollIVotedOn?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification for community updates */
  communicationUpdates?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when a calendar event is created */
  communityCalendarEvents?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationUserInput = {
  /** Receive a notification when someone replies to a comment I made. */
  commentReply?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when someone sends me a direct (1:1) chat message. Note: the inApp channel is permanently OFF regardless of the stored value. */
  conversationMessageDirect?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when someone posts in a group chat I am a member of. Note: the inApp channel is permanently OFF regardless of the stored value. */
  conversationMessageGroup?: InputMaybe<NotificationSettingInput>;
  /** Settings related to User Membership Notifications. */
  membership?: InputMaybe<UpdateUserSettingsNotificationUserMembershipInput>;
  /** Receive a notification you are mentioned */
  mentioned?: InputMaybe<NotificationSettingInput>;
  /** Receive notification when I receive a message. */
  messageReceived?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationUserMembershipInput = {
  /** Receive a notification when an organisation decides on my application to associate */
  organizationAssociateApplicationDecided?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when I am invited to associate with an organisation */
  organizationAssociateInvitationReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification for community invitation */
  spaceCommunityInvitationReceived?: InputMaybe<NotificationSettingInput>;
  /** Receive a notification when I join a new community or when my application is declined */
  spaceCommunityJoined?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsNotificationVirtualContributorInput = {
  /** Receive notification when a Virtual Contributor receives an invitation to join a Space. */
  adminSpaceCommunityInvitation?: InputMaybe<NotificationSettingInput>;
};

export type UpdateUserSettingsPrivacyInput = {
  /** Allow contribution roles (communication, lead etc) in Spaces to be visible. */
  contributionRolesPubliclyVisible?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UpdateVirtualContributorInput = {
  ID: Scalars['UUID']['input'];
  bodyOfKnowledgeDescription?: InputMaybe<Scalars['String']['input']>;
  bodyOfKnowledgeType?: InputMaybe<VirtualContributorBodyOfKnowledgeType>;
  dataAccessMode?: InputMaybe<VirtualContributorDataAccessMode>;
  interactionModes?: InputMaybe<Array<VirtualContributorInteractionMode>>;
  /** The KnowledgeBase to use for this Collaboration. */
  knowledgeBaseData?: InputMaybe<UpdateKnowledgeBaseInput>;
  /** Flag to control the visibility of the VC in the platform store. */
  listedInStore?: InputMaybe<Scalars['Boolean']['input']>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The Profile of this entity. */
  profileData?: InputMaybe<UpdateProfileInput>;
  /** Visibility of the VC in searches. */
  searchVisibility?: InputMaybe<SearchVisibility>;
};

export type UpdateVirtualContributorPlatformSettingsEntityInput = {
  /** Enable or disable the editing of the prompt graph for this Virtual Contributor. */
  promptGraphEditingEnabled: Scalars['Boolean']['input'];
};

export type UpdateVirtualContributorPlatformSettingsInput = {
  /** Platform-level settings to apply to this Virtual Contributor. */
  settings: UpdateVirtualContributorPlatformSettingsEntityInput;
  /** ID of the Virtual Contributor to update. */
  virtualContributorID: Scalars['UUID']['input'];
};

export type UpdateVirtualContributorSettingsEntityInput = {
  privacy?: InputMaybe<UpdateVirtualContributorSettingsPrivacyInput>;
};

export type UpdateVirtualContributorSettingsInput = {
  /** Update the settings for the VirtualContributor. */
  settings: UpdateVirtualContributorSettingsEntityInput;
  /** The identifier for the VirtualCOntributor whose settings are to be updated. */
  virtualContributorID: Scalars['UUID']['input'];
};

export type UpdateVirtualContributorSettingsPrivacyInput = {
  /** Enable the content of knowledge bases to be accessed or not. */
  knowledgeBaseContentVisible: Scalars['Boolean']['input'];
};

export type UpdateVisualInput = {
  alternativeText?: InputMaybe<Scalars['String']['input']>;
  /** The width / height ratio to display this visual at. Must fall within the visual type’s minAspectRatio - maxAspectRatio range; types with a fixed shape accept only their single allowed value. */
  aspectRatio?: InputMaybe<Scalars['Float']['input']>;
  uri: Scalars['String']['input'];
  visualID: Scalars['String']['input'];
};

export type UpdateWhiteboardEntityInput = {
  ID: Scalars['UUID']['input'];
  contentUpdatePolicy?: InputMaybe<ContentUpdatePolicy>;
  /** A display identifier, unique within the containing scope. Note: updating the nameID will affect URL on the client. */
  nameID?: InputMaybe<Scalars['NameID']['input']>;
  /** The preview settings for the Whiteboard. */
  previewSettings?: InputMaybe<UpdateWhiteboardPreviewSettingsInput>;
  /** The Profile of this entity. */
  profile?: InputMaybe<UpdateProfileInput>;
};

export type UpdateWhiteboardGuestAccessInput = {
  /** Target state for guest collaboration. True enables GLOBAL_GUEST privileges. */
  guestAccessEnabled: Scalars['Boolean']['input'];
  /** The identifier of the whiteboard whose guest access should be toggled. */
  whiteboardId: Scalars['UUID']['input'];
};

export type UpdateWhiteboardGuestAccessResult = {
  __typename?: 'UpdateWhiteboardGuestAccessResult';
  /** Indicates whether the mutation completed successfully. */
  success: Scalars['Boolean']['output'];
  /** Whiteboard snapshot reflecting the latest guest access state. */
  whiteboard?: Maybe<Whiteboard>;
};

export type UpdateWhiteboardPreviewSettingsInput = {
  /** The coordinates for the preview. */
  coordinates?: InputMaybe<WhiteboardPreviewCoordinatesInput>;
  /**
   * The preview mode.
   *       AUTO: Generate Whiteboard preview automatically when closing the dialog
   *       CUSTOM: Generate Whiteboard preview based on user-defined coordinates when closing the dialog
   *       FIXED: Use a fixed Whiteboard preview that does not change when closing the dialog
   *
   */
  mode?: InputMaybe<WhiteboardPreviewMode>;
};

export type UrlResolverQueryClosestAncestor = {
  __typename?: 'UrlResolverQueryClosestAncestor';
  discussionId?: Maybe<Scalars['UUID']['output']>;
  innovationHubId?: Maybe<Scalars['UUID']['output']>;
  innovationPack?: Maybe<UrlResolverQueryResultInnovationPack>;
  organizationId?: Maybe<Scalars['UUID']['output']>;
  space?: Maybe<UrlResolverQueryResultSpace>;
  type: UrlType;
  url: Scalars['String']['output'];
  userId?: Maybe<Scalars['UUID']['output']>;
  virtualContributor?: Maybe<UrlResolverQueryResultVirtualContributor>;
};

export type UrlResolverQueryResultCalendar = {
  __typename?: 'UrlResolverQueryResultCalendar';
  calendarEventId?: Maybe<Scalars['UUID']['output']>;
  id: Scalars['UUID']['output'];
};

export type UrlResolverQueryResultCalloutsSet = {
  __typename?: 'UrlResolverQueryResultCalloutsSet';
  calloutId?: Maybe<Scalars['UUID']['output']>;
  contributionId?: Maybe<Scalars['UUID']['output']>;
  id: Scalars['UUID']['output'];
  memoId?: Maybe<Scalars['UUID']['output']>;
  postId?: Maybe<Scalars['UUID']['output']>;
  type: UrlType;
  whiteboardId?: Maybe<Scalars['UUID']['output']>;
};

export type UrlResolverQueryResultCollaboration = {
  __typename?: 'UrlResolverQueryResultCollaboration';
  calloutsSet: UrlResolverQueryResultCalloutsSet;
  id: Scalars['UUID']['output'];
};

export type UrlResolverQueryResultInnovationPack = {
  __typename?: 'UrlResolverQueryResultInnovationPack';
  id: Scalars['UUID']['output'];
  templatesSet: UrlResolverQueryResultTemplatesSet;
};

export type UrlResolverQueryResultSpace = {
  __typename?: 'UrlResolverQueryResultSpace';
  calendar?: Maybe<UrlResolverQueryResultCalendar>;
  collaboration: UrlResolverQueryResultCollaboration;
  id: Scalars['UUID']['output'];
  level: SpaceLevel;
  levelZeroSpaceID: Scalars['UUID']['output'];
  parentSpaces: Array<Scalars['UUID']['output']>;
  templatesSet?: Maybe<UrlResolverQueryResultTemplatesSet>;
};

export type UrlResolverQueryResultTemplatesSet = {
  __typename?: 'UrlResolverQueryResultTemplatesSet';
  id: Scalars['UUID']['output'];
  templateId?: Maybe<Scalars['UUID']['output']>;
};

export type UrlResolverQueryResultVirtualContributor = {
  __typename?: 'UrlResolverQueryResultVirtualContributor';
  calloutsSet: UrlResolverQueryResultCalloutsSet;
  id: Scalars['UUID']['output'];
};

export type UrlResolverQueryResults = {
  __typename?: 'UrlResolverQueryResults';
  closestAncestor?: Maybe<UrlResolverQueryClosestAncestor>;
  discussionId?: Maybe<Scalars['UUID']['output']>;
  innovationHubId?: Maybe<Scalars['UUID']['output']>;
  innovationPack?: Maybe<UrlResolverQueryResultInnovationPack>;
  organizationId?: Maybe<Scalars['UUID']['output']>;
  space?: Maybe<UrlResolverQueryResultSpace>;
  state: UrlResolverResultState;
  type: UrlType;
  userId?: Maybe<Scalars['UUID']['output']>;
  virtualContributor?: Maybe<UrlResolverQueryResultVirtualContributor>;
};

export enum UrlResolverResultState {
  Forbidden = 'Forbidden',
  NotFound = 'NotFound',
  Resolved = 'Resolved',
}

export enum UrlType {
  Admin = 'ADMIN',
  Callout = 'CALLOUT',
  CalloutsSet = 'CALLOUTS_SET',
  ContributionMemo = 'CONTRIBUTION_MEMO',
  ContributionPost = 'CONTRIBUTION_POST',
  ContributionWhiteboard = 'CONTRIBUTION_WHITEBOARD',
  ContributorsExplorer = 'CONTRIBUTORS_EXPLORER',
  Discussion = 'DISCUSSION',
  Documentation = 'DOCUMENTATION',
  Error = 'ERROR',
  Flow = 'FLOW',
  Forum = 'FORUM',
  Home = 'HOME',
  InnovationHub = 'INNOVATION_HUB',
  InnovationLibrary = 'INNOVATION_LIBRARY',
  InnovationPacks = 'INNOVATION_PACKS',
  Login = 'LOGIN',
  Logout = 'LOGOUT',
  NotAuthorized = 'NOT_AUTHORIZED',
  Organization = 'ORGANIZATION',
  Recovery = 'RECOVERY',
  Registration = 'REGISTRATION',
  Required = 'REQUIRED',
  Restricted = 'RESTRICTED',
  SignUp = 'SIGN_UP',
  Space = 'SPACE',
  SpaceExplorer = 'SPACE_EXPLORER',
  Unknown = 'UNKNOWN',
  User = 'USER',
  Verify = 'VERIFY',
  VirtualContributor = 'VIRTUAL_CONTRIBUTOR',
}

export type User = ActorFull & {
  __typename?: 'User';
  /** The account hosted by this User. */
  account?: Maybe<Account>;
  /** The Actor representing this User. */
  actor: Actor;
  /** Details about the authentication used for this User. */
  authentication?: Maybe<UserAuthenticationResult>;
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The email address for this User. */
  email: Scalars['String']['output'];
  firstName: Scalars['String']['output'];
  /** Viewer-scoped hosted resources, null if anonymous. Single-profile use. */
  hostedResources?: Maybe<AccountHostedResources>;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** Can a message be sent to this User. */
  isContactable: Scalars['Boolean']['output'];
  /** Whether this User can be offered an email contact route (they enabled email contact). Exposes only the consent flag, never the email address. */
  isContactableViaEmail: Scalars['Boolean']['output'];
  lastName: Scalars['String']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The phone number for this User. */
  phone?: Maybe<Scalars['String']['output']>;
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** The settings for this User. */
  settings: UserSettings;
  /** The StorageAggregator for managing storage buckets in use by this User */
  storageAggregator?: Maybe<StorageAggregator>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type UserAuthenticationResult = {
  __typename?: 'UserAuthenticationResult';
  /** When the Kratos Account for the user last logged in */
  authenticatedAt?: Maybe<Scalars['DateTime']['output']>;
  /** When the Kratos Account for the user was created */
  createdAt?: Maybe<Scalars['DateTime']['output']>;
  /** The Authentication Methods used for this User. One of apple, cleverbase, email, github, linkedin, microsoft, passkey or unknown */
  methods: Array<AuthenticationType>;
};

export type UserAuthorizationResetInput = {
  /** The identifier of the User whose Authorization Policy should be reset. */
  userID: Scalars['UUID']['input'];
};

/** Cursor-paginated list of email-change audit entries (per docs/Pagination.md). */
export type UserEmailChangeAuditEntries = {
  __typename?: 'UserEmailChangeAuditEntries';
  auditEntries: Array<UserEmailChangeAuditEntry>;
  pageInfo: UserEmailChangeAuditEntriesPageInfo;
  total: Scalars['Float']['output'];
};

export type UserEmailChangeAuditEntriesPageInfo = {
  __typename?: 'UserEmailChangeAuditEntriesPageInfo';
  endCursor?: Maybe<Scalars['String']['output']>;
  hasNextPage: Scalars['Boolean']['output'];
  hasPreviousPage: Scalars['Boolean']['output'];
  startCursor?: Maybe<Scalars['String']['output']>;
};

/** A single email-change audit-trail entry. Append-only and retained indefinitely (FR-014a). */
export type UserEmailChangeAuditEntry = {
  __typename?: 'UserEmailChangeAuditEntry';
  /** Who authorized the change within the subject user’s organization. Set for platform-admin-initiated changes; null for self-service entries. */
  approver?: Maybe<EmailChangeApprover>;
  /** Short non-leaky failure reason. Set on failure outcomes only. */
  failureReason?: Maybe<Scalars['String']['output']>;
  id: Scalars['UUID']['output'];
  /** The user who initiated the change. Null for entries whose initiator could not be resolved (early validation rejects); initiatorRole is still present. */
  initiator?: Maybe<UserProfileSummary>;
  initiatorRole: UserEmailChangeInitiatorRole;
  /** For commit/rollback entries: the proposed/applied new address. For drift_detected entries: the value observed on the Kratos side at the moment of drift. */
  newEmail?: Maybe<Scalars['String']['output']>;
  /** Old email at the time of this audit entry. Null only for entries with no old-email context. */
  oldEmail?: Maybe<Scalars['String']['output']>;
  outcome: UserEmailChangeAuditOutcome;
  /** Admin-supplied justification for the change. Set for platform-admin-initiated changes; null for self-service entries. */
  reason?: Maybe<Scalars['String']['output']>;
  /** The user whose email is being changed. */
  subject: UserProfileSummary;
  timestamp: Scalars['DateTime']['output'];
};

/** Outcome recorded for a single user-email-change audit entry. Spec 098 extends this enum additively with verification-flow outcomes. */
export enum UserEmailChangeAuditOutcome {
  Committed = 'COMMITTED',
  DriftDetected = 'DRIFT_DETECTED',
  DriftResolutionFailed = 'DRIFT_RESOLUTION_FAILED',
  DriftResolved = 'DRIFT_RESOLVED',
  GlobalAdminNotificationFailed = 'GLOBAL_ADMIN_NOTIFICATION_FAILED',
  NewAddressNotificationFailed = 'NEW_ADDRESS_NOTIFICATION_FAILED',
  RejectedConflict = 'REJECTED_CONFLICT',
  RejectedValidation = 'REJECTED_VALIDATION',
  RolledBack = 'ROLLED_BACK',
  SecuritySignalFailed = 'SECURITY_SIGNAL_FAILED',
  SessionInvalidationFailed = 'SESSION_INVALIDATION_FAILED',
  SpaceAdminNotificationFailed = 'SPACE_ADMIN_NOTIFICATION_FAILED',
}

/** Role of the actor who initiated a user-email-change audit event. */
export enum UserEmailChangeInitiatorRole {
  PlatformAdmin = 'PLATFORM_ADMIN',
  Self = 'SELF',
}

/** Result returned to the admin caller. Deliberately minimal — failures surface as typed GraphQL errors instead of returning false. Returned by both adminUserEmailChange and adminUserEmailChangeDriftResolve. */
export type UserEmailChangeResult = {
  __typename?: 'UserEmailChangeResult';
  /** The committed (canonical) email. Present on success. */
  email?: Maybe<Scalars['String']['output']>;
  /** Always true on success. Failures throw typed GraphQL errors instead of returning false. */
  success: Scalars['Boolean']['output'];
};

export type UserFilterInput = {
  displayName?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  firstName?: InputMaybe<Scalars['String']['input']>;
  lastName?: InputMaybe<Scalars['String']['input']>;
};

export type UserGroup = {
  __typename?: 'UserGroup';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The Users that are members of this User Group. */
  members?: Maybe<Array<User>>;
  /** Containing entity for this UserGroup. */
  parent?: Maybe<Groupable>;
  /** The profile for the user group */
  profile?: Maybe<Profile>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

/** Controls who may read member-user information in a Space. Follows space visibility by default, or restricts user info to members only. */
export enum UserInformationVisibility {
  FollowSpaceVisibility = 'FOLLOW_SPACE_VISIBILITY',
  MembersOnly = 'MEMBERS_ONLY',
}

/** Minimal user-profile summary identifying a user without exposing PII beyond id + displayName. */
export type UserProfileSummary = {
  __typename?: 'UserProfileSummary';
  displayName: Scalars['String']['output'];
  id: Scalars['UUID']['output'];
};

export type UserSettings = {
  __typename?: 'UserSettings';
  /** The AI assistant authority settings for this User (per-capability toggles). */
  assistant: UserSettingsAssistant;
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The communication settings for this User. */
  communication: UserSettingsCommunication;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The home-dashboard view settings for this User. */
  dashboard: UserSettingsDashboard;
  /** The design version this User has selected (1 = legacy design generation, deprecated and scheduled for removal; 2 = current default design generation; 3+ reserved for future generations). */
  designVersion: Scalars['Int']['output'];
  /** The home space settings for this User. */
  homeSpace: UserSettingsHomeSpace;
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** The interface language chosen by this User. Null = the User has never chosen a language (distinct from having chosen the platform default). */
  language?: Maybe<Scalars['String']['output']>;
  /** Whether this User has answered the one-time language offer (global across all languages). Latched true by any language write. */
  languageOfferAnswered: Scalars['Boolean']['output'];
  /** The notification settings for this User. */
  notification: UserSettingsNotification;
  /** The privacy settings for this User */
  privacy: UserSettingsPrivacy;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type UserSettingsAssistant = {
  __typename?: 'UserSettingsAssistant';
  /** Per-capability enable/disable toggles bounding what the assistant may do on behalf of this user (read-only by default). */
  enabledCapabilities: Array<AssistantCapabilityToggle>;
};

export type UserSettingsCommunication = {
  __typename?: 'UserSettingsCommunication';
  /** Allow other Users to be offered an email contact route to this User (using the account email; the address is never exposed). Default false. */
  allowOtherUsersToContactViaEmail: Scalars['Boolean']['output'];
  /** Allow Users to send messages to this User. */
  allowOtherUsersToSendMessages: Scalars['Boolean']['output'];
};

export type UserSettingsDashboard = {
  __typename?: 'UserSettingsDashboard';
  /** Whether the activity-feed view is shown on the home dashboard (true) or the non-activity Spaces view (false). Default true preserves the historical behaviour. */
  activityView: Scalars['Boolean']['output'];
};

export type UserSettingsHomeSpace = {
  __typename?: 'UserSettingsHomeSpace';
  /** Automatically redirect to home space instead of the dashboard. */
  autoRedirect: Scalars['Boolean']['output'];
  /** The ID of the Space to use as home. Null if not set. */
  spaceID?: Maybe<Scalars['String']['output']>;
};

export type UserSettingsNotification = {
  __typename?: 'UserSettingsNotification';
  /** The notifications settings for Organization events for this User */
  organization: UserSettingsNotificationOrganization;
  /** The notifications settings for Platform events for this User */
  platform: UserSettingsNotificationPlatform;
  /** The sound playback settings for this User. */
  sound: UserSettingsNotificationSound;
  /** The notifications settings for Space events for this User */
  space: UserSettingsNotificationSpace;
  /** The notifications settings for User events for this User */
  user: UserSettingsNotificationUser;
  /** The notifications settings for Virtual Contributor events for this User */
  virtualContributor: UserSettingsNotificationVirtualContributor;
};

export type UserSettingsNotificationChannels = {
  __typename?: 'UserSettingsNotificationChannels';
  /** Receive notifications by email. */
  email: Scalars['Boolean']['output'];
  /** Receive notifications by inApp. */
  inApp: Scalars['Boolean']['output'];
  /** Receive push notifications. */
  push: Scalars['Boolean']['output'];
};

export type UserSettingsNotificationOrganization = {
  __typename?: 'UserSettingsNotificationOrganization';
  /** Receive a notification when someone applies to associate with an organisation you administer */
  adminAssociateApplicationReceived: UserSettingsNotificationChannels;
  /** Receive a notification when someone responds to an invitation to associate with an organisation you administer */
  adminAssociateInvitationResponse: UserSettingsNotificationChannels;
  /** Receive a notification when someone joins an organisation you administer as an associate */
  adminAssociateJoined: UserSettingsNotificationChannels;
  /** Receive a notification when the organization you are admin of is mentioned */
  adminMentioned: UserSettingsNotificationChannels;
  /** Receive notification when the organization you are admin of is messaged */
  adminMessageReceived: UserSettingsNotificationChannels;
  /** Receive a notification when an organization you administer is invited to a Space */
  adminSpaceCommunityInvitation: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationPlatform = {
  __typename?: 'UserSettingsNotificationPlatform';
  /** The notifications settings for Platform Admin events for this User */
  admin: UserSettingsNotificationPlatformAdmin;
  /** Receive a notification when a new comment is added to a Discussion I created in the Forum */
  forumDiscussionComment: UserSettingsNotificationChannels;
  /** Receive a notification when a new Discussion is created in the Forum */
  forumDiscussionCreated: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationPlatformAdmin = {
  __typename?: 'UserSettingsNotificationPlatformAdmin';
  /** Receive a notification when a new L0 Space is created */
  spaceCreated: UserSettingsNotificationChannels;
  /** Receive a notification when a user changes their login email address. */
  userEmailChanged: UserSettingsNotificationChannels;
  /** Receive a notification when a user global role is assigned or removed. */
  userGlobalRoleChanged: UserSettingsNotificationChannels;
  /** Receive notification when a new user signs up */
  userProfileCreated: UserSettingsNotificationChannels;
  /** Receive a notification when a user profile is removed */
  userProfileRemoved: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationSound = {
  __typename?: 'UserSettingsNotificationSound';
  /** Play a sound when a chat message is received. Default true. */
  chatMessage: Scalars['Boolean']['output'];
  /** Play a sound when a non-chat in-app notification is received. Default true. */
  inAppNotification: Scalars['Boolean']['output'];
};

export type UserSettingsNotificationSpace = {
  __typename?: 'UserSettingsNotificationSpace';
  /** The notifications settings for Space Admin events for this User */
  admin: UserSettingsNotificationSpaceAdmin;
  /** Receive a notification when a comment is made on a Callout */
  collaborationCalloutComment: UserSettingsNotificationChannels;
  /** Receive a notification when a contribution is created */
  collaborationCalloutContributionCreated: UserSettingsNotificationChannels;
  /** Receive a notification when a comment is created on a Post contribution */
  collaborationCalloutPostContributionComment: UserSettingsNotificationChannels;
  /** Receive a notification when a callout is published */
  collaborationCalloutPublished: UserSettingsNotificationChannels;
  /** Receive a notification when someone reacts to a callout you published */
  collaborationCalloutReaction: UserSettingsNotificationChannels;
  /** Receive a notification when a poll you voted on is modified */
  collaborationPollModifiedOnPollIVotedOn: UserSettingsNotificationChannels;
  /** Receive a notification when a poll option you voted for is changed or removed */
  collaborationPollVoteAffectedByOptionChange: UserSettingsNotificationChannels;
  /** Receive a notification when a vote is cast on a poll you created */
  collaborationPollVoteCastOnOwnPoll: UserSettingsNotificationChannels;
  /** Receive a notification when another user votes on a poll you already voted on */
  collaborationPollVoteCastOnPollIVotedOn: UserSettingsNotificationChannels;
  /** Receive a notification for community updates */
  communicationUpdates: UserSettingsNotificationChannels;
  /** Receive a notification when a calendar event is created */
  communityCalendarEvents: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationSpaceAdmin = {
  __typename?: 'UserSettingsNotificationSpaceAdmin';
  /** Receive a notification when a contribution is created (admin) */
  collaborationCalloutContributionCreated: UserSettingsNotificationChannels;
  /** Receive a notification when a Form response is submitted (admin) */
  collaborationCalloutFormResponseReceived: UserSettingsNotificationChannels;
  /** Receive a notification when a message is sent to a Space I lead */
  communicationMessageReceived: UserSettingsNotificationChannels;
  /** Receive a notification when an application is received */
  communityApplicationReceived: UserSettingsNotificationChannels;
  /** Receive a notification when someone responds to an invitation you sent (admin) */
  communityInvitationResponse: UserSettingsNotificationChannels;
  /** Receive a notification when a new member joins the community (admin) */
  communityNewMember: UserSettingsNotificationChannels;
  /** Receive a notification when the login email of an admin or lead of a Space I administer is changed (admin) */
  userEmailChanged: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationUser = {
  __typename?: 'UserSettingsNotificationUser';
  /** Receive a notification when someone replies to a comment I made. */
  commentReply: UserSettingsNotificationChannels;
  /** Receive a notification when someone sends me a direct (1:1) chat message. The inApp channel is permanently OFF (enforced platform-wide) — the stored value is retained for row-shape symmetry only. */
  conversationMessageDirect: UserSettingsNotificationChannels;
  /** Receive a notification when someone posts in a group chat I am a member of. The inApp channel is permanently OFF (enforced platform-wide) — the stored value is retained for row-shape symmetry only. */
  conversationMessageGroup: UserSettingsNotificationChannels;
  /** The notifications settings for membership events for this User */
  membership: UserSettingsNotificationUserMembership;
  /** Receive a notification you are mentioned */
  mentioned: UserSettingsNotificationChannels;
  /** Receive notification when I receive a direct message. */
  messageReceived: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationUserMembership = {
  __typename?: 'UserSettingsNotificationUserMembership';
  /** Receive a notification when an organisation decides on my application to associate */
  organizationAssociateApplicationDecided: UserSettingsNotificationChannels;
  /** Receive a notification when I am invited to associate with an organisation */
  organizationAssociateInvitationReceived: UserSettingsNotificationChannels;
  /** Receive a notification when I am invited to join a Space community */
  spaceCommunityInvitationReceived: UserSettingsNotificationChannels;
  /** Receive a notification when I join a Space or when my application is declined */
  spaceCommunityJoined: UserSettingsNotificationChannels;
};

export type UserSettingsNotificationVirtualContributor = {
  __typename?: 'UserSettingsNotificationVirtualContributor';
  /** Receive notification when a Virtual Contributor receives an invitation to join a Space. */
  adminSpaceCommunityInvitation: UserSettingsNotificationChannels;
};

export type UserSettingsPrivacy = {
  __typename?: 'UserSettingsPrivacy';
  /** Allow contribution roles (communication, lead etc) in Spaces to be visible. */
  contributionRolesPubliclyVisible: Scalars['Boolean']['output'];
};

export type UsersInRolesResponse = {
  __typename?: 'UsersInRolesResponse';
  role: RoleName;
  users: Array<User>;
};

export type UsersWithAuthorizationCredentialInput = {
  /** The resource to which a credential needs to be bound. */
  resourceID?: InputMaybe<Scalars['UUID']['input']>;
  /** The type of credential. */
  type: AuthorizationCredential;
};

export type VcInteraction = {
  __typename?: 'VcInteraction';
  /** The thread ID (Matrix message ID) where VC is engaged */
  threadID: Scalars['MessageID']['output'];
  /** The actor ID (agent.id) of the Virtual Contributor */
  virtualContributorID: Scalars['String']['output'];
};

export type VirtualAssistant = ActorFull & {
  __typename?: 'VirtualAssistant';
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** The admin per-capability grant governing system-invoked authority for this Virtual Assistant (default read-only). */
  capabilityGrant: Array<AssistantCapabilityToggle>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type VirtualContributor = ActorFull & {
  __typename?: 'VirtualContributor';
  /** The Account of the Virtual Contributor. */
  account?: Maybe<Account>;
  /** The Actor representing this User. */
  actor: Actor;
  /** The AI persona associated with this Virtual Contributor. */
  aiPersona?: Maybe<AiPersona>;
  /** The authorization rules for the Actor */
  authorization?: Maybe<Authorization>;
  /** Description of the body of knowledge for this VC. */
  bodyOfKnowledgeDescription?: Maybe<Scalars['Markdown']['output']>;
  /** The ID of the body of knowledge used by this Virtual Contributor. */
  bodyOfKnowledgeID?: Maybe<Scalars['UUID']['output']>;
  /** The date when the body of knowledge was last successfully ingested. */
  bodyOfKnowledgeLastUpdated?: Maybe<Scalars['DateTime']['output']>;
  /** The type of body of knowledge used by this Virtual Contributor. */
  bodyOfKnowledgeType: VirtualContributorBodyOfKnowledgeType;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The credentials held by this Actor */
  credentials?: Maybe<Array<Credential>>;
  /** The data access mode defining what data this Virtual Contributor can access. */
  dataAccessMode: VirtualContributorDataAccessMode;
  /** The engine powering this Virtual Contributor */
  engine: AiPersonaEngine;
  /** The ID of the Actor */
  id: Scalars['UUID']['output'];
  /** Interaction modes supported by this Virtual Contributor. */
  interactionModes: VirtualContributorInteractionMode;
  /** The Knowledge Base linked to this Virtual Contributor as body of knowledge. */
  knowledgeBase: KnowledgeBase;
  /** The Space linked to this Virtual Contributor as body of knowledge. */
  knowledgeSpace?: Maybe<Space>;
  /** Flag to control if this VC is listed in the platform store. */
  listedInStore: Scalars['Boolean']['output'];
  /** The model card information about this Virtual Contributor */
  modelCard: VirtualContributorModelCard;
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** Platform-level settings of this Virtual Contributor, modifiable only by platform admins. */
  platformSettings: VirtualContributorPlatformSettings;
  /** The profile for this Actor. */
  profile?: Maybe<Profile>;
  /** Whether this VirtualContributor is platform-promoted (listed first). Null unless the caller may manage promotion (Platform Content Full Access or Platform License Manager). */
  promote?: Maybe<Scalars['Boolean']['output']>;
  /** Prompt graph definition for this Virtual Contributor. */
  promptGraphDefinition?: Maybe<PromptGraphDefinition>;
  /** The Virtual Contributor provider. */
  provider: Actor;
  /** Visibility of the VC in searches. */
  searchVisibility: SearchVisibility;
  /** The settings of this Virtual Contributor. */
  settings: VirtualContributorSettings;
  /** The status of the virtual contributor */
  status: VirtualContributorStatus;
  /** The type of Actor */
  type: ActorType;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  /** The well-known identifier of this Virtual Contributor, if configured at platform level. */
  wellKnownVirtualContributor?: Maybe<VirtualContributorWellKnown>;
};

export enum VirtualContributorBodyOfKnowledgeType {
  AlkemioKnowledgeBase = 'ALKEMIO_KNOWLEDGE_BASE',
  AlkemioSpace = 'ALKEMIO_SPACE',
  None = 'NONE',
  Other = 'OTHER',
  Website = 'WEBSITE',
}

export enum VirtualContributorDataAccessMode {
  None = 'NONE',
  SpaceProfile = 'SPACE_PROFILE',
  SpaceProfileAndContents = 'SPACE_PROFILE_AND_CONTENTS',
}

export enum VirtualContributorInteractionMode {
  DiscussionTagging = 'DISCUSSION_TAGGING',
}

export type VirtualContributorModelCard = {
  __typename?: 'VirtualContributorModelCard';
  /** The model card information about the AI Engine behind the AI Persona. */
  aiEngine?: Maybe<ModelCardAiEngineResult>;
  /** The model card information about the monitoring that is done on usage. */
  monitoring?: Maybe<ModelCardMonitoringResult>;
  /** The Model Card details related to usage of the Ai Persona within a Space. */
  spaceUsage?: Maybe<Array<ModelCardSpaceUsageResult>>;
};

export enum VirtualContributorModelCardEntry {
  SpaceCapabilities = 'SPACE_CAPABILITIES',
  SpaceDataAccess = 'SPACE_DATA_ACCESS',
  SpaceRoleRequired = 'SPACE_ROLE_REQUIRED',
}

export enum VirtualContributorModelCardEntryFlagName {
  SpaceCapabilityCommunityManagement = 'SPACE_CAPABILITY_COMMUNITY_MANAGEMENT',
  SpaceCapabilityCreateContent = 'SPACE_CAPABILITY_CREATE_CONTENT',
  SpaceCapabilityTagging = 'SPACE_CAPABILITY_TAGGING',
  SpaceDataAccessAbout = 'SPACE_DATA_ACCESS_ABOUT',
  SpaceDataAccessContent = 'SPACE_DATA_ACCESS_CONTENT',
  SpaceDataAccessSubspaces = 'SPACE_DATA_ACCESS_SUBSPACES',
  SpaceRoleAdmin = 'SPACE_ROLE_ADMIN',
  SpaceRoleMember = 'SPACE_ROLE_MEMBER',
}

export type VirtualContributorModelCardFlag = {
  __typename?: 'VirtualContributorModelCardFlag';
  /** Is this model card entry flag enabled? */
  enabled: Scalars['Boolean']['output'];
  /** The name of the Model Card Entry flag */
  name: VirtualContributorModelCardEntryFlagName;
};

export type VirtualContributorPlatformSettings = {
  __typename?: 'VirtualContributorPlatformSettings';
  /** Enable or disable the editing of the prompt graph for this Virtual Contributor. */
  promptGraphEditingEnabled: Scalars['Boolean']['output'];
};

export type VirtualContributorSettings = {
  __typename?: 'VirtualContributorSettings';
  /** The privacy settings for this VirtualContributor */
  privacy: VirtualContributorSettingsPrivacy;
};

export type VirtualContributorSettingsPrivacy = {
  __typename?: 'VirtualContributorSettingsPrivacy';
  /** Are the contents of the knowledge base publicly visible. */
  knowledgeBaseContentVisible: Scalars['Boolean']['output'];
};

export enum VirtualContributorStatus {
  Initializing = 'INITIALIZING',
  Ready = 'READY',
}

/** The result from a Virtual Contributor update */
export type VirtualContributorUpdatedSubscriptionResult = {
  __typename?: 'VirtualContributorUpdatedSubscriptionResult';
  /** The Virtual Contributor that was updated */
  virtualContributor: VirtualContributor;
};

export enum VirtualContributorWellKnown {
  ChatGuidance = 'CHAT_GUIDANCE',
  StewardOwnershipExpert = 'STEWARD_OWNERSHIP_EXPERT',
}

export type VirtualContributorsInRolesResponse = {
  __typename?: 'VirtualContributorsInRolesResponse';
  role: RoleName;
  virtualContributors: Array<VirtualContributor>;
};

export type Visual = {
  __typename?: 'Visual';
  allowedTypes: Array<Scalars['String']['output']>;
  alternativeText?: Maybe<Scalars['String']['output']>;
  /** Post ratio width / height. */
  aspectRatio: Scalars['Float']['output'];
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Maximum height resolution. */
  maxHeight: Scalars['Float']['output'];
  /** Maximum width resolution. */
  maxWidth: Scalars['Float']['output'];
  /** Minimum height resolution. */
  minHeight: Scalars['Float']['output'];
  /** Minimum width resolution. */
  minWidth: Scalars['Float']['output'];
  name: VisualType;
  sortOrder?: Maybe<Scalars['Float']['output']>;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
  uri: Scalars['String']['output'];
};

export type VisualConstraints = {
  __typename?: 'VisualConstraints';
  /** Allowed file types. */
  allowedTypes: Array<Scalars['String']['output']>;
  /** Dimensions ratio width / height. */
  aspectRatio: Scalars['Float']['output'];
  /** Maximum dimensions ratio width / height that this visual may be set to. Equal to minAspectRatio when the shape is fixed. */
  maxAspectRatio: Scalars['Float']['output'];
  /** Maximum height resolution. */
  maxHeight: Scalars['Float']['output'];
  /** Maximum width resolution. */
  maxWidth: Scalars['Float']['output'];
  /** Minimum dimensions ratio width / height that this visual may be set to. Equal to maxAspectRatio when the shape is fixed. */
  minAspectRatio: Scalars['Float']['output'];
  /** Minimum height resolution. */
  minHeight: Scalars['Float']['output'];
  /** Minimum width resolution. */
  minWidth: Scalars['Float']['output'];
};

export enum VisualType {
  Avatar = 'AVATAR',
  Banner = 'BANNER',
  BannerWide = 'BANNER_WIDE',
  Card = 'CARD',
  MediaGalleryImage = 'MEDIA_GALLERY_IMAGE',
  MediaGalleryVideo = 'MEDIA_GALLERY_VIDEO',
  WhiteboardPreview = 'WHITEBOARD_PREVIEW',
}

export type VisualUploadImageInput = {
  alternativeText?: InputMaybe<Scalars['String']['input']>;
  visualID: Scalars['String']['input'];
};

export type Whiteboard = {
  __typename?: 'Whiteboard';
  /** The authorization rules for the entity */
  authorization?: Maybe<Authorization>;
  /** The policy governing who can update the Whiteboard content. */
  contentUpdatePolicy: ContentUpdatePolicy;
  /** The user that created this Whiteboard */
  createdBy?: Maybe<User>;
  /** The date at which the entity was created. */
  createdDate: Scalars['DateTime']['output'];
  /** Indicates whether guest collaborators are currently allowed via GLOBAL_GUEST permissions. */
  guestContributionsAllowed: Scalars['Boolean']['output'];
  /** The ID of the entity */
  id: Scalars['UUID']['output'];
  /** Whether the Whiteboard is multi-user enabled on Space level. */
  isMultiUser: Scalars['Boolean']['output'];
  /** A name identifier of the entity, unique within a given scope. */
  nameID: Scalars['NameID']['output'];
  /** The preview settings for the Whiteboard. */
  previewSettings: WhiteboardPreviewSettings;
  /** The Profile for this Whiteboard. */
  profile: Profile;
  /** The date at which the entity was last updated. */
  updatedDate: Scalars['DateTime']['output'];
};

export type WhiteboardPreviewCoordinates = {
  __typename?: 'WhiteboardPreviewCoordinates';
  /** The height. */
  height: Scalars['Float']['output'];
  /** The width. */
  width: Scalars['Float']['output'];
  /** The x coordinate. */
  x: Scalars['Float']['output'];
  /** The y coordinate. */
  y: Scalars['Float']['output'];
};

export type WhiteboardPreviewCoordinatesData = {
  __typename?: 'WhiteboardPreviewCoordinatesData';
  /** The height. */
  height: Scalars['Float']['output'];
  /** The width. */
  width: Scalars['Float']['output'];
  /** The x coordinate. */
  x: Scalars['Float']['output'];
  /** The y coordinate. */
  y: Scalars['Float']['output'];
};

export type WhiteboardPreviewCoordinatesInput = {
  /** The height. */
  height: Scalars['Float']['input'];
  /** The width. */
  width: Scalars['Float']['input'];
  /** The x coordinate. */
  x: Scalars['Float']['input'];
  /** The y coordinate. */
  y: Scalars['Float']['input'];
};

export enum WhiteboardPreviewMode {
  Auto = 'AUTO',
  Custom = 'CUSTOM',
  Fixed = 'FIXED',
}

export type WhiteboardPreviewSettings = {
  __typename?: 'WhiteboardPreviewSettings';
  /** The coordinates for the preview. */
  coordinates?: Maybe<WhiteboardPreviewCoordinates>;
  /**
   * The preview mode.
   *       AUTO: Generate Whiteboard preview automatically when closing the dialog
   *       CUSTOM: Generate Whiteboard preview based on user-defined coordinates when closing the dialog
   *       FIXED: Use a fixed Whiteboard preview that does not change when closing the dialog
   *
   */
  mode: WhiteboardPreviewMode;
};

export type InnovationPackProviderProfileWithAvatarFragment = {
  __typename?: 'Actor';
  id: string;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
      }
    | undefined;
};

export type InvitationStateEventMutationVariables = Exact<{
  eventName: Scalars['String']['input'];
  invitationId: Scalars['UUID']['input'];
}>;

export type InvitationStateEventMutation = {
  __typename?: 'Mutation';
  eventOnInvitation: {
    __typename?: 'Invitation';
    id: string;
    nextEvents: Array<string>;
    state: string;
    extraRolesWithheld?: Array<RoleName> | undefined;
  };
};

export type UserPendingMembershipsQueryVariables = Exact<{ [key: string]: never }>;

export type UserPendingMembershipsQuery = {
  __typename?: 'Query';
  me: {
    __typename?: 'MeQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          firstName: string;
          lastName: string;
          email: string;
          phone?: string | undefined;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                tagline?: string | undefined;
                description?: string | undefined;
                url: string;
                location?:
                  | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
                  | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      allowedTypes: Array<string>;
                      aspectRatio: number;
                      maxHeight: number;
                      maxWidth: number;
                      minHeight: number;
                      minWidth: number;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                references?:
                  | Array<{
                      __typename?: 'Reference';
                      id: string;
                      name: string;
                      uri: string;
                      description?: string | undefined;
                    }>
                  | undefined;
                tagsets?:
                  | Array<{
                      __typename?: 'Tagset';
                      id: string;
                      name: string;
                      tags: Array<string>;
                      allowedValues: Array<string>;
                      type: TagsetType;
                    }>
                  | undefined;
              }
            | undefined;
          settings: {
            __typename?: 'UserSettings';
            id: string;
            homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
            dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
            notification: {
              __typename?: 'UserSettingsNotification';
              sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
            };
          };
        }
      | undefined;
    communityApplications: Array<{
      __typename?: 'CommunityApplicationResult';
      id: string;
      spacePendingMembershipInfo: {
        __typename?: 'SpacePendingMembershipInfo';
        id: string;
        level: SpaceLevel;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            tagline?: string | undefined;
            url: string;
            avatar?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            cardBanner?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
          };
        };
      };
      application: { __typename?: 'Application'; id: string; state: string; createdDate: Date };
    }>;
    communityInvitations: Array<{
      __typename?: 'CommunityInvitationResult';
      id: string;
      spacePendingMembershipInfo: {
        __typename?: 'SpacePendingMembershipInfo';
        id: string;
        level: SpaceLevel;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            tagline?: string | undefined;
            url: string;
          };
        };
      };
      invitation: {
        __typename?: 'Invitation';
        id: string;
        welcomeMessage?: string | undefined;
        suggestedLanguage?: string | undefined;
        extraRoles: Array<RoleName>;
        invitedToParent: boolean;
        nextEvents: Array<string>;
        state: string;
        createdDate: Date;
        createdBy?:
          | {
              __typename?: 'User';
              id: string;
              profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
            }
          | undefined;
        actor: {
          __typename?: 'Actor';
          id: string;
          type: ActorType;
          profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
        };
        spacesToJoinOnAccept?:
          | Array<{ __typename?: 'SpaceJoinPreview'; id: string; displayName: string; url: string }>
          | undefined;
      };
    }>;
    organizationInvitations: Array<{
      __typename?: 'OrganizationInvitationResult';
      id: string;
      invitation: {
        __typename?: 'Invitation';
        id: string;
        extraRoles: Array<RoleName>;
        welcomeMessage?: string | undefined;
        createdDate: Date;
        nextEvents: Array<string>;
        createdBy?:
          | {
              __typename?: 'User';
              id: string;
              profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
            }
          | undefined;
      };
      organization: {
        __typename?: 'Organization';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      };
    }>;
    organizationApplications: Array<{
      __typename?: 'OrganizationApplicationResult';
      id: string;
      application: {
        __typename?: 'Application';
        id: string;
        state: string;
        createdDate: Date;
        nextEvents: Array<string>;
      };
      organization: {
        __typename?: 'Organization';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      };
    }>;
  };
};

export type OrgPendingInvitationDataFragment = {
  __typename?: 'OrganizationInvitationResult';
  id: string;
  invitation: {
    __typename?: 'Invitation';
    id: string;
    extraRoles: Array<RoleName>;
    welcomeMessage?: string | undefined;
    createdDate: Date;
    nextEvents: Array<string>;
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
  };
  organization: {
    __typename?: 'Organization';
    id: string;
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          displayName: string;
          url: string;
          avatar?:
            | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type OrgPendingApplicationDataFragment = {
  __typename?: 'OrganizationApplicationResult';
  id: string;
  application: { __typename?: 'Application'; id: string; state: string; createdDate: Date; nextEvents: Array<string> };
  organization: {
    __typename?: 'Organization';
    id: string;
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          displayName: string;
          url: string;
          avatar?:
            | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type AvailableOrganizationsQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  after?: InputMaybe<Scalars['UUID']['input']>;
  filter?: InputMaybe<OrganizationFilterInput>;
}>;

export type AvailableOrganizationsQuery = {
  __typename?: 'Query';
  organizationsPaginated: {
    __typename?: 'PaginatedOrganization';
    organization: Array<{
      __typename?: 'Organization';
      id: string;
      profile?:
        | {
            __typename?: 'Profile';
            id: string;
            url: string;
            displayName: string;
            visual?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
          }
        | undefined;
    }>;
    pageInfo: { __typename?: 'PageInfo'; hasNextPage: boolean; endCursor?: string | undefined };
  };
};

export type AssignPlatformRoleToUserMutationVariables = Exact<{
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type AssignPlatformRoleToUserMutation = {
  __typename?: 'Mutation';
  assignPlatformRoleToUser: { __typename?: 'User'; id: string };
};

export type AssignPlatformRoleToOrganizationMutationVariables = Exact<{
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type AssignPlatformRoleToOrganizationMutation = {
  __typename?: 'Mutation';
  assignPlatformRoleToOrganization: { __typename?: 'Organization'; id: string };
};

export type AssignRoleToUserMutationVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type AssignRoleToUserMutation = {
  __typename?: 'Mutation';
  assignRoleToUser: { __typename?: 'User'; id: string };
};

export type AssignRoleToOrganizationMutationVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type AssignRoleToOrganizationMutation = {
  __typename?: 'Mutation';
  assignRoleToOrganization: { __typename?: 'Organization'; id: string };
};

export type AssignRoleToVirtualContributorMutationVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type AssignRoleToVirtualContributorMutation = {
  __typename?: 'Mutation';
  assignRoleToVirtualContributor: { __typename?: 'VirtualContributor'; id: string };
};

export type RemovePlatformRoleFromUserMutationVariables = Exact<{
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type RemovePlatformRoleFromUserMutation = {
  __typename?: 'Mutation';
  removePlatformRoleFromUser: {
    __typename?: 'User';
    id: string;
    profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
  };
};

export type RemovePlatformRoleFromOrganizationMutationVariables = Exact<{
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type RemovePlatformRoleFromOrganizationMutation = {
  __typename?: 'Mutation';
  removePlatformRoleFromOrganization: {
    __typename?: 'Organization';
    id: string;
    profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
  };
};

export type RemoveRoleFromUserMutationVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type RemoveRoleFromUserMutation = {
  __typename?: 'Mutation';
  removeRoleFromUser: { __typename?: 'User'; id: string };
};

export type RemoveRoleFromOrganizationMutationVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type RemoveRoleFromOrganizationMutation = {
  __typename?: 'Mutation';
  removeRoleFromOrganization: { __typename?: 'Organization'; id: string };
};

export type RemoveRoleFromVirtualContributorMutationVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  role: RoleName;
  contributorId: Scalars['UUID']['input'];
}>;

export type RemoveRoleFromVirtualContributorMutation = {
  __typename?: 'Mutation';
  removeRoleFromVirtualContributor: { __typename?: 'VirtualContributor'; id: string };
};

export type RoleDefinitionPolicyFragment = {
  __typename?: 'Role';
  id: string;
  name: RoleName;
  organizationPolicy: { __typename?: 'ActorRolePolicy'; minimum: number; maximum: number };
  userPolicy: { __typename?: 'ActorRolePolicy'; minimum: number; maximum: number };
};

export type RoleSetMemberUserFragment = {
  __typename?: 'User';
  id: string;
  isContactable: boolean;
  email: string;
  firstName: string;
  lastName: string;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        location?:
          | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
          | undefined;
        tagsets?:
          | Array<{
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }>
          | undefined;
      }
    | undefined;
};

export type RoleSetMemberOrganizationFragment = {
  __typename?: 'Organization';
  id: string;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        description?: string | undefined;
        url: string;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        tagsets?:
          | Array<{
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }>
          | undefined;
        location?:
          | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
          | undefined;
      }
    | undefined;
  verification: { __typename?: 'OrganizationVerification'; id: string; status: OrganizationVerificationEnum };
};

export type RoleSetMemberVirtualContributorFragment = {
  __typename?: 'VirtualContributor';
  id: string;
  searchVisibility: SearchVisibility;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        tagsets?:
          | Array<{
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }>
          | undefined;
        location?:
          | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
          | undefined;
      }
    | undefined;
};

export type RoleSetAuthorizationQueryVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
}>;

export type RoleSetAuthorizationQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    authorization?:
      | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
  };
  lookup: {
    __typename?: 'LookupQueryResults';
    roleSet?:
      | {
          __typename?: 'RoleSet';
          id: string;
          roleNames: Array<RoleName>;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type RoleSetRoleAssignmentQueryVariables = Exact<{
  roleSetId: Scalars['UUID']['input'];
  roles: Array<RoleName> | RoleName;
  includeUsers?: InputMaybe<Scalars['Boolean']['input']>;
  includeOrganizations?: InputMaybe<Scalars['Boolean']['input']>;
  includeVirtualContributors?: InputMaybe<Scalars['Boolean']['input']>;
  includeRoleDefinitions?: InputMaybe<Scalars['Boolean']['input']>;
}>;

export type RoleSetRoleAssignmentQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    roleSet?:
      | {
          __typename?: 'RoleSet';
          id: string;
          usersInRoles?: Array<{
            __typename?: 'UsersInRolesResponse';
            role: RoleName;
            users: Array<{
              __typename?: 'User';
              id: string;
              isContactable: boolean;
              email: string;
              firstName: string;
              lastName: string;
              profile?:
                | {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    url: string;
                    avatar?:
                      | {
                          __typename?: 'Visual';
                          id: string;
                          uri: string;
                          name: VisualType;
                          alternativeText?: string | undefined;
                        }
                      | undefined;
                    location?:
                      | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
                      | undefined;
                    tagsets?:
                      | Array<{
                          __typename?: 'Tagset';
                          id: string;
                          name: string;
                          tags: Array<string>;
                          allowedValues: Array<string>;
                          type: TagsetType;
                        }>
                      | undefined;
                  }
                | undefined;
            }>;
          }>;
          organizationsInRoles?: Array<{
            __typename?: 'OrganizationsInRolesResponse';
            role: RoleName;
            organizations: Array<{
              __typename?: 'Organization';
              id: string;
              profile?:
                | {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    description?: string | undefined;
                    url: string;
                    avatar?:
                      | {
                          __typename?: 'Visual';
                          id: string;
                          uri: string;
                          name: VisualType;
                          alternativeText?: string | undefined;
                        }
                      | undefined;
                    tagsets?:
                      | Array<{
                          __typename?: 'Tagset';
                          id: string;
                          name: string;
                          tags: Array<string>;
                          allowedValues: Array<string>;
                          type: TagsetType;
                        }>
                      | undefined;
                    location?:
                      | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
                      | undefined;
                  }
                | undefined;
              verification: {
                __typename?: 'OrganizationVerification';
                id: string;
                status: OrganizationVerificationEnum;
              };
            }>;
          }>;
          virtualContributorsInRoles?: Array<{
            __typename?: 'VirtualContributorsInRolesResponse';
            role: RoleName;
            virtualContributors: Array<{
              __typename?: 'VirtualContributor';
              id: string;
              searchVisibility: SearchVisibility;
              profile?:
                | {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    url: string;
                    avatar?:
                      | {
                          __typename?: 'Visual';
                          id: string;
                          uri: string;
                          name: VisualType;
                          alternativeText?: string | undefined;
                        }
                      | undefined;
                    tagsets?:
                      | Array<{
                          __typename?: 'Tagset';
                          id: string;
                          name: string;
                          tags: Array<string>;
                          allowedValues: Array<string>;
                          type: TagsetType;
                        }>
                      | undefined;
                    location?:
                      | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
                      | undefined;
                  }
                | undefined;
            }>;
          }>;
          roleDefinitions?: Array<{
            __typename?: 'Role';
            id: string;
            name: RoleName;
            organizationPolicy: { __typename?: 'ActorRolePolicy'; minimum: number; maximum: number };
            userPolicy: { __typename?: 'ActorRolePolicy'; minimum: number; maximum: number };
          }>;
        }
      | undefined;
  };
};

export type AccountInformationQueryVariables = Exact<{
  accountId: Scalars['UUID']['input'];
}>;

export type AccountInformationQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    account?:
      | {
          __typename?: 'Account';
          id: string;
          externalSubscriptionID?: string | undefined;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
          license: {
            __typename?: 'License';
            id: string;
            availableEntitlements?: Array<LicenseEntitlementType> | undefined;
            entitlements: Array<{
              __typename?: 'LicenseEntitlement';
              type: LicenseEntitlementType;
              limit: number;
              usage: number;
            }>;
          };
          host?: { __typename?: 'Actor'; id: string } | undefined;
          spaces: Array<{
            __typename?: 'Space';
            id: string;
            level: SpaceLevel;
            authorization?:
              | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
              | undefined;
            license: {
              __typename?: 'License';
              id: string;
              availableEntitlements?: Array<LicenseEntitlementType> | undefined;
            };
            about: {
              __typename?: 'SpaceAbout';
              id: string;
              profile: {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                url: string;
                tagline?: string | undefined;
                cardBanner?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
              };
              membership: {
                __typename?: 'SpaceAboutMembership';
                myPrivileges?: Array<AuthorizationPrivilege> | undefined;
              };
            };
          }>;
          virtualContributors: Array<{
            __typename?: 'VirtualContributor';
            id: string;
            profile?:
              | {
                  __typename?: 'Profile';
                  tagline?: string | undefined;
                  id: string;
                  displayName: string;
                  description?: string | undefined;
                  url: string;
                  avatar?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                }
              | undefined;
          }>;
          innovationPacks: Array<{
            __typename?: 'InnovationPack';
            id: string;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              description?: string | undefined;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            };
            templatesSet?:
              | {
                  __typename?: 'TemplatesSet';
                  id: string;
                  calloutTemplatesCount: number;
                  spaceTemplatesCount: number;
                  communityGuidelinesTemplatesCount: number;
                  postTemplatesCount: number;
                  whiteboardTemplatesCount: number;
                }
              | undefined;
          }>;
          innovationHubs: Array<{
            __typename?: 'InnovationHub';
            id: string;
            nameID: string;
            subdomain: string;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              description?: string | undefined;
              url: string;
              banner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            };
          }>;
        }
      | undefined;
  };
};

export type AccountItemProfileFragment = {
  __typename?: 'Profile';
  id: string;
  displayName: string;
  description?: string | undefined;
  url: string;
  avatar?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
};

export type ActivityLogMemberJoinedFragment = {
  __typename?: 'ActivityLogEntryMemberJoined';
  actorType: ActorType;
  actor: {
    __typename?: 'Actor';
    id: string;
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          url: string;
          displayName: string;
          visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
        }
      | undefined;
  };
};

export type ActivityLogCalloutPublishedFragment = {
  __typename?: 'ActivityLogEntryCalloutPublished';
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
};

export type ActivityLogCalloutPostCreatedFragment = {
  __typename?: 'ActivityLogEntryCalloutPostCreated';
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  post: {
    __typename?: 'Post';
    id: string;
    profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
  };
};

export type ActivityLogCalloutLinkCreatedFragment = {
  __typename?: 'ActivityLogEntryCalloutLinkCreated';
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  link: { __typename?: 'Link'; id: string; profile: { __typename?: 'Profile'; id: string; displayName: string } };
};

export type ActivityLogCalloutPostCommentFragment = {
  __typename?: 'ActivityLogEntryCalloutPostComment';
  description: string;
  post: {
    __typename?: 'Post';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

export type ActivityLogCalloutWhiteboardCreatedFragment = {
  __typename?: 'ActivityLogEntryCalloutWhiteboardCreated';
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  whiteboard: {
    __typename?: 'Whiteboard';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

export type ActivityLogCalloutWhiteboardContentModifiedFragment = {
  __typename?: 'ActivityLogEntryCalloutWhiteboardContentModified';
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  whiteboard: {
    __typename?: 'Whiteboard';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

export type ActivityLogCalloutMemoCreatedFragment = {
  __typename?: 'ActivityLogEntryCalloutMemoCreated';
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  memo: {
    __typename?: 'Memo';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

export type ActivityLogSubspaceCreatedFragment = {
  __typename?: 'ActivityLogEntrySubspaceCreated';
  subspace: {
    __typename?: 'Space';
    id: string;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
};

export type ActivityLogCalloutDiscussionCommentFragment = {
  __typename?: 'ActivityLogEntryCalloutDiscussionComment';
  description: string;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
};

export type ActivityLogCalendarEventCreatedFragment = {
  __typename?: 'ActivityLogEntryCalendarEventCreated';
  calendarEvent: {
    __typename?: 'CalendarEvent';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

export type ActivityLogUpdateSentFragment = { __typename?: 'ActivityLogEntryUpdateSent'; message: string };

export type ActivitySubjectProfileFragment = { __typename?: 'Profile'; id: string; displayName: string; url: string };

export type ActivityCalloutContextFragment = {
  __typename?: 'Callout';
  id: string;
  framing: {
    __typename?: 'CalloutFraming';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

export type ActivityCreatedSubscriptionVariables = Exact<{
  input: ActivityCreatedSubscriptionInput;
}>;

export type ActivityCreatedSubscription = {
  __typename?: 'Subscription';
  activityCreated: {
    __typename?: 'ActivityCreatedSubscriptionResult';
    activity:
      | {
          __typename?: 'ActivityLogEntryCalendarEventCreated';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          calendarEvent: {
            __typename?: 'CalendarEvent';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutDiscussionComment';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          description: string;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutLinkCreated';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
          link: {
            __typename?: 'Link';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutMemoCreated';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
          memo: {
            __typename?: 'Memo';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutPostComment';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          description: string;
          post: {
            __typename?: 'Post';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutPostCreated';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
          post: {
            __typename?: 'Post';
            id: string;
            profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutPublished';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutWhiteboardContentModified';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
          whiteboard: {
            __typename?: 'Whiteboard';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryCalloutWhiteboardCreated';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          callout: {
            __typename?: 'Callout';
            id: string;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
          whiteboard: {
            __typename?: 'Whiteboard';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          };
        }
      | {
          __typename?: 'ActivityLogEntryMemberJoined';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          actorType: ActorType;
          actor: {
            __typename?: 'Actor';
            id: string;
            profile?:
              | {
                  __typename?: 'Profile';
                  id: string;
                  url: string;
                  displayName: string;
                  visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
                }
              | undefined;
          };
        }
      | {
          __typename?: 'ActivityLogEntrySubspaceCreated';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          subspace: {
            __typename?: 'Space';
            id: string;
            about: {
              __typename?: 'SpaceAbout';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
            };
          };
        }
      | {
          __typename?: 'ActivityLogEntryUpdateSent';
          id: string;
          createdDate: Date;
          type: ActivityEventType;
          message: string;
        };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalendarEventCreated_Fragment = {
  __typename?: 'ActivityLogEntryCalendarEventCreated';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  calendarEvent: {
    __typename?: 'CalendarEvent';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutDiscussionComment_Fragment = {
  __typename?: 'ActivityLogEntryCalloutDiscussionComment';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  description: string;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutLinkCreated_Fragment = {
  __typename?: 'ActivityLogEntryCalloutLinkCreated';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  link: { __typename?: 'Link'; id: string; profile: { __typename?: 'Profile'; id: string; displayName: string } };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutMemoCreated_Fragment = {
  __typename?: 'ActivityLogEntryCalloutMemoCreated';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  memo: {
    __typename?: 'Memo';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutPostComment_Fragment = {
  __typename?: 'ActivityLogEntryCalloutPostComment';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  description: string;
  post: {
    __typename?: 'Post';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutPostCreated_Fragment = {
  __typename?: 'ActivityLogEntryCalloutPostCreated';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  post: {
    __typename?: 'Post';
    id: string;
    profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutPublished_Fragment = {
  __typename?: 'ActivityLogEntryCalloutPublished';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutWhiteboardContentModified_Fragment = {
  __typename?: 'ActivityLogEntryCalloutWhiteboardContentModified';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  whiteboard: {
    __typename?: 'Whiteboard';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryCalloutWhiteboardCreated_Fragment = {
  __typename?: 'ActivityLogEntryCalloutWhiteboardCreated';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
  whiteboard: {
    __typename?: 'Whiteboard';
    id: string;
    profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryMemberJoined_Fragment = {
  __typename?: 'ActivityLogEntryMemberJoined';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  actorType: ActorType;
  actor: {
    __typename?: 'Actor';
    id: string;
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          url: string;
          displayName: string;
          visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
        }
      | undefined;
  };
};

type ActivityLogOnCollaboration_ActivityLogEntrySubspaceCreated_Fragment = {
  __typename?: 'ActivityLogEntrySubspaceCreated';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  subspace: {
    __typename?: 'Space';
    id: string;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
    };
  };
};

type ActivityLogOnCollaboration_ActivityLogEntryUpdateSent_Fragment = {
  __typename?: 'ActivityLogEntryUpdateSent';
  id: string;
  createdDate: Date;
  type: ActivityEventType;
  message: string;
};

export type ActivityLogOnCollaborationFragment =
  | ActivityLogOnCollaboration_ActivityLogEntryCalendarEventCreated_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutDiscussionComment_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutLinkCreated_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutMemoCreated_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutPostComment_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutPostCreated_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutPublished_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutWhiteboardContentModified_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryCalloutWhiteboardCreated_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryMemberJoined_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntrySubspaceCreated_Fragment
  | ActivityLogOnCollaboration_ActivityLogEntryUpdateSent_Fragment;

export type CalloutFormResponseDetailsFragment = {
  __typename?: 'CalloutFormResponse';
  id: string;
  createdDate: Date;
  createdBy?:
    | {
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
            }
          | undefined;
      }
    | undefined;
  answers: Array<{
    __typename?: 'CalloutFormAnswer';
    questionID: string;
    prompt: string;
    type: CalloutFormQuestionType;
    text?: string | undefined;
    selectedOptions?: Array<{ __typename?: 'CalloutFormAnswerOption'; id: string; label: string }> | undefined;
  }>;
};

export type CalloutContributionQueryVariables = Exact<{
  contributionId: Scalars['UUID']['input'];
  includeLink?: Scalars['Boolean']['input'];
  includeWhiteboard?: Scalars['Boolean']['input'];
  includeMemo?: Scalars['Boolean']['input'];
  includePost?: Scalars['Boolean']['input'];
  includeCollaboraDocument?: Scalars['Boolean']['input'];
}>;

export type CalloutContributionQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    contribution?:
      | {
          __typename?: 'CalloutContribution';
          id: string;
          sortOrder: number;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
          link?:
            | {
                __typename?: 'Link';
                id: string;
                uri: string;
                profile: { __typename?: 'Profile'; id: string; displayName: string; description?: string | undefined };
                authorization?:
                  | {
                      __typename?: 'Authorization';
                      id: string;
                      myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                    }
                  | undefined;
              }
            | undefined;
          whiteboard?:
            | {
                __typename?: 'Whiteboard';
                id: string;
                guestContributionsAllowed: boolean;
                createdDate: Date;
                profile: {
                  __typename?: 'Profile';
                  id: string;
                  url: string;
                  displayName: string;
                  preview?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                };
                createdBy?:
                  | {
                      __typename?: 'User';
                      id: string;
                      profile?:
                        | {
                            __typename?: 'Profile';
                            id: string;
                            displayName: string;
                            url: string;
                            avatar?:
                              | {
                                  __typename?: 'Visual';
                                  id: string;
                                  uri: string;
                                  name: VisualType;
                                  alternativeText?: string | undefined;
                                }
                              | undefined;
                          }
                        | undefined;
                    }
                  | undefined;
              }
            | undefined;
          memo?:
            | {
                __typename?: 'Memo';
                id: string;
                markdown?: string | undefined;
                createdDate: Date;
                profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
                createdBy?:
                  | {
                      __typename?: 'User';
                      id: string;
                      profile?:
                        | {
                            __typename?: 'Profile';
                            id: string;
                            displayName: string;
                            url: string;
                            avatar?:
                              | {
                                  __typename?: 'Visual';
                                  id: string;
                                  uri: string;
                                  name: VisualType;
                                  alternativeText?: string | undefined;
                                }
                              | undefined;
                          }
                        | undefined;
                    }
                  | undefined;
              }
            | undefined;
          post?:
            | {
                __typename?: 'Post';
                id: string;
                createdDate: Date;
                createdBy?:
                  | {
                      __typename?: 'User';
                      id: string;
                      profile?:
                        | {
                            __typename?: 'Profile';
                            id: string;
                            displayName: string;
                            url: string;
                            avatar?:
                              | {
                                  __typename?: 'Visual';
                                  id: string;
                                  uri: string;
                                  name: VisualType;
                                  alternativeText?: string | undefined;
                                }
                              | undefined;
                          }
                        | undefined;
                    }
                  | undefined;
                comments: { __typename?: 'Room'; id: string; messagesCount: number };
                profile: {
                  __typename?: 'Profile';
                  id: string;
                  url: string;
                  displayName: string;
                  description?: string | undefined;
                  visuals: Array<{
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }>;
                  tagset?:
                    | {
                        __typename?: 'Tagset';
                        id: string;
                        name: string;
                        tags: Array<string>;
                        allowedValues: Array<string>;
                        type: TagsetType;
                      }
                    | undefined;
                  references?:
                    | Array<{
                        __typename?: 'Reference';
                        id: string;
                        name: string;
                        uri: string;
                        description?: string | undefined;
                      }>
                    | undefined;
                };
              }
            | undefined;
          collaboraDocument?:
            | {
                __typename?: 'CollaboraDocument';
                id: string;
                documentType: CollaboraDocumentType;
                previewUrl?: string | undefined;
                createdDate: Date;
                profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
                authorization?:
                  | {
                      __typename?: 'Authorization';
                      id: string;
                      myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                    }
                  | undefined;
                createdBy?:
                  | {
                      __typename?: 'User';
                      id: string;
                      profile?:
                        | {
                            __typename?: 'Profile';
                            id: string;
                            displayName: string;
                            url: string;
                            avatar?:
                              | {
                                  __typename?: 'Visual';
                                  id: string;
                                  uri: string;
                                  name: VisualType;
                                  alternativeText?: string | undefined;
                                }
                              | undefined;
                          }
                        | undefined;
                    }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type CalloutContributionCommentsQueryVariables = Exact<{
  contributionId: Scalars['UUID']['input'];
  includePost?: InputMaybe<Scalars['Boolean']['input']>;
}>;

export type CalloutContributionCommentsQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    contribution?:
      | {
          __typename?: 'CalloutContribution';
          id: string;
          post?:
            | {
                __typename?: 'Post';
                id: string;
                comments: {
                  __typename?: 'Room';
                  id: string;
                  attachmentBucketId?: string | undefined;
                  messagesCount: number;
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                  messages: Array<{
                    __typename?: 'Message';
                    id: string;
                    message: string;
                    timestamp: number;
                    threadID?: string | undefined;
                    reactions: Array<{
                      __typename?: 'Reaction';
                      id: string;
                      emoji: string;
                      timestamp: number;
                      sender?:
                        | {
                            __typename?: 'User';
                            id: string;
                            profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                          }
                        | undefined;
                    }>;
                    sender?:
                      | {
                          __typename?: 'Actor';
                          id: string;
                          type: ActorType;
                          profile?:
                            | {
                                __typename?: 'Profile';
                                id: string;
                                displayName: string;
                                url: string;
                                tagline?: string | undefined;
                                description?: string | undefined;
                                avatar?:
                                  | {
                                      __typename?: 'Visual';
                                      id: string;
                                      uri: string;
                                      name: VisualType;
                                      alternativeText?: string | undefined;
                                    }
                                  | undefined;
                                tagsets?:
                                  | Array<{
                                      __typename?: 'Tagset';
                                      id: string;
                                      name: string;
                                      tags: Array<string>;
                                      allowedValues: Array<string>;
                                      type: TagsetType;
                                    }>
                                  | undefined;
                                location?:
                                  | {
                                      __typename?: 'Location';
                                      id: string;
                                      country?: string | undefined;
                                      city?: string | undefined;
                                    }
                                  | undefined;
                              }
                            | undefined;
                        }
                      | undefined;
                    attachments: Array<{
                      __typename?: 'MessageAttachment';
                      externalReference?: string | undefined;
                      displayName: string;
                      mimeType?: string | undefined;
                      size?: number | undefined;
                      width?: number | undefined;
                      height?: number | undefined;
                    }>;
                  }>;
                  vcInteractions: Array<{
                    __typename?: 'VcInteraction';
                    threadID: string;
                    virtualContributorID: string;
                  }>;
                };
              }
            | undefined;
        }
      | undefined;
  };
};

export type DeleteContributionMutationVariables = Exact<{
  contributionId: Scalars['UUID']['input'];
}>;

export type DeleteContributionMutation = {
  __typename?: 'Mutation';
  deleteContribution: { __typename?: 'CalloutContribution'; id: string };
};

export type CalloutPostCreatedSubscriptionVariables = Exact<{
  calloutId: Scalars['UUID']['input'];
}>;

export type CalloutPostCreatedSubscription = {
  __typename?: 'Subscription';
  calloutPostCreated: {
    __typename?: 'CalloutPostCreated';
    contributionID: string;
    sortOrder: number;
    post: {
      __typename?: 'Post';
      id: string;
      createdDate: Date;
      profile: {
        __typename?: 'Profile';
        id: string;
        url: string;
        displayName: string;
        description?: string | undefined;
        tagset?:
          | {
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }
          | undefined;
      };
      createdBy?:
        | {
            __typename?: 'User';
            id: string;
            profile?:
              | {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  url: string;
                  avatar?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                }
              | undefined;
          }
        | undefined;
      authorization?:
        | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
        | undefined;
      comments: { __typename?: 'Room'; id: string; messagesCount: number };
    };
  };
};

export type CalloutContributionsQueryVariables = Exact<{
  calloutId: Scalars['UUID']['input'];
  includeLink?: Scalars['Boolean']['input'];
  includeWhiteboard?: Scalars['Boolean']['input'];
  includeMemo?: Scalars['Boolean']['input'];
  includePost?: Scalars['Boolean']['input'];
  includeCollaboraDocument?: Scalars['Boolean']['input'];
  filter?: InputMaybe<Array<CalloutContributionType> | CalloutContributionType>;
  limit?: InputMaybe<Scalars['Int']['input']>;
}>;

export type CalloutContributionsQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    callout?:
      | {
          __typename?: 'Callout';
          id: string;
          contributions: Array<{
            __typename?: 'CalloutContribution';
            id: string;
            sortOrder: number;
            link?:
              | {
                  __typename?: 'Link';
                  id: string;
                  uri: string;
                  profile: {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    description?: string | undefined;
                  };
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                }
              | undefined;
            whiteboard?:
              | {
                  __typename?: 'Whiteboard';
                  id: string;
                  createdDate: Date;
                  profile: {
                    __typename?: 'Profile';
                    id: string;
                    url: string;
                    displayName: string;
                    visual?:
                      | {
                          __typename?: 'Visual';
                          id: string;
                          uri: string;
                          name: VisualType;
                          alternativeText?: string | undefined;
                        }
                      | undefined;
                  };
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                  createdBy?:
                    | {
                        __typename?: 'User';
                        id: string;
                        profile?:
                          | {
                              __typename?: 'Profile';
                              id: string;
                              displayName: string;
                              url: string;
                              avatar?:
                                | {
                                    __typename?: 'Visual';
                                    id: string;
                                    uri: string;
                                    name: VisualType;
                                    alternativeText?: string | undefined;
                                  }
                                | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                }
              | undefined;
            memo?:
              | {
                  __typename?: 'Memo';
                  id: string;
                  markdown?: string | undefined;
                  createdDate: Date;
                  signatures: Array<{
                    __typename?: 'MemoSignature';
                    id: string;
                    document?: { __typename?: 'Document'; id: string } | undefined;
                  }>;
                  profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
                  createdBy?:
                    | {
                        __typename?: 'User';
                        id: string;
                        profile?:
                          | {
                              __typename?: 'Profile';
                              id: string;
                              displayName: string;
                              url: string;
                              avatar?:
                                | {
                                    __typename?: 'Visual';
                                    id: string;
                                    uri: string;
                                    name: VisualType;
                                    alternativeText?: string | undefined;
                                  }
                                | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                }
              | undefined;
            post?:
              | {
                  __typename?: 'Post';
                  id: string;
                  createdDate: Date;
                  profile: {
                    __typename?: 'Profile';
                    id: string;
                    url: string;
                    displayName: string;
                    description?: string | undefined;
                    tagset?:
                      | {
                          __typename?: 'Tagset';
                          id: string;
                          name: string;
                          tags: Array<string>;
                          allowedValues: Array<string>;
                          type: TagsetType;
                        }
                      | undefined;
                  };
                  createdBy?:
                    | {
                        __typename?: 'User';
                        id: string;
                        profile?:
                          | {
                              __typename?: 'Profile';
                              id: string;
                              displayName: string;
                              url: string;
                              avatar?:
                                | {
                                    __typename?: 'Visual';
                                    id: string;
                                    uri: string;
                                    name: VisualType;
                                    alternativeText?: string | undefined;
                                  }
                                | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                  comments: { __typename?: 'Room'; id: string; messagesCount: number };
                }
              | undefined;
            collaboraDocument?:
              | {
                  __typename?: 'CollaboraDocument';
                  id: string;
                  documentType: CollaboraDocumentType;
                  previewUrl?: string | undefined;
                  createdDate: Date;
                  profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                  createdBy?:
                    | {
                        __typename?: 'User';
                        id: string;
                        profile?:
                          | {
                              __typename?: 'Profile';
                              id: string;
                              displayName: string;
                              url: string;
                              avatar?:
                                | {
                                    __typename?: 'Visual';
                                    id: string;
                                    uri: string;
                                    name: VisualType;
                                    alternativeText?: string | undefined;
                                  }
                                | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                }
              | undefined;
          }>;
          contributionsCount: {
            __typename?: 'CalloutContributionsCountOutput';
            link?: number;
            whiteboard?: number;
            memo?: number;
            post?: number;
          };
        }
      | undefined;
  };
};

export type CalloutContributionsWhiteboardCardFragment = {
  __typename?: 'Whiteboard';
  id: string;
  createdDate: Date;
  profile: {
    __typename?: 'Profile';
    id: string;
    url: string;
    displayName: string;
    visual?:
      | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
      | undefined;
  };
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  createdBy?:
    | {
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }
    | undefined;
};

export type CalloutContributionsMemoCardFragment = {
  __typename?: 'Memo';
  id: string;
  markdown?: string | undefined;
  createdDate: Date;
  signatures: Array<{
    __typename?: 'MemoSignature';
    id: string;
    document?: { __typename?: 'Document'; id: string } | undefined;
  }>;
  profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
  createdBy?:
    | {
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }
    | undefined;
};

export type CalloutContributionsPostCardFragment = {
  __typename?: 'Post';
  id: string;
  createdDate: Date;
  profile: {
    __typename?: 'Profile';
    id: string;
    url: string;
    displayName: string;
    description?: string | undefined;
    tagset?:
      | {
          __typename?: 'Tagset';
          id: string;
          name: string;
          tags: Array<string>;
          allowedValues: Array<string>;
          type: TagsetType;
        }
      | undefined;
  };
  createdBy?:
    | {
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }
    | undefined;
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  comments: { __typename?: 'Room'; id: string; messagesCount: number };
};

export type CalloutContributionsCollaboraDocumentCardFragment = {
  __typename?: 'CollaboraDocument';
  id: string;
  documentType: CollaboraDocumentType;
  previewUrl?: string | undefined;
  createdDate: Date;
  profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  createdBy?:
    | {
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }
    | undefined;
};

export type ContributionAuthorFragment = {
  __typename?: 'User';
  id: string;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
      }
    | undefined;
};

export type DashboardTopCalloutsFragment = {
  __typename?: 'Collaboration';
  calloutsSet: {
    __typename?: 'CalloutsSet';
    id: string;
    callouts: Array<{
      __typename?: 'Callout';
      id: string;
      activity: number;
      framing: {
        __typename?: 'CalloutFraming';
        id: string;
        profile: {
          __typename?: 'Profile';
          id: string;
          url: string;
          displayName: string;
          description?: string | undefined;
        };
      };
      settings: { __typename?: 'CalloutSettings'; visibility: CalloutVisibility };
    }>;
  };
};

export type DashboardTopCalloutFragment = {
  __typename?: 'Callout';
  id: string;
  activity: number;
  framing: {
    __typename?: 'CalloutFraming';
    id: string;
    profile: { __typename?: 'Profile'; id: string; url: string; displayName: string; description?: string | undefined };
  };
  settings: { __typename?: 'CalloutSettings'; visibility: CalloutVisibility };
};

export type MemoMarkdownQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type MemoMarkdownQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    memo?: { __typename?: 'Memo'; id: string; markdown?: string | undefined } | undefined;
  };
};

export type PollSettingsFieldsFragment = {
  __typename?: 'PollSettings';
  allowContributorsAddOptions: boolean;
  minResponses: number;
  maxResponses: number;
  resultsVisibility: PollResultsVisibility;
  resultsDetail: PollResultsDetail;
};

export type PollOptionFieldsFragment = {
  __typename?: 'PollOption';
  id: string;
  createdDate: Date;
  updatedDate: Date;
  text: string;
  sortOrder: number;
  voteCount?: number | undefined;
  votePercentage?: number | undefined;
  voters?:
    | Array<{
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
            }
          | undefined;
      }>
    | undefined;
};

export type PollVoteFieldsFragment = {
  __typename?: 'PollVote';
  id: string;
  createdDate: Date;
  updatedDate: Date;
  createdBy: string;
  selectedOptions: Array<{ __typename?: 'PollOption'; id: string }>;
};

export type PollDetailsFragment = {
  __typename?: 'Poll';
  id: string;
  createdDate: Date;
  updatedDate: Date;
  title: string;
  status: PollStatus;
  totalVotes?: number | undefined;
  canSeeDetailedResults: boolean;
  settings: {
    __typename?: 'PollSettings';
    allowContributorsAddOptions: boolean;
    minResponses: number;
    maxResponses: number;
    resultsVisibility: PollResultsVisibility;
    resultsDetail: PollResultsDetail;
  };
  options: Array<{
    __typename?: 'PollOption';
    id: string;
    createdDate: Date;
    updatedDate: Date;
    text: string;
    sortOrder: number;
    voteCount?: number | undefined;
    votePercentage?: number | undefined;
    voters?:
      | Array<{
          __typename?: 'User';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
              }
            | undefined;
        }>
      | undefined;
  }>;
  myVote?:
    | {
        __typename?: 'PollVote';
        id: string;
        createdDate: Date;
        updatedDate: Date;
        createdBy: string;
        selectedOptions: Array<{ __typename?: 'PollOption'; id: string }>;
      }
    | undefined;
};

export type PollVoteUpdatedSubscriptionVariables = Exact<{
  pollID: Scalars['UUID']['input'];
}>;

export type PollVoteUpdatedSubscription = {
  __typename?: 'Subscription';
  pollVoteUpdated: {
    __typename?: 'PollVoteUpdatedSubscriptionResult';
    pollEventType: PollEventType;
    poll: {
      __typename?: 'Poll';
      id: string;
      createdDate: Date;
      updatedDate: Date;
      title: string;
      status: PollStatus;
      totalVotes?: number | undefined;
      canSeeDetailedResults: boolean;
      settings: {
        __typename?: 'PollSettings';
        allowContributorsAddOptions: boolean;
        minResponses: number;
        maxResponses: number;
        resultsVisibility: PollResultsVisibility;
        resultsDetail: PollResultsDetail;
      };
      options: Array<{
        __typename?: 'PollOption';
        id: string;
        createdDate: Date;
        updatedDate: Date;
        text: string;
        sortOrder: number;
        voteCount?: number | undefined;
        votePercentage?: number | undefined;
        voters?:
          | Array<{
              __typename?: 'User';
              id: string;
              profile?:
                | {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
                  }
                | undefined;
            }>
          | undefined;
      }>;
      myVote?:
        | {
            __typename?: 'PollVote';
            id: string;
            createdDate: Date;
            updatedDate: Date;
            createdBy: string;
            selectedOptions: Array<{ __typename?: 'PollOption'; id: string }>;
          }
        | undefined;
    };
  };
};

export type PollOptionsChangedSubscriptionVariables = Exact<{
  pollID: Scalars['UUID']['input'];
}>;

export type PollOptionsChangedSubscription = {
  __typename?: 'Subscription';
  pollOptionsChanged: {
    __typename?: 'PollOptionsChangedSubscriptionResult';
    pollEventType: PollEventType;
    poll: {
      __typename?: 'Poll';
      id: string;
      createdDate: Date;
      updatedDate: Date;
      title: string;
      status: PollStatus;
      totalVotes?: number | undefined;
      canSeeDetailedResults: boolean;
      settings: {
        __typename?: 'PollSettings';
        allowContributorsAddOptions: boolean;
        minResponses: number;
        maxResponses: number;
        resultsVisibility: PollResultsVisibility;
        resultsDetail: PollResultsDetail;
      };
      options: Array<{
        __typename?: 'PollOption';
        id: string;
        createdDate: Date;
        updatedDate: Date;
        text: string;
        sortOrder: number;
        voteCount?: number | undefined;
        votePercentage?: number | undefined;
        voters?:
          | Array<{
              __typename?: 'User';
              id: string;
              profile?:
                | {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
                  }
                | undefined;
            }>
          | undefined;
      }>;
      myVote?:
        | {
            __typename?: 'PollVote';
            id: string;
            createdDate: Date;
            updatedDate: Date;
            createdBy: string;
            selectedOptions: Array<{ __typename?: 'PollOption'; id: string }>;
          }
        | undefined;
    };
  };
};

export type LinkDetailsWithAuthorizationFragment = {
  __typename?: 'Link';
  id: string;
  uri: string;
  profile: { __typename?: 'Profile'; id: string; displayName: string; description?: string | undefined };
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
};

export type FullLocationFragment = {
  __typename?: 'Location';
  id: string;
  country?: string | undefined;
  city?: string | undefined;
  addressLine1?: string | undefined;
  addressLine2?: string | undefined;
  stateOrProvince?: string | undefined;
  postalCode?: string | undefined;
};

export type CreateReferenceOnProfileMutationVariables = Exact<{
  input: CreateReferenceOnProfileInput;
}>;

export type CreateReferenceOnProfileMutation = {
  __typename?: 'Mutation';
  createReferenceOnProfile: {
    __typename?: 'Reference';
    id: string;
    name: string;
    uri: string;
    description?: string | undefined;
  };
};

export type DeleteReferenceMutationVariables = Exact<{
  input: DeleteReferenceInput;
}>;

export type DeleteReferenceMutation = {
  __typename?: 'Mutation';
  deleteReference: { __typename?: 'Reference'; id: string };
};

export type ReferenceDetailsFragment = {
  __typename?: 'Reference';
  id: string;
  name: string;
  uri: string;
  description?: string | undefined;
};

export type CreateTagsetOnProfileMutationVariables = Exact<{
  input: CreateTagsetOnProfileInput;
}>;

export type CreateTagsetOnProfileMutation = {
  __typename?: 'Mutation';
  createTagsetOnProfile: {
    __typename?: 'Tagset';
    id: string;
    name: string;
    tags: Array<string>;
    allowedValues: Array<string>;
    type: TagsetType;
  };
};

export type TagsetDetailsFragment = {
  __typename?: 'Tagset';
  id: string;
  name: string;
  tags: Array<string>;
  allowedValues: Array<string>;
  type: TagsetType;
};

export type VisualModelFragment = {
  __typename?: 'Visual';
  id: string;
  uri: string;
  name: VisualType;
  alternativeText?: string | undefined;
};

export type VisualModelFullFragment = {
  __typename?: 'Visual';
  id: string;
  uri: string;
  name: VisualType;
  allowedTypes: Array<string>;
  aspectRatio: number;
  maxHeight: number;
  maxWidth: number;
  minHeight: number;
  minWidth: number;
  alternativeText?: string | undefined;
};

export type UploadVisualMutationVariables = Exact<{
  file: Scalars['Upload']['input'];
  uploadData: VisualUploadImageInput;
}>;

export type UploadVisualMutation = {
  __typename?: 'Mutation';
  uploadImageOnVisual: {
    __typename?: 'Visual';
    id: string;
    uri: string;
    alternativeText?: string | undefined;
    aspectRatio: number;
  };
};

export type MessageDetailsFragment = {
  __typename?: 'Message';
  id: string;
  message: string;
  timestamp: number;
  threadID?: string | undefined;
  reactions: Array<{
    __typename?: 'Reaction';
    id: string;
    emoji: string;
    timestamp: number;
    sender?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
  }>;
  sender?:
    | {
        __typename?: 'Actor';
        id: string;
        type: ActorType;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              tagline?: string | undefined;
              description?: string | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              tagsets?:
                | Array<{
                    __typename?: 'Tagset';
                    id: string;
                    name: string;
                    tags: Array<string>;
                    allowedValues: Array<string>;
                    type: TagsetType;
                  }>
                | undefined;
              location?:
                | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
                | undefined;
            }
          | undefined;
      }
    | undefined;
  attachments: Array<{
    __typename?: 'MessageAttachment';
    externalReference?: string | undefined;
    displayName: string;
    mimeType?: string | undefined;
    size?: number | undefined;
    width?: number | undefined;
    height?: number | undefined;
  }>;
};

export type MessageAttachmentDetailsFragment = {
  __typename?: 'MessageAttachment';
  externalReference?: string | undefined;
  displayName: string;
  mimeType?: string | undefined;
  size?: number | undefined;
  width?: number | undefined;
  height?: number | undefined;
};

export type ReactionDetailsFragment = {
  __typename?: 'Reaction';
  id: string;
  emoji: string;
  timestamp: number;
  sender?:
    | {
        __typename?: 'User';
        id: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
      }
    | undefined;
};

export type CommentsWithMessagesFragment = {
  __typename?: 'Room';
  id: string;
  attachmentBucketId?: string | undefined;
  messagesCount: number;
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  messages: Array<{
    __typename?: 'Message';
    id: string;
    message: string;
    timestamp: number;
    threadID?: string | undefined;
    reactions: Array<{
      __typename?: 'Reaction';
      id: string;
      emoji: string;
      timestamp: number;
      sender?:
        | {
            __typename?: 'User';
            id: string;
            profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
          }
        | undefined;
    }>;
    sender?:
      | {
          __typename?: 'Actor';
          id: string;
          type: ActorType;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                url: string;
                tagline?: string | undefined;
                description?: string | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                tagsets?:
                  | Array<{
                      __typename?: 'Tagset';
                      id: string;
                      name: string;
                      tags: Array<string>;
                      allowedValues: Array<string>;
                      type: TagsetType;
                    }>
                  | undefined;
                location?:
                  | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
    attachments: Array<{
      __typename?: 'MessageAttachment';
      externalReference?: string | undefined;
      displayName: string;
      mimeType?: string | undefined;
      size?: number | undefined;
      width?: number | undefined;
      height?: number | undefined;
    }>;
  }>;
  vcInteractions: Array<{ __typename?: 'VcInteraction'; threadID: string; virtualContributorID: string }>;
};

export type VcInteractionsDetailsFragment = {
  __typename?: 'VcInteraction';
  threadID: string;
  virtualContributorID: string;
};

export type SendMessageToRoomMutationVariables = Exact<{
  messageData: RoomSendMessageInput;
}>;

export type SendMessageToRoomMutation = {
  __typename?: 'Mutation';
  sendMessageToRoom: {
    __typename?: 'Message';
    id: string;
    message: string;
    timestamp: number;
    sender?: { __typename?: 'Actor'; id: string; type: ActorType } | undefined;
    attachments: Array<{
      __typename?: 'MessageAttachment';
      externalReference?: string | undefined;
      displayName: string;
      mimeType?: string | undefined;
      size?: number | undefined;
      width?: number | undefined;
      height?: number | undefined;
    }>;
  };
};

export type CommunityGuidelinesDetailsFragment = {
  __typename?: 'CommunityGuidelines';
  id: string;
  profile: {
    __typename?: 'Profile';
    id: string;
    displayName: string;
    description?: string | undefined;
    references?:
      | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
      | undefined;
  };
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
};

export type UpdateCommunityGuidelinesMutationVariables = Exact<{
  communityGuidelinesData: UpdateCommunityGuidelinesEntityInput;
}>;

export type UpdateCommunityGuidelinesMutation = {
  __typename?: 'Mutation';
  updateCommunityGuidelines: {
    __typename?: 'CommunityGuidelines';
    id: string;
    profile: {
      __typename?: 'Profile';
      id: string;
      displayName: string;
      description?: string | undefined;
      references?:
        | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
        | undefined;
    };
    authorization?:
      | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
  };
};

export type BasicOrganizationDetailsFragment = {
  __typename?: 'Organization';
  id: string;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        url: string;
        displayName: string;
        visual?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
      }
    | undefined;
};

export type ActorDetailsQueryVariables = Exact<{
  actorId: Scalars['UUID']['input'];
}>;

export type ActorDetailsQuery = {
  __typename?: 'Query';
  actor?:
    | {
        __typename?: 'Account';
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | {
        __typename?: 'Organization';
        contactEmail?: string | undefined;
        domain?: string | undefined;
        legalEntityName?: string | undefined;
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | {
        __typename?: 'RelayPaginatedSpace';
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | {
        __typename?: 'Space';
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | {
        __typename?: 'User';
        email: string;
        firstName: string;
        lastName: string;
        phone?: string | undefined;
        isContactable: boolean;
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | {
        __typename?: 'VirtualAssistant';
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | {
        __typename?: 'VirtualContributor';
        bodyOfKnowledgeType: VirtualContributorBodyOfKnowledgeType;
        id: string;
        type: ActorType;
        nameID: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
      }
    | undefined;
};

export type ContributorDetailsFragment = {
  __typename?: 'Actor';
  id: string;
  type: ActorType;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        tagsets?:
          | Array<{
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }>
          | undefined;
        location?:
          | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
          | undefined;
      }
    | undefined;
};

export type AccountResourcesInfoQueryVariables = Exact<{
  accountId: Scalars['UUID']['input'];
}>;

export type AccountResourcesInfoQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    account?:
      | {
          __typename?: 'Account';
          id: string;
          spaces: Array<{
            __typename?: 'Space';
            id: string;
            visibility: SpaceVisibility;
            about: {
              __typename?: 'SpaceAbout';
              id: string;
              profile: {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                tagline?: string | undefined;
                url: string;
                tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
                cardBanner?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
              };
            };
          }>;
          virtualContributors: Array<{
            __typename?: 'VirtualContributor';
            id: string;
            profile?:
              | {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  tagline?: string | undefined;
                  url: string;
                  avatar?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                }
              | undefined;
          }>;
          innovationPacks: Array<{
            __typename?: 'InnovationPack';
            id: string;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              tagline?: string | undefined;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            };
            templatesSet?:
              | {
                  __typename?: 'TemplatesSet';
                  id: string;
                  calloutTemplatesCount: number;
                  spaceTemplatesCount: number;
                  communityGuidelinesTemplatesCount: number;
                  postTemplatesCount: number;
                  whiteboardTemplatesCount: number;
                }
              | undefined;
          }>;
          innovationHubs: Array<{
            __typename?: 'InnovationHub';
            id: string;
            nameID: string;
            subdomain: string;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              tagline?: string | undefined;
              url: string;
              banner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            };
          }>;
        }
      | undefined;
  };
};

export type AccountResourceProfileFragment = {
  __typename?: 'Profile';
  id: string;
  displayName: string;
  tagline?: string | undefined;
  url: string;
  avatar?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
};

export type SpaceContributionDetailsQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceContributionDetailsQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          visibility: SpaceVisibility;
          about: {
            __typename?: 'SpaceAbout';
            id: string;
            isContentPublic: boolean;
            profile: {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              tagline?: string | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              cardBanner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
            };
            membership: {
              __typename?: 'SpaceAboutMembership';
              roleSetID: string;
              communityID: string;
              leadUsers: Array<{
                __typename?: 'User';
                id: string;
                profile?:
                  | {
                      __typename?: 'Profile';
                      id: string;
                      url: string;
                      displayName: string;
                      avatar?:
                        | {
                            __typename?: 'Visual';
                            id: string;
                            uri: string;
                            name: VisualType;
                            alternativeText?: string | undefined;
                          }
                        | undefined;
                      location?:
                        | {
                            __typename?: 'Location';
                            id: string;
                            city?: string | undefined;
                            country?: string | undefined;
                          }
                        | undefined;
                      tagsets?: Array<{ __typename?: 'Tagset'; id: string; tags: Array<string> }> | undefined;
                    }
                  | undefined;
              }>;
              leadOrganizations: Array<{
                __typename?: 'Organization';
                id: string;
                profile?:
                  | {
                      __typename?: 'Profile';
                      id: string;
                      url: string;
                      displayName: string;
                      avatar?:
                        | {
                            __typename?: 'Visual';
                            id: string;
                            uri: string;
                            name: VisualType;
                            alternativeText?: string | undefined;
                          }
                        | undefined;
                      location?:
                        | {
                            __typename?: 'Location';
                            id: string;
                            city?: string | undefined;
                            country?: string | undefined;
                          }
                        | undefined;
                      tagsets?: Array<{ __typename?: 'Tagset'; id: string; tags: Array<string> }> | undefined;
                    }
                  | undefined;
              }>;
            };
          };
        }
      | undefined;
  };
};

export type UserDetailsFragment = {
  __typename?: 'User';
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | undefined;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        tagline?: string | undefined;
        description?: string | undefined;
        url: string;
        location?:
          | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
          | undefined;
        avatar?:
          | {
              __typename?: 'Visual';
              id: string;
              uri: string;
              name: VisualType;
              allowedTypes: Array<string>;
              aspectRatio: number;
              maxHeight: number;
              maxWidth: number;
              minHeight: number;
              minWidth: number;
              alternativeText?: string | undefined;
            }
          | undefined;
        references?:
          | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
          | undefined;
        tagsets?:
          | Array<{
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }>
          | undefined;
      }
    | undefined;
  settings: {
    __typename?: 'UserSettings';
    id: string;
    homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
    dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
    notification: {
      __typename?: 'UserSettingsNotification';
      sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
    };
  };
};

export type UserDetailsLightFragment = {
  __typename?: 'User';
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profile?:
    | {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
      }
    | undefined;
  settings: {
    __typename?: 'UserSettings';
    id: string;
    homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
    dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
    notification: {
      __typename?: 'UserSettingsNotification';
      sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
    };
  };
};

export type DeleteUserMutationVariables = Exact<{
  input: DeleteUserInput;
}>;

export type DeleteUserMutation = { __typename?: 'Mutation'; deleteUser: { __typename?: 'User'; id: string } };

export type UserAccountQueryVariables = Exact<{
  userId: Scalars['UUID']['input'];
}>;

export type UserAccountQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
          account?: { __typename?: 'Account'; id: string } | undefined;
        }
      | undefined;
  };
};

export type AccountDeletionPreflightQueryVariables = Exact<{ [key: string]: never }>;

export type AccountDeletionPreflightQuery = {
  __typename?: 'Query';
  me: {
    __typename?: 'MeQueryResults';
    accountDeletion: {
      __typename?: 'MeAccountDeletionStatus';
      canDelete: boolean;
      sessionFresh: boolean;
      truncated: boolean;
      externalSubscriptionLinked: boolean;
      blockers: Array<{
        __typename?: 'AccountDeletionBlocker';
        kind: AccountDeletionBlockerKind;
        resourceID: string;
        displayName: string;
        url?: string | undefined;
        selfResolvable: boolean;
      }>;
      totals: Array<{ __typename?: 'AccountDeletionBlockerTotal'; kind: AccountDeletionBlockerKind; total: number }>;
    };
  };
};

export type UserQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type UserQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          firstName: string;
          lastName: string;
          email: string;
          phone?: string | undefined;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                tagline?: string | undefined;
                description?: string | undefined;
                url: string;
                location?:
                  | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
                  | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      allowedTypes: Array<string>;
                      aspectRatio: number;
                      maxHeight: number;
                      maxWidth: number;
                      minHeight: number;
                      minWidth: number;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                references?:
                  | Array<{
                      __typename?: 'Reference';
                      id: string;
                      name: string;
                      uri: string;
                      description?: string | undefined;
                    }>
                  | undefined;
                tagsets?:
                  | Array<{
                      __typename?: 'Tagset';
                      id: string;
                      name: string;
                      tags: Array<string>;
                      allowedValues: Array<string>;
                      type: TagsetType;
                    }>
                  | undefined;
              }
            | undefined;
          settings: {
            __typename?: 'UserSettings';
            id: string;
            homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
            dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
            notification: {
              __typename?: 'UserSettingsNotification';
              sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
            };
          };
        }
      | undefined;
  };
};

export type UpdateUserMutationVariables = Exact<{
  input: UpdateUserInput;
}>;

export type UpdateUserMutation = {
  __typename?: 'Mutation';
  updateUser: {
    __typename?: 'User';
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string | undefined;
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          displayName: string;
          tagline?: string | undefined;
          description?: string | undefined;
          url: string;
          location?:
            | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
            | undefined;
          avatar?:
            | {
                __typename?: 'Visual';
                id: string;
                uri: string;
                name: VisualType;
                allowedTypes: Array<string>;
                aspectRatio: number;
                maxHeight: number;
                maxWidth: number;
                minHeight: number;
                minWidth: number;
                alternativeText?: string | undefined;
              }
            | undefined;
          references?:
            | Array<{
                __typename?: 'Reference';
                id: string;
                name: string;
                uri: string;
                description?: string | undefined;
              }>
            | undefined;
          tagsets?:
            | Array<{
                __typename?: 'Tagset';
                id: string;
                name: string;
                tags: Array<string>;
                allowedValues: Array<string>;
                type: TagsetType;
              }>
            | undefined;
        }
      | undefined;
    settings: {
      __typename?: 'UserSettings';
      id: string;
      homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
      dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
      notification: {
        __typename?: 'UserSettingsNotification';
        sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
      };
    };
  };
};

export type UpdateUserSettingsMutationVariables = Exact<{
  settingsData: UpdateUserSettingsInput;
}>;

export type UpdateUserSettingsMutation = {
  __typename?: 'Mutation';
  updateUserSettings: {
    __typename?: 'User';
    id: string;
    settings: {
      __typename?: 'UserSettings';
      id: string;
      language?: string | undefined;
      languageOfferAnswered: boolean;
      homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
      dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
      notification: {
        __typename?: 'UserSettingsNotification';
        user: {
          __typename?: 'UserSettingsNotificationUser';
          mentioned: { __typename?: 'UserSettingsNotificationChannels'; email: boolean; inApp: boolean; push: boolean };
          commentReply: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          messageReceived: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          conversationMessageDirect: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          conversationMessageGroup: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          membership: {
            __typename?: 'UserSettingsNotificationUserMembership';
            spaceCommunityInvitationReceived: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            spaceCommunityJoined: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            organizationAssociateInvitationReceived: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            organizationAssociateApplicationDecided: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
          };
        };
        space: {
          __typename?: 'UserSettingsNotificationSpace';
          communicationUpdates: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationCalloutPublished: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationCalloutReaction: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationCalloutComment: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationCalloutContributionCreated: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationCalloutPostContributionComment: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          communityCalendarEvents: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationPollVoteCastOnOwnPoll: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationPollVoteCastOnPollIVotedOn: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationPollModifiedOnPollIVotedOn: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          collaborationPollVoteAffectedByOptionChange: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          admin: {
            __typename?: 'UserSettingsNotificationSpaceAdmin';
            communityApplicationReceived: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            communityNewMember: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            communityInvitationResponse: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            collaborationCalloutContributionCreated: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            collaborationCalloutFormResponseReceived: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            communicationMessageReceived: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            userEmailChanged: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
          };
        };
        platform: {
          __typename?: 'UserSettingsNotificationPlatform';
          forumDiscussionComment: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          forumDiscussionCreated: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          admin: {
            __typename?: 'UserSettingsNotificationPlatformAdmin';
            userProfileCreated: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            userProfileRemoved: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            userGlobalRoleChanged: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            userEmailChanged: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
            spaceCreated: {
              __typename?: 'UserSettingsNotificationChannels';
              email: boolean;
              inApp: boolean;
              push: boolean;
            };
          };
        };
        organization: {
          __typename?: 'UserSettingsNotificationOrganization';
          adminMentioned: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          adminMessageReceived: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          adminSpaceCommunityInvitation: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          adminAssociateInvitationResponse: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          adminAssociateApplicationReceived: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
          adminAssociateJoined: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
        };
        virtualContributor: {
          __typename?: 'UserSettingsNotificationVirtualContributor';
          adminSpaceCommunityInvitation: {
            __typename?: 'UserSettingsNotificationChannels';
            email: boolean;
            inApp: boolean;
            push: boolean;
          };
        };
      };
    };
  };
};

export type UserSettingsFragmentFragment = {
  __typename?: 'UserSettings';
  id: string;
  communication: {
    __typename?: 'UserSettingsCommunication';
    allowOtherUsersToSendMessages: boolean;
    allowOtherUsersToContactViaEmail: boolean;
  };
  privacy: { __typename?: 'UserSettingsPrivacy'; contributionRolesPubliclyVisible: boolean };
  homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
  dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
  notification: {
    __typename?: 'UserSettingsNotification';
    platform: {
      __typename?: 'UserSettingsNotificationPlatform';
      admin: {
        __typename?: 'UserSettingsNotificationPlatformAdmin';
        userProfileRemoved: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        userProfileCreated: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        spaceCreated: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        userGlobalRoleChanged: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        userEmailChanged: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
      };
      forumDiscussionComment: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      forumDiscussionCreated: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
    };
    organization: {
      __typename?: 'UserSettingsNotificationOrganization';
      adminMentioned: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      adminMessageReceived: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      adminSpaceCommunityInvitation: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      adminAssociateInvitationResponse: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      adminAssociateApplicationReceived: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      adminAssociateJoined: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
    };
    space: {
      __typename?: 'UserSettingsNotificationSpace';
      admin: {
        __typename?: 'UserSettingsNotificationSpaceAdmin';
        communityApplicationReceived: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        collaborationCalloutContributionCreated: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        collaborationCalloutFormResponseReceived: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        communityNewMember: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        communityInvitationResponse: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        communicationMessageReceived: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        userEmailChanged: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
      };
      collaborationCalloutContributionCreated: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      communicationUpdates: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationCalloutPublished: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationCalloutReaction: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationCalloutComment: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationCalloutPostContributionComment: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      communityCalendarEvents: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationPollVoteCastOnOwnPoll: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationPollVoteCastOnPollIVotedOn: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationPollModifiedOnPollIVotedOn: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      collaborationPollVoteAffectedByOptionChange: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
    };
    user: {
      __typename?: 'UserSettingsNotificationUser';
      membership: {
        __typename?: 'UserSettingsNotificationUserMembership';
        spaceCommunityInvitationReceived: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        spaceCommunityJoined: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        organizationAssociateInvitationReceived: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
        organizationAssociateApplicationDecided: {
          __typename?: 'UserSettingsNotificationChannels';
          email: boolean;
          inApp: boolean;
          push: boolean;
        };
      };
      mentioned: { __typename?: 'UserSettingsNotificationChannels'; email: boolean; inApp: boolean; push: boolean };
      commentReply: { __typename?: 'UserSettingsNotificationChannels'; email: boolean; inApp: boolean; push: boolean };
      messageReceived: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      conversationMessageDirect: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
      conversationMessageGroup: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
    };
    virtualContributor: {
      __typename?: 'UserSettingsNotificationVirtualContributor';
      adminSpaceCommunityInvitation: {
        __typename?: 'UserSettingsNotificationChannels';
        email: boolean;
        inApp: boolean;
        push: boolean;
      };
    };
    sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
  };
};

export type UserSettingsQueryVariables = Exact<{
  userID: Scalars['UUID']['input'];
}>;

export type UserSettingsQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          settings: {
            __typename?: 'UserSettings';
            id: string;
            communication: {
              __typename?: 'UserSettingsCommunication';
              allowOtherUsersToSendMessages: boolean;
              allowOtherUsersToContactViaEmail: boolean;
            };
            privacy: { __typename?: 'UserSettingsPrivacy'; contributionRolesPubliclyVisible: boolean };
            homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
            dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
            notification: {
              __typename?: 'UserSettingsNotification';
              platform: {
                __typename?: 'UserSettingsNotificationPlatform';
                admin: {
                  __typename?: 'UserSettingsNotificationPlatformAdmin';
                  userProfileRemoved: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  userProfileCreated: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  spaceCreated: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  userGlobalRoleChanged: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  userEmailChanged: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                };
                forumDiscussionComment: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                forumDiscussionCreated: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
              };
              organization: {
                __typename?: 'UserSettingsNotificationOrganization';
                adminMentioned: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                adminMessageReceived: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                adminSpaceCommunityInvitation: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                adminAssociateInvitationResponse: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                adminAssociateApplicationReceived: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                adminAssociateJoined: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
              };
              space: {
                __typename?: 'UserSettingsNotificationSpace';
                admin: {
                  __typename?: 'UserSettingsNotificationSpaceAdmin';
                  communityApplicationReceived: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  collaborationCalloutContributionCreated: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  collaborationCalloutFormResponseReceived: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  communityNewMember: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  communityInvitationResponse: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  communicationMessageReceived: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  userEmailChanged: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                };
                collaborationCalloutContributionCreated: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                communicationUpdates: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationCalloutPublished: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationCalloutReaction: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationCalloutComment: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationCalloutPostContributionComment: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                communityCalendarEvents: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationPollVoteCastOnOwnPoll: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationPollVoteCastOnPollIVotedOn: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationPollModifiedOnPollIVotedOn: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                collaborationPollVoteAffectedByOptionChange: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
              };
              user: {
                __typename?: 'UserSettingsNotificationUser';
                membership: {
                  __typename?: 'UserSettingsNotificationUserMembership';
                  spaceCommunityInvitationReceived: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  spaceCommunityJoined: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  organizationAssociateInvitationReceived: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                  organizationAssociateApplicationDecided: {
                    __typename?: 'UserSettingsNotificationChannels';
                    email: boolean;
                    inApp: boolean;
                    push: boolean;
                  };
                };
                mentioned: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                commentReply: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                messageReceived: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                conversationMessageDirect: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
                conversationMessageGroup: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
              };
              virtualContributor: {
                __typename?: 'UserSettingsNotificationVirtualContributor';
                adminSpaceCommunityInvitation: {
                  __typename?: 'UserSettingsNotificationChannels';
                  email: boolean;
                  inApp: boolean;
                  push: boolean;
                };
              };
              sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
            };
          };
        }
      | undefined;
  };
};

export type InvitationDataFragment = {
  __typename?: 'CommunityInvitationResult';
  id: string;
  spacePendingMembershipInfo: {
    __typename?: 'SpacePendingMembershipInfo';
    id: string;
    level: SpaceLevel;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      profile: { __typename?: 'Profile'; id: string; displayName: string; tagline?: string | undefined; url: string };
    };
  };
  invitation: {
    __typename?: 'Invitation';
    id: string;
    welcomeMessage?: string | undefined;
    suggestedLanguage?: string | undefined;
    extraRoles: Array<RoleName>;
    invitedToParent: boolean;
    nextEvents: Array<string>;
    state: string;
    createdDate: Date;
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
    actor: {
      __typename?: 'Actor';
      id: string;
      type: ActorType;
      profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
    };
    spacesToJoinOnAccept?:
      | Array<{ __typename?: 'SpaceJoinPreview'; id: string; displayName: string; url: string }>
      | undefined;
  };
};

export type CurrentUserLightQueryVariables = Exact<{ [key: string]: never }>;

export type CurrentUserLightQuery = {
  __typename?: 'Query';
  me: {
    __typename?: 'MeQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          firstName: string;
          lastName: string;
          email: string;
          settings: {
            __typename?: 'UserSettings';
            id: string;
            designVersion: number;
            language?: string | undefined;
            languageOfferAnswered: boolean;
            homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined; autoRedirect: boolean };
            dashboard: { __typename?: 'UserSettingsDashboard'; activityView: boolean };
            notification: {
              __typename?: 'UserSettingsNotification';
              sound: { __typename?: 'UserSettingsNotificationSound'; chatMessage: boolean; inAppNotification: boolean };
            };
          };
          account?:
            | {
                __typename?: 'Account';
                id: string;
                authorization?:
                  | {
                      __typename?: 'Authorization';
                      id: string;
                      myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                    }
                  | undefined;
                license: {
                  __typename?: 'License';
                  id: string;
                  availableEntitlements?: Array<LicenseEntitlementType> | undefined;
                };
              }
            | undefined;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                url: string;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type AiPersonaQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type AiPersonaQuery = {
  __typename?: 'Query';
  virtualContributor: {
    __typename?: 'VirtualContributor';
    id: string;
    aiPersona?:
      | {
          __typename?: 'AiPersona';
          id: string;
          prompt: Array<string>;
          engine: AiPersonaEngine;
          externalConfig?:
            | {
                __typename?: 'ExternalConfig';
                apiKey?: string | undefined;
                assistantId?: string | undefined;
                model: OpenAiModel;
              }
            | undefined;
          promptGraph?:
            | {
                __typename?: 'PromptGraph';
                start?: string | undefined;
                end?: string | undefined;
                edges?:
                  | Array<{ __typename?: 'PromptGraphEdge'; from?: string | undefined; to?: string | undefined }>
                  | undefined;
                state?:
                  | {
                      __typename?: 'PromptGraphDataStruct';
                      title?: string | undefined;
                      type?: string | undefined;
                      properties?:
                        | Array<{
                            __typename?: 'PromptGraphDataPoint';
                            description?: string | undefined;
                            name: string;
                            type?: string | undefined;
                            optional?: boolean | undefined;
                            items?:
                              | {
                                  __typename?: 'PromptGraphDataStruct';
                                  title?: string | undefined;
                                  type?: string | undefined;
                                  properties?:
                                    | Array<{
                                        __typename?: 'PromptGraphDataPoint';
                                        name: string;
                                        type?: string | undefined;
                                      }>
                                    | undefined;
                                }
                              | undefined;
                          }>
                        | undefined;
                    }
                  | undefined;
                nodes?:
                  | Array<{
                      __typename?: 'PromptGraphNode';
                      input_variables?: Array<string> | undefined;
                      name: string;
                      prompt?: string | undefined;
                      system: boolean;
                      output?:
                        | {
                            __typename?: 'PromptGraphDataStruct';
                            title?: string | undefined;
                            type?: string | undefined;
                            properties?:
                              | Array<{
                                  __typename?: 'PromptGraphDataPoint';
                                  description?: string | undefined;
                                  name: string;
                                  type?: string | undefined;
                                  optional?: boolean | undefined;
                                }>
                              | undefined;
                          }
                        | undefined;
                    }>
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type VirtualContributorQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type VirtualContributorQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          searchVisibility: SearchVisibility;
          listedInStore: boolean;
          status: VirtualContributorStatus;
          bodyOfKnowledgeID?: string | undefined;
          bodyOfKnowledgeType: VirtualContributorBodyOfKnowledgeType;
          bodyOfKnowledgeDescription?: string | undefined;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
          platformSettings: { __typename?: 'VirtualContributorPlatformSettings'; promptGraphEditingEnabled: boolean };
          settings: {
            __typename?: 'VirtualContributorSettings';
            privacy: { __typename?: 'VirtualContributorSettingsPrivacy'; knowledgeBaseContentVisible: boolean };
          };
          aiPersona?:
            | { __typename?: 'AiPersona'; id: string; engine: AiPersonaEngine; prompt: Array<string> }
            | undefined;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                description?: string | undefined;
                tagline?: string | undefined;
                url: string;
                tagsets?:
                  | Array<{
                      __typename?: 'Tagset';
                      id: string;
                      name: string;
                      tags: Array<string>;
                      allowedValues: Array<string>;
                      type: TagsetType;
                    }>
                  | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      allowedTypes: Array<string>;
                      aspectRatio: number;
                      maxHeight: number;
                      maxWidth: number;
                      minHeight: number;
                      minWidth: number;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                references?:
                  | Array<{
                      __typename?: 'Reference';
                      id: string;
                      name: string;
                      uri: string;
                      description?: string | undefined;
                    }>
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type VirtualContributorProviderQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type VirtualContributorProviderQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          provider: {
            __typename?: 'Actor';
            id: string;
            profile?:
              | {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  url: string;
                  location?:
                    | { __typename?: 'Location'; country?: string | undefined; city?: string | undefined }
                    | undefined;
                  avatar?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                  tagsets?: Array<{ __typename?: 'Tagset'; id: string; tags: Array<string> }> | undefined;
                }
              | undefined;
          };
        }
      | undefined;
  };
};

export type SpaceBodyOfKnowledgeAuthorizationPrivilegesQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceBodyOfKnowledgeAuthorizationPrivilegesQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    myPrivileges?:
      | { __typename?: 'LookupMyPrivilegesQueryResults'; space?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
  };
};

export type SpaceBodyOfKnowledgeAboutQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceBodyOfKnowledgeAboutQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          about: {
            __typename?: 'SpaceAbout';
            id: string;
            isContentPublic: boolean;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              tagline?: string | undefined;
              description?: string | undefined;
              tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              cardBanner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              banner?:
                | {
                    __typename?: 'Visual';
                    aspectRatio: number;
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            };
            membership: {
              __typename?: 'SpaceAboutMembership';
              myMembershipStatus?: CommunityMembershipStatus | undefined;
              myPrivileges?: Array<AuthorizationPrivilege> | undefined;
              communityID: string;
              roleSetID: string;
            };
            guidelines: { __typename?: 'CommunityGuidelines'; id: string };
          };
        }
      | undefined;
  };
};

export type VirtualContributorProfileWithModelCardQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type VirtualContributorProfileWithModelCardQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          searchVisibility: SearchVisibility;
          listedInStore: boolean;
          status: VirtualContributorStatus;
          bodyOfKnowledgeID?: string | undefined;
          bodyOfKnowledgeType: VirtualContributorBodyOfKnowledgeType;
          bodyOfKnowledgeDescription?: string | undefined;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
          settings: {
            __typename?: 'VirtualContributorSettings';
            privacy: { __typename?: 'VirtualContributorSettingsPrivacy'; knowledgeBaseContentVisible: boolean };
          };
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                description?: string | undefined;
                tagline?: string | undefined;
                url: string;
                tagsets?:
                  | Array<{
                      __typename?: 'Tagset';
                      id: string;
                      name: string;
                      tags: Array<string>;
                      allowedValues: Array<string>;
                      type: TagsetType;
                    }>
                  | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                references?:
                  | Array<{
                      __typename?: 'Reference';
                      id: string;
                      name: string;
                      uri: string;
                      description?: string | undefined;
                    }>
                  | undefined;
              }
            | undefined;
          provider: {
            __typename?: 'Actor';
            id: string;
            profile?:
              | {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  description?: string | undefined;
                  tagline?: string | undefined;
                  url: string;
                  avatar?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                }
              | undefined;
          };
          aiPersona?: { __typename?: 'AiPersona'; id: string; engine: AiPersonaEngine } | undefined;
          modelCard: {
            __typename?: 'VirtualContributorModelCard';
            spaceUsage?:
              | Array<{
                  __typename?: 'ModelCardSpaceUsageResult';
                  modelCardEntry: VirtualContributorModelCardEntry;
                  flags: Array<{
                    __typename?: 'VirtualContributorModelCardFlag';
                    name: VirtualContributorModelCardEntryFlagName;
                    enabled: boolean;
                  }>;
                }>
              | undefined;
            aiEngine?:
              | {
                  __typename?: 'ModelCardAiEngineResult';
                  isExternal: boolean;
                  hostingLocation: string;
                  isUsingOpenWeightsModel: boolean;
                  isInteractionDataUsedForTraining?: boolean | undefined;
                  canAccessWebWhenAnswering: boolean;
                  areAnswersRestrictedToBodyOfKnowledge: string;
                  additionalTechnicalDetails: string;
                }
              | undefined;
            monitoring?: { __typename?: 'ModelCardMonitoringResult'; isUsageMonitoredByAlkemio: boolean } | undefined;
          };
        }
      | undefined;
  };
};

export type VirtualContributorWithModelCardFragment = {
  __typename?: 'VirtualContributor';
  bodyOfKnowledgeID?: string | undefined;
  bodyOfKnowledgeType: VirtualContributorBodyOfKnowledgeType;
  bodyOfKnowledgeDescription?: string | undefined;
  aiPersona?: { __typename?: 'AiPersona'; id: string; engine: AiPersonaEngine } | undefined;
  modelCard: {
    __typename?: 'VirtualContributorModelCard';
    spaceUsage?:
      | Array<{
          __typename?: 'ModelCardSpaceUsageResult';
          modelCardEntry: VirtualContributorModelCardEntry;
          flags: Array<{
            __typename?: 'VirtualContributorModelCardFlag';
            name: VirtualContributorModelCardEntryFlagName;
            enabled: boolean;
          }>;
        }>
      | undefined;
    aiEngine?:
      | {
          __typename?: 'ModelCardAiEngineResult';
          isExternal: boolean;
          hostingLocation: string;
          isUsingOpenWeightsModel: boolean;
          isInteractionDataUsedForTraining?: boolean | undefined;
          canAccessWebWhenAnswering: boolean;
          areAnswersRestrictedToBodyOfKnowledge: string;
          additionalTechnicalDetails: string;
        }
      | undefined;
    monitoring?: { __typename?: 'ModelCardMonitoringResult'; isUsageMonitoredByAlkemio: boolean } | undefined;
  };
};

export type UpdateAiPersonaMutationVariables = Exact<{
  aiPersonaData: UpdateAiPersonaInput;
}>;

export type UpdateAiPersonaMutation = {
  __typename?: 'Mutation';
  aiServerUpdateAiPersona: {
    __typename?: 'AiPersona';
    id: string;
    prompt: Array<string>;
    promptGraph?:
      | {
          __typename?: 'PromptGraph';
          start?: string | undefined;
          end?: string | undefined;
          edges?:
            | Array<{ __typename?: 'PromptGraphEdge'; from?: string | undefined; to?: string | undefined }>
            | undefined;
          state?:
            | {
                __typename?: 'PromptGraphDataStruct';
                title?: string | undefined;
                type?: string | undefined;
                properties?:
                  | Array<{
                      __typename?: 'PromptGraphDataPoint';
                      description?: string | undefined;
                      name: string;
                      type?: string | undefined;
                      optional?: boolean | undefined;
                    }>
                  | undefined;
              }
            | undefined;
          nodes?:
            | Array<{
                __typename?: 'PromptGraphNode';
                input_variables?: Array<string> | undefined;
                name: string;
                prompt?: string | undefined;
                system: boolean;
                output?:
                  | {
                      __typename?: 'PromptGraphDataStruct';
                      title?: string | undefined;
                      type?: string | undefined;
                      properties?:
                        | Array<{
                            __typename?: 'PromptGraphDataPoint';
                            description?: string | undefined;
                            name: string;
                            type?: string | undefined;
                            optional?: boolean | undefined;
                          }>
                        | undefined;
                    }
                  | undefined;
              }>
            | undefined;
        }
      | undefined;
    externalConfig?: { __typename?: 'ExternalConfig'; apiKey?: string | undefined } | undefined;
  };
};

export type RefreshBodyOfKnowledgeMutationVariables = Exact<{
  refreshData: RefreshVirtualContributorBodyOfKnowledgeInput;
}>;

export type RefreshBodyOfKnowledgeMutation = {
  __typename?: 'Mutation';
  refreshVirtualContributorBodyOfKnowledge: boolean;
};

export type UpdateVirtualContributorMutationVariables = Exact<{
  virtualContributorData: UpdateVirtualContributorInput;
}>;

export type UpdateVirtualContributorMutation = {
  __typename?: 'Mutation';
  updateVirtualContributor: {
    __typename?: 'VirtualContributor';
    id: string;
    listedInStore: boolean;
    status: VirtualContributorStatus;
    searchVisibility: SearchVisibility;
    settings: {
      __typename?: 'VirtualContributorSettings';
      privacy: { __typename?: 'VirtualContributorSettingsPrivacy'; knowledgeBaseContentVisible: boolean };
    };
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          tagline?: string | undefined;
          displayName: string;
          description?: string | undefined;
          tagsets?:
            | Array<{
                __typename?: 'Tagset';
                id: string;
                name: string;
                tags: Array<string>;
                allowedValues: Array<string>;
                type: TagsetType;
              }>
            | undefined;
          references?:
            | Array<{
                __typename?: 'Reference';
                id: string;
                name: string;
                uri: string;
                description?: string | undefined;
              }>
            | undefined;
        }
      | undefined;
  };
};

export type UpdateVirtualContributorPlatformSettingsMutationVariables = Exact<{
  settingsData: UpdateVirtualContributorPlatformSettingsInput;
}>;

export type UpdateVirtualContributorPlatformSettingsMutation = {
  __typename?: 'Mutation';
  updateVirtualContributorPlatformSettings: {
    __typename?: 'VirtualContributor';
    id: string;
    aiPersona?: { __typename?: 'AiPersona'; id: string } | undefined;
    platformSettings: { __typename?: 'VirtualContributorPlatformSettings'; promptGraphEditingEnabled: boolean };
  };
};

export type UpdateVirtualContributorSettingsMutationVariables = Exact<{
  settingsData: UpdateVirtualContributorSettingsInput;
}>;

export type UpdateVirtualContributorSettingsMutation = {
  __typename?: 'Mutation';
  updateVirtualContributorSettings: {
    __typename?: 'VirtualContributor';
    id: string;
    listedInStore: boolean;
    status: VirtualContributorStatus;
    searchVisibility: SearchVisibility;
    settings: {
      __typename?: 'VirtualContributorSettings';
      privacy: { __typename?: 'VirtualContributorSettingsPrivacy'; knowledgeBaseContentVisible: boolean };
    };
    profile?:
      | {
          __typename?: 'Profile';
          id: string;
          tagline?: string | undefined;
          displayName: string;
          description?: string | undefined;
          tagsets?:
            | Array<{
                __typename?: 'Tagset';
                id: string;
                name: string;
                tags: Array<string>;
                allowedValues: Array<string>;
                type: TagsetType;
              }>
            | undefined;
          references?:
            | Array<{
                __typename?: 'Reference';
                id: string;
                name: string;
                uri: string;
                description?: string | undefined;
              }>
            | undefined;
        }
      | undefined;
  };
};

export type VirtualContributorKnowledgeBaseLastUpdatedQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type VirtualContributorKnowledgeBaseLastUpdatedQuery = {
  __typename?: 'Query';
  virtualContributor: {
    __typename?: 'VirtualContributor';
    id: string;
    aiPersona?: { __typename?: 'AiPersona'; id: string; bodyOfKnowledgeLastUpdated?: Date | undefined } | undefined;
  };
};

export type VirtualContributorKnowledgeBaseQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type VirtualContributorKnowledgeBaseQuery = {
  __typename?: 'Query';
  virtualContributor: {
    __typename?: 'VirtualContributor';
    id: string;
    knowledgeBase: {
      __typename?: 'KnowledgeBase';
      id: string;
      authorization?:
        | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
        | undefined;
      profile: { __typename?: 'Profile'; id: string; displayName: string; description?: string | undefined };
      calloutsSet: { __typename?: 'CalloutsSet'; id: string };
    };
  };
};

export type VirtualContributorKnowledgePrivilegesQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type VirtualContributorKnowledgePrivilegesQuery = {
  __typename?: 'Query';
  virtualContributor: {
    __typename?: 'VirtualContributor';
    id: string;
    knowledgeBase: {
      __typename?: 'KnowledgeBase';
      id: string;
      authorization?:
        | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
        | undefined;
    };
  };
};

export type VcMembershipsQueryVariables = Exact<{
  virtualContributorId: Scalars['UUID']['input'];
}>;

export type VcMembershipsQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        }
      | undefined;
  };
  rolesVirtualContributor: {
    __typename?: 'ActorRoles';
    spaces: Array<{
      __typename?: 'RolesResultSpace';
      id: string;
      subspaces: Array<{ __typename?: 'RolesResultCommunity'; id: string; level: SpaceLevel }>;
    }>;
  };
  me: {
    __typename?: 'MeQueryResults';
    id: string;
    communityInvitations: Array<{
      __typename?: 'CommunityInvitationResult';
      id: string;
      spacePendingMembershipInfo: {
        __typename?: 'SpacePendingMembershipInfo';
        id: string;
        level: SpaceLevel;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            tagline?: string | undefined;
            url: string;
          };
        };
      };
      invitation: {
        __typename?: 'Invitation';
        id: string;
        welcomeMessage?: string | undefined;
        suggestedLanguage?: string | undefined;
        extraRoles: Array<RoleName>;
        invitedToParent: boolean;
        nextEvents: Array<string>;
        state: string;
        createdDate: Date;
        createdBy?:
          | {
              __typename?: 'User';
              id: string;
              profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
            }
          | undefined;
        actor: {
          __typename?: 'Actor';
          id: string;
          type: ActorType;
          profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
        };
        spacesToJoinOnAccept?:
          | Array<{ __typename?: 'SpaceJoinPreview'; id: string; displayName: string; url: string }>
          | undefined;
      };
    }>;
  };
};

export type BannerInnovationHubQueryVariables = Exact<{
  subdomain?: InputMaybe<Scalars['String']['input']>;
}>;

export type BannerInnovationHubQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    id: string;
    innovationHub?:
      | {
          __typename?: 'InnovationHub';
          id: string;
          profile: { __typename?: 'Profile'; id: string; displayName: string };
          spaceListFilter?: Array<{ __typename?: 'Space'; id: string }> | undefined;
        }
      | undefined;
  };
};

export type InnovationHubByIdQueryVariables = Exact<{
  id: Scalars['UUID']['input'];
}>;

export type InnovationHubByIdQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    id: string;
    innovationHub?:
      | {
          __typename?: 'InnovationHub';
          id: string;
          nameID: string;
          subdomain: string;
          type: InnovationHubType;
          spaceVisibilityFilter?: SpaceVisibility | undefined;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            tagline?: string | undefined;
            description?: string | undefined;
            banner?:
              | { __typename?: 'Visual'; id: string; uri: string; alternativeText?: string | undefined }
              | undefined;
          };
          spaceListFilter?: Array<{ __typename?: 'Space'; id: string }> | undefined;
          innovationPackListFilter?:
            | Array<{
                __typename?: 'InnovationPack';
                id: string;
                profile: {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  description?: string | undefined;
                  url: string;
                  tagset?:
                    | {
                        __typename?: 'Tagset';
                        id: string;
                        name: string;
                        tags: Array<string>;
                        allowedValues: Array<string>;
                        type: TagsetType;
                      }
                    | undefined;
                };
                templatesSet?:
                  | {
                      __typename?: 'TemplatesSet';
                      id: string;
                      calloutTemplatesCount: number;
                      spaceTemplatesCount: number;
                      communityGuidelinesTemplatesCount: number;
                      postTemplatesCount: number;
                      whiteboardTemplatesCount: number;
                    }
                  | undefined;
                provider: {
                  __typename?: 'Actor';
                  id: string;
                  profile?:
                    | {
                        __typename?: 'Profile';
                        id: string;
                        displayName: string;
                        url: string;
                        avatar?:
                          | {
                              __typename?: 'Visual';
                              id: string;
                              uri: string;
                              name: VisualType;
                              alternativeText?: string | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                };
              }>
            | undefined;
          virtualContributorListFilter?:
            | Array<{
                __typename?: 'VirtualContributor';
                id: string;
                profile?:
                  | {
                      __typename?: 'Profile';
                      id: string;
                      displayName: string;
                      tagline?: string | undefined;
                      url: string;
                      avatar?:
                        | {
                            __typename?: 'Visual';
                            id: string;
                            uri: string;
                            name: VisualType;
                            alternativeText?: string | undefined;
                          }
                        | undefined;
                    }
                  | undefined;
              }>
            | undefined;
          authorization?:
            | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type DashboardSpacesQueryVariables = Exact<{
  visibilities?: InputMaybe<Array<SpaceVisibility> | SpaceVisibility>;
}>;

export type DashboardSpacesQuery = {
  __typename?: 'Query';
  spaces: Array<{
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      isContentPublic: boolean;
      id: string;
      membership: {
        __typename?: 'SpaceAboutMembership';
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        leadUsers: Array<{
          __typename?: 'User';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                url: string;
                displayName: string;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
              }
            | undefined;
        }>;
        leadOrganizations: Array<{
          __typename?: 'Organization';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                url: string;
                displayName: string;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
              }
            | undefined;
        }>;
      };
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        tagset?:
          | {
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }
          | undefined;
      };
    };
  }>;
};

export type UpdateInnovationHubMutationVariables = Exact<{
  hubData: UpdateInnovationHubInput;
}>;

export type UpdateInnovationHubMutation = {
  __typename?: 'Mutation';
  updateInnovationHub: {
    __typename?: 'InnovationHub';
    id: string;
    nameID: string;
    subdomain: string;
    spaceVisibilityFilter?: SpaceVisibility | undefined;
    account: { __typename?: 'Account'; id: string };
    profile: {
      __typename?: 'Profile';
      id: string;
      displayName: string;
      description?: string | undefined;
      tagline?: string | undefined;
      url: string;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
      visual?:
        | {
            __typename?: 'Visual';
            id: string;
            uri: string;
            name: VisualType;
            allowedTypes: Array<string>;
            aspectRatio: number;
            maxHeight: number;
            maxWidth: number;
            minHeight: number;
            minWidth: number;
            alternativeText?: string | undefined;
          }
        | undefined;
    };
    spaceListFilter?:
      | Array<{
          __typename?: 'Space';
          id: string;
          visibility: SpaceVisibility;
          about: {
            __typename?: 'SpaceAbout';
            id: string;
            provider?:
              | {
                  __typename?: 'Actor';
                  id: string;
                  profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                }
              | undefined;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              tagline?: string | undefined;
              url: string;
            };
          };
        }>
      | undefined;
    innovationPackListFilter?:
      | Array<{
          __typename?: 'InnovationPack';
          id: string;
          profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          templatesSet?:
            | {
                __typename?: 'TemplatesSet';
                id: string;
                calloutTemplatesCount: number;
                spaceTemplatesCount: number;
                communityGuidelinesTemplatesCount: number;
                postTemplatesCount: number;
                whiteboardTemplatesCount: number;
              }
            | undefined;
          provider: {
            __typename?: 'Actor';
            id: string;
            profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
          };
        }>
      | undefined;
    virtualContributorListFilter?:
      | Array<{
          __typename?: 'VirtualContributor';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
          provider: {
            __typename?: 'Actor';
            id: string;
            profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
          };
        }>
      | undefined;
  };
};

export type InnovationHubSpaceFragment = {
  __typename?: 'Space';
  id: string;
  visibility: SpaceVisibility;
  about: {
    __typename?: 'SpaceAbout';
    id: string;
    provider?:
      | {
          __typename?: 'Actor';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
    profile: { __typename?: 'Profile'; id: string; displayName: string; tagline?: string | undefined; url: string };
  };
};

export type InnovationHubProfileFragment = {
  __typename?: 'Profile';
  id: string;
  displayName: string;
  description?: string | undefined;
  tagline?: string | undefined;
  url: string;
  tagset?:
    | {
        __typename?: 'Tagset';
        id: string;
        name: string;
        tags: Array<string>;
        allowedValues: Array<string>;
        type: TagsetType;
      }
    | undefined;
  visual?:
    | {
        __typename?: 'Visual';
        id: string;
        uri: string;
        name: VisualType;
        allowedTypes: Array<string>;
        aspectRatio: number;
        maxHeight: number;
        maxWidth: number;
        minHeight: number;
        minWidth: number;
        alternativeText?: string | undefined;
      }
    | undefined;
};

export type InnovationHubSettingsQueryVariables = Exact<{
  innovationHubId: Scalars['UUID']['input'];
}>;

export type InnovationHubSettingsQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    id: string;
    innovationHub?:
      | {
          __typename?: 'InnovationHub';
          id: string;
          nameID: string;
          subdomain: string;
          spaceVisibilityFilter?: SpaceVisibility | undefined;
          account: { __typename?: 'Account'; id: string };
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            description?: string | undefined;
            tagline?: string | undefined;
            url: string;
            tagset?:
              | {
                  __typename?: 'Tagset';
                  id: string;
                  name: string;
                  tags: Array<string>;
                  allowedValues: Array<string>;
                  type: TagsetType;
                }
              | undefined;
            visual?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  allowedTypes: Array<string>;
                  aspectRatio: number;
                  maxHeight: number;
                  maxWidth: number;
                  minHeight: number;
                  minWidth: number;
                  alternativeText?: string | undefined;
                }
              | undefined;
          };
          spaceListFilter?:
            | Array<{
                __typename?: 'Space';
                id: string;
                visibility: SpaceVisibility;
                about: {
                  __typename?: 'SpaceAbout';
                  id: string;
                  provider?:
                    | {
                        __typename?: 'Actor';
                        id: string;
                        profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                      }
                    | undefined;
                  profile: {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    tagline?: string | undefined;
                    url: string;
                  };
                };
              }>
            | undefined;
          innovationPackListFilter?:
            | Array<{
                __typename?: 'InnovationPack';
                id: string;
                profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
                templatesSet?:
                  | {
                      __typename?: 'TemplatesSet';
                      id: string;
                      calloutTemplatesCount: number;
                      spaceTemplatesCount: number;
                      communityGuidelinesTemplatesCount: number;
                      postTemplatesCount: number;
                      whiteboardTemplatesCount: number;
                    }
                  | undefined;
                provider: {
                  __typename?: 'Actor';
                  id: string;
                  profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                };
              }>
            | undefined;
          virtualContributorListFilter?:
            | Array<{
                __typename?: 'VirtualContributor';
                id: string;
                profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
                provider: {
                  __typename?: 'Actor';
                  id: string;
                  profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                };
              }>
            | undefined;
        }
      | undefined;
  };
};

export type InnovationHubSettingsFragment = {
  __typename?: 'InnovationHub';
  id: string;
  nameID: string;
  subdomain: string;
  spaceVisibilityFilter?: SpaceVisibility | undefined;
  account: { __typename?: 'Account'; id: string };
  profile: {
    __typename?: 'Profile';
    id: string;
    displayName: string;
    description?: string | undefined;
    tagline?: string | undefined;
    url: string;
    tagset?:
      | {
          __typename?: 'Tagset';
          id: string;
          name: string;
          tags: Array<string>;
          allowedValues: Array<string>;
          type: TagsetType;
        }
      | undefined;
    visual?:
      | {
          __typename?: 'Visual';
          id: string;
          uri: string;
          name: VisualType;
          allowedTypes: Array<string>;
          aspectRatio: number;
          maxHeight: number;
          maxWidth: number;
          minHeight: number;
          minWidth: number;
          alternativeText?: string | undefined;
        }
      | undefined;
  };
  spaceListFilter?:
    | Array<{
        __typename?: 'Space';
        id: string;
        visibility: SpaceVisibility;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          provider?:
            | {
                __typename?: 'Actor';
                id: string;
                profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
              }
            | undefined;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            tagline?: string | undefined;
            url: string;
          };
        };
      }>
    | undefined;
  innovationPackListFilter?:
    | Array<{
        __typename?: 'InnovationPack';
        id: string;
        profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
        templatesSet?:
          | {
              __typename?: 'TemplatesSet';
              id: string;
              calloutTemplatesCount: number;
              spaceTemplatesCount: number;
              communityGuidelinesTemplatesCount: number;
              postTemplatesCount: number;
              whiteboardTemplatesCount: number;
            }
          | undefined;
        provider: {
          __typename?: 'Actor';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        };
      }>
    | undefined;
  virtualContributorListFilter?:
    | Array<{
        __typename?: 'VirtualContributor';
        id: string;
        profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
        provider: {
          __typename?: 'Actor';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        };
      }>
    | undefined;
};

export type InnovationHubQueryVariables = Exact<{
  subdomain?: InputMaybe<Scalars['String']['input']>;
}>;

export type InnovationHubQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    id: string;
    innovationHub?:
      | {
          __typename?: 'InnovationHub';
          id: string;
          nameID: string;
          subdomain: string;
          type: InnovationHubType;
          spaceVisibilityFilter?: SpaceVisibility | undefined;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            tagline?: string | undefined;
            description?: string | undefined;
            banner?:
              | { __typename?: 'Visual'; id: string; uri: string; alternativeText?: string | undefined }
              | undefined;
          };
          spaceListFilter?: Array<{ __typename?: 'Space'; id: string }> | undefined;
          innovationPackListFilter?:
            | Array<{
                __typename?: 'InnovationPack';
                id: string;
                profile: {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  description?: string | undefined;
                  url: string;
                  tagset?:
                    | {
                        __typename?: 'Tagset';
                        id: string;
                        name: string;
                        tags: Array<string>;
                        allowedValues: Array<string>;
                        type: TagsetType;
                      }
                    | undefined;
                };
                templatesSet?:
                  | {
                      __typename?: 'TemplatesSet';
                      id: string;
                      calloutTemplatesCount: number;
                      spaceTemplatesCount: number;
                      communityGuidelinesTemplatesCount: number;
                      postTemplatesCount: number;
                      whiteboardTemplatesCount: number;
                    }
                  | undefined;
                provider: {
                  __typename?: 'Actor';
                  id: string;
                  profile?:
                    | {
                        __typename?: 'Profile';
                        id: string;
                        displayName: string;
                        url: string;
                        avatar?:
                          | {
                              __typename?: 'Visual';
                              id: string;
                              uri: string;
                              name: VisualType;
                              alternativeText?: string | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                };
              }>
            | undefined;
          virtualContributorListFilter?:
            | Array<{
                __typename?: 'VirtualContributor';
                id: string;
                profile?:
                  | {
                      __typename?: 'Profile';
                      id: string;
                      displayName: string;
                      tagline?: string | undefined;
                      url: string;
                      avatar?:
                        | {
                            __typename?: 'Visual';
                            id: string;
                            uri: string;
                            name: VisualType;
                            alternativeText?: string | undefined;
                          }
                        | undefined;
                    }
                  | undefined;
              }>
            | undefined;
          authorization?:
            | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type InnovationHubHomeInnovationHubFragment = {
  __typename?: 'InnovationHub';
  id: string;
  nameID: string;
  subdomain: string;
  type: InnovationHubType;
  spaceVisibilityFilter?: SpaceVisibility | undefined;
  profile: {
    __typename?: 'Profile';
    id: string;
    displayName: string;
    tagline?: string | undefined;
    description?: string | undefined;
    banner?: { __typename?: 'Visual'; id: string; uri: string; alternativeText?: string | undefined } | undefined;
  };
  spaceListFilter?: Array<{ __typename?: 'Space'; id: string }> | undefined;
  innovationPackListFilter?:
    | Array<{
        __typename?: 'InnovationPack';
        id: string;
        profile: {
          __typename?: 'Profile';
          id: string;
          displayName: string;
          description?: string | undefined;
          url: string;
          tagset?:
            | {
                __typename?: 'Tagset';
                id: string;
                name: string;
                tags: Array<string>;
                allowedValues: Array<string>;
                type: TagsetType;
              }
            | undefined;
        };
        templatesSet?:
          | {
              __typename?: 'TemplatesSet';
              id: string;
              calloutTemplatesCount: number;
              spaceTemplatesCount: number;
              communityGuidelinesTemplatesCount: number;
              postTemplatesCount: number;
              whiteboardTemplatesCount: number;
            }
          | undefined;
        provider: {
          __typename?: 'Actor';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                url: string;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
              }
            | undefined;
        };
      }>
    | undefined;
  virtualContributorListFilter?:
    | Array<{
        __typename?: 'VirtualContributor';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              tagline?: string | undefined;
              url: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }>
    | undefined;
  authorization?:
    | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
};

export type ConfigurationQueryVariables = Exact<{ [key: string]: never }>;

export type ConfigurationQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    configuration: {
      __typename?: 'Config';
      language: { __typename?: 'LanguageConfig'; eligible: Array<string>; default: string };
      authentication: {
        __typename?: 'AuthenticationConfig';
        providers: Array<{
          __typename?: 'AuthenticationProviderConfig';
          name: string;
          label: string;
          icon: string;
          enabled: boolean;
          config: { __typename: 'OryConfig'; kratosPublicBaseURL: string; issuer: string };
        }>;
      };
      locations: {
        __typename?: 'PlatformLocations';
        environment: string;
        domain: string;
        landing: string;
        about: string;
        blog: string;
        feedback: string;
        forumreleases: string;
        privacy: string;
        security: string;
        support: string;
        terms: string;
        impact: string;
        foundation: string;
        opensource: string;
        inspiration: string;
        innovationLibrary: string;
        releases: string;
        help: string;
        community: string;
        newuser: string;
        tips: string;
        aup: string;
        documentation: string;
      };
      featureFlags: Array<{ __typename?: 'PlatformFeatureFlag'; enabled: boolean; name: PlatformFeatureFlagName }>;
      sentry: { __typename?: 'Sentry'; enabled: boolean; endpoint: string; submitPII: boolean; environment: string };
      apm: { __typename?: 'APM'; rumEnabled: boolean; endpoint: string };
    };
    settings: {
      __typename?: 'PlatformSettings';
      integration: { __typename?: 'PlatformIntegrationSettings'; iframeAllowedUrls: Array<string> };
    };
    metadata: {
      __typename?: 'Metadata';
      services: Array<{ __typename?: 'ServiceMetadata'; name?: string | undefined; version?: string | undefined }>;
    };
  };
};

export type ConfigurationFragment = {
  __typename?: 'Config';
  language: { __typename?: 'LanguageConfig'; eligible: Array<string>; default: string };
  authentication: {
    __typename?: 'AuthenticationConfig';
    providers: Array<{
      __typename?: 'AuthenticationProviderConfig';
      name: string;
      label: string;
      icon: string;
      enabled: boolean;
      config: { __typename: 'OryConfig'; kratosPublicBaseURL: string; issuer: string };
    }>;
  };
  locations: {
    __typename?: 'PlatformLocations';
    environment: string;
    domain: string;
    landing: string;
    about: string;
    blog: string;
    feedback: string;
    forumreleases: string;
    privacy: string;
    security: string;
    support: string;
    terms: string;
    impact: string;
    foundation: string;
    opensource: string;
    inspiration: string;
    innovationLibrary: string;
    releases: string;
    help: string;
    community: string;
    newuser: string;
    tips: string;
    aup: string;
    documentation: string;
  };
  featureFlags: Array<{ __typename?: 'PlatformFeatureFlag'; enabled: boolean; name: PlatformFeatureFlagName }>;
  sentry: { __typename?: 'Sentry'; enabled: boolean; endpoint: string; submitPII: boolean; environment: string };
  apm: { __typename?: 'APM'; rumEnabled: boolean; endpoint: string };
};

export type AccountSearchUsersQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  filter?: InputMaybe<UserFilterInput>;
}>;

export type AccountSearchUsersQuery = {
  __typename?: 'Query';
  platformAdmin: {
    __typename?: 'PlatformAdminQueryResults';
    users: {
      __typename?: 'PaginatedUsers';
      users: Array<{
        __typename?: 'User';
        id: string;
        account?:
          | {
              __typename?: 'Account';
              id: string;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            }
          | undefined;
        profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
      }>;
      pageInfo: { __typename?: 'PageInfo'; hasNextPage: boolean };
    };
  };
};

export type AccountSearchOrganizationsQueryVariables = Exact<{
  first: Scalars['Int']['input'];
  filter?: InputMaybe<OrganizationFilterInput>;
}>;

export type AccountSearchOrganizationsQuery = {
  __typename?: 'Query';
  platformAdmin: {
    __typename?: 'PlatformAdminQueryResults';
    organizations: {
      __typename?: 'PaginatedOrganization';
      organization: Array<{
        __typename?: 'Organization';
        id: string;
        account?:
          | {
              __typename?: 'Account';
              id: string;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            }
          | undefined;
        profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
      }>;
      pageInfo: { __typename?: 'PageInfo'; hasNextPage: boolean };
    };
  };
};

export type SpaceConversionUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type SpaceConversionUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    space?:
      | { __typename?: 'UrlResolverQueryResultSpace'; id: string; level: SpaceLevel; levelZeroSpaceID: string }
      | undefined;
  };
};

export type SpaceConversionLookupQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceConversionLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          about: {
            __typename?: 'SpaceAbout';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          };
          account: {
            __typename?: 'Account';
            id: string;
            host?:
              | {
                  __typename?: 'Actor';
                  id: string;
                  profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                }
              | undefined;
          };
          community: {
            __typename?: 'Community';
            roleSet: {
              __typename?: 'RoleSet';
              memberUsers: Array<{ __typename?: 'User'; id: string }>;
              leadUsers: Array<{ __typename?: 'User'; id: string }>;
              memberOrganizations: Array<{ __typename?: 'Organization'; id: string }>;
              leadOrganizations: Array<{ __typename?: 'Organization'; id: string }>;
              virtualContributorsInRole: Array<{ __typename?: 'VirtualContributor'; id: string }>;
            };
          };
        }
      | undefined;
  };
};

export type SpaceConversionSiblingSubspacesQueryVariables = Exact<{
  levelZeroSpaceId: Scalars['UUID']['input'];
}>;

export type SpaceConversionSiblingSubspacesQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          subspaces: Array<{
            __typename?: 'Space';
            id: string;
            level: SpaceLevel;
            about: {
              __typename?: 'SpaceAbout';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string };
            };
          }>;
        }
      | undefined;
  };
};

export type ConvertSpaceL1ToL0MutationVariables = Exact<{
  spaceL1ID: Scalars['UUID']['input'];
}>;

export type ConvertSpaceL1ToL0Mutation = {
  __typename?: 'Mutation';
  convertSpaceL1ToSpaceL0: { __typename?: 'Space'; id: string };
};

export type ConvertSpaceL1ToL2MutationVariables = Exact<{
  spaceL1ID: Scalars['UUID']['input'];
  parentSpaceL1ID: Scalars['UUID']['input'];
}>;

export type ConvertSpaceL1ToL2Mutation = {
  __typename?: 'Mutation';
  convertSpaceL1ToSpaceL2: { __typename?: 'Space'; id: string };
};

export type ConvertSpaceL2ToL1MutationVariables = Exact<{
  spaceL2ID: Scalars['UUID']['input'];
}>;

export type ConvertSpaceL2ToL1Mutation = {
  __typename?: 'Mutation';
  convertSpaceL2ToSpaceL1: { __typename?: 'Space'; id: string };
};

export type MoveSpaceL1ToL0MutationVariables = Exact<{
  spaceL1ID: Scalars['UUID']['input'];
  targetSpaceL0ID: Scalars['UUID']['input'];
  autoInvite?: InputMaybe<Scalars['Boolean']['input']>;
  invitationMessage?: InputMaybe<Scalars['String']['input']>;
}>;

export type MoveSpaceL1ToL0Mutation = {
  __typename?: 'Mutation';
  moveSpaceL1ToSpaceL0: {
    __typename?: 'Space';
    id: string;
    about: { __typename?: 'SpaceAbout'; id: string; profile: { __typename?: 'Profile'; id: string; url: string } };
  };
};

export type MoveSpaceL1ToL2MutationVariables = Exact<{
  spaceL1ID: Scalars['UUID']['input'];
  targetSpaceL1ID: Scalars['UUID']['input'];
  autoInvite?: InputMaybe<Scalars['Boolean']['input']>;
  invitationMessage?: InputMaybe<Scalars['String']['input']>;
}>;

export type MoveSpaceL1ToL2Mutation = {
  __typename?: 'Mutation';
  moveSpaceL1ToSpaceL2: {
    __typename?: 'Space';
    id: string;
    about: { __typename?: 'SpaceAbout'; id: string; profile: { __typename?: 'Profile'; id: string; url: string } };
  };
};

export type SpaceMoveTargetL0SpacesQueryVariables = Exact<{
  first: Scalars['Int']['input'];
}>;

export type SpaceMoveTargetL0SpacesQuery = {
  __typename?: 'Query';
  spacesPaginated: {
    __typename?: 'PaginatedSpaces';
    spaces: Array<{
      __typename?: 'Space';
      id: string;
      about: {
        __typename?: 'SpaceAbout';
        id: string;
        profile: { __typename?: 'Profile'; id: string; displayName: string };
      };
    }>;
  };
};

export type SpaceMoveTargetL1SubspacesQueryVariables = Exact<{
  targetL0SpaceId: Scalars['UUID']['input'];
}>;

export type SpaceMoveTargetL1SubspacesQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          subspaces: Array<{
            __typename?: 'Space';
            id: string;
            about: {
              __typename?: 'SpaceAbout';
              id: string;
              profile: { __typename?: 'Profile'; id: string; displayName: string };
            };
          }>;
        }
      | undefined;
  };
};

export type MoveSpaceL2ToL1MutationVariables = Exact<{
  spaceL2ID: Scalars['UUID']['input'];
  targetSpaceL1ID: Scalars['UUID']['input'];
  autoInvite?: InputMaybe<Scalars['Boolean']['input']>;
  invitationMessage?: InputMaybe<Scalars['String']['input']>;
}>;

export type MoveSpaceL2ToL1Mutation = {
  __typename?: 'Mutation';
  moveSpaceL2ToSpaceL1: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    about: { __typename?: 'SpaceAbout'; id: string; profile: { __typename?: 'Profile'; id: string; url: string } };
  };
};

export type CalloutUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type CalloutUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    space?:
      | {
          __typename?: 'UrlResolverQueryResultSpace';
          id: string;
          collaboration: {
            __typename?: 'UrlResolverQueryResultCollaboration';
            calloutsSet: {
              __typename?: 'UrlResolverQueryResultCalloutsSet';
              id: string;
              calloutId?: string | undefined;
            };
          };
        }
      | undefined;
  };
};

export type CalloutLookupQueryVariables = Exact<{
  calloutId: Scalars['UUID']['input'];
  sourceCalloutsSetId: Scalars['UUID']['input'];
}>;

export type CalloutLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    callout?:
      | {
          __typename?: 'Callout';
          id: string;
          framing: {
            __typename?: 'CalloutFraming';
            profile: { __typename?: 'Profile'; id: string; displayName: string; description?: string | undefined };
          };
          createdBy?:
            | {
                __typename?: 'User';
                id: string;
                profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
              }
            | undefined;
          contributionsCount: {
            __typename?: 'CalloutContributionsCountOutput';
            post: number;
            whiteboard: number;
            link: number;
            memo: number;
          };
        }
      | undefined;
    calloutsSet?:
      | {
          __typename?: 'CalloutsSet';
          id: string;
          authorization?:
            | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type SpaceUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type SpaceUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    space?:
      | {
          __typename?: 'UrlResolverQueryResultSpace';
          id: string;
          level: SpaceLevel;
          collaboration: {
            __typename?: 'UrlResolverQueryResultCollaboration';
            calloutsSet: { __typename?: 'UrlResolverQueryResultCalloutsSet'; id: string };
          };
        }
      | undefined;
  };
};

export type SpaceCalloutsSetLookupQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceCalloutsSetLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          about: { __typename?: 'SpaceAbout'; profile: { __typename?: 'Profile'; id: string; displayName: string } };
          collaboration: {
            __typename?: 'Collaboration';
            calloutsSet: {
              __typename?: 'CalloutsSet';
              id: string;
              authorization?:
                | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type TransferCalloutMutationVariables = Exact<{
  calloutId: Scalars['UUID']['input'];
  targetCalloutsSetId: Scalars['UUID']['input'];
}>;

export type TransferCalloutMutation = {
  __typename?: 'Mutation';
  transferCallout: { __typename?: 'Callout'; id: string; nameID: string };
};

export type InnovationHubTransferUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type InnovationHubTransferUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    innovationHubId?: string | undefined;
  };
};

export type InnovationHubTransferLookupQueryVariables = Exact<{
  hubId: Scalars['UUID']['input'];
}>;

export type InnovationHubTransferLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    innovationHub?:
      | {
          __typename?: 'InnovationHub';
          id: string;
          profile: { __typename?: 'Profile'; id: string; displayName: string; url: string };
          account: {
            __typename?: 'Account';
            id: string;
            host?:
              | {
                  __typename?: 'Actor';
                  id: string;
                  profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                }
              | undefined;
          };
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type TransferInnovationHubToAccountMutationVariables = Exact<{
  innovationHubID: Scalars['UUID']['input'];
  targetAccountID: Scalars['UUID']['input'];
}>;

export type TransferInnovationHubToAccountMutation = {
  __typename?: 'Mutation';
  transferInnovationHubToAccount: { __typename?: 'InnovationHub'; id: string };
};

export type SpaceTransferUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type SpaceTransferUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    space?: { __typename?: 'UrlResolverQueryResultSpace'; id: string; level: SpaceLevel } | undefined;
  };
};

export type SpaceTransferLookupQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceTransferLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          about: {
            __typename?: 'SpaceAbout';
            profile: { __typename?: 'Profile'; id: string; displayName: string; description?: string | undefined };
          };
          account: {
            __typename?: 'Account';
            id: string;
            authorization?:
              | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
              | undefined;
          };
        }
      | undefined;
  };
};

export type AccountOwnerUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type AccountOwnerUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    userId?: string | undefined;
    organizationId?: string | undefined;
  };
};

export type UserAccountLookupQueryVariables = Exact<{
  userId: Scalars['UUID']['input'];
}>;

export type UserAccountLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
          account?:
            | {
                __typename?: 'Account';
                id: string;
                authorization?:
                  | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type OrganizationAccountLookupQueryVariables = Exact<{
  organizationId: Scalars['UUID']['input'];
}>;

export type OrganizationAccountLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    organization?:
      | {
          __typename?: 'Organization';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
          account?:
            | {
                __typename?: 'Account';
                id: string;
                authorization?:
                  | { __typename?: 'Authorization'; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type TransferSpaceToAccountMutationVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
  targetAccountId: Scalars['UUID']['input'];
}>;

export type TransferSpaceToAccountMutation = {
  __typename?: 'Mutation';
  transferSpaceToAccount: { __typename?: 'Space'; id: string };
};

export type VcTransferUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type VcTransferUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    virtualContributor?: { __typename?: 'UrlResolverQueryResultVirtualContributor'; id: string } | undefined;
  };
};

export type VcTransferLookupQueryVariables = Exact<{
  vcId: Scalars['UUID']['input'];
}>;

export type VcTransferLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
          account?:
            | {
                __typename?: 'Account';
                id: string;
                host?:
                  | {
                      __typename?: 'Actor';
                      id: string;
                      profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                    }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type TransferVirtualContributorToAccountMutationVariables = Exact<{
  virtualContributorID: Scalars['UUID']['input'];
  targetAccountID: Scalars['UUID']['input'];
}>;

export type TransferVirtualContributorToAccountMutation = {
  __typename?: 'Mutation';
  transferVirtualContributorToAccount: { __typename?: 'InnovationPack'; id: string };
};

export type VcConversionUrlResolveQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type VcConversionUrlResolveQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    virtualContributor?: { __typename?: 'UrlResolverQueryResultVirtualContributor'; id: string } | undefined;
  };
};

export type VcConversionLookupQueryVariables = Exact<{
  vcId: Scalars['UUID']['input'];
}>;

export type VcConversionLookupQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          bodyOfKnowledgeType: VirtualContributorBodyOfKnowledgeType;
          bodyOfKnowledgeID?: string | undefined;
          profile?: { __typename?: 'Profile'; id: string; displayName: string; url: string } | undefined;
          account?:
            | {
                __typename?: 'Account';
                id: string;
                host?:
                  | {
                      __typename?: 'Actor';
                      id: string;
                      profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                    }
                  | undefined;
              }
            | undefined;
        }
      | undefined;
  };
};

export type VcConversionSourceSpaceCalloutsQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type VcConversionSourceSpaceCalloutsQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          about: {
            __typename?: 'SpaceAbout';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string };
          };
          collaboration: {
            __typename?: 'Collaboration';
            id: string;
            calloutsSet: {
              __typename?: 'CalloutsSet';
              id: string;
              callouts: Array<{ __typename?: 'Callout'; id: string }>;
            };
          };
        }
      | undefined;
  };
};

export type ConvertVcToKnowledgeBaseMutationVariables = Exact<{
  virtualContributorID: Scalars['UUID']['input'];
}>;

export type ConvertVcToKnowledgeBaseMutation = {
  __typename?: 'Mutation';
  convertVirtualContributorToUseKnowledgeBase: { __typename?: 'VirtualContributor'; id: string };
};

export type PageInfoFragment = {
  __typename?: 'PageInfo';
  startCursor?: string | undefined;
  endCursor?: string | undefined;
  hasNextPage: boolean;
};

export type ClassificationEntryFullFragment = {
  __typename?: 'ClassificationEntry';
  id: string;
  displayLabel: string;
  cardinality: ClassificationCardinality;
  display: boolean;
  sortOrder: number;
  selectedValueIDs: Array<string>;
  values: Array<{ __typename?: 'ClassificationValue'; id: string; label: string }>;
};

export type SpaceAboutCardBannerFragment = {
  __typename?: 'SpaceAbout';
  id: string;
  profile: {
    __typename?: 'Profile';
    id: string;
    displayName: string;
    url: string;
    tagline?: string | undefined;
    avatar?:
      | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
      | undefined;
    cardBanner?:
      | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
      | undefined;
    tagset?:
      | {
          __typename?: 'Tagset';
          id: string;
          name: string;
          tags: Array<string>;
          allowedValues: Array<string>;
          type: TagsetType;
        }
      | undefined;
  };
};

export type SpaceAboutDetailsFragment = {
  __typename?: 'SpaceAbout';
  id: string;
  who?: string | undefined;
  why?: string | undefined;
  isContentPublic: boolean;
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  membership: {
    __typename?: 'SpaceAboutMembership';
    roleSetID: string;
    communityID: string;
    myMembershipStatus?: CommunityMembershipStatus | undefined;
    leadOrganizations: Array<{
      __typename?: 'Organization';
      id: string;
      profile?:
        | {
            __typename?: 'Profile';
            id: string;
            url: string;
            displayName: string;
            tagline?: string | undefined;
            avatar?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            location?:
              | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
              | undefined;
            keywords?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
          }
        | undefined;
    }>;
    leadUsers: Array<{
      __typename?: 'User';
      id: string;
      profile?:
        | {
            __typename?: 'Profile';
            id: string;
            url: string;
            displayName: string;
            tagline?: string | undefined;
            avatar?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            location?:
              | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
              | undefined;
            keywords?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
          }
        | undefined;
    }>;
  };
  provider?:
    | {
        __typename?: 'Actor';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              type?: ProfileType | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              location?:
                | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
                | undefined;
            }
          | undefined;
      }
    | undefined;
  profile: {
    __typename?: 'Profile';
    id: string;
    url: string;
    displayName: string;
    tagline?: string | undefined;
    description?: string | undefined;
    tagset?:
      | {
          __typename?: 'Tagset';
          id: string;
          name: string;
          tags: Array<string>;
          allowedValues: Array<string>;
          type: TagsetType;
        }
      | undefined;
    avatar?:
      | {
          __typename?: 'Visual';
          id: string;
          uri: string;
          name: VisualType;
          allowedTypes: Array<string>;
          aspectRatio: number;
          maxHeight: number;
          maxWidth: number;
          minHeight: number;
          minWidth: number;
          alternativeText?: string | undefined;
        }
      | undefined;
    cardBanner?:
      | {
          __typename?: 'Visual';
          id: string;
          uri: string;
          name: VisualType;
          allowedTypes: Array<string>;
          aspectRatio: number;
          maxHeight: number;
          maxWidth: number;
          minHeight: number;
          minWidth: number;
          alternativeText?: string | undefined;
        }
      | undefined;
    banner?:
      | {
          __typename?: 'Visual';
          id: string;
          uri: string;
          name: VisualType;
          allowedTypes: Array<string>;
          aspectRatio: number;
          maxHeight: number;
          maxWidth: number;
          minHeight: number;
          minWidth: number;
          alternativeText?: string | undefined;
        }
      | undefined;
    references?:
      | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
      | undefined;
    location?:
      | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
      | undefined;
  };
  guidelines: { __typename?: 'CommunityGuidelines'; id: string };
  metrics?: Array<{ __typename?: 'NVP'; id: string; name: string; value: string }> | undefined;
  classifications: Array<{
    __typename?: 'ClassificationEntry';
    id: string;
    displayLabel: string;
    cardinality: ClassificationCardinality;
    display: boolean;
    sortOrder: number;
    selectedValueIDs: Array<string>;
    values: Array<{ __typename?: 'ClassificationValue'; id: string; label: string }>;
  }>;
};

export type SpaceAboutLightFragment = {
  __typename?: 'SpaceAbout';
  id: string;
  isContentPublic: boolean;
  profile: {
    __typename?: 'Profile';
    id: string;
    displayName: string;
    url: string;
    tagline?: string | undefined;
    description?: string | undefined;
    tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
    avatar?:
      | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
      | undefined;
    cardBanner?:
      | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
      | undefined;
    banner?:
      | {
          __typename?: 'Visual';
          aspectRatio: number;
          id: string;
          uri: string;
          name: VisualType;
          alternativeText?: string | undefined;
        }
      | undefined;
  };
  membership: {
    __typename?: 'SpaceAboutMembership';
    myMembershipStatus?: CommunityMembershipStatus | undefined;
    myPrivileges?: Array<AuthorizationPrivilege> | undefined;
    communityID: string;
    roleSetID: string;
  };
  guidelines: { __typename?: 'CommunityGuidelines'; id: string };
};

export type SubspaceVisualsFragment = {
  __typename?: 'Profile';
  avatar?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
  cardBanner?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
  banner?:
    | {
        __typename?: 'Visual';
        aspectRatio: number;
        id: string;
        uri: string;
        name: VisualType;
        alternativeText?: string | undefined;
      }
    | undefined;
};

export type SpaceAboutMinimalFragment = {
  __typename?: 'SpaceAbout';
  id: string;
  profile: { __typename?: 'Profile'; id: string; displayName: string; tagline?: string | undefined };
};

export type SpaceAboutMinimalUrlFragment = {
  __typename?: 'SpaceAbout';
  id: string;
  profile: { __typename?: 'Profile'; id: string; displayName: string; tagline?: string | undefined; url: string };
};

export type CreateSpaceMutationVariables = Exact<{
  spaceData: CreateSpaceOnAccountInput;
  includeVisuals?: InputMaybe<Scalars['Boolean']['input']>;
}>;

export type CreateSpaceMutation = {
  __typename?: 'Mutation';
  createSpace: {
    __typename?: 'Space';
    id: string;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        url: string;
        displayName: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
};

export type ProfileVisualsFragment = {
  __typename?: 'Profile';
  id: string;
  banner?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
  cardBanner?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
  avatar?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
};

export type SpaceCardQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpaceCardQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          about: {
            __typename?: 'SpaceAbout';
            profile: {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              cardBanner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type SpaceCardFragment = {
  __typename?: 'Space';
  id: string;
  level: SpaceLevel;
  visibility: SpaceVisibility;
  about: {
    __typename?: 'SpaceAbout';
    isContentPublic: boolean;
    id: string;
    membership: {
      __typename?: 'SpaceAboutMembership';
      myPrivileges?: Array<AuthorizationPrivilege> | undefined;
      leadUsers: Array<{
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }>;
      leadOrganizations: Array<{
        __typename?: 'Organization';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
            }
          | undefined;
      }>;
    };
    profile: {
      __typename?: 'Profile';
      id: string;
      displayName: string;
      url: string;
      tagline?: string | undefined;
      avatar?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      cardBanner?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
    };
  };
};

export type SpacePageQueryVariables = Exact<{
  spaceId: Scalars['UUID']['input'];
}>;

export type SpacePageQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    space?:
      | {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          nameID: string;
          about: {
            __typename?: 'SpaceAbout';
            id: string;
            who?: string | undefined;
            why?: string | undefined;
            isContentPublic: boolean;
            membership: {
              __typename?: 'SpaceAboutMembership';
              communityID: string;
              roleSetID: string;
              myMembershipStatus?: CommunityMembershipStatus | undefined;
              leadOrganizations: Array<{
                __typename?: 'Organization';
                id: string;
                profile?:
                  | {
                      __typename?: 'Profile';
                      id: string;
                      url: string;
                      displayName: string;
                      tagline?: string | undefined;
                      avatar?:
                        | {
                            __typename?: 'Visual';
                            id: string;
                            uri: string;
                            name: VisualType;
                            alternativeText?: string | undefined;
                          }
                        | undefined;
                      location?:
                        | {
                            __typename?: 'Location';
                            id: string;
                            city?: string | undefined;
                            country?: string | undefined;
                          }
                        | undefined;
                      keywords?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
                    }
                  | undefined;
              }>;
              leadUsers: Array<{
                __typename?: 'User';
                id: string;
                profile?:
                  | {
                      __typename?: 'Profile';
                      id: string;
                      url: string;
                      displayName: string;
                      tagline?: string | undefined;
                      avatar?:
                        | {
                            __typename?: 'Visual';
                            id: string;
                            uri: string;
                            name: VisualType;
                            alternativeText?: string | undefined;
                          }
                        | undefined;
                      location?:
                        | {
                            __typename?: 'Location';
                            id: string;
                            city?: string | undefined;
                            country?: string | undefined;
                          }
                        | undefined;
                      keywords?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
                    }
                  | undefined;
              }>;
            };
            profile: {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              tagline?: string | undefined;
              description?: string | undefined;
              location?:
                | {
                    __typename?: 'Location';
                    id: string;
                    city?: string | undefined;
                    country?: string | undefined;
                    addressLine1?: string | undefined;
                    addressLine2?: string | undefined;
                    stateOrProvince?: string | undefined;
                    postalCode?: string | undefined;
                  }
                | undefined;
              tagset?:
                | {
                    __typename?: 'Tagset';
                    id: string;
                    name: string;
                    tags: Array<string>;
                    allowedValues: Array<string>;
                    type: TagsetType;
                  }
                | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    allowedTypes: Array<string>;
                    aspectRatio: number;
                    maxHeight: number;
                    maxWidth: number;
                    minHeight: number;
                    minWidth: number;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              cardBanner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    allowedTypes: Array<string>;
                    aspectRatio: number;
                    maxHeight: number;
                    maxWidth: number;
                    minHeight: number;
                    minWidth: number;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              banner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    allowedTypes: Array<string>;
                    aspectRatio: number;
                    maxHeight: number;
                    maxWidth: number;
                    minHeight: number;
                    minWidth: number;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              references?:
                | Array<{
                    __typename?: 'Reference';
                    id: string;
                    name: string;
                    uri: string;
                    description?: string | undefined;
                  }>
                | undefined;
            };
            provider?:
              | {
                  __typename?: 'Actor';
                  id: string;
                  type: ActorType;
                  profile?:
                    | {
                        __typename?: 'Profile';
                        id: string;
                        url: string;
                        displayName: string;
                        type?: ProfileType | undefined;
                        tagline?: string | undefined;
                        description?: string | undefined;
                        avatar?:
                          | {
                              __typename?: 'Visual';
                              id: string;
                              uri: string;
                              name: VisualType;
                              alternativeText?: string | undefined;
                            }
                          | undefined;
                        location?:
                          | {
                              __typename?: 'Location';
                              id: string;
                              city?: string | undefined;
                              country?: string | undefined;
                            }
                          | undefined;
                        tagsets?:
                          | Array<{
                              __typename?: 'Tagset';
                              id: string;
                              name: string;
                              tags: Array<string>;
                              allowedValues: Array<string>;
                              type: TagsetType;
                            }>
                          | undefined;
                      }
                    | undefined;
                }
              | undefined;
            metrics?: Array<{ __typename?: 'NVP'; id: string; name: string; value: string }> | undefined;
            authorization?:
              | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
              | undefined;
            guidelines: { __typename?: 'CommunityGuidelines'; id: string };
            classifications: Array<{
              __typename?: 'ClassificationEntry';
              id: string;
              displayLabel: string;
              cardinality: ClassificationCardinality;
              display: boolean;
              sortOrder: number;
              selectedValueIDs: Array<string>;
              values: Array<{ __typename?: 'ClassificationValue'; id: string; label: string }>;
            }>;
          };
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
          collaboration: {
            __typename?: 'Collaboration';
            id: string;
            innovationFlow: {
              __typename?: 'InnovationFlow';
              id: string;
              states: Array<{ __typename?: 'InnovationFlowState'; displayName: string }>;
              currentState?: { __typename?: 'InnovationFlowState'; displayName: string } | undefined;
            };
            calloutsSet: {
              __typename?: 'CalloutsSet';
              id: string;
              callouts: Array<{
                __typename?: 'Callout';
                id: string;
                activity: number;
                framing: {
                  __typename?: 'CalloutFraming';
                  id: string;
                  profile: {
                    __typename?: 'Profile';
                    id: string;
                    url: string;
                    displayName: string;
                    description?: string | undefined;
                  };
                };
                settings: { __typename?: 'CalloutSettings'; visibility: CalloutVisibility };
              }>;
            };
            timeline: {
              __typename?: 'Timeline';
              id: string;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type SpacePageFragment = {
  __typename?: 'Space';
  id: string;
  level: SpaceLevel;
  nameID: string;
  about: {
    __typename?: 'SpaceAbout';
    id: string;
    who?: string | undefined;
    why?: string | undefined;
    isContentPublic: boolean;
    membership: {
      __typename?: 'SpaceAboutMembership';
      communityID: string;
      roleSetID: string;
      myMembershipStatus?: CommunityMembershipStatus | undefined;
      leadOrganizations: Array<{
        __typename?: 'Organization';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              tagline?: string | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              location?:
                | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
                | undefined;
              keywords?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
            }
          | undefined;
      }>;
      leadUsers: Array<{
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              tagline?: string | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              location?:
                | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
                | undefined;
              keywords?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
            }
          | undefined;
      }>;
    };
    profile: {
      __typename?: 'Profile';
      id: string;
      url: string;
      displayName: string;
      tagline?: string | undefined;
      description?: string | undefined;
      location?:
        | {
            __typename?: 'Location';
            id: string;
            city?: string | undefined;
            country?: string | undefined;
            addressLine1?: string | undefined;
            addressLine2?: string | undefined;
            stateOrProvince?: string | undefined;
            postalCode?: string | undefined;
          }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
      avatar?:
        | {
            __typename?: 'Visual';
            id: string;
            uri: string;
            name: VisualType;
            allowedTypes: Array<string>;
            aspectRatio: number;
            maxHeight: number;
            maxWidth: number;
            minHeight: number;
            minWidth: number;
            alternativeText?: string | undefined;
          }
        | undefined;
      cardBanner?:
        | {
            __typename?: 'Visual';
            id: string;
            uri: string;
            name: VisualType;
            allowedTypes: Array<string>;
            aspectRatio: number;
            maxHeight: number;
            maxWidth: number;
            minHeight: number;
            minWidth: number;
            alternativeText?: string | undefined;
          }
        | undefined;
      banner?:
        | {
            __typename?: 'Visual';
            id: string;
            uri: string;
            name: VisualType;
            allowedTypes: Array<string>;
            aspectRatio: number;
            maxHeight: number;
            maxWidth: number;
            minHeight: number;
            minWidth: number;
            alternativeText?: string | undefined;
          }
        | undefined;
      references?:
        | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
        | undefined;
    };
    provider?:
      | {
          __typename?: 'Actor';
          id: string;
          type: ActorType;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                url: string;
                displayName: string;
                type?: ProfileType | undefined;
                tagline?: string | undefined;
                description?: string | undefined;
                avatar?:
                  | {
                      __typename?: 'Visual';
                      id: string;
                      uri: string;
                      name: VisualType;
                      alternativeText?: string | undefined;
                    }
                  | undefined;
                location?:
                  | { __typename?: 'Location'; id: string; city?: string | undefined; country?: string | undefined }
                  | undefined;
                tagsets?:
                  | Array<{
                      __typename?: 'Tagset';
                      id: string;
                      name: string;
                      tags: Array<string>;
                      allowedValues: Array<string>;
                      type: TagsetType;
                    }>
                  | undefined;
              }
            | undefined;
        }
      | undefined;
    metrics?: Array<{ __typename?: 'NVP'; id: string; name: string; value: string }> | undefined;
    authorization?:
      | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
    guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    classifications: Array<{
      __typename?: 'ClassificationEntry';
      id: string;
      displayLabel: string;
      cardinality: ClassificationCardinality;
      display: boolean;
      sortOrder: number;
      selectedValueIDs: Array<string>;
      values: Array<{ __typename?: 'ClassificationValue'; id: string; label: string }>;
    }>;
  };
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  collaboration: {
    __typename?: 'Collaboration';
    id: string;
    innovationFlow: {
      __typename?: 'InnovationFlow';
      id: string;
      states: Array<{ __typename?: 'InnovationFlowState'; displayName: string }>;
      currentState?: { __typename?: 'InnovationFlowState'; displayName: string } | undefined;
    };
    calloutsSet: {
      __typename?: 'CalloutsSet';
      id: string;
      callouts: Array<{
        __typename?: 'Callout';
        id: string;
        activity: number;
        framing: {
          __typename?: 'CalloutFraming';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            url: string;
            displayName: string;
            description?: string | undefined;
          };
        };
        settings: { __typename?: 'CalloutSettings'; visibility: CalloutVisibility };
      }>;
    };
    timeline: {
      __typename?: 'Timeline';
      id: string;
      authorization?:
        | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
        | undefined;
    };
  };
};

export type DeleteDocumentMutationVariables = Exact<{
  documentId: Scalars['UUID']['input'];
}>;

export type DeleteDocumentMutation = {
  __typename?: 'Mutation';
  deleteDocument: { __typename?: 'Document'; id: string };
};

export type CalloutStorageConfigQueryVariables = Exact<{
  calloutId: Scalars['UUID']['input'];
}>;

export type CalloutStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    callout?:
      | {
          __typename?: 'Callout';
          id: string;
          framing: {
            __typename?: 'CalloutFraming';
            id: string;
            profile: {
              __typename?: 'Profile';
              id: string;
              storageBucket: {
                __typename?: 'StorageBucket';
                id: string;
                allowedMimeTypes: Array<string>;
                maxFileSize: number;
                authorization?:
                  | {
                      __typename?: 'Authorization';
                      id: string;
                      myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                    }
                  | undefined;
              };
            };
          };
        }
      | undefined;
  };
};

export type CalloutPostStorageConfigQueryVariables = Exact<{
  postId: Scalars['UUID']['input'];
}>;

export type CalloutPostStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    post?:
      | {
          __typename?: 'Post';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            storageBucket: {
              __typename?: 'StorageBucket';
              id: string;
              allowedMimeTypes: Array<string>;
              maxFileSize: number;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type UserStorageConfigQueryVariables = Exact<{
  userId: Scalars['UUID']['input'];
}>;

export type UserStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                storageBucket: {
                  __typename?: 'StorageBucket';
                  id: string;
                  allowedMimeTypes: Array<string>;
                  maxFileSize: number;
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                };
              }
            | undefined;
        }
      | undefined;
  };
};

export type VirtualContributorStorageConfigQueryVariables = Exact<{
  virtualContributorId: Scalars['UUID']['input'];
}>;

export type VirtualContributorStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    virtualContributor?:
      | {
          __typename?: 'VirtualContributor';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                storageBucket: {
                  __typename?: 'StorageBucket';
                  id: string;
                  allowedMimeTypes: Array<string>;
                  maxFileSize: number;
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                };
              }
            | undefined;
        }
      | undefined;
  };
};

export type OrganizationStorageConfigQueryVariables = Exact<{
  organizationId: Scalars['UUID']['input'];
}>;

export type OrganizationStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    organization?:
      | {
          __typename?: 'Organization';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                storageBucket: {
                  __typename?: 'StorageBucket';
                  id: string;
                  allowedMimeTypes: Array<string>;
                  maxFileSize: number;
                  authorization?:
                    | {
                        __typename?: 'Authorization';
                        id: string;
                        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                      }
                    | undefined;
                };
              }
            | undefined;
        }
      | undefined;
  };
};

export type InnovationPackStorageConfigQueryVariables = Exact<{
  innovationPackId: Scalars['UUID']['input'];
}>;

export type InnovationPackStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    innovationPack?:
      | {
          __typename?: 'InnovationPack';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            storageBucket: {
              __typename?: 'StorageBucket';
              id: string;
              allowedMimeTypes: Array<string>;
              maxFileSize: number;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type InnovationHubStorageConfigQueryVariables = Exact<{
  innovationHubId: Scalars['UUID']['input'];
}>;

export type InnovationHubStorageConfigQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    id: string;
    innovationHub?:
      | {
          __typename?: 'InnovationHub';
          profile: {
            __typename?: 'Profile';
            id: string;
            storageBucket: {
              __typename?: 'StorageBucket';
              id: string;
              allowedMimeTypes: Array<string>;
              maxFileSize: number;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type TemplateStorageConfigQueryVariables = Exact<{
  templateId: Scalars['UUID']['input'];
}>;

export type TemplateStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    template?:
      | {
          __typename?: 'Template';
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            storageBucket: {
              __typename?: 'StorageBucket';
              id: string;
              allowedMimeTypes: Array<string>;
              maxFileSize: number;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type PlatformStorageConfigQueryVariables = Exact<{ [key: string]: never }>;

export type PlatformStorageConfigQuery = {
  __typename?: 'Query';
  platform: {
    __typename?: 'Platform';
    id: string;
    storageAggregator: {
      __typename?: 'StorageAggregator';
      id: string;
      authorization?:
        | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
        | undefined;
      directStorageBucket: {
        __typename?: 'StorageBucket';
        id: string;
        allowedMimeTypes: Array<string>;
        maxFileSize: number;
        authorization?:
          | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
          | undefined;
      };
    };
  };
};

export type AccountStorageConfigQueryVariables = Exact<{
  accountId: Scalars['UUID']['input'];
}>;

export type AccountStorageConfigQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    account?:
      | {
          __typename?: 'Account';
          id: string;
          storageAggregator: {
            __typename?: 'StorageAggregator';
            id: string;
            authorization?:
              | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
              | undefined;
            directStorageBucket: {
              __typename?: 'StorageBucket';
              id: string;
              allowedMimeTypes: Array<string>;
              maxFileSize: number;
              authorization?:
                | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
                | undefined;
            };
          };
        }
      | undefined;
  };
};

export type ProfileStorageConfigFragment = {
  __typename?: 'Profile';
  id: string;
  storageBucket: {
    __typename?: 'StorageBucket';
    id: string;
    allowedMimeTypes: Array<string>;
    maxFileSize: number;
    authorization?:
      | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
  };
};

export type DashboardTimelineAuthorizationFragment = {
  __typename?: 'Collaboration';
  timeline: {
    __typename?: 'Timeline';
    id: string;
    authorization?:
      | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
  };
};

export type CalendarEventInfoFragment = {
  __typename?: 'CalendarEvent';
  id: string;
  type: CalendarEventType;
  startDate?: Date | undefined;
  durationDays?: number | undefined;
  durationMinutes: number;
  wholeDay: boolean;
  multipleDays: boolean;
  visibleOnParentCalendar: boolean;
  profile: {
    __typename?: 'Profile';
    id: string;
    url: string;
    displayName: string;
    description?: string | undefined;
    tagset?:
      | {
          __typename?: 'Tagset';
          id: string;
          name: string;
          tags: Array<string>;
          allowedValues: Array<string>;
          type: TagsetType;
        }
      | undefined;
    references?:
      | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
      | undefined;
    location?: { __typename?: 'Location'; id: string; city?: string | undefined } | undefined;
  };
  subspace?:
    | {
        __typename?: 'Space';
        id: string;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          profile: { __typename?: 'Profile'; id: string; displayName: string; tagline?: string | undefined };
        };
      }
    | undefined;
};

export type CalendarEventDetailsFragment = {
  __typename?: 'CalendarEvent';
  createdDate: Date;
  id: string;
  type: CalendarEventType;
  startDate?: Date | undefined;
  durationDays?: number | undefined;
  durationMinutes: number;
  wholeDay: boolean;
  multipleDays: boolean;
  visibleOnParentCalendar: boolean;
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  createdBy?:
    | {
        __typename?: 'User';
        id: string;
        profile?:
          | {
              __typename?: 'Profile';
              id: string;
              url: string;
              displayName: string;
              visual?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
              tagsets?:
                | Array<{
                    __typename?: 'Tagset';
                    id: string;
                    name: string;
                    tags: Array<string>;
                    allowedValues: Array<string>;
                    type: TagsetType;
                  }>
                | undefined;
            }
          | undefined;
      }
    | undefined;
  comments: {
    __typename?: 'Room';
    id: string;
    attachmentBucketId?: string | undefined;
    messagesCount: number;
    authorization?:
      | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
      | undefined;
    messages: Array<{
      __typename?: 'Message';
      id: string;
      message: string;
      timestamp: number;
      threadID?: string | undefined;
      reactions: Array<{
        __typename?: 'Reaction';
        id: string;
        emoji: string;
        timestamp: number;
        sender?:
          | {
              __typename?: 'User';
              id: string;
              profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
            }
          | undefined;
      }>;
      sender?:
        | {
            __typename?: 'Actor';
            id: string;
            type: ActorType;
            profile?:
              | {
                  __typename?: 'Profile';
                  id: string;
                  displayName: string;
                  url: string;
                  tagline?: string | undefined;
                  description?: string | undefined;
                  avatar?:
                    | {
                        __typename?: 'Visual';
                        id: string;
                        uri: string;
                        name: VisualType;
                        alternativeText?: string | undefined;
                      }
                    | undefined;
                  tagsets?:
                    | Array<{
                        __typename?: 'Tagset';
                        id: string;
                        name: string;
                        tags: Array<string>;
                        allowedValues: Array<string>;
                        type: TagsetType;
                      }>
                    | undefined;
                  location?:
                    | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
                    | undefined;
                }
              | undefined;
          }
        | undefined;
      attachments: Array<{
        __typename?: 'MessageAttachment';
        externalReference?: string | undefined;
        displayName: string;
        mimeType?: string | undefined;
        size?: number | undefined;
        width?: number | undefined;
        height?: number | undefined;
      }>;
    }>;
    vcInteractions: Array<{ __typename?: 'VcInteraction'; threadID: string; virtualContributorID: string }>;
  };
  profile: {
    __typename?: 'Profile';
    id: string;
    url: string;
    displayName: string;
    description?: string | undefined;
    tagset?:
      | {
          __typename?: 'Tagset';
          id: string;
          name: string;
          tags: Array<string>;
          allowedValues: Array<string>;
          type: TagsetType;
        }
      | undefined;
    references?:
      | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
      | undefined;
    location?: { __typename?: 'Location'; id: string; city?: string | undefined } | undefined;
  };
  subspace?:
    | {
        __typename?: 'Space';
        id: string;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          profile: { __typename?: 'Profile'; id: string; displayName: string; tagline?: string | undefined };
        };
      }
    | undefined;
};

export type EventProfileFragment = {
  __typename?: 'Profile';
  id: string;
  url: string;
  displayName: string;
  description?: string | undefined;
  tagset?:
    | {
        __typename?: 'Tagset';
        id: string;
        name: string;
        tags: Array<string>;
        allowedValues: Array<string>;
        type: TagsetType;
      }
    | undefined;
  references?:
    | Array<{ __typename?: 'Reference'; id: string; name: string; uri: string; description?: string | undefined }>
    | undefined;
  location?: { __typename?: 'Location'; id: string; city?: string | undefined } | undefined;
};

export type PlatformAssistantAccessQueryVariables = Exact<{ [key: string]: never }>;

export type PlatformAssistantAccessQuery = {
  __typename?: 'Query';
  platform: { __typename?: 'Platform'; id: string; virtualAssistantAccess: boolean };
};

export type CalloutCommentsRevalidateQueryVariables = Exact<{
  calloutId: Scalars['UUID']['input'];
}>;

export type CalloutCommentsRevalidateQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    callout?:
      | {
          __typename?: 'Callout';
          id: string;
          comments?:
            | {
                __typename?: 'Room';
                id: string;
                attachmentBucketId?: string | undefined;
                messagesCount: number;
                authorization?:
                  | {
                      __typename?: 'Authorization';
                      id: string;
                      myPrivileges?: Array<AuthorizationPrivilege> | undefined;
                    }
                  | undefined;
                messages: Array<{
                  __typename?: 'Message';
                  id: string;
                  message: string;
                  timestamp: number;
                  threadID?: string | undefined;
                  reactions: Array<{
                    __typename?: 'Reaction';
                    id: string;
                    emoji: string;
                    timestamp: number;
                    sender?:
                      | {
                          __typename?: 'User';
                          id: string;
                          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
                        }
                      | undefined;
                  }>;
                  sender?:
                    | {
                        __typename?: 'Actor';
                        id: string;
                        type: ActorType;
                        profile?:
                          | {
                              __typename?: 'Profile';
                              id: string;
                              displayName: string;
                              url: string;
                              tagline?: string | undefined;
                              description?: string | undefined;
                              avatar?:
                                | {
                                    __typename?: 'Visual';
                                    id: string;
                                    uri: string;
                                    name: VisualType;
                                    alternativeText?: string | undefined;
                                  }
                                | undefined;
                              tagsets?:
                                | Array<{
                                    __typename?: 'Tagset';
                                    id: string;
                                    name: string;
                                    tags: Array<string>;
                                    allowedValues: Array<string>;
                                    type: TagsetType;
                                  }>
                                | undefined;
                              location?:
                                | {
                                    __typename?: 'Location';
                                    id: string;
                                    country?: string | undefined;
                                    city?: string | undefined;
                                  }
                                | undefined;
                            }
                          | undefined;
                      }
                    | undefined;
                  attachments: Array<{
                    __typename?: 'MessageAttachment';
                    externalReference?: string | undefined;
                    displayName: string;
                    mimeType?: string | undefined;
                    size?: number | undefined;
                    width?: number | undefined;
                    height?: number | undefined;
                  }>;
                }>;
                vcInteractions: Array<{ __typename?: 'VcInteraction'; threadID: string; virtualContributorID: string }>;
              }
            | undefined;
        }
      | undefined;
  };
};

export type CalloutsIndexListQueryVariables = Exact<{
  calloutsSetId: Scalars['UUID']['input'];
  classificationTagsets?: InputMaybe<Array<TagsetArgs> | TagsetArgs>;
}>;

export type CalloutsIndexListQuery = {
  __typename?: 'Query';
  lookup: {
    __typename?: 'LookupQueryResults';
    calloutsSet?:
      | {
          __typename?: 'CalloutsSet';
          id: string;
          callouts: Array<{
            __typename?: 'Callout';
            id: string;
            sortOrder: number;
            activity: number;
            framing: {
              __typename?: 'CalloutFraming';
              id: string;
              type: CalloutFramingType;
              profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
            };
            settings: {
              __typename?: 'CalloutSettings';
              contribution: {
                __typename?: 'CalloutSettingsContribution';
                allowedTypes: Array<CalloutContributionType>;
              };
            };
          }>;
        }
      | undefined;
  };
};

export type TaskBoardCalloutFragment = {
  __typename?: 'Callout';
  id: string;
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
  settings: {
    __typename?: 'CalloutSettings';
    contribution: { __typename?: 'CalloutSettingsContribution'; allowedTypes: Array<CalloutContributionType> };
  };
  classification?:
    | {
        __typename?: 'Classification';
        id: string;
        tagsets?: Array<{ __typename?: 'Tagset'; id: string; name: string; allowedValues: Array<string> }> | undefined;
      }
    | undefined;
  contributionDefaults: {
    __typename?: 'CalloutContributionDefaults';
    id: string;
    defaultDisplayName?: string | undefined;
    postDescription?: string | undefined;
  };
  taskColumnCounts?: Array<{ __typename?: 'TaskColumnCount'; column: string; count: number }> | undefined;
};

export type TaskBoardContributionFragment = {
  __typename?: 'CalloutContribution';
  id: string;
  sortOrder: number;
  classification?:
    | {
        __typename?: 'Classification';
        id: string;
        tagsets?: Array<{ __typename?: 'Tagset'; id: string; name: string; tags: Array<string> }> | undefined;
      }
    | undefined;
  post?:
    | {
        __typename?: 'Post';
        id: string;
        createdBy?:
          | {
              __typename?: 'User';
              id: string;
              profile?:
                | {
                    __typename?: 'Profile';
                    id: string;
                    displayName: string;
                    avatar?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
                  }
                | undefined;
            }
          | undefined;
        profile: {
          __typename?: 'Profile';
          id: string;
          displayName: string;
          description?: string | undefined;
          tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        };
        comments: { __typename?: 'Room'; id: string; messagesCount: number };
      }
    | undefined;
};

export type UserSecurityAuthenticationMethodsQueryVariables = Exact<{ [key: string]: never }>;

export type UserSecurityAuthenticationMethodsQuery = {
  __typename?: 'Query';
  me: {
    __typename?: 'MeQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          authentication?: { __typename?: 'UserAuthenticationResult'; methods: Array<AuthenticationType> } | undefined;
        }
      | undefined;
  };
};

export type ResetConversationVcMutationVariables = Exact<{
  input: ConversationVcResetInput;
}>;

export type ResetConversationVcMutation = {
  __typename?: 'Mutation';
  resetConversationVc: { __typename?: 'Conversation'; id: string };
};

export type NotificationsUnreadCountSubscriptionVariables = Exact<{ [key: string]: never }>;

export type NotificationsUnreadCountSubscription = { __typename?: 'Subscription'; notificationsUnreadCount: number };

export type MyPushSubscriptionsQueryVariables = Exact<{ [key: string]: never }>;

export type MyPushSubscriptionsQuery = {
  __typename?: 'Query';
  myPushSubscriptions: Array<{
    __typename?: 'PushSubscription';
    id: string;
    createdDate: Date;
    status: PushSubscriptionStatus;
    userAgent?: string | undefined;
    lastActiveDate?: Date | undefined;
  }>;
};

export type SubscribeToPushNotificationsMutationVariables = Exact<{
  subscriptionData: SubscribeToPushNotificationsInput;
}>;

export type SubscribeToPushNotificationsMutation = {
  __typename?: 'Mutation';
  subscribeToPushNotifications: {
    __typename?: 'PushSubscription';
    id: string;
    createdDate: Date;
    status: PushSubscriptionStatus;
    userAgent?: string | undefined;
    lastActiveDate?: Date | undefined;
  };
};

export type VapidPublicKeyQueryVariables = Exact<{ [key: string]: never }>;

export type VapidPublicKeyQuery = { __typename?: 'Query'; vapidPublicKey?: string | undefined };

export type UrlResolverQueryVariables = Exact<{
  url: Scalars['String']['input'];
}>;

export type UrlResolverQuery = {
  __typename?: 'Query';
  urlResolver: {
    __typename?: 'UrlResolverQueryResults';
    state: UrlResolverResultState;
    type: UrlType;
    organizationId?: string | undefined;
    userId?: string | undefined;
    discussionId?: string | undefined;
    innovationHubId?: string | undefined;
    closestAncestor?:
      | {
          __typename?: 'UrlResolverQueryClosestAncestor';
          url: string;
          type: UrlType;
          space?:
            | { __typename?: 'UrlResolverQueryResultSpace'; id: string; level: SpaceLevel; levelZeroSpaceID: string }
            | undefined;
        }
      | undefined;
    space?:
      | {
          __typename?: 'UrlResolverQueryResultSpace';
          id: string;
          level: SpaceLevel;
          levelZeroSpaceID: string;
          parentSpaces: Array<string>;
          collaboration: {
            __typename?: 'UrlResolverQueryResultCollaboration';
            id: string;
            calloutsSet: {
              __typename?: 'UrlResolverQueryResultCalloutsSet';
              id: string;
              calloutId?: string | undefined;
              contributionId?: string | undefined;
              postId?: string | undefined;
              whiteboardId?: string | undefined;
            };
          };
          calendar?:
            | { __typename?: 'UrlResolverQueryResultCalendar'; id: string; calendarEventId?: string | undefined }
            | undefined;
          templatesSet?:
            | { __typename?: 'UrlResolverQueryResultTemplatesSet'; id: string; templateId?: string | undefined }
            | undefined;
        }
      | undefined;
    virtualContributor?:
      | {
          __typename?: 'UrlResolverQueryResultVirtualContributor';
          id: string;
          calloutsSet: {
            __typename?: 'UrlResolverQueryResultCalloutsSet';
            id: string;
            calloutId?: string | undefined;
            contributionId?: string | undefined;
            postId?: string | undefined;
          };
        }
      | undefined;
    innovationPack?:
      | {
          __typename?: 'UrlResolverQueryResultInnovationPack';
          id: string;
          templatesSet: {
            __typename?: 'UrlResolverQueryResultTemplatesSet';
            id: string;
            templateId?: string | undefined;
          };
        }
      | undefined;
  };
};

export type UrlResolverResultFragment = {
  __typename?: 'UrlResolverQueryResults';
  type: UrlType;
  organizationId?: string | undefined;
  userId?: string | undefined;
  discussionId?: string | undefined;
  innovationHubId?: string | undefined;
  space?:
    | {
        __typename?: 'UrlResolverQueryResultSpace';
        id: string;
        level: SpaceLevel;
        levelZeroSpaceID: string;
        parentSpaces: Array<string>;
        collaboration: {
          __typename?: 'UrlResolverQueryResultCollaboration';
          id: string;
          calloutsSet: {
            __typename?: 'UrlResolverQueryResultCalloutsSet';
            id: string;
            calloutId?: string | undefined;
            contributionId?: string | undefined;
            postId?: string | undefined;
            whiteboardId?: string | undefined;
          };
        };
        calendar?:
          | { __typename?: 'UrlResolverQueryResultCalendar'; id: string; calendarEventId?: string | undefined }
          | undefined;
        templatesSet?:
          | { __typename?: 'UrlResolverQueryResultTemplatesSet'; id: string; templateId?: string | undefined }
          | undefined;
      }
    | undefined;
  virtualContributor?:
    | {
        __typename?: 'UrlResolverQueryResultVirtualContributor';
        id: string;
        calloutsSet: {
          __typename?: 'UrlResolverQueryResultCalloutsSet';
          id: string;
          calloutId?: string | undefined;
          contributionId?: string | undefined;
          postId?: string | undefined;
        };
      }
    | undefined;
  innovationPack?:
    | {
        __typename?: 'UrlResolverQueryResultInnovationPack';
        id: string;
        templatesSet: {
          __typename?: 'UrlResolverQueryResultTemplatesSet';
          id: string;
          templateId?: string | undefined;
        };
      }
    | undefined;
};

export type UrlResolverResultClosestAncestorFragment = {
  __typename?: 'UrlResolverQueryClosestAncestor';
  type: UrlType;
  space?:
    | { __typename?: 'UrlResolverQueryResultSpace'; id: string; level: SpaceLevel; levelZeroSpaceID: string }
    | undefined;
};

export type SearchResultPostFragment = {
  __typename?: 'SearchResultPost';
  post: {
    __typename?: 'Post';
    id: string;
    createdDate: Date;
    profile: {
      __typename?: 'Profile';
      id: string;
      url: string;
      displayName: string;
      description?: string | undefined;
      visual?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
    };
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
    comments: { __typename?: 'Room'; id: string; messagesCount: number };
  };
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type PostParentFragment = {
  __typename?: 'SearchResultPost';
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type SearchResultUserFragment = {
  __typename?: 'SearchResultUser';
  user: {
    __typename?: 'User';
    id: string;
    isContactable: boolean;
    profile?:
      | {
          __typename?: 'Profile';
          displayName: string;
          id: string;
          description?: string | undefined;
          url: string;
          location?:
            | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
            | undefined;
          tagsets?:
            | Array<{
                __typename?: 'Tagset';
                id: string;
                name: string;
                tags: Array<string>;
                allowedValues: Array<string>;
                type: TagsetType;
              }>
            | undefined;
          visual?:
            | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type SearchResultCalloutFragment = {
  __typename?: 'SearchResultCallout';
  id: string;
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        description?: string | undefined;
        url: string;
        tagset?:
          | {
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }
          | undefined;
      };
    };
    contributions: Array<{
      __typename?: 'CalloutContribution';
      id: string;
      post?: { __typename?: 'Post'; id: string } | undefined;
      whiteboard?: { __typename?: 'Whiteboard'; id: string } | undefined;
      link?: { __typename?: 'Link'; id: string } | undefined;
    }>;
    comments?: { __typename?: 'Room'; id: string; messagesCount: number } | undefined;
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                avatar?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
              }
            | undefined;
        }
      | undefined;
    publishedBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                avatar?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
              }
            | undefined;
        }
      | undefined;
  };
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
};

export type CalloutParentFragment = {
  __typename?: 'SearchResultCallout';
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
};

export type SearchResultOrganizationFragment = {
  __typename?: 'SearchResultOrganization';
  organization: {
    __typename?: 'Organization';
    id: string;
    profile?:
      | {
          __typename?: 'Profile';
          displayName: string;
          id: string;
          description?: string | undefined;
          url: string;
          location?:
            | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
            | undefined;
          tagsets?:
            | Array<{
                __typename?: 'Tagset';
                id: string;
                name: string;
                tags: Array<string>;
                allowedValues: Array<string>;
                type: TagsetType;
              }>
            | undefined;
          visual?:
            | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
            | undefined;
        }
      | undefined;
  };
};

export type SearchResultProfileFragment = {
  __typename?: 'Profile';
  id: string;
  description?: string | undefined;
  url: string;
  location?:
    | { __typename?: 'Location'; id: string; country?: string | undefined; city?: string | undefined }
    | undefined;
  tagsets?:
    | Array<{
        __typename?: 'Tagset';
        id: string;
        name: string;
        tags: Array<string>;
        allowedValues: Array<string>;
        type: TagsetType;
      }>
    | undefined;
  visual?:
    | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
    | undefined;
};

export type SearchResultPostProfileFragment = {
  __typename?: 'Profile';
  id: string;
  description?: string | undefined;
  tagset?:
    | {
        __typename?: 'Tagset';
        id: string;
        name: string;
        tags: Array<string>;
        allowedValues: Array<string>;
        type: TagsetType;
      }
    | undefined;
};

export type SearchResultSpaceFragment = {
  __typename?: 'SearchResultSpace';
  parentSpace?:
    | {
        __typename?: 'Space';
        id: string;
        level: SpaceLevel;
        about: {
          __typename?: 'SpaceAbout';
          id: string;
          isContentPublic: boolean;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            url: string;
            tagline?: string | undefined;
            description?: string | undefined;
            tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
            avatar?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            cardBanner?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            banner?:
              | {
                  __typename?: 'Visual';
                  aspectRatio: number;
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
          };
          membership: {
            __typename?: 'SpaceAboutMembership';
            myMembershipStatus?: CommunityMembershipStatus | undefined;
            myPrivileges?: Array<AuthorizationPrivilege> | undefined;
            communityID: string;
            roleSetID: string;
          };
          guidelines: { __typename?: 'CommunityGuidelines'; id: string };
        };
      }
    | undefined;
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        url: string;
        displayName: string;
        tagline?: string | undefined;
        tagset?:
          | {
              __typename?: 'Tagset';
              id: string;
              name: string;
              tags: Array<string>;
              allowedValues: Array<string>;
              type: TagsetType;
            }
          | undefined;
        visuals: Array<{
          __typename?: 'Visual';
          id: string;
          uri: string;
          name: VisualType;
          alternativeText?: string | undefined;
        }>;
      };
    };
  };
};

export type SearchResultMemoFragment = {
  __typename?: 'SearchResultMemo';
  memo: {
    __typename?: 'Memo';
    id: string;
    createdDate: Date;
    markdown?: string | undefined;
    profile: {
      __typename?: 'Profile';
      id: string;
      url: string;
      displayName: string;
      description?: string | undefined;
      visual?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
    };
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
  };
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type MemoParentFragment = {
  __typename?: 'SearchResultMemo';
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type SearchResultWhiteboardFragment = {
  __typename?: 'SearchResultWhiteboard';
  whiteboard: {
    __typename?: 'Whiteboard';
    id: string;
    createdDate: Date;
    profile: {
      __typename?: 'Profile';
      id: string;
      url: string;
      displayName: string;
      description?: string | undefined;
      preview?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
    };
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
  };
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type WhiteboardParentFragment = {
  __typename?: 'SearchResultWhiteboard';
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type SearchResultCollaboraDocumentFragment = {
  __typename?: 'SearchResultCollaboraDocument';
  isContribution: boolean;
  collaboraDocument: {
    __typename?: 'CollaboraDocument';
    id: string;
    createdDate: Date;
    profile: {
      __typename?: 'Profile';
      id: string;
      url: string;
      displayName: string;
      description?: string | undefined;
      visual?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
    };
    createdBy?:
      | {
          __typename?: 'User';
          id: string;
          profile?: { __typename?: 'Profile'; id: string; displayName: string } | undefined;
        }
      | undefined;
  };
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type CollaboraDocumentParentFragment = {
  __typename?: 'SearchResultCollaboraDocument';
  space: {
    __typename?: 'Space';
    id: string;
    level: SpaceLevel;
    visibility: SpaceVisibility;
    about: {
      __typename?: 'SpaceAbout';
      id: string;
      isContentPublic: boolean;
      profile: {
        __typename?: 'Profile';
        id: string;
        displayName: string;
        url: string;
        tagline?: string | undefined;
        description?: string | undefined;
        tagset?: { __typename?: 'Tagset'; id: string; tags: Array<string> } | undefined;
        avatar?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        cardBanner?:
          | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
          | undefined;
        banner?:
          | {
              __typename?: 'Visual';
              aspectRatio: number;
              id: string;
              uri: string;
              name: VisualType;
              alternativeText?: string | undefined;
            }
          | undefined;
      };
      membership: {
        __typename?: 'SpaceAboutMembership';
        myMembershipStatus?: CommunityMembershipStatus | undefined;
        myPrivileges?: Array<AuthorizationPrivilege> | undefined;
        communityID: string;
        roleSetID: string;
      };
      guidelines: { __typename?: 'CommunityGuidelines'; id: string };
    };
  };
  callout: {
    __typename?: 'Callout';
    id: string;
    framing: {
      __typename?: 'CalloutFraming';
      id: string;
      profile: { __typename?: 'Profile'; id: string; url: string; displayName: string };
    };
  };
};

export type DashboardWithMembershipsQueryVariables = Exact<{
  limit?: Scalars['Float']['input'];
}>;

export type DashboardWithMembershipsQuery = {
  __typename?: 'Query';
  me: {
    __typename?: 'MeQueryResults';
    user?:
      | {
          __typename?: 'User';
          id: string;
          settings: {
            __typename?: 'UserSettings';
            homeSpace: { __typename?: 'UserSettingsHomeSpace'; spaceID?: string | undefined };
          };
          profile?: { __typename?: 'Profile'; url: string } | undefined;
        }
      | undefined;
    spaceMembershipsHierarchical: Array<{
      __typename?: 'CommunityMembershipResult';
      id: string;
      space: {
        __typename?: 'Space';
        id: string;
        level: SpaceLevel;
        about: {
          __typename?: 'SpaceAbout';
          isContentPublic: boolean;
          id: string;
          profile: {
            __typename?: 'Profile';
            id: string;
            displayName: string;
            url: string;
            tagline?: string | undefined;
            spaceBanner?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            avatar?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            cardBanner?:
              | {
                  __typename?: 'Visual';
                  id: string;
                  uri: string;
                  name: VisualType;
                  alternativeText?: string | undefined;
                }
              | undefined;
            tagset?:
              | {
                  __typename?: 'Tagset';
                  id: string;
                  name: string;
                  tags: Array<string>;
                  allowedValues: Array<string>;
                  type: TagsetType;
                }
              | undefined;
          };
          membership: {
            __typename?: 'SpaceAboutMembership';
            myMembershipStatus?: CommunityMembershipStatus | undefined;
          };
        };
        authorization?:
          | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
          | undefined;
      };
      childMemberships: Array<{
        __typename?: 'CommunityMembershipResult';
        id: string;
        space: {
          __typename?: 'Space';
          id: string;
          level: SpaceLevel;
          about: {
            __typename?: 'SpaceAbout';
            isContentPublic: boolean;
            id: string;
            profile: {
              __typename?: 'Profile';
              id: string;
              displayName: string;
              url: string;
              tagline?: string | undefined;
              spaceBanner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              avatar?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              cardBanner?:
                | {
                    __typename?: 'Visual';
                    id: string;
                    uri: string;
                    name: VisualType;
                    alternativeText?: string | undefined;
                  }
                | undefined;
              tagset?:
                | {
                    __typename?: 'Tagset';
                    id: string;
                    name: string;
                    tags: Array<string>;
                    allowedValues: Array<string>;
                    type: TagsetType;
                  }
                | undefined;
            };
            membership: {
              __typename?: 'SpaceAboutMembership';
              myMembershipStatus?: CommunityMembershipStatus | undefined;
            };
          };
          authorization?:
            | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
            | undefined;
        };
      }>;
    }>;
  };
};

export type DashboardSpaceMembershipFragment = {
  __typename?: 'Space';
  id: string;
  level: SpaceLevel;
  about: {
    __typename?: 'SpaceAbout';
    isContentPublic: boolean;
    id: string;
    profile: {
      __typename?: 'Profile';
      id: string;
      displayName: string;
      url: string;
      tagline?: string | undefined;
      spaceBanner?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      avatar?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      cardBanner?:
        | { __typename?: 'Visual'; id: string; uri: string; name: VisualType; alternativeText?: string | undefined }
        | undefined;
      tagset?:
        | {
            __typename?: 'Tagset';
            id: string;
            name: string;
            tags: Array<string>;
            allowedValues: Array<string>;
            type: TagsetType;
          }
        | undefined;
    };
    membership: { __typename?: 'SpaceAboutMembership'; myMembershipStatus?: CommunityMembershipStatus | undefined };
  };
  authorization?:
    | { __typename?: 'Authorization'; id: string; myPrivileges?: Array<AuthorizationPrivilege> | undefined }
    | undefined;
};

export type CreateVirtualContributorOnAccountMutationVariables = Exact<{
  virtualContributorData: CreateVirtualContributorOnAccountInput;
}>;

export type CreateVirtualContributorOnAccountMutation = {
  __typename?: 'Mutation';
  createVirtualContributor: {
    __typename?: 'VirtualContributor';
    id: string;
    profile?:
      | { __typename?: 'Profile'; id: string; url: string; avatar?: { __typename?: 'Visual'; id: string } | undefined }
      | undefined;
    knowledgeBase: {
      __typename?: 'KnowledgeBase';
      id: string;
      calloutsSet: {
        __typename?: 'CalloutsSet';
        id: string;
        callouts: Array<{
          __typename?: 'Callout';
          id: string;
          framing: {
            __typename?: 'CalloutFraming';
            id: string;
            profile: { __typename?: 'Profile'; id: string; displayName: string; description?: string | undefined };
          };
        }>;
      };
    };
  };
};

export type DeleteVirtualContributorOnAccountMutationVariables = Exact<{
  virtualContributorData: DeleteVirtualContributorInput;
}>;

export type DeleteVirtualContributorOnAccountMutation = {
  __typename?: 'Mutation';
  deleteVirtualContributor: { __typename?: 'VirtualContributor'; id: string };
};

export type AssignConversationMemberMutationVariables = Exact<{
  memberData: AssignConversationMemberInput;
}>;

export type AssignConversationMemberMutation = { __typename?: 'Mutation'; assignConversationMember: boolean };

export type LeaveConversationMutationVariables = Exact<{
  leaveData: LeaveConversationInput;
}>;

export type LeaveConversationMutation = { __typename?: 'Mutation'; leaveConversation: boolean };

export type RemoveConversationMemberMutationVariables = Exact<{
  memberData: RemoveConversationMemberInput;
}>;

export type RemoveConversationMemberMutation = { __typename?: 'Mutation'; removeConversationMember: boolean };

export type UpdateConversationMutationVariables = Exact<{
  updateData: UpdateConversationInput;
}>;

export type UpdateConversationMutation = { __typename?: 'Mutation'; updateConversation: boolean };

export type UserConversationsQueryVariables = Exact<{ [key: string]: never }>;

export type UserConversationsQuery = {
  __typename?: 'Query';
  me: {
    __typename?: 'MeQueryResults';
    conversations: {
      __typename?: 'MeConversationsResult';
      conversations: Array<{
        __typename?: 'Conversation';
        id: string;
        room: {
          __typename?: 'Room';
          id: string;
          attachmentBucketId?: string | undefined;
          type: RoomType;
          displayName: string;
          avatarUrl?: string | undefined;
          createdDate: Date;
        };
        members: Array<{
          __typename?: 'Actor';
          id: string;
          type: ActorType;
          profile?:
            | {
                __typename?: 'Profile';
                id: string;
                displayName: string;
                url: string;
                avatar?: { __typename?: 'Visual'; id: string; uri: string } | undefined;
              }
            | undefined;
        }>;
      }>;
    };
  };
};

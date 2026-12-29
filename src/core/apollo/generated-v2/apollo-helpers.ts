import type { FieldPolicy, FieldReadFunction, TypePolicies, TypePolicy } from '@apollo/client/cache';
export type AboutKeySpecifier = (
  | 'description'
  | 'displayName'
  | 'facets'
  | 'location'
  | 'tagline'
  | AboutKeySpecifier
)[];
export type AboutFieldPolicy = {
  description?: FieldPolicy<any> | FieldReadFunction<any>;
  displayName?: FieldPolicy<any> | FieldReadFunction<any>;
  facets?: FieldPolicy<any> | FieldReadFunction<any>;
  location?: FieldPolicy<any> | FieldReadFunction<any>;
  tagline?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AboutFacetKeySpecifier = ('name' | 'namespace' | 'value' | AboutFacetKeySpecifier)[];
export type AboutFacetFieldPolicy = {
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  namespace?: FieldPolicy<any> | FieldReadFunction<any>;
  value?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AccessInspectionKeySpecifier = (
  | 'actor'
  | 'privileges'
  | 'proofs'
  | 'subjectReason'
  | 'target'
  | AccessInspectionKeySpecifier
)[];
export type AccessInspectionFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
  proofs?: FieldPolicy<any> | FieldReadFunction<any>;
  subjectReason?: FieldPolicy<any> | FieldReadFunction<any>;
  target?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AccountSummaryKeySpecifier = (
  | 'canAcceptTransfer'
  | 'canCreate'
  | 'entitlements'
  | 'externalSubscriptionLinked'
  | 'host'
  | 'hosted'
  | 'id'
  | 'planAssignments'
  | AccountSummaryKeySpecifier
)[];
export type AccountSummaryFieldPolicy = {
  canAcceptTransfer?: FieldPolicy<any> | FieldReadFunction<any>;
  canCreate?: FieldPolicy<any> | FieldReadFunction<any>;
  entitlements?: FieldPolicy<any> | FieldReadFunction<any>;
  externalSubscriptionLinked?: FieldPolicy<any> | FieldReadFunction<any>;
  host?: FieldPolicy<any> | FieldReadFunction<any>;
  hosted?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  planAssignments?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActivityKeySpecifier = (
  | 'actor'
  | 'createdAt'
  | 'id'
  | 'messageText'
  | 'parentPost'
  | 'payload'
  | 'space'
  | 'subject'
  | 'type'
  | ActivityKeySpecifier
)[];
export type ActivityFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  messageText?: FieldPolicy<any> | FieldReadFunction<any>;
  parentPost?: FieldPolicy<any> | FieldReadFunction<any>;
  payload?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
  subject?: FieldPolicy<any> | FieldReadFunction<any>;
  type?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActivityConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | ActivityConnectionKeySpecifier)[];
export type ActivityConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActivityEdgeKeySpecifier = ('cursor' | 'node' | ActivityEdgeKeySpecifier)[];
export type ActivityEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActivityKindInfoKeySpecifier = ('payloadSchema' | 'type' | ActivityKindInfoKeySpecifier)[];
export type ActivityKindInfoFieldPolicy = {
  payloadSchema?: FieldPolicy<any> | FieldReadFunction<any>;
  type?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActorKeySpecifier = (
  | 'about'
  | 'account'
  | 'actorType'
  | 'can'
  | 'id'
  | 'notificationPrefs'
  | 'settings'
  | 'url'
  | ActorKeySpecifier
)[];
export type ActorFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  account?: FieldPolicy<any> | FieldReadFunction<any>;
  actorType?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationPrefs?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActorCanKeySpecifier = (
  | 'apply'
  | 'delete'
  | 'invite'
  | 'join'
  | 'message'
  | 'privileges'
  | 'read'
  | 'update'
  | ActorCanKeySpecifier
)[];
export type ActorCanFieldPolicy = {
  apply?: FieldPolicy<any> | FieldReadFunction<any>;
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
  invite?: FieldPolicy<any> | FieldReadFunction<any>;
  join?: FieldPolicy<any> | FieldReadFunction<any>;
  message?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
  read?: FieldPolicy<any> | FieldReadFunction<any>;
  update?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActorConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | ActorConnectionKeySpecifier)[];
export type ActorConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ActorEdgeKeySpecifier = ('cursor' | 'node' | ActorEdgeKeySpecifier)[];
export type ActorEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AdminEmailChangeResultKeySpecifier = ('status' | 'user' | AdminEmailChangeResultKeySpecifier)[];
export type AdminEmailChangeResultFieldPolicy = {
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  user?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AdminResetUserSecondFactorResultKeySpecifier = (
  | 'passwordInvalidated'
  | 'removedCredentialTypes'
  | 'sessionsRevoked'
  | AdminResetUserSecondFactorResultKeySpecifier
)[];
export type AdminResetUserSecondFactorResultFieldPolicy = {
  passwordInvalidated?: FieldPolicy<any> | FieldReadFunction<any>;
  removedCredentialTypes?: FieldPolicy<any> | FieldReadFunction<any>;
  sessionsRevoked?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AgentKeySpecifier = (
  | 'about'
  | 'account'
  | 'actorType'
  | 'can'
  | 'config'
  | 'engine'
  | 'entityType'
  | 'handle'
  | 'id'
  | 'keywords'
  | 'kind'
  | 'knowledge'
  | 'knowledgeContentsVisible'
  | 'knowledgeDescription'
  | 'knowledgeKind'
  | 'links'
  | 'listed'
  | 'memberships'
  | 'modelCard'
  | 'notificationPrefs'
  | 'promote'
  | 'searchVisibility'
  | 'settings'
  | 'url'
  | AgentKeySpecifier
)[];
export type AgentFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  account?: FieldPolicy<any> | FieldReadFunction<any>;
  actorType?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  config?: FieldPolicy<any> | FieldReadFunction<any>;
  engine?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  keywords?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  knowledge?: FieldPolicy<any> | FieldReadFunction<any>;
  knowledgeContentsVisible?: FieldPolicy<any> | FieldReadFunction<any>;
  knowledgeDescription?: FieldPolicy<any> | FieldReadFunction<any>;
  knowledgeKind?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  listed?: FieldPolicy<any> | FieldReadFunction<any>;
  memberships?: FieldPolicy<any> | FieldReadFunction<any>;
  modelCard?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationPrefs?: FieldPolicy<any> | FieldReadFunction<any>;
  promote?: FieldPolicy<any> | FieldReadFunction<any>;
  searchVisibility?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AgentModelCardKeySpecifier = (
  | 'aiEngine'
  | 'attestation'
  | 'monitoring'
  | 'spaceUsage'
  | AgentModelCardKeySpecifier
)[];
export type AgentModelCardFieldPolicy = {
  aiEngine?: FieldPolicy<any> | FieldReadFunction<any>;
  attestation?: FieldPolicy<any> | FieldReadFunction<any>;
  monitoring?: FieldPolicy<any> | FieldReadFunction<any>;
  spaceUsage?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AgentModelCardFlagKeySpecifier = ('enabled' | 'name' | AgentModelCardFlagKeySpecifier)[];
export type AgentModelCardFlagFieldPolicy = {
  enabled?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AgentModelCardMonitoringKeySpecifier = (
  | 'isUsageMonitoredByAlkemio'
  | AgentModelCardMonitoringKeySpecifier
)[];
export type AgentModelCardMonitoringFieldPolicy = {
  isUsageMonitoredByAlkemio?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AgentModelCardSpaceUsageKeySpecifier = (
  | 'flags'
  | 'modelCardEntry'
  | AgentModelCardSpaceUsageKeySpecifier
)[];
export type AgentModelCardSpaceUsageFieldPolicy = {
  flags?: FieldPolicy<any> | FieldReadFunction<any>;
  modelCardEntry?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AiEngineKeySpecifier = (
  | 'additionalTechnicalDetails'
  | 'areAnswersRestrictedToBodyOfKnowledge'
  | 'canAccessWebWhenAnswering'
  | 'capabilities'
  | 'displayName'
  | 'enabled'
  | 'hostingLocation'
  | 'isExternal'
  | 'isInteractionDataUsedForTraining'
  | 'isUsingOpenWeightsModel'
  | 'name'
  | AiEngineKeySpecifier
)[];
export type AiEngineFieldPolicy = {
  additionalTechnicalDetails?: FieldPolicy<any> | FieldReadFunction<any>;
  areAnswersRestrictedToBodyOfKnowledge?: FieldPolicy<any> | FieldReadFunction<any>;
  canAccessWebWhenAnswering?: FieldPolicy<any> | FieldReadFunction<any>;
  capabilities?: FieldPolicy<any> | FieldReadFunction<any>;
  displayName?: FieldPolicy<any> | FieldReadFunction<any>;
  enabled?: FieldPolicy<any> | FieldReadFunction<any>;
  hostingLocation?: FieldPolicy<any> | FieldReadFunction<any>;
  isExternal?: FieldPolicy<any> | FieldReadFunction<any>;
  isInteractionDataUsedForTraining?: FieldPolicy<any> | FieldReadFunction<any>;
  isUsingOpenWeightsModel?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ApiKeyKeySpecifier = (
  | 'createdAt'
  | 'description'
  | 'expiresAt'
  | 'id'
  | 'lastUsedAt'
  | 'lastUsedFromIp'
  | 'name'
  | 'revokedAt'
  | 'scopes'
  | 'status'
  | ApiKeyKeySpecifier
)[];
export type ApiKeyFieldPolicy = {
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  description?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  lastUsedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  lastUsedFromIp?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  revokedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  scopes?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ApmConfigKeySpecifier = ('endpoint' | 'rumEnabled' | ApmConfigKeySpecifier)[];
export type ApmConfigFieldPolicy = {
  endpoint?: FieldPolicy<any> | FieldReadFunction<any>;
  rumEnabled?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AttestationKeySpecifier = (
  | 'claims'
  | 'expiresAt'
  | 'format'
  | 'id'
  | 'issuedAt'
  | 'issuer'
  | 'issuerExternal'
  | 'kind'
  | 'parent'
  | 'payloadFile'
  | 'status'
  | 'subject'
  | 'subjectHash'
  | 'verification'
  | 'verifiedAt'
  | AttestationKeySpecifier
)[];
export type AttestationFieldPolicy = {
  claims?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  format?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  issuedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  issuer?: FieldPolicy<any> | FieldReadFunction<any>;
  issuerExternal?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  parent?: FieldPolicy<any> | FieldReadFunction<any>;
  payloadFile?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  subject?: FieldPolicy<any> | FieldReadFunction<any>;
  subjectHash?: FieldPolicy<any> | FieldReadFunction<any>;
  verification?: FieldPolicy<any> | FieldReadFunction<any>;
  verifiedAt?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AuditEntryKeySpecifier = (
  | 'action'
  | 'category'
  | 'correlationId'
  | 'createdAt'
  | 'effectiveActor'
  | 'id'
  | 'initiator'
  | 'initiatorRole'
  | 'outcome'
  | 'payload'
  | 'subject'
  | 'subjectId'
  | AuditEntryKeySpecifier
)[];
export type AuditEntryFieldPolicy = {
  action?: FieldPolicy<any> | FieldReadFunction<any>;
  category?: FieldPolicy<any> | FieldReadFunction<any>;
  correlationId?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  effectiveActor?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  initiator?: FieldPolicy<any> | FieldReadFunction<any>;
  initiatorRole?: FieldPolicy<any> | FieldReadFunction<any>;
  outcome?: FieldPolicy<any> | FieldReadFunction<any>;
  payload?: FieldPolicy<any> | FieldReadFunction<any>;
  subject?: FieldPolicy<any> | FieldReadFunction<any>;
  subjectId?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AuditEntryConnectionKeySpecifier = (
  | 'edges'
  | 'pageInfo'
  | 'totalCount'
  | AuditEntryConnectionKeySpecifier
)[];
export type AuditEntryConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AuditEntryEdgeKeySpecifier = ('cursor' | 'node' | AuditEntryEdgeKeySpecifier)[];
export type AuditEntryEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type AuthorizationProofKeySpecifier = (
  | 'basePrivilege'
  | 'criterion'
  | 'grantId'
  | 'implicationId'
  | 'origin'
  | 'path'
  | 'privilege'
  | AuthorizationProofKeySpecifier
)[];
export type AuthorizationProofFieldPolicy = {
  basePrivilege?: FieldPolicy<any> | FieldReadFunction<any>;
  criterion?: FieldPolicy<any> | FieldReadFunction<any>;
  grantId?: FieldPolicy<any> | FieldReadFunction<any>;
  implicationId?: FieldPolicy<any> | FieldReadFunction<any>;
  origin?: FieldPolicy<any> | FieldReadFunction<any>;
  path?: FieldPolicy<any> | FieldReadFunction<any>;
  privilege?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type BlueprintOmissionKeySpecifier = ('code' | 'path' | BlueprintOmissionKeySpecifier)[];
export type BlueprintOmissionFieldPolicy = {
  code?: FieldPolicy<any> | FieldReadFunction<any>;
  path?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type BlueprintResultKeySpecifier = ('node' | 'omissions' | BlueprintResultKeySpecifier)[];
export type BlueprintResultFieldPolicy = {
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  omissions?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type CalendarLinkKeySpecifier = ('provider' | 'url' | CalendarLinkKeySpecifier)[];
export type CalendarLinkFieldPolicy = {
  provider?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type CanCreateKeySpecifier = ('allowed' | 'byEntitlement' | 'kind' | 'reason' | CanCreateKeySpecifier)[];
export type CanCreateFieldPolicy = {
  allowed?: FieldPolicy<any> | FieldReadFunction<any>;
  byEntitlement?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  reason?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type CapabilityKeySpecifier = ('description' | 'displayName' | 'kind' | 'name' | CapabilityKeySpecifier)[];
export type CapabilityFieldPolicy = {
  description?: FieldPolicy<any> | FieldReadFunction<any>;
  displayName?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type CatalogCanKeySpecifier = ('delete' | 'update' | CatalogCanKeySpecifier)[];
export type CatalogCanFieldPolicy = {
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
  update?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type CategoryCountKeySpecifier = ('category' | 'count' | CategoryCountKeySpecifier)[];
export type CategoryCountFieldPolicy = {
  category?: FieldPolicy<any> | FieldReadFunction<any>;
  count?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ChoiceKeySpecifier = ('description' | 'id' | 'settings' | 'sortOrder' | 'value' | ChoiceKeySpecifier)[];
export type ChoiceFieldPolicy = {
  description?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
  value?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ChoiceSetRefKeySpecifier = ('id' | 'mode' | 'name' | 'namespace' | 'values' | ChoiceSetRefKeySpecifier)[];
export type ChoiceSetRefFieldPolicy = {
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  mode?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  namespace?: FieldPolicy<any> | FieldReadFunction<any>;
  values?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ClassificationKeySpecifier = (
  | 'entityType'
  | 'id'
  | 'label'
  | 'selected'
  | 'settings'
  | 'values'
  | ClassificationKeySpecifier
)[];
export type ClassificationFieldPolicy = {
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  label?: FieldPolicy<any> | FieldReadFunction<any>;
  selected?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  values?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigKeySpecifier = (
  | 'activityKinds'
  | 'aiEngines'
  | 'assistantCapabilities'
  | 'authProviders'
  | 'authentication'
  | 'choiceSets'
  | 'defaultLanguage'
  | 'entitlementCatalog'
  | 'features'
  | 'geo'
  | 'iframeAllowlist'
  | 'languages'
  | 'links'
  | 'logo'
  | 'matrix'
  | 'notificationKinds'
  | 'platformId'
  | 'pointers'
  | 'postKinds'
  | 'storage'
  | 'telemetry'
  | 'vapidPublicKey'
  | 'versions'
  | 'visualConstraints'
  | ConfigKeySpecifier
)[];
export type ConfigFieldPolicy = {
  activityKinds?: FieldPolicy<any> | FieldReadFunction<any>;
  aiEngines?: FieldPolicy<any> | FieldReadFunction<any>;
  assistantCapabilities?: FieldPolicy<any> | FieldReadFunction<any>;
  authProviders?: FieldPolicy<any> | FieldReadFunction<any>;
  authentication?: FieldPolicy<any> | FieldReadFunction<any>;
  choiceSets?: FieldPolicy<any> | FieldReadFunction<any>;
  defaultLanguage?: FieldPolicy<any> | FieldReadFunction<any>;
  entitlementCatalog?: FieldPolicy<any> | FieldReadFunction<any>;
  features?: FieldPolicy<any> | FieldReadFunction<any>;
  geo?: FieldPolicy<any> | FieldReadFunction<any>;
  iframeAllowlist?: FieldPolicy<any> | FieldReadFunction<any>;
  languages?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  logo?: FieldPolicy<any> | FieldReadFunction<any>;
  matrix?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationKinds?: FieldPolicy<any> | FieldReadFunction<any>;
  platformId?: FieldPolicy<any> | FieldReadFunction<any>;
  pointers?: FieldPolicy<any> | FieldReadFunction<any>;
  postKinds?: FieldPolicy<any> | FieldReadFunction<any>;
  storage?: FieldPolicy<any> | FieldReadFunction<any>;
  telemetry?: FieldPolicy<any> | FieldReadFunction<any>;
  vapidPublicKey?: FieldPolicy<any> | FieldReadFunction<any>;
  versions?: FieldPolicy<any> | FieldReadFunction<any>;
  visualConstraints?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigAuthenticationKeySpecifier = ('issuer' | 'kratosPublicUrl' | ConfigAuthenticationKeySpecifier)[];
export type ConfigAuthenticationFieldPolicy = {
  issuer?: FieldPolicy<any> | FieldReadFunction<any>;
  kratosPublicUrl?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigGeoKeySpecifier = ('enabled' | 'endpoint' | ConfigGeoKeySpecifier)[];
export type ConfigGeoFieldPolicy = {
  enabled?: FieldPolicy<any> | FieldReadFunction<any>;
  endpoint?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigLinkKeySpecifier = ('key' | 'url' | ConfigLinkKeySpecifier)[];
export type ConfigLinkFieldPolicy = {
  key?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigMatrixKeySpecifier = ('homeserverUrl' | 'serverName' | 'sessionBaseUrl' | ConfigMatrixKeySpecifier)[];
export type ConfigMatrixFieldPolicy = {
  homeserverUrl?: FieldPolicy<any> | FieldReadFunction<any>;
  serverName?: FieldPolicy<any> | FieldReadFunction<any>;
  sessionBaseUrl?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigPointersKeySpecifier = (
  | 'forumSpace'
  | 'guidanceVirtualContributor'
  | 'licensing'
  | 'releasesCategory'
  | ConfigPointersKeySpecifier
)[];
export type ConfigPointersFieldPolicy = {
  forumSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  guidanceVirtualContributor?: FieldPolicy<any> | FieldReadFunction<any>;
  licensing?: FieldPolicy<any> | FieldReadFunction<any>;
  releasesCategory?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigTelemetryKeySpecifier = ('apm' | 'environment' | 'sentry' | ConfigTelemetryKeySpecifier)[];
export type ConfigTelemetryFieldPolicy = {
  apm?: FieldPolicy<any> | FieldReadFunction<any>;
  environment?: FieldPolicy<any> | FieldReadFunction<any>;
  sentry?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ConfigVersionsKeySpecifier = ('server' | ConfigVersionsKeySpecifier)[];
export type ConfigVersionsFieldPolicy = {
  server?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ContributorDetailKeySpecifier = ('actor' | 'joinedDate' | 'roleLabel' | ContributorDetailKeySpecifier)[];
export type ContributorDetailFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  joinedDate?: FieldPolicy<any> | FieldReadFunction<any>;
  roleLabel?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ContributorsContentKeySpecifier = (
  | 'contributorDetails'
  | 'contributors'
  | 'counts'
  | 'selectedIds'
  | 'settings'
  | ContributorsContentKeySpecifier
)[];
export type ContributorsContentFieldPolicy = {
  contributorDetails?: FieldPolicy<any> | FieldReadFunction<any>;
  contributors?: FieldPolicy<any> | FieldReadFunction<any>;
  counts?: FieldPolicy<any> | FieldReadFunction<any>;
  selectedIds?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type CuratedItemKeySpecifier = ('node' | 'role' | 'sortOrder' | CuratedItemKeySpecifier)[];
export type CuratedItemFieldPolicy = {
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  role?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DeleteBlockerKeySpecifier = ('count' | 'kind' | 'resourceKind' | 'samples' | DeleteBlockerKeySpecifier)[];
export type DeleteBlockerFieldPolicy = {
  count?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  resourceKind?: FieldPolicy<any> | FieldReadFunction<any>;
  samples?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DeleteBlockerSampleKeySpecifier = ('node' | 'selfResolvable' | 'url' | DeleteBlockerSampleKeySpecifier)[];
export type DeleteBlockerSampleFieldPolicy = {
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  selfResolvable?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DeletePreflightKeySpecifier = (
  | 'allowed'
  | 'blockers'
  | 'externalSubscriptionLinked'
  | 'sessionFresh'
  | 'truncated'
  | DeletePreflightKeySpecifier
)[];
export type DeletePreflightFieldPolicy = {
  allowed?: FieldPolicy<any> | FieldReadFunction<any>;
  blockers?: FieldPolicy<any> | FieldReadFunction<any>;
  externalSubscriptionLinked?: FieldPolicy<any> | FieldReadFunction<any>;
  sessionFresh?: FieldPolicy<any> | FieldReadFunction<any>;
  truncated?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DeleteResultKeySpecifier = ('deletedId' | 'parent' | DeleteResultKeySpecifier)[];
export type DeleteResultFieldPolicy = {
  deletedId?: FieldPolicy<any> | FieldReadFunction<any>;
  parent?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DocumentKeySpecifier = (
  | 'about'
  | 'attestations'
  | 'can'
  | 'contentFile'
  | 'contentVersion'
  | 'createdBy'
  | 'docType'
  | 'draftExpiresAt'
  | 'engine'
  | 'entityType'
  | 'id'
  | 'offers'
  | 'preview'
  | 'previewSettings'
  | 'role'
  | 'saveServiceAvailable'
  | 'updatePolicy'
  | 'updatedAt'
  | 'url'
  | 'versions'
  | DocumentKeySpecifier
)[];
export type DocumentFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  attestations?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  contentFile?: FieldPolicy<any> | FieldReadFunction<any>;
  contentVersion?: FieldPolicy<any> | FieldReadFunction<any>;
  createdBy?: FieldPolicy<any> | FieldReadFunction<any>;
  docType?: FieldPolicy<any> | FieldReadFunction<any>;
  draftExpiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  engine?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  offers?: FieldPolicy<any> | FieldReadFunction<any>;
  preview?: FieldPolicy<any> | FieldReadFunction<any>;
  previewSettings?: FieldPolicy<any> | FieldReadFunction<any>;
  role?: FieldPolicy<any> | FieldReadFunction<any>;
  saveServiceAvailable?: FieldPolicy<any> | FieldReadFunction<any>;
  updatePolicy?: FieldPolicy<any> | FieldReadFunction<any>;
  updatedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
  versions?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DocumentCanKeySpecifier = (
  | 'delete'
  | 'edit'
  | 'privileges'
  | 'read'
  | 'rename'
  | 'share'
  | 'sign'
  | DocumentCanKeySpecifier
)[];
export type DocumentCanFieldPolicy = {
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
  edit?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
  read?: FieldPolicy<any> | FieldReadFunction<any>;
  rename?: FieldPolicy<any> | FieldReadFunction<any>;
  share?: FieldPolicy<any> | FieldReadFunction<any>;
  sign?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DocumentContentKeySpecifier = ('document' | DocumentContentKeySpecifier)[];
export type DocumentContentFieldPolicy = {
  document?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type DocumentSessionKeySpecifier = (
  | 'editDeniedReason'
  | 'editorUrl'
  | 'expiresAt'
  | 'kind'
  | 'token'
  | DocumentSessionKeySpecifier
)[];
export type DocumentSessionFieldPolicy = {
  editDeniedReason?: FieldPolicy<any> | FieldReadFunction<any>;
  editorUrl?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  token?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type EntitlementKeySpecifier = ('limit' | 'name' | 'usage' | EntitlementKeySpecifier)[];
export type EntitlementFieldPolicy = {
  limit?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  usage?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type EntitlementAvailabilityKeySpecifier = (
  | 'allowed'
  | 'name'
  | 'reason'
  | 'remaining'
  | EntitlementAvailabilityKeySpecifier
)[];
export type EntitlementAvailabilityFieldPolicy = {
  allowed?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  reason?: FieldPolicy<any> | FieldReadFunction<any>;
  remaining?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type EntitlementCreationKindKeySpecifier = ('entityType' | 'kind' | EntitlementCreationKindKeySpecifier)[];
export type EntitlementCreationKindFieldPolicy = {
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type EntitlementInfoKeySpecifier = (
  | 'creationKinds'
  | 'effectiveEntitlement'
  | 'name'
  | 'usagePriority'
  | EntitlementInfoKeySpecifier
)[];
export type EntitlementInfoFieldPolicy = {
  creationKinds?: FieldPolicy<any> | FieldReadFunction<any>;
  effectiveEntitlement?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  usagePriority?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type EventContentKeySpecifier = (
  | 'allDay'
  | 'calendarLinks'
  | 'endsAt'
  | 'endsOn'
  | 'location'
  | 'rollUp'
  | 'startsAt'
  | 'startsOn'
  | 'timezone'
  | 'type'
  | EventContentKeySpecifier
)[];
export type EventContentFieldPolicy = {
  allDay?: FieldPolicy<any> | FieldReadFunction<any>;
  calendarLinks?: FieldPolicy<any> | FieldReadFunction<any>;
  endsAt?: FieldPolicy<any> | FieldReadFunction<any>;
  endsOn?: FieldPolicy<any> | FieldReadFunction<any>;
  location?: FieldPolicy<any> | FieldReadFunction<any>;
  rollUp?: FieldPolicy<any> | FieldReadFunction<any>;
  startsAt?: FieldPolicy<any> | FieldReadFunction<any>;
  startsOn?: FieldPolicy<any> | FieldReadFunction<any>;
  timezone?: FieldPolicy<any> | FieldReadFunction<any>;
  type?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FileKeySpecifier = (
  | 'can'
  | 'createdAt'
  | 'folder'
  | 'id'
  | 'mime'
  | 'name'
  | 'size'
  | 'uploadedBy'
  | 'url'
  | FileKeySpecifier
)[];
export type FileFieldPolicy = {
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  folder?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  mime?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  size?: FieldPolicy<any> | FieldReadFunction<any>;
  uploadedBy?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FileCanKeySpecifier = ('delete' | FileCanKeySpecifier)[];
export type FileCanFieldPolicy = {
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FileConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | FileConnectionKeySpecifier)[];
export type FileConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FileEdgeKeySpecifier = ('cursor' | 'node' | FileEdgeKeySpecifier)[];
export type FileEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FileRefKeySpecifier = ('alt' | 'aspectRatio' | 'file' | FileRefKeySpecifier)[];
export type FileRefFieldPolicy = {
  alt?: FieldPolicy<any> | FieldReadFunction<any>;
  aspectRatio?: FieldPolicy<any> | FieldReadFunction<any>;
  file?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FormContentKeySpecifier = ('myResponseCount' | 'questions' | 'responseCount' | FormContentKeySpecifier)[];
export type FormContentFieldPolicy = {
  myResponseCount?: FieldPolicy<any> | FieldReadFunction<any>;
  questions?: FieldPolicy<any> | FieldReadFunction<any>;
  responseCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type FormResponseContentKeySpecifier = ('answers' | FormResponseContentKeySpecifier)[];
export type FormResponseContentFieldPolicy = {
  answers?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ForumKeySpecifier = ('can' | 'categories' | 'entityType' | 'id' | ForumKeySpecifier)[];
export type ForumFieldPolicy = {
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  categories?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ForumCanKeySpecifier = ('privileges' | ForumCanKeySpecifier)[];
export type ForumCanFieldPolicy = {
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ForumCategoryKeySpecifier = (
  | 'archived'
  | 'can'
  | 'entityType'
  | 'handle'
  | 'id'
  | 'posts'
  | ForumCategoryKeySpecifier
)[];
export type ForumCategoryFieldPolicy = {
  archived?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  posts?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type GalleryContentKeySpecifier = ('images' | GalleryContentKeySpecifier)[];
export type GalleryContentFieldPolicy = {
  images?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type GenericActorKeySpecifier = (
  | 'about'
  | 'account'
  | 'actorType'
  | 'can'
  | 'entityType'
  | 'id'
  | 'notificationPrefs'
  | 'settings'
  | 'url'
  | GenericActorKeySpecifier
)[];
export type GenericActorFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  account?: FieldPolicy<any> | FieldReadFunction<any>;
  actorType?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationPrefs?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type GenericNodeKeySpecifier = (
  | 'about'
  | 'entityType'
  | 'id'
  | 'kind'
  | 'privileges'
  | GenericNodeKeySpecifier
)[];
export type GenericNodeFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type HostedResourcesKeySpecifier = ('agents' | 'homepages' | 'packs' | 'spaces' | HostedResourcesKeySpecifier)[];
export type HostedResourcesFieldPolicy = {
  agents?: FieldPolicy<any> | FieldReadFunction<any>;
  homepages?: FieldPolicy<any> | FieldReadFunction<any>;
  packs?: FieldPolicy<any> | FieldReadFunction<any>;
  spaces?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type HubSelectionKeySpecifier = ('mode' | 'statusFilter' | HubSelectionKeySpecifier)[];
export type HubSelectionFieldPolicy = {
  mode?: FieldPolicy<any> | FieldReadFunction<any>;
  statusFilter?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type InnovationHubKeySpecifier = (
  | 'about'
  | 'can'
  | 'curated'
  | 'entityType'
  | 'host'
  | 'id'
  | 'links'
  | 'listed'
  | 'searchVisibility'
  | 'selection'
  | 'subdomain'
  | 'tags'
  | 'url'
  | InnovationHubKeySpecifier
)[];
export type InnovationHubFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  curated?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  host?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  listed?: FieldPolicy<any> | FieldReadFunction<any>;
  searchVisibility?: FieldPolicy<any> | FieldReadFunction<any>;
  selection?: FieldPolicy<any> | FieldReadFunction<any>;
  subdomain?: FieldPolicy<any> | FieldReadFunction<any>;
  tags?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type InnovationPackKeySpecifier = (
  | 'about'
  | 'can'
  | 'entityType'
  | 'host'
  | 'id'
  | 'links'
  | 'listed'
  | 'promote'
  | 'searchVisibility'
  | 'tags'
  | 'templateCount'
  | 'url'
  | InnovationPackKeySpecifier
)[];
export type InnovationPackFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  host?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  listed?: FieldPolicy<any> | FieldReadFunction<any>;
  promote?: FieldPolicy<any> | FieldReadFunction<any>;
  searchVisibility?: FieldPolicy<any> | FieldReadFunction<any>;
  tags?: FieldPolicy<any> | FieldReadFunction<any>;
  templateCount?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type InviteOutcomeKeySpecifier = (
  | 'actor'
  | 'email'
  | 'noOrganizationAdmin'
  | 'outcome'
  | 'request'
  | InviteOutcomeKeySpecifier
)[];
export type InviteOutcomeFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  email?: FieldPolicy<any> | FieldReadFunction<any>;
  noOrganizationAdmin?: FieldPolicy<any> | FieldReadFunction<any>;
  outcome?: FieldPolicy<any> | FieldReadFunction<any>;
  request?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type JoiningSpaceKeySpecifier = ('displayName' | 'url' | JoiningSpaceKeySpecifier)[];
export type JoiningSpaceFieldPolicy = {
  displayName?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type LinkKeySpecifier = (
  | 'description'
  | 'file'
  | 'id'
  | 'role'
  | 'sortOrder'
  | 'title'
  | 'uri'
  | LinkKeySpecifier
)[];
export type LinkFieldPolicy = {
  description?: FieldPolicy<any> | FieldReadFunction<any>;
  file?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  role?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
  title?: FieldPolicy<any> | FieldReadFunction<any>;
  uri?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type LinkContentKeySpecifier = ('link' | LinkContentKeySpecifier)[];
export type LinkContentFieldPolicy = {
  link?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MatrixAccessKeySpecifier = ('expiresAt' | 'sessionBaseUrl' | 'userId' | MatrixAccessKeySpecifier)[];
export type MatrixAccessFieldPolicy = {
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  sessionBaseUrl?: FieldPolicy<any> | FieldReadFunction<any>;
  userId?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MemberKeySpecifier = ('actor' | 'entityType' | 'id' | 'joinedAt' | 'roles' | MemberKeySpecifier)[];
export type MemberFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  joinedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  roles?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MemberConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | MemberConnectionKeySpecifier)[];
export type MemberConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MemberEdgeKeySpecifier = ('cursor' | 'node' | MemberEdgeKeySpecifier)[];
export type MemberEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MembershipKeySpecifier = ('request' | 'roles' | 'status' | 'wouldJoin' | MembershipKeySpecifier)[];
export type MembershipFieldPolicy = {
  request?: FieldPolicy<any> | FieldReadFunction<any>;
  roles?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  wouldJoin?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MembershipRequestKeySpecifier = (
  | 'actor'
  | 'answers'
  | 'availableEvents'
  | 'createdAt'
  | 'createdBy'
  | 'decidedAt'
  | 'decidedBy'
  | 'direction'
  | 'email'
  | 'expiresAt'
  | 'id'
  | 'language'
  | 'message'
  | 'offerToken'
  | 'profileCreated'
  | 'resource'
  | 'roles'
  | 'space'
  | 'state'
  | 'updatedAt'
  | 'withheldRoles'
  | 'wouldJoin'
  | MembershipRequestKeySpecifier
)[];
export type MembershipRequestFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  answers?: FieldPolicy<any> | FieldReadFunction<any>;
  availableEvents?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  createdBy?: FieldPolicy<any> | FieldReadFunction<any>;
  decidedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  decidedBy?: FieldPolicy<any> | FieldReadFunction<any>;
  direction?: FieldPolicy<any> | FieldReadFunction<any>;
  email?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  language?: FieldPolicy<any> | FieldReadFunction<any>;
  message?: FieldPolicy<any> | FieldReadFunction<any>;
  offerToken?: FieldPolicy<any> | FieldReadFunction<any>;
  profileCreated?: FieldPolicy<any> | FieldReadFunction<any>;
  resource?: FieldPolicy<any> | FieldReadFunction<any>;
  roles?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
  state?: FieldPolicy<any> | FieldReadFunction<any>;
  updatedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  withheldRoles?: FieldPolicy<any> | FieldReadFunction<any>;
  wouldJoin?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MembershipRequestConnectionKeySpecifier = (
  | 'edges'
  | 'pageInfo'
  | 'totalCount'
  | MembershipRequestConnectionKeySpecifier
)[];
export type MembershipRequestConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MembershipRequestEdgeKeySpecifier = ('cursor' | 'node' | MembershipRequestEdgeKeySpecifier)[];
export type MembershipRequestEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MembershipResultKeySpecifier = ('node' | 'request' | 'viewer' | MembershipResultKeySpecifier)[];
export type MembershipResultFieldPolicy = {
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  request?: FieldPolicy<any> | FieldReadFunction<any>;
  viewer?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MintedKeyKeySpecifier = ('key' | 'plaintext' | MintedKeyKeySpecifier)[];
export type MintedKeyFieldPolicy = {
  key?: FieldPolicy<any> | FieldReadFunction<any>;
  plaintext?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MovePostResultKeySpecifier = ('from' | 'fromParent' | 'post' | 'to' | MovePostResultKeySpecifier)[];
export type MovePostResultFieldPolicy = {
  from?: FieldPolicy<any> | FieldReadFunction<any>;
  fromParent?: FieldPolicy<any> | FieldReadFunction<any>;
  post?: FieldPolicy<any> | FieldReadFunction<any>;
  to?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type MutationKeySpecifier = (
  | 'addClassification'
  | 'addPollOption'
  | 'adminChangeEmail'
  | 'adminResetUserSecondFactor'
  | 'apply'
  | 'applyTemplate'
  | 'assignPlan'
  | 'attachFile'
  | 'attachInlineImage'
  | 'completeSignature'
  | 'convertAgentKnowledge'
  | 'createAgent'
  | 'createCatalogue'
  | 'createDocument'
  | 'createOffer'
  | 'createOrganization'
  | 'createPost'
  | 'createSpace'
  | 'createTemplate'
  | 'deleteCatalogue'
  | 'deleteDocument'
  | 'deleteFile'
  | 'deleteLink'
  | 'deletePlan'
  | 'deletePost'
  | 'deleteSpace'
  | 'deleteStage'
  | 'deleteTemplate'
  | 'detachFile'
  | 'enablePush'
  | 'inspectAccess'
  | 'invite'
  | 'joinOrganization'
  | 'joinSpace'
  | 'leave'
  | 'markNotifications'
  | 'mintApiKey'
  | 'movePost'
  | 'moveSpace'
  | 'openDocument'
  | 'ops'
  | 'parkActor'
  | 'pinSubspace'
  | 'react'
  | 'removeClassification'
  | 'reorderPosts'
  | 'reorderStages'
  | 'reorderSubspaces'
  | 'replaceDocument'
  | 'requestSignature'
  | 'requestUpload'
  | 'resendInvitation'
  | 'resetConversation'
  | 'resetPushBadgeCount'
  | 'respondToRequest'
  | 'restoreActor'
  | 'revokeApiKey'
  | 'revokeOffer'
  | 'revokePlan'
  | 'sendContactMessage'
  | 'setAttribute'
  | 'setCurrentStage'
  | 'setEvent'
  | 'setLabels'
  | 'setOrganizationVerification'
  | 'setPlatformRole'
  | 'setPlatformRoles'
  | 'setPlatformWellKnownVirtualContributor'
  | 'setPollStatus'
  | 'setPostPublisher'
  | 'setPostStatus'
  | 'setPromotion'
  | 'setReferences'
  | 'setRoles'
  | 'setSecondFactorRequirement'
  | 'setSettings'
  | 'setSpaceAudience'
  | 'setSpaceStatus'
  | 'setTemplateDefault'
  | 'subscribePush'
  | 'transfer'
  | 'unsubscribePush'
  | 'updateActor'
  | 'updateAgent'
  | 'updateCatalogue'
  | 'updateClassification'
  | 'updateDocument'
  | 'updatePollOptions'
  | 'updatePost'
  | 'updateSpace'
  | 'updateTemplate'
  | 'upsertLink'
  | 'upsertPlan'
  | 'upsertStage'
  | 'verifyAttestation'
  | 'vote'
  | MutationKeySpecifier
)[];
export type MutationFieldPolicy = {
  addClassification?: FieldPolicy<any> | FieldReadFunction<any>;
  addPollOption?: FieldPolicy<any> | FieldReadFunction<any>;
  adminChangeEmail?: FieldPolicy<any> | FieldReadFunction<any>;
  adminResetUserSecondFactor?: FieldPolicy<any> | FieldReadFunction<any>;
  apply?: FieldPolicy<any> | FieldReadFunction<any>;
  applyTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  assignPlan?: FieldPolicy<any> | FieldReadFunction<any>;
  attachFile?: FieldPolicy<any> | FieldReadFunction<any>;
  attachInlineImage?: FieldPolicy<any> | FieldReadFunction<any>;
  completeSignature?: FieldPolicy<any> | FieldReadFunction<any>;
  convertAgentKnowledge?: FieldPolicy<any> | FieldReadFunction<any>;
  createAgent?: FieldPolicy<any> | FieldReadFunction<any>;
  createCatalogue?: FieldPolicy<any> | FieldReadFunction<any>;
  createDocument?: FieldPolicy<any> | FieldReadFunction<any>;
  createOffer?: FieldPolicy<any> | FieldReadFunction<any>;
  createOrganization?: FieldPolicy<any> | FieldReadFunction<any>;
  createPost?: FieldPolicy<any> | FieldReadFunction<any>;
  createSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  createTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteCatalogue?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteDocument?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteFile?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteLink?: FieldPolicy<any> | FieldReadFunction<any>;
  deletePlan?: FieldPolicy<any> | FieldReadFunction<any>;
  deletePost?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteStage?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  detachFile?: FieldPolicy<any> | FieldReadFunction<any>;
  enablePush?: FieldPolicy<any> | FieldReadFunction<any>;
  inspectAccess?: FieldPolicy<any> | FieldReadFunction<any>;
  invite?: FieldPolicy<any> | FieldReadFunction<any>;
  joinOrganization?: FieldPolicy<any> | FieldReadFunction<any>;
  joinSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  leave?: FieldPolicy<any> | FieldReadFunction<any>;
  markNotifications?: FieldPolicy<any> | FieldReadFunction<any>;
  mintApiKey?: FieldPolicy<any> | FieldReadFunction<any>;
  movePost?: FieldPolicy<any> | FieldReadFunction<any>;
  moveSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  openDocument?: FieldPolicy<any> | FieldReadFunction<any>;
  ops?: FieldPolicy<any> | FieldReadFunction<any>;
  parkActor?: FieldPolicy<any> | FieldReadFunction<any>;
  pinSubspace?: FieldPolicy<any> | FieldReadFunction<any>;
  react?: FieldPolicy<any> | FieldReadFunction<any>;
  removeClassification?: FieldPolicy<any> | FieldReadFunction<any>;
  reorderPosts?: FieldPolicy<any> | FieldReadFunction<any>;
  reorderStages?: FieldPolicy<any> | FieldReadFunction<any>;
  reorderSubspaces?: FieldPolicy<any> | FieldReadFunction<any>;
  replaceDocument?: FieldPolicy<any> | FieldReadFunction<any>;
  requestSignature?: FieldPolicy<any> | FieldReadFunction<any>;
  requestUpload?: FieldPolicy<any> | FieldReadFunction<any>;
  resendInvitation?: FieldPolicy<any> | FieldReadFunction<any>;
  resetConversation?: FieldPolicy<any> | FieldReadFunction<any>;
  resetPushBadgeCount?: FieldPolicy<any> | FieldReadFunction<any>;
  respondToRequest?: FieldPolicy<any> | FieldReadFunction<any>;
  restoreActor?: FieldPolicy<any> | FieldReadFunction<any>;
  revokeApiKey?: FieldPolicy<any> | FieldReadFunction<any>;
  revokeOffer?: FieldPolicy<any> | FieldReadFunction<any>;
  revokePlan?: FieldPolicy<any> | FieldReadFunction<any>;
  sendContactMessage?: FieldPolicy<any> | FieldReadFunction<any>;
  setAttribute?: FieldPolicy<any> | FieldReadFunction<any>;
  setCurrentStage?: FieldPolicy<any> | FieldReadFunction<any>;
  setEvent?: FieldPolicy<any> | FieldReadFunction<any>;
  setLabels?: FieldPolicy<any> | FieldReadFunction<any>;
  setOrganizationVerification?: FieldPolicy<any> | FieldReadFunction<any>;
  setPlatformRole?: FieldPolicy<any> | FieldReadFunction<any>;
  setPlatformRoles?: FieldPolicy<any> | FieldReadFunction<any>;
  setPlatformWellKnownVirtualContributor?: FieldPolicy<any> | FieldReadFunction<any>;
  setPollStatus?: FieldPolicy<any> | FieldReadFunction<any>;
  setPostPublisher?: FieldPolicy<any> | FieldReadFunction<any>;
  setPostStatus?: FieldPolicy<any> | FieldReadFunction<any>;
  setPromotion?: FieldPolicy<any> | FieldReadFunction<any>;
  setReferences?: FieldPolicy<any> | FieldReadFunction<any>;
  setRoles?: FieldPolicy<any> | FieldReadFunction<any>;
  setSecondFactorRequirement?: FieldPolicy<any> | FieldReadFunction<any>;
  setSettings?: FieldPolicy<any> | FieldReadFunction<any>;
  setSpaceAudience?: FieldPolicy<any> | FieldReadFunction<any>;
  setSpaceStatus?: FieldPolicy<any> | FieldReadFunction<any>;
  setTemplateDefault?: FieldPolicy<any> | FieldReadFunction<any>;
  subscribePush?: FieldPolicy<any> | FieldReadFunction<any>;
  transfer?: FieldPolicy<any> | FieldReadFunction<any>;
  unsubscribePush?: FieldPolicy<any> | FieldReadFunction<any>;
  updateActor?: FieldPolicy<any> | FieldReadFunction<any>;
  updateAgent?: FieldPolicy<any> | FieldReadFunction<any>;
  updateCatalogue?: FieldPolicy<any> | FieldReadFunction<any>;
  updateClassification?: FieldPolicy<any> | FieldReadFunction<any>;
  updateDocument?: FieldPolicy<any> | FieldReadFunction<any>;
  updatePollOptions?: FieldPolicy<any> | FieldReadFunction<any>;
  updatePost?: FieldPolicy<any> | FieldReadFunction<any>;
  updateSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  updateTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  upsertLink?: FieldPolicy<any> | FieldReadFunction<any>;
  upsertPlan?: FieldPolicy<any> | FieldReadFunction<any>;
  upsertStage?: FieldPolicy<any> | FieldReadFunction<any>;
  verifyAttestation?: FieldPolicy<any> | FieldReadFunction<any>;
  vote?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NodeKeySpecifier = ('entityType' | 'id' | NodeKeySpecifier)[];
export type NodeFieldPolicy = {
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NodeConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | NodeConnectionKeySpecifier)[];
export type NodeConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NodeEdgeKeySpecifier = ('cursor' | 'node' | NodeEdgeKeySpecifier)[];
export type NodeEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationKeySpecifier = (
  | 'actor'
  | 'category'
  | 'createdAt'
  | 'id'
  | 'messageMediaKind'
  | 'messageText'
  | 'payload'
  | 'readAt'
  | 'space'
  | 'state'
  | 'subject'
  | 'type'
  | NotificationKeySpecifier
)[];
export type NotificationFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  category?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  messageMediaKind?: FieldPolicy<any> | FieldReadFunction<any>;
  messageText?: FieldPolicy<any> | FieldReadFunction<any>;
  payload?: FieldPolicy<any> | FieldReadFunction<any>;
  readAt?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
  state?: FieldPolicy<any> | FieldReadFunction<any>;
  subject?: FieldPolicy<any> | FieldReadFunction<any>;
  type?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationConnectionKeySpecifier = (
  | 'edges'
  | 'pageInfo'
  | 'totalCount'
  | NotificationConnectionKeySpecifier
)[];
export type NotificationConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationDebounceKeySpecifier = ('max' | 'quiet' | NotificationDebounceKeySpecifier)[];
export type NotificationDebounceFieldPolicy = {
  max?: FieldPolicy<any> | FieldReadFunction<any>;
  quiet?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationEdgeKeySpecifier = ('cursor' | 'node' | NotificationEdgeKeySpecifier)[];
export type NotificationEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationKindInfoKeySpecifier = (
  | 'category'
  | 'channels'
  | 'debounce'
  | 'defaults'
  | 'locked'
  | 'payloadSchema'
  | 'type'
  | NotificationKindInfoKeySpecifier
)[];
export type NotificationKindInfoFieldPolicy = {
  category?: FieldPolicy<any> | FieldReadFunction<any>;
  channels?: FieldPolicy<any> | FieldReadFunction<any>;
  debounce?: FieldPolicy<any> | FieldReadFunction<any>;
  defaults?: FieldPolicy<any> | FieldReadFunction<any>;
  locked?: FieldPolicy<any> | FieldReadFunction<any>;
  payloadSchema?: FieldPolicy<any> | FieldReadFunction<any>;
  type?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationRecipientFaceKeySpecifier = ('displayName' | 'id' | NotificationRecipientFaceKeySpecifier)[];
export type NotificationRecipientFaceFieldPolicy = {
  displayName?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type NotificationRecipientResultKeySpecifier = (
  | 'emailRecipients'
  | 'endCursor'
  | 'hasNextPage'
  | 'inAppRecipients'
  | 'pushRecipients'
  | 'triggeredBy'
  | NotificationRecipientResultKeySpecifier
)[];
export type NotificationRecipientResultFieldPolicy = {
  emailRecipients?: FieldPolicy<any> | FieldReadFunction<any>;
  endCursor?: FieldPolicy<any> | FieldReadFunction<any>;
  hasNextPage?: FieldPolicy<any> | FieldReadFunction<any>;
  inAppRecipients?: FieldPolicy<any> | FieldReadFunction<any>;
  pushRecipients?: FieldPolicy<any> | FieldReadFunction<any>;
  triggeredBy?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type OpsResultKeySpecifier = ('auditEntryId' | 'command' | 'ok' | 'output' | OpsResultKeySpecifier)[];
export type OpsResultFieldPolicy = {
  auditEntryId?: FieldPolicy<any> | FieldReadFunction<any>;
  command?: FieldPolicy<any> | FieldReadFunction<any>;
  ok?: FieldPolicy<any> | FieldReadFunction<any>;
  output?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type OrganizationKeySpecifier = (
  | 'about'
  | 'account'
  | 'actorType'
  | 'admins'
  | 'applicationForm'
  | 'associateCount'
  | 'associates'
  | 'can'
  | 'capabilities'
  | 'contactEmail'
  | 'domain'
  | 'entityType'
  | 'handle'
  | 'hosted'
  | 'id'
  | 'legalName'
  | 'links'
  | 'membership'
  | 'notificationPrefs'
  | 'owners'
  | 'settings'
  | 'spacesLed'
  | 'spacesMemberOf'
  | 'tags'
  | 'url'
  | 'verification'
  | 'website'
  | OrganizationKeySpecifier
)[];
export type OrganizationFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  account?: FieldPolicy<any> | FieldReadFunction<any>;
  actorType?: FieldPolicy<any> | FieldReadFunction<any>;
  admins?: FieldPolicy<any> | FieldReadFunction<any>;
  applicationForm?: FieldPolicy<any> | FieldReadFunction<any>;
  associateCount?: FieldPolicy<any> | FieldReadFunction<any>;
  associates?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  capabilities?: FieldPolicy<any> | FieldReadFunction<any>;
  contactEmail?: FieldPolicy<any> | FieldReadFunction<any>;
  domain?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  hosted?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  legalName?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  membership?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationPrefs?: FieldPolicy<any> | FieldReadFunction<any>;
  owners?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  spacesLed?: FieldPolicy<any> | FieldReadFunction<any>;
  spacesMemberOf?: FieldPolicy<any> | FieldReadFunction<any>;
  tags?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
  verification?: FieldPolicy<any> | FieldReadFunction<any>;
  website?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type OrganizationMembershipKeySpecifier = ('organization' | 'roles' | OrganizationMembershipKeySpecifier)[];
export type OrganizationMembershipFieldPolicy = {
  organization?: FieldPolicy<any> | FieldReadFunction<any>;
  roles?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PageInfoKeySpecifier = (
  | 'endCursor'
  | 'hasNextPage'
  | 'hasPreviousPage'
  | 'startCursor'
  | PageInfoKeySpecifier
)[];
export type PageInfoFieldPolicy = {
  endCursor?: FieldPolicy<any> | FieldReadFunction<any>;
  hasNextPage?: FieldPolicy<any> | FieldReadFunction<any>;
  hasPreviousPage?: FieldPolicy<any> | FieldReadFunction<any>;
  startCursor?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ParkResultKeySpecifier = ('id' | 'mode' | ParkResultKeySpecifier)[];
export type ParkResultFieldPolicy = {
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  mode?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PlanKeySpecifier = (
  | 'autoAssignTo'
  | 'enabled'
  | 'entitlements'
  | 'id'
  | 'name'
  | 'pricing'
  | 'requiresContact'
  | 'scope'
  | 'sortOrder'
  | 'tier'
  | PlanKeySpecifier
)[];
export type PlanFieldPolicy = {
  autoAssignTo?: FieldPolicy<any> | FieldReadFunction<any>;
  enabled?: FieldPolicy<any> | FieldReadFunction<any>;
  entitlements?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  pricing?: FieldPolicy<any> | FieldReadFunction<any>;
  requiresContact?: FieldPolicy<any> | FieldReadFunction<any>;
  scope?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
  tier?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PlanAssignmentKeySpecifier = (
  | 'assignedAt'
  | 'expiresAt'
  | 'externalRef'
  | 'id'
  | 'plan'
  | PlanAssignmentKeySpecifier
)[];
export type PlanAssignmentFieldPolicy = {
  assignedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  externalRef?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  plan?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PlatformWellKnownVirtualContributorMappingKeySpecifier = (
  | 'virtualContributorID'
  | 'wellKnown'
  | PlatformWellKnownVirtualContributorMappingKeySpecifier
)[];
export type PlatformWellKnownVirtualContributorMappingFieldPolicy = {
  virtualContributorID?: FieldPolicy<any> | FieldReadFunction<any>;
  wellKnown?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PlatformWellKnownVirtualContributorsKeySpecifier = (
  | 'mappings'
  | PlatformWellKnownVirtualContributorsKeySpecifier
)[];
export type PlatformWellKnownVirtualContributorsFieldPolicy = {
  mappings?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PollContentKeySpecifier = (
  | 'deadline'
  | 'myVotes'
  | 'options'
  | 'question'
  | 'settings'
  | 'status'
  | 'totalVotes'
  | PollContentKeySpecifier
)[];
export type PollContentFieldPolicy = {
  deadline?: FieldPolicy<any> | FieldReadFunction<any>;
  myVotes?: FieldPolicy<any> | FieldReadFunction<any>;
  options?: FieldPolicy<any> | FieldReadFunction<any>;
  question?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  totalVotes?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PollOptionKeySpecifier = (
  | 'id'
  | 'mine'
  | 'percentage'
  | 'sortOrder'
  | 'value'
  | 'voters'
  | 'votes'
  | PollOptionKeySpecifier
)[];
export type PollOptionFieldPolicy = {
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  mine?: FieldPolicy<any> | FieldReadFunction<any>;
  percentage?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
  value?: FieldPolicy<any> | FieldReadFunction<any>;
  voters?: FieldPolicy<any> | FieldReadFunction<any>;
  votes?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PostKeySpecifier = (
  | 'about'
  | 'allowedResponseTypes'
  | 'author'
  | 'availableEvents'
  | 'can'
  | 'columnPolicy'
  | 'columns'
  | 'commentsEnabled'
  | 'content'
  | 'contentKind'
  | 'createdAt'
  | 'entityType'
  | 'handle'
  | 'id'
  | 'links'
  | 'parentPost'
  | 'publishedAt'
  | 'publishedBy'
  | 'reactions'
  | 'responseCount'
  | 'responseDefaults'
  | 'responseKind'
  | 'responsePolicy'
  | 'responses'
  | 'room'
  | 'sortOrder'
  | 'space'
  | 'stage'
  | 'status'
  | 'tags'
  | 'updatedAt'
  | 'url'
  | PostKeySpecifier
)[];
export type PostFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  allowedResponseTypes?: FieldPolicy<any> | FieldReadFunction<any>;
  author?: FieldPolicy<any> | FieldReadFunction<any>;
  availableEvents?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  columnPolicy?: FieldPolicy<any> | FieldReadFunction<any>;
  columns?: FieldPolicy<any> | FieldReadFunction<any>;
  commentsEnabled?: FieldPolicy<any> | FieldReadFunction<any>;
  content?: FieldPolicy<any> | FieldReadFunction<any>;
  contentKind?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  parentPost?: FieldPolicy<any> | FieldReadFunction<any>;
  publishedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  publishedBy?: FieldPolicy<any> | FieldReadFunction<any>;
  reactions?: FieldPolicy<any> | FieldReadFunction<any>;
  responseCount?: FieldPolicy<any> | FieldReadFunction<any>;
  responseDefaults?: FieldPolicy<any> | FieldReadFunction<any>;
  responseKind?: FieldPolicy<any> | FieldReadFunction<any>;
  responsePolicy?: FieldPolicy<any> | FieldReadFunction<any>;
  responses?: FieldPolicy<any> | FieldReadFunction<any>;
  room?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
  stage?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  tags?: FieldPolicy<any> | FieldReadFunction<any>;
  updatedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PostCanKeySpecifier = (
  | 'comment'
  | 'delete'
  | 'manageColumns'
  | 'moderateResponses'
  | 'move'
  | 'moveTask'
  | 'privileges'
  | 'publish'
  | 'react'
  | 'read'
  | 'readAllResponses'
  | 'respond'
  | 'saveAsTemplate'
  | 'share'
  | 'update'
  | 'vote'
  | PostCanKeySpecifier
)[];
export type PostCanFieldPolicy = {
  comment?: FieldPolicy<any> | FieldReadFunction<any>;
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
  manageColumns?: FieldPolicy<any> | FieldReadFunction<any>;
  moderateResponses?: FieldPolicy<any> | FieldReadFunction<any>;
  move?: FieldPolicy<any> | FieldReadFunction<any>;
  moveTask?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
  publish?: FieldPolicy<any> | FieldReadFunction<any>;
  react?: FieldPolicy<any> | FieldReadFunction<any>;
  read?: FieldPolicy<any> | FieldReadFunction<any>;
  readAllResponses?: FieldPolicy<any> | FieldReadFunction<any>;
  respond?: FieldPolicy<any> | FieldReadFunction<any>;
  saveAsTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  share?: FieldPolicy<any> | FieldReadFunction<any>;
  update?: FieldPolicy<any> | FieldReadFunction<any>;
  vote?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PostConnectionKeySpecifier = (
  | 'edges'
  | 'pageInfo'
  | 'tagCounts'
  | 'totalCount'
  | PostConnectionKeySpecifier
)[];
export type PostConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  tagCounts?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PostEdgeKeySpecifier = ('cursor' | 'node' | PostEdgeKeySpecifier)[];
export type PostEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PostKindInfoKeySpecifier = (
  | 'blueprintSchema'
  | 'computed'
  | 'kind'
  | 'role'
  | 'settingsSchema'
  | 'templatable'
  | PostKindInfoKeySpecifier
)[];
export type PostKindInfoFieldPolicy = {
  blueprintSchema?: FieldPolicy<any> | FieldReadFunction<any>;
  computed?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  role?: FieldPolicy<any> | FieldReadFunction<any>;
  settingsSchema?: FieldPolicy<any> | FieldReadFunction<any>;
  templatable?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PreviewCoordinatesKeySpecifier = ('height' | 'width' | 'x' | 'y' | PreviewCoordinatesKeySpecifier)[];
export type PreviewCoordinatesFieldPolicy = {
  height?: FieldPolicy<any> | FieldReadFunction<any>;
  width?: FieldPolicy<any> | FieldReadFunction<any>;
  x?: FieldPolicy<any> | FieldReadFunction<any>;
  y?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PreviewSettingsKeySpecifier = ('coordinates' | 'mode' | PreviewSettingsKeySpecifier)[];
export type PreviewSettingsFieldPolicy = {
  coordinates?: FieldPolicy<any> | FieldReadFunction<any>;
  mode?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PromoteResultKeySpecifier = ('id' | 'promote' | PromoteResultKeySpecifier)[];
export type PromoteResultFieldPolicy = {
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  promote?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ProviderIdentityKeySpecifier = (
  | 'createdAt'
  | 'email'
  | 'firstName'
  | 'id'
  | 'isVerified'
  | 'lastName'
  | 'verificationStatus'
  | ProviderIdentityKeySpecifier
)[];
export type ProviderIdentityFieldPolicy = {
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  email?: FieldPolicy<any> | FieldReadFunction<any>;
  firstName?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  isVerified?: FieldPolicy<any> | FieldReadFunction<any>;
  lastName?: FieldPolicy<any> | FieldReadFunction<any>;
  verificationStatus?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ProviderIdentityConnectionKeySpecifier = (
  | 'edges'
  | 'pageInfo'
  | 'totalCount'
  | ProviderIdentityConnectionKeySpecifier
)[];
export type ProviderIdentityConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ProviderIdentityEdgeKeySpecifier = ('cursor' | 'node' | ProviderIdentityEdgeKeySpecifier)[];
export type ProviderIdentityEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type PushSubscriptionKeySpecifier = (
  | 'id'
  | 'status'
  | 'transport'
  | 'userAgent'
  | PushSubscriptionKeySpecifier
)[];
export type PushSubscriptionFieldPolicy = {
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  transport?: FieldPolicy<any> | FieldReadFunction<any>;
  userAgent?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type QueryKeySpecifier = (
  | 'activity'
  | 'actors'
  | 'auditEntries'
  | 'candidates'
  | 'config'
  | 'deletePreflight'
  | 'files'
  | 'identities'
  | 'library'
  | 'members'
  | 'mentionCandidates'
  | 'myTasks'
  | 'node'
  | 'notificationRecipients'
  | 'notifications'
  | 'plans'
  | 'post'
  | 'readMeta'
  | 'requests'
  | 'resolve'
  | 'rolePolicies'
  | 'search'
  | 'spaceActivity'
  | 'spaceEvents'
  | 'spacePosts'
  | 'spaceTags'
  | 'spaces'
  | 'subtree'
  | 'templateDefaults'
  | 'templates'
  | 'viewer'
  | 'walk'
  | QueryKeySpecifier
)[];
export type QueryFieldPolicy = {
  activity?: FieldPolicy<any> | FieldReadFunction<any>;
  actors?: FieldPolicy<any> | FieldReadFunction<any>;
  auditEntries?: FieldPolicy<any> | FieldReadFunction<any>;
  candidates?: FieldPolicy<any> | FieldReadFunction<any>;
  config?: FieldPolicy<any> | FieldReadFunction<any>;
  deletePreflight?: FieldPolicy<any> | FieldReadFunction<any>;
  files?: FieldPolicy<any> | FieldReadFunction<any>;
  identities?: FieldPolicy<any> | FieldReadFunction<any>;
  library?: FieldPolicy<any> | FieldReadFunction<any>;
  members?: FieldPolicy<any> | FieldReadFunction<any>;
  mentionCandidates?: FieldPolicy<any> | FieldReadFunction<any>;
  myTasks?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationRecipients?: FieldPolicy<any> | FieldReadFunction<any>;
  notifications?: FieldPolicy<any> | FieldReadFunction<any>;
  plans?: FieldPolicy<any> | FieldReadFunction<any>;
  post?: FieldPolicy<any> | FieldReadFunction<any>;
  readMeta?: FieldPolicy<any> | FieldReadFunction<any>;
  requests?: FieldPolicy<any> | FieldReadFunction<any>;
  resolve?: FieldPolicy<any> | FieldReadFunction<any>;
  rolePolicies?: FieldPolicy<any> | FieldReadFunction<any>;
  search?: FieldPolicy<any> | FieldReadFunction<any>;
  spaceActivity?: FieldPolicy<any> | FieldReadFunction<any>;
  spaceEvents?: FieldPolicy<any> | FieldReadFunction<any>;
  spacePosts?: FieldPolicy<any> | FieldReadFunction<any>;
  spaceTags?: FieldPolicy<any> | FieldReadFunction<any>;
  spaces?: FieldPolicy<any> | FieldReadFunction<any>;
  subtree?: FieldPolicy<any> | FieldReadFunction<any>;
  templateDefaults?: FieldPolicy<any> | FieldReadFunction<any>;
  templates?: FieldPolicy<any> | FieldReadFunction<any>;
  viewer?: FieldPolicy<any> | FieldReadFunction<any>;
  walk?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ReactionSummaryKeySpecifier = (
  | 'allowed'
  | 'emojis'
  | 'myReactionEmoji'
  | 'reactors'
  | 'total'
  | ReactionSummaryKeySpecifier
)[];
export type ReactionSummaryFieldPolicy = {
  allowed?: FieldPolicy<any> | FieldReadFunction<any>;
  emojis?: FieldPolicy<any> | FieldReadFunction<any>;
  myReactionEmoji?: FieldPolicy<any> | FieldReadFunction<any>;
  reactors?: FieldPolicy<any> | FieldReadFunction<any>;
  total?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ReactorKeySpecifier = ('actor' | 'at' | 'emoji' | ReactorKeySpecifier)[];
export type ReactorFieldPolicy = {
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  at?: FieldPolicy<any> | FieldReadFunction<any>;
  emoji?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ReadMetaEntryKeySpecifier = ('id' | 'meta' | ReadMetaEntryKeySpecifier)[];
export type ReadMetaEntryFieldPolicy = {
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  meta?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type RecentSpaceKeySpecifier = ('lastParticipatedAt' | 'space' | RecentSpaceKeySpecifier)[];
export type RecentSpaceFieldPolicy = {
  lastParticipatedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ResolveResultKeySpecifier = (
  | 'ancestors'
  | 'closestReadable'
  | 'homepage'
  | 'matchedPrefix'
  | 'node'
  | 'remainder'
  | 'space'
  | 'state'
  | ResolveResultKeySpecifier
)[];
export type ResolveResultFieldPolicy = {
  ancestors?: FieldPolicy<any> | FieldReadFunction<any>;
  closestReadable?: FieldPolicy<any> | FieldReadFunction<any>;
  homepage?: FieldPolicy<any> | FieldReadFunction<any>;
  matchedPrefix?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  remainder?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
  state?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type RolePolicyKeySpecifier = (
  | 'actorType'
  | 'entryModes'
  | 'holders'
  | 'maxHolders'
  | 'minHolders'
  | 'role'
  | RolePolicyKeySpecifier
)[];
export type RolePolicyFieldPolicy = {
  actorType?: FieldPolicy<any> | FieldReadFunction<any>;
  entryModes?: FieldPolicy<any> | FieldReadFunction<any>;
  holders?: FieldPolicy<any> | FieldReadFunction<any>;
  maxHolders?: FieldPolicy<any> | FieldReadFunction<any>;
  minHolders?: FieldPolicy<any> | FieldReadFunction<any>;
  role?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type RoomKeySpecifier = (
  | 'can'
  | 'entityType'
  | 'id'
  | 'kind'
  | 'lastMessageAt'
  | 'messageCount'
  | RoomKeySpecifier
)[];
export type RoomFieldPolicy = {
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  lastMessageAt?: FieldPolicy<any> | FieldReadFunction<any>;
  messageCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type RoomCanKeySpecifier = ('createMessage' | 'deleteAny' | 'react' | RoomCanKeySpecifier)[];
export type RoomCanFieldPolicy = {
  createMessage?: FieldPolicy<any> | FieldReadFunction<any>;
  deleteAny?: FieldPolicy<any> | FieldReadFunction<any>;
  react?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SearchBucketKeySpecifier = ('category' | 'cursor' | 'hits' | 'total' | SearchBucketKeySpecifier)[];
export type SearchBucketFieldPolicy = {
  category?: FieldPolicy<any> | FieldReadFunction<any>;
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  hits?: FieldPolicy<any> | FieldReadFunction<any>;
  total?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SearchHitKeySpecifier = (
  | 'matched'
  | 'node'
  | 'parentPost'
  | 'room'
  | 'score'
  | 'snippet'
  | 'space'
  | SearchHitKeySpecifier
)[];
export type SearchHitFieldPolicy = {
  matched?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
  parentPost?: FieldPolicy<any> | FieldReadFunction<any>;
  room?: FieldPolicy<any> | FieldReadFunction<any>;
  score?: FieldPolicy<any> | FieldReadFunction<any>;
  snippet?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SecondFactorRequirementKeySpecifier = (
  | 'covered'
  | 'deadline'
  | 'satisfied'
  | 'secondWayNeeded'
  | SecondFactorRequirementKeySpecifier
)[];
export type SecondFactorRequirementFieldPolicy = {
  covered?: FieldPolicy<any> | FieldReadFunction<any>;
  deadline?: FieldPolicy<any> | FieldReadFunction<any>;
  satisfied?: FieldPolicy<any> | FieldReadFunction<any>;
  secondWayNeeded?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SentryConfigKeySpecifier = (
  | 'enabled'
  | 'endpoint'
  | 'environment'
  | 'submitPII'
  | SentryConfigKeySpecifier
)[];
export type SentryConfigFieldPolicy = {
  enabled?: FieldPolicy<any> | FieldReadFunction<any>;
  endpoint?: FieldPolicy<any> | FieldReadFunction<any>;
  environment?: FieldPolicy<any> | FieldReadFunction<any>;
  submitPII?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SessionInfoKeySpecifier = (
  | 'authMethods'
  | 'authenticated'
  | 'fresh'
  | 'issuedAt'
  | SessionInfoKeySpecifier
)[];
export type SessionInfoFieldPolicy = {
  authMethods?: FieldPolicy<any> | FieldReadFunction<any>;
  authenticated?: FieldPolicy<any> | FieldReadFunction<any>;
  fresh?: FieldPolicy<any> | FieldReadFunction<any>;
  issuedAt?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SignatureSessionKeySpecifier = (
  | 'attestation'
  | 'expiresAt'
  | 'preview'
  | 'redirectUrl'
  | SignatureSessionKeySpecifier
)[];
export type SignatureSessionFieldPolicy = {
  attestation?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  preview?: FieldPolicy<any> | FieldReadFunction<any>;
  redirectUrl?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpaceKeySpecifier = (
  | 'about'
  | 'activityScore'
  | 'applicationForm'
  | 'audience'
  | 'can'
  | 'classifications'
  | 'createdAt'
  | 'curated'
  | 'currentStage'
  | 'depth'
  | 'entitlements'
  | 'entityType'
  | 'guidelines'
  | 'handle'
  | 'host'
  | 'id'
  | 'isContentPublic'
  | 'kind'
  | 'lastActivityAt'
  | 'leads'
  | 'links'
  | 'memberCount'
  | 'membership'
  | 'parent'
  | 'pinned'
  | 'planAssignments'
  | 'promote'
  | 'settings'
  | 'sortOrder'
  | 'stagePolicy'
  | 'stages'
  | 'status'
  | 'storage'
  | 'subdomain'
  | 'subspaces'
  | 'tags'
  | 'templateCount'
  | 'url'
  | 'videoCallUrl'
  | SpaceKeySpecifier
)[];
export type SpaceFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  activityScore?: FieldPolicy<any> | FieldReadFunction<any>;
  applicationForm?: FieldPolicy<any> | FieldReadFunction<any>;
  audience?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  classifications?: FieldPolicy<any> | FieldReadFunction<any>;
  createdAt?: FieldPolicy<any> | FieldReadFunction<any>;
  curated?: FieldPolicy<any> | FieldReadFunction<any>;
  currentStage?: FieldPolicy<any> | FieldReadFunction<any>;
  depth?: FieldPolicy<any> | FieldReadFunction<any>;
  entitlements?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  guidelines?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  host?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  isContentPublic?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  lastActivityAt?: FieldPolicy<any> | FieldReadFunction<any>;
  leads?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  memberCount?: FieldPolicy<any> | FieldReadFunction<any>;
  membership?: FieldPolicy<any> | FieldReadFunction<any>;
  parent?: FieldPolicy<any> | FieldReadFunction<any>;
  pinned?: FieldPolicy<any> | FieldReadFunction<any>;
  planAssignments?: FieldPolicy<any> | FieldReadFunction<any>;
  promote?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
  stagePolicy?: FieldPolicy<any> | FieldReadFunction<any>;
  stages?: FieldPolicy<any> | FieldReadFunction<any>;
  status?: FieldPolicy<any> | FieldReadFunction<any>;
  storage?: FieldPolicy<any> | FieldReadFunction<any>;
  subdomain?: FieldPolicy<any> | FieldReadFunction<any>;
  subspaces?: FieldPolicy<any> | FieldReadFunction<any>;
  tags?: FieldPolicy<any> | FieldReadFunction<any>;
  templateCount?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
  videoCallUrl?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpaceCanKeySpecifier = (
  | 'apply'
  | 'archive'
  | 'createDocument'
  | 'createEvent'
  | 'createPost'
  | 'createSubspace'
  | 'delete'
  | 'invite'
  | 'join'
  | 'manageMembers'
  | 'manageStages'
  | 'manageTemplates'
  | 'privileges'
  | 'read'
  | 'readActivity'
  | 'saveAsTemplate'
  | 'update'
  | 'upload'
  | SpaceCanKeySpecifier
)[];
export type SpaceCanFieldPolicy = {
  apply?: FieldPolicy<any> | FieldReadFunction<any>;
  archive?: FieldPolicy<any> | FieldReadFunction<any>;
  createDocument?: FieldPolicy<any> | FieldReadFunction<any>;
  createEvent?: FieldPolicy<any> | FieldReadFunction<any>;
  createPost?: FieldPolicy<any> | FieldReadFunction<any>;
  createSubspace?: FieldPolicy<any> | FieldReadFunction<any>;
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
  invite?: FieldPolicy<any> | FieldReadFunction<any>;
  join?: FieldPolicy<any> | FieldReadFunction<any>;
  manageMembers?: FieldPolicy<any> | FieldReadFunction<any>;
  manageStages?: FieldPolicy<any> | FieldReadFunction<any>;
  manageTemplates?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
  read?: FieldPolicy<any> | FieldReadFunction<any>;
  readActivity?: FieldPolicy<any> | FieldReadFunction<any>;
  saveAsTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  update?: FieldPolicy<any> | FieldReadFunction<any>;
  upload?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpaceConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | SpaceConnectionKeySpecifier)[];
export type SpaceConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpaceEdgeKeySpecifier = ('cursor' | 'node' | SpaceEdgeKeySpecifier)[];
export type SpaceEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpaceMembershipKeySpecifier = ('joinedAt' | 'roles' | 'space' | SpaceMembershipKeySpecifier)[];
export type SpaceMembershipFieldPolicy = {
  joinedAt?: FieldPolicy<any> | FieldReadFunction<any>;
  roles?: FieldPolicy<any> | FieldReadFunction<any>;
  space?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpaceUnreadCountKeySpecifier = ('count' | 'spaceId' | SpaceUnreadCountKeySpecifier)[];
export type SpaceUnreadCountFieldPolicy = {
  count?: FieldPolicy<any> | FieldReadFunction<any>;
  spaceId?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SpacesContentKeySpecifier = (
  | 'hasHiddenSpaces'
  | 'selectedIds'
  | 'settings'
  | 'spaces'
  | SpacesContentKeySpecifier
)[];
export type SpacesContentFieldPolicy = {
  hasHiddenSpaces?: FieldPolicy<any> | FieldReadFunction<any>;
  selectedIds?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  spaces?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type StageKeySpecifier = (
  | 'defaultTemplate'
  | 'description'
  | 'id'
  | 'name'
  | 'settings'
  | 'sortOrder'
  | StageKeySpecifier
)[];
export type StageFieldPolicy = {
  defaultTemplate?: FieldPolicy<any> | FieldReadFunction<any>;
  description?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  sortOrder?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type StagePolicyKeySpecifier = ('max' | 'min' | 'protectedFirst' | StagePolicyKeySpecifier)[];
export type StagePolicyFieldPolicy = {
  max?: FieldPolicy<any> | FieldReadFunction<any>;
  min?: FieldPolicy<any> | FieldReadFunction<any>;
  protectedFirst?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type StorageCanKeySpecifier = ('upload' | StorageCanKeySpecifier)[];
export type StorageCanFieldPolicy = {
  upload?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type StorageLimitsKeySpecifier = ('allowedMime' | 'maxFileSize' | StorageLimitsKeySpecifier)[];
export type StorageLimitsFieldPolicy = {
  allowedMime?: FieldPolicy<any> | FieldReadFunction<any>;
  maxFileSize?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type StorageSummaryKeySpecifier = (
  | 'allowedMimeTypes'
  | 'can'
  | 'maxFileSize'
  | 'quotaBytes'
  | 'usedBytes'
  | StorageSummaryKeySpecifier
)[];
export type StorageSummaryFieldPolicy = {
  allowedMimeTypes?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  maxFileSize?: FieldPolicy<any> | FieldReadFunction<any>;
  quotaBytes?: FieldPolicy<any> | FieldReadFunction<any>;
  usedBytes?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type SubscriptionKeySpecifier = (
  | 'activityCreated'
  | 'forumDiscussionCreated'
  | 'notificationsUnreadCount'
  | 'postChanged'
  | 'responseCreated'
  | SubscriptionKeySpecifier
)[];
export type SubscriptionFieldPolicy = {
  activityCreated?: FieldPolicy<any> | FieldReadFunction<any>;
  forumDiscussionCreated?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationsUnreadCount?: FieldPolicy<any> | FieldReadFunction<any>;
  postChanged?: FieldPolicy<any> | FieldReadFunction<any>;
  responseCreated?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TagCountKeySpecifier = ('count' | 'tag' | TagCountKeySpecifier)[];
export type TagCountFieldPolicy = {
  count?: FieldPolicy<any> | FieldReadFunction<any>;
  tag?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TaskBoardContentKeySpecifier = (
  | 'columns'
  | 'framing'
  | 'framingKind'
  | 'tasks'
  | TaskBoardContentKeySpecifier
)[];
export type TaskBoardContentFieldPolicy = {
  columns?: FieldPolicy<any> | FieldReadFunction<any>;
  framing?: FieldPolicy<any> | FieldReadFunction<any>;
  framingKind?: FieldPolicy<any> | FieldReadFunction<any>;
  tasks?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TemplateKeySpecifier = (
  | 'about'
  | 'body'
  | 'can'
  | 'documents'
  | 'entityType'
  | 'handle'
  | 'id'
  | 'kind'
  | 'provider'
  | 'ready'
  | 'scope'
  | 'settings'
  | 'tags'
  | 'url'
  | TemplateKeySpecifier
)[];
export type TemplateFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  body?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  documents?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  kind?: FieldPolicy<any> | FieldReadFunction<any>;
  provider?: FieldPolicy<any> | FieldReadFunction<any>;
  ready?: FieldPolicy<any> | FieldReadFunction<any>;
  scope?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  tags?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TemplateCanKeySpecifier = ('delete' | 'privileges' | 'read' | 'update' | 'use' | TemplateCanKeySpecifier)[];
export type TemplateCanFieldPolicy = {
  delete?: FieldPolicy<any> | FieldReadFunction<any>;
  privileges?: FieldPolicy<any> | FieldReadFunction<any>;
  read?: FieldPolicy<any> | FieldReadFunction<any>;
  update?: FieldPolicy<any> | FieldReadFunction<any>;
  use?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TemplateConnectionKeySpecifier = ('edges' | 'pageInfo' | 'totalCount' | TemplateConnectionKeySpecifier)[];
export type TemplateConnectionFieldPolicy = {
  edges?: FieldPolicy<any> | FieldReadFunction<any>;
  pageInfo?: FieldPolicy<any> | FieldReadFunction<any>;
  totalCount?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TemplateDefaultKeySpecifier = ('slot' | 'stage' | 'template' | TemplateDefaultKeySpecifier)[];
export type TemplateDefaultFieldPolicy = {
  slot?: FieldPolicy<any> | FieldReadFunction<any>;
  stage?: FieldPolicy<any> | FieldReadFunction<any>;
  template?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TemplateEdgeKeySpecifier = ('cursor' | 'node' | TemplateEdgeKeySpecifier)[];
export type TemplateEdgeFieldPolicy = {
  cursor?: FieldPolicy<any> | FieldReadFunction<any>;
  node?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type TypeCountKeySpecifier = ('count' | 'type' | TypeCountKeySpecifier)[];
export type TypeCountFieldPolicy = {
  count?: FieldPolicy<any> | FieldReadFunction<any>;
  type?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type UnreadCountsKeySpecifier = ('byCategory' | 'bySpace' | 'notifications' | UnreadCountsKeySpecifier)[];
export type UnreadCountsFieldPolicy = {
  byCategory?: FieldPolicy<any> | FieldReadFunction<any>;
  bySpace?: FieldPolicy<any> | FieldReadFunction<any>;
  notifications?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type UploadTokenKeySpecifier = (
  | 'allowedMime'
  | 'expiresAt'
  | 'maxSize'
  | 'token'
  | 'url'
  | UploadTokenKeySpecifier
)[];
export type UploadTokenFieldPolicy = {
  allowedMime?: FieldPolicy<any> | FieldReadFunction<any>;
  expiresAt?: FieldPolicy<any> | FieldReadFunction<any>;
  maxSize?: FieldPolicy<any> | FieldReadFunction<any>;
  token?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type UserKeySpecifier = (
  | 'about'
  | 'account'
  | 'actorType'
  | 'apiKeys'
  | 'assistantCapabilities'
  | 'can'
  | 'credentialTypes'
  | 'email'
  | 'entityType'
  | 'firstName'
  | 'handle'
  | 'hosted'
  | 'id'
  | 'keywords'
  | 'lastName'
  | 'links'
  | 'memberships'
  | 'notificationPrefs'
  | 'oidcProviders'
  | 'organizations'
  | 'phone'
  | 'settings'
  | 'skills'
  | 'url'
  | UserKeySpecifier
)[];
export type UserFieldPolicy = {
  about?: FieldPolicy<any> | FieldReadFunction<any>;
  account?: FieldPolicy<any> | FieldReadFunction<any>;
  actorType?: FieldPolicy<any> | FieldReadFunction<any>;
  apiKeys?: FieldPolicy<any> | FieldReadFunction<any>;
  assistantCapabilities?: FieldPolicy<any> | FieldReadFunction<any>;
  can?: FieldPolicy<any> | FieldReadFunction<any>;
  credentialTypes?: FieldPolicy<any> | FieldReadFunction<any>;
  email?: FieldPolicy<any> | FieldReadFunction<any>;
  entityType?: FieldPolicy<any> | FieldReadFunction<any>;
  firstName?: FieldPolicy<any> | FieldReadFunction<any>;
  handle?: FieldPolicy<any> | FieldReadFunction<any>;
  hosted?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  keywords?: FieldPolicy<any> | FieldReadFunction<any>;
  lastName?: FieldPolicy<any> | FieldReadFunction<any>;
  links?: FieldPolicy<any> | FieldReadFunction<any>;
  memberships?: FieldPolicy<any> | FieldReadFunction<any>;
  notificationPrefs?: FieldPolicy<any> | FieldReadFunction<any>;
  oidcProviders?: FieldPolicy<any> | FieldReadFunction<any>;
  organizations?: FieldPolicy<any> | FieldReadFunction<any>;
  phone?: FieldPolicy<any> | FieldReadFunction<any>;
  settings?: FieldPolicy<any> | FieldReadFunction<any>;
  skills?: FieldPolicy<any> | FieldReadFunction<any>;
  url?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ViewerKeySpecifier = (
  | 'account'
  | 'actor'
  | 'apiKeys'
  | 'homeSpace'
  | 'id'
  | 'language'
  | 'matrix'
  | 'pageStatus'
  | 'pendingApplications'
  | 'pendingInvitations'
  | 'platformPrivileges'
  | 'platformRoles'
  | 'pushSubscriptions'
  | 'recentSpaces'
  | 'secondFactorRequirement'
  | 'session'
  | 'unread'
  | ViewerKeySpecifier
)[];
export type ViewerFieldPolicy = {
  account?: FieldPolicy<any> | FieldReadFunction<any>;
  actor?: FieldPolicy<any> | FieldReadFunction<any>;
  apiKeys?: FieldPolicy<any> | FieldReadFunction<any>;
  homeSpace?: FieldPolicy<any> | FieldReadFunction<any>;
  id?: FieldPolicy<any> | FieldReadFunction<any>;
  language?: FieldPolicy<any> | FieldReadFunction<any>;
  matrix?: FieldPolicy<any> | FieldReadFunction<any>;
  pageStatus?: FieldPolicy<any> | FieldReadFunction<any>;
  pendingApplications?: FieldPolicy<any> | FieldReadFunction<any>;
  pendingInvitations?: FieldPolicy<any> | FieldReadFunction<any>;
  platformPrivileges?: FieldPolicy<any> | FieldReadFunction<any>;
  platformRoles?: FieldPolicy<any> | FieldReadFunction<any>;
  pushSubscriptions?: FieldPolicy<any> | FieldReadFunction<any>;
  recentSpaces?: FieldPolicy<any> | FieldReadFunction<any>;
  secondFactorRequirement?: FieldPolicy<any> | FieldReadFunction<any>;
  session?: FieldPolicy<any> | FieldReadFunction<any>;
  unread?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type ViewerPageStatusKeySpecifier = (
  | 'pendingApplications'
  | 'pendingInvitations'
  | 'secondFactorRequirement'
  | 'unread'
  | ViewerPageStatusKeySpecifier
)[];
export type ViewerPageStatusFieldPolicy = {
  pendingApplications?: FieldPolicy<any> | FieldReadFunction<any>;
  pendingInvitations?: FieldPolicy<any> | FieldReadFunction<any>;
  secondFactorRequirement?: FieldPolicy<any> | FieldReadFunction<any>;
  unread?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type VisualConstraintKeySpecifier = (
  | 'allowedTypes'
  | 'aspectRatio'
  | 'maxAspectRatio'
  | 'maxHeight'
  | 'maxWidth'
  | 'minAspectRatio'
  | 'minHeight'
  | 'minWidth'
  | 'name'
  | VisualConstraintKeySpecifier
)[];
export type VisualConstraintFieldPolicy = {
  allowedTypes?: FieldPolicy<any> | FieldReadFunction<any>;
  aspectRatio?: FieldPolicy<any> | FieldReadFunction<any>;
  maxAspectRatio?: FieldPolicy<any> | FieldReadFunction<any>;
  maxHeight?: FieldPolicy<any> | FieldReadFunction<any>;
  maxWidth?: FieldPolicy<any> | FieldReadFunction<any>;
  minAspectRatio?: FieldPolicy<any> | FieldReadFunction<any>;
  minHeight?: FieldPolicy<any> | FieldReadFunction<any>;
  minWidth?: FieldPolicy<any> | FieldReadFunction<any>;
  name?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type WithheldRoleKeySpecifier = ('reason' | 'role' | WithheldRoleKeySpecifier)[];
export type WithheldRoleFieldPolicy = {
  reason?: FieldPolicy<any> | FieldReadFunction<any>;
  role?: FieldPolicy<any> | FieldReadFunction<any>;
};
export type StrictTypedTypePolicies = {
  About?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AboutKeySpecifier | (() => undefined | AboutKeySpecifier);
    fields?: AboutFieldPolicy;
  };
  AboutFacet?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AboutFacetKeySpecifier | (() => undefined | AboutFacetKeySpecifier);
    fields?: AboutFacetFieldPolicy;
  };
  AccessInspection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AccessInspectionKeySpecifier | (() => undefined | AccessInspectionKeySpecifier);
    fields?: AccessInspectionFieldPolicy;
  };
  AccountSummary?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AccountSummaryKeySpecifier | (() => undefined | AccountSummaryKeySpecifier);
    fields?: AccountSummaryFieldPolicy;
  };
  Activity?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActivityKeySpecifier | (() => undefined | ActivityKeySpecifier);
    fields?: ActivityFieldPolicy;
  };
  ActivityConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActivityConnectionKeySpecifier | (() => undefined | ActivityConnectionKeySpecifier);
    fields?: ActivityConnectionFieldPolicy;
  };
  ActivityEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActivityEdgeKeySpecifier | (() => undefined | ActivityEdgeKeySpecifier);
    fields?: ActivityEdgeFieldPolicy;
  };
  ActivityKindInfo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActivityKindInfoKeySpecifier | (() => undefined | ActivityKindInfoKeySpecifier);
    fields?: ActivityKindInfoFieldPolicy;
  };
  Actor?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActorKeySpecifier | (() => undefined | ActorKeySpecifier);
    fields?: ActorFieldPolicy;
  };
  ActorCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActorCanKeySpecifier | (() => undefined | ActorCanKeySpecifier);
    fields?: ActorCanFieldPolicy;
  };
  ActorConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActorConnectionKeySpecifier | (() => undefined | ActorConnectionKeySpecifier);
    fields?: ActorConnectionFieldPolicy;
  };
  ActorEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ActorEdgeKeySpecifier | (() => undefined | ActorEdgeKeySpecifier);
    fields?: ActorEdgeFieldPolicy;
  };
  AdminEmailChangeResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AdminEmailChangeResultKeySpecifier | (() => undefined | AdminEmailChangeResultKeySpecifier);
    fields?: AdminEmailChangeResultFieldPolicy;
  };
  AdminResetUserSecondFactorResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | AdminResetUserSecondFactorResultKeySpecifier
      | (() => undefined | AdminResetUserSecondFactorResultKeySpecifier);
    fields?: AdminResetUserSecondFactorResultFieldPolicy;
  };
  Agent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AgentKeySpecifier | (() => undefined | AgentKeySpecifier);
    fields?: AgentFieldPolicy;
  };
  AgentModelCard?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AgentModelCardKeySpecifier | (() => undefined | AgentModelCardKeySpecifier);
    fields?: AgentModelCardFieldPolicy;
  };
  AgentModelCardFlag?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AgentModelCardFlagKeySpecifier | (() => undefined | AgentModelCardFlagKeySpecifier);
    fields?: AgentModelCardFlagFieldPolicy;
  };
  AgentModelCardMonitoring?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AgentModelCardMonitoringKeySpecifier | (() => undefined | AgentModelCardMonitoringKeySpecifier);
    fields?: AgentModelCardMonitoringFieldPolicy;
  };
  AgentModelCardSpaceUsage?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AgentModelCardSpaceUsageKeySpecifier | (() => undefined | AgentModelCardSpaceUsageKeySpecifier);
    fields?: AgentModelCardSpaceUsageFieldPolicy;
  };
  AiEngine?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AiEngineKeySpecifier | (() => undefined | AiEngineKeySpecifier);
    fields?: AiEngineFieldPolicy;
  };
  ApiKey?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ApiKeyKeySpecifier | (() => undefined | ApiKeyKeySpecifier);
    fields?: ApiKeyFieldPolicy;
  };
  ApmConfig?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ApmConfigKeySpecifier | (() => undefined | ApmConfigKeySpecifier);
    fields?: ApmConfigFieldPolicy;
  };
  Attestation?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AttestationKeySpecifier | (() => undefined | AttestationKeySpecifier);
    fields?: AttestationFieldPolicy;
  };
  AuditEntry?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AuditEntryKeySpecifier | (() => undefined | AuditEntryKeySpecifier);
    fields?: AuditEntryFieldPolicy;
  };
  AuditEntryConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AuditEntryConnectionKeySpecifier | (() => undefined | AuditEntryConnectionKeySpecifier);
    fields?: AuditEntryConnectionFieldPolicy;
  };
  AuditEntryEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AuditEntryEdgeKeySpecifier | (() => undefined | AuditEntryEdgeKeySpecifier);
    fields?: AuditEntryEdgeFieldPolicy;
  };
  AuthorizationProof?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | AuthorizationProofKeySpecifier | (() => undefined | AuthorizationProofKeySpecifier);
    fields?: AuthorizationProofFieldPolicy;
  };
  BlueprintOmission?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | BlueprintOmissionKeySpecifier | (() => undefined | BlueprintOmissionKeySpecifier);
    fields?: BlueprintOmissionFieldPolicy;
  };
  BlueprintResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | BlueprintResultKeySpecifier | (() => undefined | BlueprintResultKeySpecifier);
    fields?: BlueprintResultFieldPolicy;
  };
  CalendarLink?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | CalendarLinkKeySpecifier | (() => undefined | CalendarLinkKeySpecifier);
    fields?: CalendarLinkFieldPolicy;
  };
  CanCreate?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | CanCreateKeySpecifier | (() => undefined | CanCreateKeySpecifier);
    fields?: CanCreateFieldPolicy;
  };
  Capability?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | CapabilityKeySpecifier | (() => undefined | CapabilityKeySpecifier);
    fields?: CapabilityFieldPolicy;
  };
  CatalogCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | CatalogCanKeySpecifier | (() => undefined | CatalogCanKeySpecifier);
    fields?: CatalogCanFieldPolicy;
  };
  CategoryCount?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | CategoryCountKeySpecifier | (() => undefined | CategoryCountKeySpecifier);
    fields?: CategoryCountFieldPolicy;
  };
  Choice?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ChoiceKeySpecifier | (() => undefined | ChoiceKeySpecifier);
    fields?: ChoiceFieldPolicy;
  };
  ChoiceSetRef?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ChoiceSetRefKeySpecifier | (() => undefined | ChoiceSetRefKeySpecifier);
    fields?: ChoiceSetRefFieldPolicy;
  };
  Classification?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ClassificationKeySpecifier | (() => undefined | ClassificationKeySpecifier);
    fields?: ClassificationFieldPolicy;
  };
  Config?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigKeySpecifier | (() => undefined | ConfigKeySpecifier);
    fields?: ConfigFieldPolicy;
  };
  ConfigAuthentication?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigAuthenticationKeySpecifier | (() => undefined | ConfigAuthenticationKeySpecifier);
    fields?: ConfigAuthenticationFieldPolicy;
  };
  ConfigGeo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigGeoKeySpecifier | (() => undefined | ConfigGeoKeySpecifier);
    fields?: ConfigGeoFieldPolicy;
  };
  ConfigLink?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigLinkKeySpecifier | (() => undefined | ConfigLinkKeySpecifier);
    fields?: ConfigLinkFieldPolicy;
  };
  ConfigMatrix?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigMatrixKeySpecifier | (() => undefined | ConfigMatrixKeySpecifier);
    fields?: ConfigMatrixFieldPolicy;
  };
  ConfigPointers?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigPointersKeySpecifier | (() => undefined | ConfigPointersKeySpecifier);
    fields?: ConfigPointersFieldPolicy;
  };
  ConfigTelemetry?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigTelemetryKeySpecifier | (() => undefined | ConfigTelemetryKeySpecifier);
    fields?: ConfigTelemetryFieldPolicy;
  };
  ConfigVersions?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ConfigVersionsKeySpecifier | (() => undefined | ConfigVersionsKeySpecifier);
    fields?: ConfigVersionsFieldPolicy;
  };
  ContributorDetail?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ContributorDetailKeySpecifier | (() => undefined | ContributorDetailKeySpecifier);
    fields?: ContributorDetailFieldPolicy;
  };
  ContributorsContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ContributorsContentKeySpecifier | (() => undefined | ContributorsContentKeySpecifier);
    fields?: ContributorsContentFieldPolicy;
  };
  CuratedItem?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | CuratedItemKeySpecifier | (() => undefined | CuratedItemKeySpecifier);
    fields?: CuratedItemFieldPolicy;
  };
  DeleteBlocker?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DeleteBlockerKeySpecifier | (() => undefined | DeleteBlockerKeySpecifier);
    fields?: DeleteBlockerFieldPolicy;
  };
  DeleteBlockerSample?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DeleteBlockerSampleKeySpecifier | (() => undefined | DeleteBlockerSampleKeySpecifier);
    fields?: DeleteBlockerSampleFieldPolicy;
  };
  DeletePreflight?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DeletePreflightKeySpecifier | (() => undefined | DeletePreflightKeySpecifier);
    fields?: DeletePreflightFieldPolicy;
  };
  DeleteResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DeleteResultKeySpecifier | (() => undefined | DeleteResultKeySpecifier);
    fields?: DeleteResultFieldPolicy;
  };
  Document?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DocumentKeySpecifier | (() => undefined | DocumentKeySpecifier);
    fields?: DocumentFieldPolicy;
  };
  DocumentCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DocumentCanKeySpecifier | (() => undefined | DocumentCanKeySpecifier);
    fields?: DocumentCanFieldPolicy;
  };
  DocumentContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DocumentContentKeySpecifier | (() => undefined | DocumentContentKeySpecifier);
    fields?: DocumentContentFieldPolicy;
  };
  DocumentSession?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | DocumentSessionKeySpecifier | (() => undefined | DocumentSessionKeySpecifier);
    fields?: DocumentSessionFieldPolicy;
  };
  Entitlement?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | EntitlementKeySpecifier | (() => undefined | EntitlementKeySpecifier);
    fields?: EntitlementFieldPolicy;
  };
  EntitlementAvailability?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | EntitlementAvailabilityKeySpecifier | (() => undefined | EntitlementAvailabilityKeySpecifier);
    fields?: EntitlementAvailabilityFieldPolicy;
  };
  EntitlementCreationKind?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | EntitlementCreationKindKeySpecifier | (() => undefined | EntitlementCreationKindKeySpecifier);
    fields?: EntitlementCreationKindFieldPolicy;
  };
  EntitlementInfo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | EntitlementInfoKeySpecifier | (() => undefined | EntitlementInfoKeySpecifier);
    fields?: EntitlementInfoFieldPolicy;
  };
  EventContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | EventContentKeySpecifier | (() => undefined | EventContentKeySpecifier);
    fields?: EventContentFieldPolicy;
  };
  File?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FileKeySpecifier | (() => undefined | FileKeySpecifier);
    fields?: FileFieldPolicy;
  };
  FileCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FileCanKeySpecifier | (() => undefined | FileCanKeySpecifier);
    fields?: FileCanFieldPolicy;
  };
  FileConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FileConnectionKeySpecifier | (() => undefined | FileConnectionKeySpecifier);
    fields?: FileConnectionFieldPolicy;
  };
  FileEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FileEdgeKeySpecifier | (() => undefined | FileEdgeKeySpecifier);
    fields?: FileEdgeFieldPolicy;
  };
  FileRef?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FileRefKeySpecifier | (() => undefined | FileRefKeySpecifier);
    fields?: FileRefFieldPolicy;
  };
  FormContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FormContentKeySpecifier | (() => undefined | FormContentKeySpecifier);
    fields?: FormContentFieldPolicy;
  };
  FormResponseContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | FormResponseContentKeySpecifier | (() => undefined | FormResponseContentKeySpecifier);
    fields?: FormResponseContentFieldPolicy;
  };
  Forum?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ForumKeySpecifier | (() => undefined | ForumKeySpecifier);
    fields?: ForumFieldPolicy;
  };
  ForumCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ForumCanKeySpecifier | (() => undefined | ForumCanKeySpecifier);
    fields?: ForumCanFieldPolicy;
  };
  ForumCategory?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ForumCategoryKeySpecifier | (() => undefined | ForumCategoryKeySpecifier);
    fields?: ForumCategoryFieldPolicy;
  };
  GalleryContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | GalleryContentKeySpecifier | (() => undefined | GalleryContentKeySpecifier);
    fields?: GalleryContentFieldPolicy;
  };
  GenericActor?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | GenericActorKeySpecifier | (() => undefined | GenericActorKeySpecifier);
    fields?: GenericActorFieldPolicy;
  };
  GenericNode?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | GenericNodeKeySpecifier | (() => undefined | GenericNodeKeySpecifier);
    fields?: GenericNodeFieldPolicy;
  };
  HostedResources?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | HostedResourcesKeySpecifier | (() => undefined | HostedResourcesKeySpecifier);
    fields?: HostedResourcesFieldPolicy;
  };
  HubSelection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | HubSelectionKeySpecifier | (() => undefined | HubSelectionKeySpecifier);
    fields?: HubSelectionFieldPolicy;
  };
  InnovationHub?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | InnovationHubKeySpecifier | (() => undefined | InnovationHubKeySpecifier);
    fields?: InnovationHubFieldPolicy;
  };
  InnovationPack?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | InnovationPackKeySpecifier | (() => undefined | InnovationPackKeySpecifier);
    fields?: InnovationPackFieldPolicy;
  };
  InviteOutcome?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | InviteOutcomeKeySpecifier | (() => undefined | InviteOutcomeKeySpecifier);
    fields?: InviteOutcomeFieldPolicy;
  };
  JoiningSpace?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | JoiningSpaceKeySpecifier | (() => undefined | JoiningSpaceKeySpecifier);
    fields?: JoiningSpaceFieldPolicy;
  };
  Link?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | LinkKeySpecifier | (() => undefined | LinkKeySpecifier);
    fields?: LinkFieldPolicy;
  };
  LinkContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | LinkContentKeySpecifier | (() => undefined | LinkContentKeySpecifier);
    fields?: LinkContentFieldPolicy;
  };
  MatrixAccess?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MatrixAccessKeySpecifier | (() => undefined | MatrixAccessKeySpecifier);
    fields?: MatrixAccessFieldPolicy;
  };
  Member?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MemberKeySpecifier | (() => undefined | MemberKeySpecifier);
    fields?: MemberFieldPolicy;
  };
  MemberConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MemberConnectionKeySpecifier | (() => undefined | MemberConnectionKeySpecifier);
    fields?: MemberConnectionFieldPolicy;
  };
  MemberEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MemberEdgeKeySpecifier | (() => undefined | MemberEdgeKeySpecifier);
    fields?: MemberEdgeFieldPolicy;
  };
  Membership?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MembershipKeySpecifier | (() => undefined | MembershipKeySpecifier);
    fields?: MembershipFieldPolicy;
  };
  MembershipRequest?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MembershipRequestKeySpecifier | (() => undefined | MembershipRequestKeySpecifier);
    fields?: MembershipRequestFieldPolicy;
  };
  MembershipRequestConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | MembershipRequestConnectionKeySpecifier
      | (() => undefined | MembershipRequestConnectionKeySpecifier);
    fields?: MembershipRequestConnectionFieldPolicy;
  };
  MembershipRequestEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MembershipRequestEdgeKeySpecifier | (() => undefined | MembershipRequestEdgeKeySpecifier);
    fields?: MembershipRequestEdgeFieldPolicy;
  };
  MembershipResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MembershipResultKeySpecifier | (() => undefined | MembershipResultKeySpecifier);
    fields?: MembershipResultFieldPolicy;
  };
  MintedKey?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MintedKeyKeySpecifier | (() => undefined | MintedKeyKeySpecifier);
    fields?: MintedKeyFieldPolicy;
  };
  MovePostResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MovePostResultKeySpecifier | (() => undefined | MovePostResultKeySpecifier);
    fields?: MovePostResultFieldPolicy;
  };
  Mutation?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | MutationKeySpecifier | (() => undefined | MutationKeySpecifier);
    fields?: MutationFieldPolicy;
  };
  Node?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NodeKeySpecifier | (() => undefined | NodeKeySpecifier);
    fields?: NodeFieldPolicy;
  };
  NodeConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NodeConnectionKeySpecifier | (() => undefined | NodeConnectionKeySpecifier);
    fields?: NodeConnectionFieldPolicy;
  };
  NodeEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NodeEdgeKeySpecifier | (() => undefined | NodeEdgeKeySpecifier);
    fields?: NodeEdgeFieldPolicy;
  };
  Notification?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NotificationKeySpecifier | (() => undefined | NotificationKeySpecifier);
    fields?: NotificationFieldPolicy;
  };
  NotificationConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NotificationConnectionKeySpecifier | (() => undefined | NotificationConnectionKeySpecifier);
    fields?: NotificationConnectionFieldPolicy;
  };
  NotificationDebounce?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NotificationDebounceKeySpecifier | (() => undefined | NotificationDebounceKeySpecifier);
    fields?: NotificationDebounceFieldPolicy;
  };
  NotificationEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NotificationEdgeKeySpecifier | (() => undefined | NotificationEdgeKeySpecifier);
    fields?: NotificationEdgeFieldPolicy;
  };
  NotificationKindInfo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | NotificationKindInfoKeySpecifier | (() => undefined | NotificationKindInfoKeySpecifier);
    fields?: NotificationKindInfoFieldPolicy;
  };
  NotificationRecipientFace?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | NotificationRecipientFaceKeySpecifier
      | (() => undefined | NotificationRecipientFaceKeySpecifier);
    fields?: NotificationRecipientFaceFieldPolicy;
  };
  NotificationRecipientResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | NotificationRecipientResultKeySpecifier
      | (() => undefined | NotificationRecipientResultKeySpecifier);
    fields?: NotificationRecipientResultFieldPolicy;
  };
  OpsResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | OpsResultKeySpecifier | (() => undefined | OpsResultKeySpecifier);
    fields?: OpsResultFieldPolicy;
  };
  Organization?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | OrganizationKeySpecifier | (() => undefined | OrganizationKeySpecifier);
    fields?: OrganizationFieldPolicy;
  };
  OrganizationMembership?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | OrganizationMembershipKeySpecifier | (() => undefined | OrganizationMembershipKeySpecifier);
    fields?: OrganizationMembershipFieldPolicy;
  };
  PageInfo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PageInfoKeySpecifier | (() => undefined | PageInfoKeySpecifier);
    fields?: PageInfoFieldPolicy;
  };
  ParkResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ParkResultKeySpecifier | (() => undefined | ParkResultKeySpecifier);
    fields?: ParkResultFieldPolicy;
  };
  Plan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PlanKeySpecifier | (() => undefined | PlanKeySpecifier);
    fields?: PlanFieldPolicy;
  };
  PlanAssignment?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PlanAssignmentKeySpecifier | (() => undefined | PlanAssignmentKeySpecifier);
    fields?: PlanAssignmentFieldPolicy;
  };
  PlatformWellKnownVirtualContributorMapping?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | PlatformWellKnownVirtualContributorMappingKeySpecifier
      | (() => undefined | PlatformWellKnownVirtualContributorMappingKeySpecifier);
    fields?: PlatformWellKnownVirtualContributorMappingFieldPolicy;
  };
  PlatformWellKnownVirtualContributors?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | PlatformWellKnownVirtualContributorsKeySpecifier
      | (() => undefined | PlatformWellKnownVirtualContributorsKeySpecifier);
    fields?: PlatformWellKnownVirtualContributorsFieldPolicy;
  };
  PollContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PollContentKeySpecifier | (() => undefined | PollContentKeySpecifier);
    fields?: PollContentFieldPolicy;
  };
  PollOption?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PollOptionKeySpecifier | (() => undefined | PollOptionKeySpecifier);
    fields?: PollOptionFieldPolicy;
  };
  Post?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PostKeySpecifier | (() => undefined | PostKeySpecifier);
    fields?: PostFieldPolicy;
  };
  PostCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PostCanKeySpecifier | (() => undefined | PostCanKeySpecifier);
    fields?: PostCanFieldPolicy;
  };
  PostConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PostConnectionKeySpecifier | (() => undefined | PostConnectionKeySpecifier);
    fields?: PostConnectionFieldPolicy;
  };
  PostEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PostEdgeKeySpecifier | (() => undefined | PostEdgeKeySpecifier);
    fields?: PostEdgeFieldPolicy;
  };
  PostKindInfo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PostKindInfoKeySpecifier | (() => undefined | PostKindInfoKeySpecifier);
    fields?: PostKindInfoFieldPolicy;
  };
  PreviewCoordinates?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PreviewCoordinatesKeySpecifier | (() => undefined | PreviewCoordinatesKeySpecifier);
    fields?: PreviewCoordinatesFieldPolicy;
  };
  PreviewSettings?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PreviewSettingsKeySpecifier | (() => undefined | PreviewSettingsKeySpecifier);
    fields?: PreviewSettingsFieldPolicy;
  };
  PromoteResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PromoteResultKeySpecifier | (() => undefined | PromoteResultKeySpecifier);
    fields?: PromoteResultFieldPolicy;
  };
  ProviderIdentity?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ProviderIdentityKeySpecifier | (() => undefined | ProviderIdentityKeySpecifier);
    fields?: ProviderIdentityFieldPolicy;
  };
  ProviderIdentityConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?:
      | false
      | ProviderIdentityConnectionKeySpecifier
      | (() => undefined | ProviderIdentityConnectionKeySpecifier);
    fields?: ProviderIdentityConnectionFieldPolicy;
  };
  ProviderIdentityEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ProviderIdentityEdgeKeySpecifier | (() => undefined | ProviderIdentityEdgeKeySpecifier);
    fields?: ProviderIdentityEdgeFieldPolicy;
  };
  PushSubscription?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | PushSubscriptionKeySpecifier | (() => undefined | PushSubscriptionKeySpecifier);
    fields?: PushSubscriptionFieldPolicy;
  };
  Query?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | QueryKeySpecifier | (() => undefined | QueryKeySpecifier);
    fields?: QueryFieldPolicy;
  };
  ReactionSummary?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ReactionSummaryKeySpecifier | (() => undefined | ReactionSummaryKeySpecifier);
    fields?: ReactionSummaryFieldPolicy;
  };
  Reactor?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ReactorKeySpecifier | (() => undefined | ReactorKeySpecifier);
    fields?: ReactorFieldPolicy;
  };
  ReadMetaEntry?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ReadMetaEntryKeySpecifier | (() => undefined | ReadMetaEntryKeySpecifier);
    fields?: ReadMetaEntryFieldPolicy;
  };
  RecentSpace?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | RecentSpaceKeySpecifier | (() => undefined | RecentSpaceKeySpecifier);
    fields?: RecentSpaceFieldPolicy;
  };
  ResolveResult?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ResolveResultKeySpecifier | (() => undefined | ResolveResultKeySpecifier);
    fields?: ResolveResultFieldPolicy;
  };
  RolePolicy?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | RolePolicyKeySpecifier | (() => undefined | RolePolicyKeySpecifier);
    fields?: RolePolicyFieldPolicy;
  };
  Room?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | RoomKeySpecifier | (() => undefined | RoomKeySpecifier);
    fields?: RoomFieldPolicy;
  };
  RoomCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | RoomCanKeySpecifier | (() => undefined | RoomCanKeySpecifier);
    fields?: RoomCanFieldPolicy;
  };
  SearchBucket?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SearchBucketKeySpecifier | (() => undefined | SearchBucketKeySpecifier);
    fields?: SearchBucketFieldPolicy;
  };
  SearchHit?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SearchHitKeySpecifier | (() => undefined | SearchHitKeySpecifier);
    fields?: SearchHitFieldPolicy;
  };
  SecondFactorRequirement?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SecondFactorRequirementKeySpecifier | (() => undefined | SecondFactorRequirementKeySpecifier);
    fields?: SecondFactorRequirementFieldPolicy;
  };
  SentryConfig?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SentryConfigKeySpecifier | (() => undefined | SentryConfigKeySpecifier);
    fields?: SentryConfigFieldPolicy;
  };
  SessionInfo?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SessionInfoKeySpecifier | (() => undefined | SessionInfoKeySpecifier);
    fields?: SessionInfoFieldPolicy;
  };
  SignatureSession?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SignatureSessionKeySpecifier | (() => undefined | SignatureSessionKeySpecifier);
    fields?: SignatureSessionFieldPolicy;
  };
  Space?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpaceKeySpecifier | (() => undefined | SpaceKeySpecifier);
    fields?: SpaceFieldPolicy;
  };
  SpaceCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpaceCanKeySpecifier | (() => undefined | SpaceCanKeySpecifier);
    fields?: SpaceCanFieldPolicy;
  };
  SpaceConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpaceConnectionKeySpecifier | (() => undefined | SpaceConnectionKeySpecifier);
    fields?: SpaceConnectionFieldPolicy;
  };
  SpaceEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpaceEdgeKeySpecifier | (() => undefined | SpaceEdgeKeySpecifier);
    fields?: SpaceEdgeFieldPolicy;
  };
  SpaceMembership?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpaceMembershipKeySpecifier | (() => undefined | SpaceMembershipKeySpecifier);
    fields?: SpaceMembershipFieldPolicy;
  };
  SpaceUnreadCount?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpaceUnreadCountKeySpecifier | (() => undefined | SpaceUnreadCountKeySpecifier);
    fields?: SpaceUnreadCountFieldPolicy;
  };
  SpacesContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SpacesContentKeySpecifier | (() => undefined | SpacesContentKeySpecifier);
    fields?: SpacesContentFieldPolicy;
  };
  Stage?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | StageKeySpecifier | (() => undefined | StageKeySpecifier);
    fields?: StageFieldPolicy;
  };
  StagePolicy?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | StagePolicyKeySpecifier | (() => undefined | StagePolicyKeySpecifier);
    fields?: StagePolicyFieldPolicy;
  };
  StorageCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | StorageCanKeySpecifier | (() => undefined | StorageCanKeySpecifier);
    fields?: StorageCanFieldPolicy;
  };
  StorageLimits?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | StorageLimitsKeySpecifier | (() => undefined | StorageLimitsKeySpecifier);
    fields?: StorageLimitsFieldPolicy;
  };
  StorageSummary?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | StorageSummaryKeySpecifier | (() => undefined | StorageSummaryKeySpecifier);
    fields?: StorageSummaryFieldPolicy;
  };
  Subscription?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | SubscriptionKeySpecifier | (() => undefined | SubscriptionKeySpecifier);
    fields?: SubscriptionFieldPolicy;
  };
  TagCount?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TagCountKeySpecifier | (() => undefined | TagCountKeySpecifier);
    fields?: TagCountFieldPolicy;
  };
  TaskBoardContent?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TaskBoardContentKeySpecifier | (() => undefined | TaskBoardContentKeySpecifier);
    fields?: TaskBoardContentFieldPolicy;
  };
  Template?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TemplateKeySpecifier | (() => undefined | TemplateKeySpecifier);
    fields?: TemplateFieldPolicy;
  };
  TemplateCan?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TemplateCanKeySpecifier | (() => undefined | TemplateCanKeySpecifier);
    fields?: TemplateCanFieldPolicy;
  };
  TemplateConnection?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TemplateConnectionKeySpecifier | (() => undefined | TemplateConnectionKeySpecifier);
    fields?: TemplateConnectionFieldPolicy;
  };
  TemplateDefault?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TemplateDefaultKeySpecifier | (() => undefined | TemplateDefaultKeySpecifier);
    fields?: TemplateDefaultFieldPolicy;
  };
  TemplateEdge?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TemplateEdgeKeySpecifier | (() => undefined | TemplateEdgeKeySpecifier);
    fields?: TemplateEdgeFieldPolicy;
  };
  TypeCount?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | TypeCountKeySpecifier | (() => undefined | TypeCountKeySpecifier);
    fields?: TypeCountFieldPolicy;
  };
  UnreadCounts?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | UnreadCountsKeySpecifier | (() => undefined | UnreadCountsKeySpecifier);
    fields?: UnreadCountsFieldPolicy;
  };
  UploadToken?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | UploadTokenKeySpecifier | (() => undefined | UploadTokenKeySpecifier);
    fields?: UploadTokenFieldPolicy;
  };
  User?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | UserKeySpecifier | (() => undefined | UserKeySpecifier);
    fields?: UserFieldPolicy;
  };
  Viewer?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ViewerKeySpecifier | (() => undefined | ViewerKeySpecifier);
    fields?: ViewerFieldPolicy;
  };
  ViewerPageStatus?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | ViewerPageStatusKeySpecifier | (() => undefined | ViewerPageStatusKeySpecifier);
    fields?: ViewerPageStatusFieldPolicy;
  };
  VisualConstraint?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | VisualConstraintKeySpecifier | (() => undefined | VisualConstraintKeySpecifier);
    fields?: VisualConstraintFieldPolicy;
  };
  WithheldRole?: Omit<TypePolicy, 'fields' | 'keyFields'> & {
    keyFields?: false | WithheldRoleKeySpecifier | (() => undefined | WithheldRoleKeySpecifier);
    fields?: WithheldRoleFieldPolicy;
  };
};
export type TypedTypePolicies = StrictTypedTypePolicies & TypePolicies;

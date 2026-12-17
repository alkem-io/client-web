import type { FieldPolicy } from '@apollo/client';
import { relayStylePagination, type StoreObject, type StoreValue } from '@apollo/client/utilities';
import { isEqual } from 'lodash-es';
import type { StrictTypedTypePolicies } from '@/core/apollo/generated-v2/apollo-helpers';
import { RequestState } from '@/core/apollo/generated-v2/graphql-schema';
import { fileVersions } from './fileVersions';

// Id-less value objects embedded in one parent (Space.about, Space.can, Query.config …):
// queries selecting different fields of the same embed merge instead of replacing each other.
// A new singular id-less embed in the schema must be added here (Apollo warns in dev when it would replace one).
const V2_MERGED_VALUE_TYPES = [
  'About',
  'Config',
  'ConfigPointers',
  'ContributorsContent',
  'DocumentCan',
  'EventContent',
  'FileRef',
  'FormContent',
  'HostedResources',
  'Membership',
  'PostCan',
  'SpaceCan',
  'TaskBoardContent',
  'StorageLimits',
  'RoomCan',
] as const satisfies ReadonlyArray<keyof StrictTypedTypePolicies>;

// A connection is one cached list per filter AND page size: a first page replaces the stored list, so a
// small probe (e.g. 2 memberships for the home redirect) must not truncate a paged list of the same filter.
// Paged consumers keep `first` constant across fetchMore.
const CONNECTION_KEY_ARGS = ['filter', 'first'];

type StatusWrite = { value: StoreValue; sequence: number };
let statusSequence = 0;

// Both sources write into the same Viewer. Compare their successful cache writes per field. A null in
// the bundled status is a miss for a standalone non-null field, so its own resolver can report the refusal.
const viewerStatusField = (field: string): FieldPolicy<StatusWrite, StoreValue> => ({
  merge: (_existing, value) => ({ value, sequence: ++statusSequence }),
  read(existing, { readField }) {
    const status = readField<StatusWrite>('pageStatus');
    const snapshot = status?.value as StoreObject | null | undefined;
    const latest = snapshot ? readField(field, snapshot) : snapshot;
    const value =
      existing && (latest === undefined || !status || existing.sequence > status.sequence)
        ? existing.value
        : (latest ?? undefined);
    if (field === 'pendingApplications' && Array.isArray(value)) {
      return value.filter(request => readField('state', request) !== RequestState.Cancelled);
    }
    return value;
  },
});

const routeIdentityFields = [
  'state',
  'matchedPrefix',
  'remainder',
  'node',
  'space',
  'homepage',
  'ancestors',
  'closestReadable',
];

const resolve: FieldPolicy<StoreObject | null> = {
  merge(existing, incoming, { mergeObjects }) {
    if (!existing || !incoming) return incoming;
    // Both results share the same URL key. A change to the route or its visibility supersedes the
    // previous answer, including any previously selected fields unreachable in the new answer.
    const changed = routeIdentityFields.some(
      field => field in existing && field in incoming && !isEqual(existing[field], incoming[field])
    );
    return changed ? incoming : mergeObjects(existing, incoming);
  },
};

export const v2TypePolicies: StrictTypedTypePolicies = {
  ...Object.fromEntries(V2_MERGED_VALUE_TYPES.map(typeName => [typeName, { merge: true }])),
  File: {
    fields: {
      // A file replaced at the same address gets its version in the address, so images showing it load again.
      url: {
        read: (url: string | undefined) => {
          const version = url && fileVersions()[url];
          return version ? `${url}?v=${version}` : url;
        },
      },
    },
  },
  Member: { keyFields: false },
  MembershipRequest: {
    fields: {
      state: {
        // Cancellation is terminal. A pending-list read begun before the mutation may finish after it.
        merge: (existing, incoming) => (existing === RequestState.Cancelled ? existing : incoming),
      },
    },
  },
  Viewer: {
    fields: {
      pageStatus: {
        merge: (_existing, value) => ({ value, sequence: ++statusSequence }),
        // A GraphQL selection gets the value. The sibling policies read its write order too.
        read: (existing: StatusWrite | undefined, { field }) => (field ? existing?.value : existing),
      },
      unread: viewerStatusField('unread'),
      pendingInvitations: viewerStatusField('pendingInvitations'),
      pendingApplications: viewerStatusField('pendingApplications'),
      secondFactorRequirement: viewerStatusField('secondFactorRequirement'),
    },
  },
  Query: {
    fields: {
      resolve,
      // The keyed resolve.space face and node(id) use the same Space projection and authorization context.
      node: {
        read(existing, { args, readField, toReference }) {
          if (existing !== undefined || !args?.id) return existing;
          const space = toReference({ __typename: 'Space', id: args.id });
          return space && readField('can', space) !== undefined ? space : undefined;
        },
      },
      spaces: relayStylePagination(['filter', 'order', 'first']),
      library: relayStylePagination(CONNECTION_KEY_ARGS),
      actors: relayStylePagination(CONNECTION_KEY_ARGS),
      members: relayStylePagination(['resource', 'role', 'actorType', 'terms', 'first']),
      activity: relayStylePagination(['space', 'mine', 'roles', 'types', 'excludeTypes', 'first']),
      spacePosts: relayStylePagination([
        'space',
        'stage',
        'kinds',
        'responseKinds',
        'tags',
        'labels',
        'order',
        'first',
      ]),
      spaceEvents: relayStylePagination(['space', 'from', 'to', 'includeSubspaces', 'first']),
      spaceActivity: relayStylePagination(['space', 'types', 'first']),
      myTasks: relayStylePagination(['first']),
    },
  },
};

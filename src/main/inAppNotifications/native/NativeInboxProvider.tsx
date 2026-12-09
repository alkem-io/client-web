import { useApolloClient } from '@apollo/client';
import { createContext, type ReactNode, useContext, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import {
  useV2InboxFacesQuery,
  useV2InboxQuery,
  useV2MarkInboxMutation,
  V2InboxDestinationDocument,
  V2InboxDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';
import {
  NotificationCategory,
  NotificationState,
  type V2InboxDestinationQuery,
  type V2InboxQuery,
  type V2InboxQueryVariables,
} from '@/core/apollo/generated-v2/graphql-schema';
import { useNativeFoundation } from '@/core/foundation/NativeFoundationProvider';
import { useMatrixClient } from '@/core/matrix/activeClient';
import useNavigate from '@/core/routing/useNavigate';
import { NotificationsPanel } from '@/crd/components/notifications/NotificationsPanel';
import {
  PendingMembershipsDialogType,
  usePendingMembershipsDialog,
} from '@/domain/community/pendingMembership/PendingMembershipsDialogContext';
import { buildSettingsTabUrl, buildUserNotificationSettingsUrl } from '@/main/routing/urlBuilders';
import { chatSearch, noticeContent, notificationItem } from './notificationItem';

type InboxGroup = 'all' | 'messagesAndReplies' | 'space' | 'platform';

const inboxGroups: Record<InboxGroup, NotificationCategory[] | undefined> = {
  all: undefined,
  messagesAndReplies: [NotificationCategory.Messages],
  space: [
    NotificationCategory.SpaceMember,
    NotificationCategory.SpaceAdmin,
    NotificationCategory.Organization,
    NotificationCategory.VirtualContributor,
  ],
  platform: [NotificationCategory.Platform],
};
const inboxGroupKeys = Object.keys(inboxGroups) as InboxGroup[];

const NativeInbox = createContext<{ unread: number; open: () => void; refresh: () => void } | undefined>(undefined);

export const useNativeInbox = () => useContext(NativeInbox);

export function NativeInboxProvider({ children }: { children: ReactNode }) {
  const foundation = useNativeFoundation();
  const viewer = foundation.data?.viewer;
  const actorId = !foundation.error && viewer?.session.authenticated ? viewer.actor?.id : undefined;
  const { t } = useTranslation('crd-notifications');
  const { t: tCommon } = useTranslation();
  const client = useMatrixClient();
  const apollo = useApolloClient();
  const navigate = useNavigate();
  const activeActor = useRef(actorId);
  activeActor.current = actorId;
  const { setOpenDialog } = usePendingMembershipsDialog();
  const { search } = useLocation();
  const [panel, setPanel] = useState<{ actorId: string; open: boolean; group: InboxGroup }>();
  const actorPanel = panel?.actorId === actorId ? panel : undefined;
  const group = actorPanel?.group ?? 'all';
  const [markError, setMarkError] = useState(false);
  const categories = inboxGroups[group];
  const { data, error, loading, refetch, fetchMore, updateQuery } = useV2InboxQuery({
    skip: !actorId,
    variables: { showInbox: !!actorPanel, categories },
    notifyOnNetworkStatusChange: true,
    fetchPolicy: actorPanel ? 'network-only' : 'cache-first',
  });
  const [mark, { loading: marking }] = useV2MarkInboxMutation();

  // #10524: while the panel is open, a pushed unread count leaves the list as the person reads it. The bell and the tab
  // dots update at once, and a first page read beside the list tells whether anything newer than the list arrived for
  // the selected tab: the panel then offers to show it. A closed panel just refreshes, as before.
  const panelKey = actorPanel?.open ? `${actorId}:${group}` : undefined;
  const [probe, setProbe] = useState<{ key: string; newest?: { id: string; createdAt: string } }>();
  const shown = useRef({ panelKey, categories });
  shown.current = { panelKey, categories };
  // A pushed unread count (InAppNotificationCountSubscriber) refreshes the inbox.
  const refresh = () => {
    const { panelKey: key, categories: selected } = shown.current;
    if (!key) {
      void refetch().catch(() => undefined);
      return;
    }
    void apollo
      .query<V2InboxQuery, V2InboxQueryVariables>({
        query: V2InboxDocument,
        variables: { showInbox: true, categories: selected },
        fetchPolicy: 'no-cache',
      })
      .then(
        ({ data: latest }) => {
          if (latest?.viewer.id !== actorId) return;
          updateQuery(previous =>
            previous.viewer.id !== actorId
              ? previous
              : { ...previous, viewer: { ...previous.viewer, unread: latest.viewer.unread } }
          );
          const node = latest.notifications?.edges[0]?.node;
          setProbe({ key, newest: node && { id: node.id, createdAt: node.createdAt } });
        },
        () => undefined
      );
  };

  const inbox = data?.viewer.id === actorId ? data : undefined;
  const unread = inbox?.viewer.unread;

  const page = inbox?.notifications;
  const notices = page?.edges.map(({ node }) => ({ node, content: noticeContent(node.payload) })) ?? [];
  const newest = probe?.key === panelKey ? probe?.newest : undefined;
  const listedNewest = notices[0]?.node.createdAt;
  const hasNewNotifications =
    !loading &&
    !!page &&
    !!newest &&
    !notices.some(({ node }) => node.id === newest.id) &&
    (!listedNewest || new Date(newest.createdAt).getTime() > new Date(listedNewest).getTime());
  const faceIds = [...new Set(notices.flatMap(({ content }) => (content.face ? [content.face] : [])))];
  const faces = useV2InboxFacesQuery({
    skip: !actorPanel?.open || faceIds.length === 0,
    variables: { ids: faceIds },
    fetchPolicy: 'no-cache',
  });
  const faceById = new Map(
    faces.data?.viewer.id === actorId ? faces.data?.readMeta.map(row => [row.id, row.meta]) : []
  );

  const update = async (state: NotificationState, id?: string) => {
    setMarkError(false);
    try {
      const { data: result } = await mark({ variables: { ids: id ? [id] : undefined, categories, state } });
      if (!result || result.markNotifications.id !== actorId) throw new Error('Inbox identity changed');
      updateQuery(previous =>
        previous.viewer.id !== actorId
          ? previous
          : {
              ...previous,
              viewer: { ...previous.viewer, unread: result.markNotifications.unread },
              notifications: previous.notifications && {
                ...previous.notifications,
                edges: previous.notifications.edges.flatMap(edge => {
                  if (id && edge.node.id !== id) return [edge];
                  return state === NotificationState.Archived ? [] : [{ ...edge, node: { ...edge.node, state } }];
                }),
              },
            }
      );
    } catch {
      setMarkError(true);
    }
  };
  const loadMore = () => {
    const after = page?.pageInfo.endCursor;
    if (!after) return;
    void fetchMore({
      variables: { after },
      updateQuery: (previous, { fetchMoreResult }) => {
        if (fetchMoreResult.viewer.id !== actorId || !previous.notifications || !fetchMoreResult.notifications) {
          return previous;
        }
        const next = fetchMoreResult.notifications;
        return {
          ...fetchMoreResult,
          notifications: {
            ...next,
            edges: [
              ...new Map([...previous.notifications.edges, ...next.edges].map(edge => [edge.node.id, edge])).values(),
            ],
          },
        };
      },
    }).catch(() => setMarkError(true));
  };

  return (
    <NativeInbox.Provider
      value={
        actorId
          ? {
              unread: unread?.notifications ?? 0,
              open: () => setPanel({ actorId, open: true, group }),
              refresh,
            }
          : undefined
      }
    >
      {children}
      {actorPanel?.open && (
        <NotificationsPanel
          open={true}
          onClose={() => setPanel({ ...actorPanel, open: false })}
          items={notices.map(({ node, content }) =>
            notificationItem(node, content, content.face ? faceById.get(content.face) : undefined, client, t, tCommon)
          )}
          settingsHref={buildUserNotificationSettingsUrl()}
          filters={inboxGroupKeys.map(key => ({
            key,
            label: tCommon(`components.inAppNotifications.filters.${key}`),
            hasUnread:
              key === 'all'
                ? (unread?.notifications ?? 0) > 0
                : (unread?.byCategory.some(entry => inboxGroups[key]?.includes(entry.category) && entry.count > 0) ??
                  false),
          }))}
          selectedFilter={group}
          onFilterChange={key => {
            const selected = inboxGroupKeys.find(groupKey => groupKey === key);
            if (selected) setPanel({ ...actorPanel, group: selected });
          }}
          loading={loading}
          hasNewNotifications={hasNewNotifications}
          onShowNewNotifications={() => void refetch().catch(() => undefined)}
          hasMore={page?.pageInfo.hasNextPage}
          error={error || markError ? tCommon('apollo.errors.generic') : undefined}
          onRetry={() => {
            setMarkError(false);
            void refetch().catch(() => undefined);
          }}
          onLoadMore={loadMore}
          onMarkAllRead={() => void update(NotificationState.Read)}
          onNotificationClick={item => {
            if (item.isUnread) void update(NotificationState.Read, item.id);
            setPanel({ ...actorPanel, open: false });
            const record = notices.find(({ node }) => node.id === item.id);
            if (!record) return;
            const { content, node: notice } = record;
            if (content.chat) return navigate({ search: chatSearch(search, content.chat) });
            const tab = membershipSettingsTab(notice.type);
            const id = notice.type === 'vc_invited' ? (content.target ?? content.destination) : content.destination;
            const pendingInvite = notice.type === 'invitation_received' && !!content.request;
            if (!id) return;
            void apollo
              .query<V2InboxDestinationQuery>({
                query: V2InboxDestinationDocument,
                variables: { id, pendingInvite, settings: !!tab },
                fetchPolicy: 'no-cache',
              })
              .then(
                ({ data }) => {
                  if (!data || activeActor.current !== actorId || data.viewer.id !== actorId) return;
                  const request = data.viewer.pendingInvitations?.find(
                    entry => entry.id === content.request && entry.availableEvents.includes('ACCEPT')
                  );
                  if (request) {
                    setOpenDialog({
                      type: PendingMembershipsDialogType.InvitationView,
                      invitationId: request.id,
                      spaceUri: request.space?.url ?? undefined,
                    });
                    return;
                  }
                  const node = data.node;
                  if (!node || !('url' in node) || !node.url) return;
                  const mayManage =
                    ('spaceCan' in node && node.spaceCan?.manageMembers) ||
                    ('actorCan' in node && node.actorCan?.update);
                  navigate(tab && mayManage ? buildSettingsTabUrl(node.url, tab) : node.url);
                },
                () => undefined
              );
          }}
          onRead={id => void update(NotificationState.Read, id)}
          onUnread={id => void update(NotificationState.Unread, id)}
          onArchive={id => void update(NotificationState.Archived, id)}
          busy={marking}
        />
      )}
    </NativeInbox.Provider>
  );
}

function membershipSettingsTab(purpose: string) {
  switch (purpose) {
    case 'membership_requested':
    case 'space_admin_community_invitation_response':
      return 'community';
    case 'organization_invited_to_space':
      return 'invitations';
    case 'organization_associate_application':
    case 'organization_admin_associate_invitation_response':
    case 'organization_admin_associate_joined':
      return 'associates';
    case 'vc_invited':
      return 'membership';
    default:
      return undefined;
  }
}

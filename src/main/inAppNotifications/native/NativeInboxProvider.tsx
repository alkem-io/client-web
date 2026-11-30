import { useApolloClient } from '@apollo/client';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { watchInboxVersion } from '@/core/matrix/inboxVersion';
import useNavigate from '@/core/routing/useNavigate';
import { playSound } from '@/core/sound/soundPlayer';
import { NotificationsPanel } from '@/crd/components/notifications/NotificationsPanel';
import { useCurrentUserContext } from '@/domain/community/userCurrent/useCurrentUserContext';
import { shouldPlayNotificationSound } from '@/main/inAppNotifications/shouldPlayNotificationSound';
import { buildUserNotificationSettingsUrl } from '@/main/routing/urlBuilders';
import { noticeContent, notificationItem } from './notificationItem';

const NativeInbox = createContext<{ unread: number; open: () => void } | undefined>(undefined);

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
  const [panel, setPanel] = useState<{ actorId: string; open: boolean; category?: NotificationCategory }>();
  const actorPanel = panel?.actorId === actorId ? panel : undefined;
  const category = actorPanel?.category;
  const [markError, setMarkError] = useState(false);
  const categories = category ? [category] : undefined;
  const { data, error, loading, refetch, fetchMore, updateQuery } = useV2InboxQuery({
    skip: !actorId,
    variables: { showInbox: !!actorPanel, categories },
    notifyOnNetworkStatusChange: true,
    fetchPolicy: 'network-only',
  });
  const [mark, { loading: marking }] = useV2MarkInboxMutation();

  // #10524: while the panel is open, a new inbox version leaves the list as the person reads it. The bell and the tab
  // dots update at once, and a first page read beside the list tells whether anything newer than the list arrived for
  // the selected tab: the panel then offers to show it. A closed panel just refreshes, as before.
  const panelKey = actorPanel?.open ? `${actorId}:${category ?? ''}` : undefined;
  const [probe, setProbe] = useState<{ key: string; newest?: { id: string; createdAt: string } }>();
  const shown = useRef({ panelKey, categories });
  shown.current = { panelKey, categories };
  useEffect(() => {
    if (!client || !actorId) return;
    return watchInboxVersion(client, actorId, () => {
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
    });
  }, [actorId, apollo, client, refetch, updateQuery]);

  const inbox = data?.viewer.id === actorId ? data : undefined;
  const unread = inbox?.viewer.unread;

  // Upstream's new-notification sound (16f797efe inAppNotificationCountSubscriber.ts): a strict increase of the
  // unread count, never the first observed value, when the user's in-app notification sound is on.
  const { userModel } = useCurrentUserContext();
  const soundEnabled = userModel?.settings?.notification?.sound?.inAppNotification ?? true;
  const previousUnread = useRef<number | null>(null);
  const unreadCount = unread?.notifications;
  useEffect(() => {
    if (unreadCount === undefined) {
      previousUnread.current = null;
      return;
    }
    if (shouldPlayNotificationSound(previousUnread.current, unreadCount, soundEnabled)) playSound('notification');
    previousUnread.current = unreadCount;
  }, [unreadCount, soundEnabled]);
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
              open: () => setPanel({ actorId, open: true, category }),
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
          filters={[
            {
              key: '',
              label: t('notifications.all'),
              hasUnread: (unread?.notifications ?? 0) > 0,
            },
            ...Object.values(NotificationCategory).map(kind => ({
              key: kind,
              label: t(`notifications.categories.${kind}`, {
                defaultValue: kind.toLowerCase().replaceAll('_', ' '),
              }),
              hasUnread: (unread?.byCategory.find(entry => entry.category === kind)?.count ?? 0) > 0,
            })),
          ]}
          selectedFilter={category ?? ''}
          onFilterChange={key =>
            setPanel({
              ...actorPanel,
              category: Object.values(NotificationCategory).find(kind => kind === key),
            })
          }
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
            const id = notices.find(({ node }) => node.id === item.id)?.content.destination;
            if (!id) return;
            void apollo
              .query<V2InboxDestinationQuery>({
                query: V2InboxDestinationDocument,
                variables: { id },
                fetchPolicy: 'no-cache',
              })
              .then(
                ({ data }) => {
                  const node = data?.node;
                  if (data?.viewer.id === actorId && node && 'url' in node && node.url) navigate(node.url);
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

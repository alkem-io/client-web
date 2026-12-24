import type { TFunction } from 'i18next';
import { Trans } from 'react-i18next';
import { validate as isUUID } from 'uuid';
import {
  NotificationMessageMediaKind,
  NotificationState,
  type V2InboxFacesQuery,
  type V2InboxQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import { InlineMarkdown } from '@/crd/components/common/InlineMarkdown';
import { glyphForSlug } from '@/crd/components/reactions/reactionEmoji';
import type { CrdNotificationItemData } from '@/crd/layouts/types';
import { getInitials } from '@/crd/lib/getInitials';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { formatTimeElapsed } from '@/domain/shared/utils/formatTimeElapsed';
import { CHAT_DEEP_LINK_PARAM } from '@/main/crdPages/unifiedChat/useChatDeepLink';
import { notificationSubjects } from './notificationSubjects';

type Notice = NonNullable<V2InboxQuery['notifications']>['edges'][number]['node'];
type Face = V2InboxFacesQuery['readMeta'][number]['meta'];

const ref = (refs: object, key: string, index = 0) => {
  const ids = (refs as Record<string, unknown>)[key];
  const id: unknown = Array.isArray(ids) ? ids[index] : undefined;
  return typeof id === 'string' && isUUID(id) ? id : undefined;
};

/** The current page's query with the chat deep link set, so opening a chat keeps the page's own state (such as its phase). */
export function chatSearch(search: string, room: string) {
  const params = new URLSearchParams(search);
  params.set(CHAT_DEEP_LINK_PARAM, room);
  return `?${params}`;
}

export function noticeContent(payload: unknown) {
  const value = payload && typeof payload === 'object' ? payload : {};
  const refs = 'refs' in value && value.refs && typeof value.refs === 'object' ? value.refs : {};
  const actor = ref(refs, 'actors');
  const room = ref(refs, 'rooms');
  const post = ref(refs, 'posts');
  const organization = ref(refs, 'organizations');
  const space = ref(refs, 'spaces');
  const place = post ?? organization ?? space;
  // A room with no post, organization or space is a conversation: the notice opens it, not its author.
  const chat = place ? undefined : room;
  const destination = place ?? (chat ? undefined : actor);
  const contact = 'message' in value && typeof value.message === 'string' ? value.message.trim() : undefined;
  const emoji = 'emoji' in value && typeof value.emoji === 'string' ? glyphForSlug(value.emoji) : undefined;
  const chatName = 'chat_name' in value && typeof value.chat_name === 'string' ? value.chat_name : undefined;
  const outcome =
    'outcome' in value && (value.outcome === 'accepted' || value.outcome === 'declined') ? value.outcome : undefined;
  // The offered roles the invitee could not be given, on the admins' invitation-accepted notice (server-go#392).
  const withheld =
    'withheld_roles' in value && Array.isArray(value.withheld_roles)
      ? value.withheld_roles.filter((role): role is string => typeof role === 'string')
      : [];
  return {
    actor,
    post,
    organization,
    space,
    destination,
    chat,
    chatName,
    message: ref(refs, 'messages'),
    request: ref(refs, 'requests'),
    target: ref(refs, 'actors', 1),
    emoji,
    outcome,
    contact,
    withheld,
  };
}

export function notificationItem(
  notice: Notice,
  content: ReturnType<typeof noticeContent>,
  faces: ReadonlyMap<string, Face>,
  t: TFunction<'crd-notifications'>,
  tCommon: TFunction
): CrdNotificationItemData {
  const faceOf = (id: string | undefined) => (id ? faces.get(id) : undefined);
  const face = faceOf(
    notice.type === 'member_joined' || notice.type === 'organization_admin_associate_joined'
      ? (content.target ?? content.actor)
      : (content.actor ?? content.destination)
  );
  const actor = faceOf(content.actor)?.displayName;
  const target = faceOf(content.target)?.displayName;
  const post = faceOf(content.post)?.displayName;
  const space = faceOf(content.space)?.displayName;
  const organization = faceOf(content.organization)?.displayName;
  const invitationSubjects = {
    space_admin_community_invitation_response: {
      accepted: 'SPACE_ADMIN_USER_COMMUNITY_INVITATION_ACCEPTED',
      declined: 'SPACE_ADMIN_USER_COMMUNITY_INVITATION_DECLINED',
    },
    organization_admin_associate_invitation_response: {
      accepted: 'ORGANIZATION_ADMIN_ASSOCIATE_INVITATION_ACCEPTED',
      declined: 'ORGANIZATION_ADMIN_ASSOCIATE_INVITATION_DECLINED',
    },
    user_membership_organization_associate_application_decided: {
      accepted: 'NATIVE_ASSOCIATE_APPLICATION_ACCEPTED',
      declined: 'NATIVE_ASSOCIATE_APPLICATION_DECLINED',
    },
  } as const;
  const invitation =
    notice.type === 'space_admin_community_invitation_response' ||
    notice.type === 'organization_admin_associate_invitation_response' ||
    notice.type === 'user_membership_organization_associate_application_decided'
      ? invitationSubjects[notice.type]
      : undefined;
  const subject =
    (content.outcome && invitation?.[content.outcome]) ||
    (notice.type === 'mention' &&
      content.chat &&
      (content.chatName ? 'NATIVE_CHAT_MENTION' : 'NATIVE_CHAT_MENTION_UNNAMED')) ||
    (notice.type === 'mention' && !post && 'NATIVE_MENTION') ||
    (notice.type === 'organization_mention' && !space && 'NATIVE_ORGANIZATION_MENTION') ||
    (notice.type === 'space_collaboration_callout_reaction' && !content.emoji && 'NATIVE_REACTION') ||
    (notice.type === 'space_community_calendar_events' && content.message && 'NATIVE_CALENDAR_COMMENT') ||
    (notice.type === 'user_membership_space_community_joined' &&
      content.outcome === 'declined' &&
      'USER_SPACE_COMMUNITY_APPLICATION_DECLINED') ||
    notificationSubjects.get(notice.type);
  const type = subject && (`components.inAppNotifications.type.${subject}.subject` as const);
  const values: Record<string, string | undefined> = {
    triggeredByName: actor ?? undefined,
    userName: target ?? undefined,
    memberName: target ?? undefined,
    contributorName: target ?? undefined,
    calloutName: post ?? undefined,
    contributionName: post ?? undefined,
    discussionName: post ?? undefined,
    spaceName: space ?? undefined,
    organizationName: organization ?? undefined,
    emoji: content.emoji,
    chatName: content.chatName,
  };
  const template = type && tCommon(type, { skipInterpolation: true });
  const complete =
    template && template !== type && [...template.matchAll(/{{(\w+)}}/g)].every(([, name]) => values[name]);
  const label = t(`notifications.purposes.${notice.type}`, { defaultValue: t('notifications.title') });
  const mediaKind = notice.messageMediaKind;
  // A withheld role is named on its own ("Owner"), never as "Associate + Owner": the associate role was given.
  const withheld = content.withheld.length
    ? tCommon('components.inAppNotifications.associateRoleWithheld', {
        role: content.withheld
          .map(role => tCommon(`components.inAppNotifications.withheldRole.${role === 'owner' ? 'owner' : 'admin'}`))
          .join(', '),
      }).trim()
    : undefined;
  const comment =
    notice.messageText?.trim() ||
    (mediaKind
      ? t(mediaKind === NotificationMessageMediaKind.Image ? 'notifications.media.image' : 'notifications.media.file')
      : content.contact) ||
    withheld;
  return {
    id: notice.id,
    title: complete ? (
      <Trans i18nKey={type} values={values} components={{ b: <strong /> }} />
    ) : face?.displayName ? (
      `${label} · ${face.displayName}`
    ) : (
      label
    ),
    avatarUrl: aboutImage(face, 'avatar')?.uri,
    avatarFallback: getInitials(face?.displayName ?? ''),
    isUnread: notice.state === NotificationState.Unread,
    timestamp: formatTimeElapsed(notice.createdAt, tCommon),
    comment: comment ? <InlineMarkdown content={comment} clampLines={2} className="text-body" /> : undefined,
  };
}

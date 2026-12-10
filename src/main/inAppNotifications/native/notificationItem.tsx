import type { TFunction } from 'i18next';
import type { MatrixClient } from 'matrix-js-sdk';
import { useEffect, useState } from 'react';
import { validate as isUUID } from 'uuid';
import {
  NotificationState,
  type V2InboxFacesQuery,
  type V2InboxQuery,
} from '@/core/apollo/generated-v2/graphql-schema';
import { InlineMarkdown } from '@/crd/components/common/InlineMarkdown';
import type { CrdNotificationItemData } from '@/crd/layouts/types';
import { getInitials } from '@/crd/lib/getInitials';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { formatTimeElapsed } from '@/domain/shared/utils/formatTimeElapsed';
import { CHAT_DEEP_LINK_PARAM } from '@/main/crdPages/unifiedChat/useChatDeepLink';
import { nativeMatrixId } from '@/main/userMessaging/matrix/matrixRooms';

type Notice = NonNullable<V2InboxQuery['notifications']>['edges'][number]['node'];
type Face = V2InboxFacesQuery['readMeta'][number]['meta'];

const ref = (refs: object, key: string) => {
  const ids = (refs as Record<string, unknown>)[key];
  return Array.isArray(ids) && ids.length === 1 && typeof ids[0] === 'string' && isUUID(ids[0]) ? ids[0] : undefined;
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
  const place = ref(refs, 'posts') ?? ref(refs, 'organizations') ?? ref(refs, 'spaces');
  // A room with no post, organization or space is a conversation: the notice opens it, not its author.
  const chat = place ? undefined : room;
  const destination = place ?? (chat ? undefined : actor);
  const contact = 'message' in value && typeof value.message === 'string' ? value.message.trim() : undefined;
  const actors = (refs as Record<string, unknown>).actors;
  const target = Array.isArray(actors) && typeof actors[1] === 'string' && isUUID(actors[1]) ? actors[1] : undefined;
  return {
    face: actor ?? destination,
    destination,
    chat,
    room,
    message: ref(refs, 'messages'),
    request: ref(refs, 'requests'),
    target,
    contact,
  };
}

export function notificationItem(
  notice: Notice,
  content: ReturnType<typeof noticeContent>,
  face: Face | undefined,
  client: MatrixClient | null,
  t: TFunction<'crd-notifications'>,
  tCommon: TFunction
): CrdNotificationItemData {
  const title = t(`notifications.purposes.${notice.type}`, { defaultValue: notice.type.replaceAll('_', ' ') });
  const room = content.room && client ? nativeMatrixId(content.room, '!', client) : undefined;
  return {
    id: notice.id,
    title: face?.displayName ? `${title} · ${face.displayName}` : title,
    avatarUrl: aboutImage(face, 'avatar')?.uri,
    avatarFallback: getInitials(face?.displayName ?? ''),
    isUnread: notice.state === NotificationState.Unread,
    timestamp: formatTimeElapsed(notice.createdAt, tCommon),
    // The message text is the notice's comment: italic, with mentions and other links kept as links.
    comment: content.contact ? (
      <InlineMarkdown content={content.contact} clampLines={2} className="text-body" />
    ) : client && room && content.message ? (
      <RoomNoticePreview key={content.message} client={client} room={room} eventId={`$${content.message}`} />
    ) : undefined,
  };
}

const attachmentLabels = new Map([
  ['m.image', 'Image'],
  ['m.video', 'Video'],
  ['m.audio', 'Audio'],
  ['m.file', 'Attachment'],
  ['m.sticker', 'Sticker'],
]);

function RoomNoticePreview({ client, room, eventId }: { client: MatrixClient; room: string; eventId: string }) {
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    let active = true;
    void client.fetchRoomEvent(room, eventId).then(
      event => {
        if (!active || event.unsigned?.redacted_because) return;
        const { body, filename, msgtype } = event.content ?? {};
        const text = typeof body === 'string' ? body.trim() : '';
        const kind = event.type === 'm.sticker' ? event.type : msgtype;
        const attachment = attachmentLabels.get(kind ?? '');
        // Matrix stores a filename in body when an attachment has no caption.
        const hasCaption = kind !== 'm.sticker' && typeof filename === 'string' && text !== filename.trim();
        setPreview(!attachment || (hasCaption && text) ? text : attachment);
      },
      () => undefined
    );
    return () => {
      active = false;
    };
  }, [client, room, eventId]);
  return preview ? <InlineMarkdown content={preview} clampLines={2} className="text-body" /> : null;
}

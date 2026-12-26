import { useTranslation } from 'react-i18next';
import { EventDetailView } from '@/crd/components/space/timeline/EventDetailView';
import { pickColorFromId } from '@/crd/lib/pickColorFromId';
import type { CalendarEventResult } from '@/domain/timeline/calendar/useCalendarEventDetail';
import { mapCalendarEventDetailsToDetailData } from '../dataMappers/calendarEventDataMapper';
import { postCommentRoom } from '../dataMappers/commentDataMapper';
import { useCrdSpaceLocale } from '../hooks/useCrdSpaceLocale';
import { CalendarCommentsConnector } from './CalendarCommentsConnector';

type EventDetailConnectorProps = {
  detail: CalendarEventResult;
  pending: boolean;
  initialRoom?: ReturnType<typeof postCommentRoom>;
  onBack: () => void;
  /** Whether the event's comments hold typed text that leaving would lose. */
  onUnsavedTextChange: (hasUnsavedText: boolean) => void;
};

export function EventDetailConnector({
  detail,
  pending,
  initialRoom,
  onBack,
  onUnsavedTextChange,
}: EventDetailConnectorProps) {
  const { t } = useTranslation('crd-space');
  const locale = useCrdSpaceLocale();
  const loading = pending || detail.loading;
  if (detail.readError) return <output>{detail.readError}</output>;

  const event = {
    ...mapCalendarEventDetailsToDetailData(detail.event, { loading, notFound: !loading && !detail.event }),
    tags: detail.tags ?? [],
  };
  const room = loading ? initialRoom : postCommentRoom(detail.commentsPost);
  const viewProps = { event, onBack, resolveColor: pickColorFromId, locale };

  if (!room) {
    return (
      <EventDetailView
        {...viewProps}
        showComments={Boolean(detail.event)}
        commentsSlot={<output className="text-body text-muted-foreground">{t('comments.unavailable')}</output>}
      />
    );
  }

  return (
    <CalendarCommentsConnector roomId={room.id} room={room} onUnsavedTextChange={onUnsavedTextChange}>
      {({ thread, commentInput, commentCount }) => (
        <EventDetailView
          {...viewProps}
          showComments={true}
          commentCount={commentCount}
          commentsSlot={thread}
          commentInputSlot={commentInput}
        />
      )}
    </CalendarCommentsConnector>
  );
}

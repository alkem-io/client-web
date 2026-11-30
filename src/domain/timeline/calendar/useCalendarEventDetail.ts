import type { CalendarEventDetailsFragment } from '@/core/apollo/generated/graphql-schema';
import { useNativeCalendarEventDetailQuery } from '@/core/apollo/generated-v2/apollo-hooks';
import { aboutImage } from '@/domain/common/visual/v2/aboutImage';
import { nativeEventSchedule } from './useCalendarEvents';
import { useCalendarReadError } from './useCalendarReadError';

export type CalendarEventDetailData = Omit<CalendarEventDetailsFragment, 'comments'>;

export default function useCalendarEventDetail(eventId: string | undefined) {
  const { data, loading, error } = useNativeCalendarEventDetailQuery({
    variables: { id: eventId ?? '' },
    skip: !eventId,
  });
  const readError = useCalendarReadError(error);
  const post = data?.post?.id === eventId ? data?.post : undefined;
  const schedule = nativeEventSchedule(post?.content);
  if (!post || !schedule || !post.content || !('calendarLinks' in post.content)) {
    return { loading: Boolean(eventId && loading), readError };
  }

  const city = (post.about.location as { city?: unknown } | null)?.city;
  const author = post.author;
  const event: CalendarEventDetailData = {
    ...schedule,
    id: post.id,
    createdDate: new Date(post.createdAt),
    createdBy: author
      ? {
          id: author.id,
          profile: {
            id: author.id,
            displayName: author.about?.displayName ?? '',
            url: author.url ?? '',
            visual: aboutImage(author.about, 'avatar'),
          },
        }
      : undefined,
    profile: {
      id: post.id,
      displayName: post.about.displayName ?? '',
      description: post.about.description ?? undefined,
      url: '',
      location: typeof city === 'string' ? { id: post.id, city } : undefined,
      references: post.links.map(link => ({
        id: link.id,
        name: link.title ?? link.uri,
        uri: link.uri,
        description: link.description ?? undefined,
      })),
    },
  };
  return {
    event,
    commentsPost: post,
    tags: post.tags,
    calendarLinks: post.content.calendarLinks,
    loading,
    readError,
  };
}

export type CalendarEventResult = ReturnType<typeof useCalendarEventDetail>;

import { useTranslation } from 'react-i18next';
import type { CalendarLink } from '@/core/apollo/generated-v2/graphql-schema';
import { AddToCalendarMenu } from '@/crd/components/space/timeline/AddToCalendarMenu';
import type { CalendarEventDetailData } from '@/domain/timeline/calendar/useCalendarEventDetail';
import { mapCalendarEventLinks } from '../dataMappers/calendarEventDataMapper';

type AddToCalendarMenuConnectorProps = {
  event?: CalendarEventDetailData;
  links?: CalendarLink[];
  loading: boolean;
};

export function AddToCalendarMenuConnector({ event, links, loading }: AddToCalendarMenuConnectorProps) {
  const { t } = useTranslation('crd-space');
  return (
    <AddToCalendarMenu
      links={event && links ? mapCalendarEventLinks(event.profile.displayName, links) : undefined}
      loading={loading}
      triggerLabel={t('calendar.addToCalendar.trigger')}
    />
  );
}

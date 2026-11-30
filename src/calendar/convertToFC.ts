import type { EventInput } from '@fullcalendar/core';
import type { EventWithDeleted } from '../lib/event';

// Event names arrive HTML-escaped (twice in some legacy data); FullCalendar
// renders titles as text, so decode them here.
const decoder = document.createElement('textarea');
export const decode = (encoded: string): string => {
  decoder.innerHTML = encoded;
  return decoder.value;
};

export interface CalendarEventProps {
  original: EventWithDeleted,
}

const mapper = (uid: number) => (event: EventWithDeleted): EventInput => ({
  // repeating events share a pid, so the occurrence day is part of the id
  id: event.day ? `${event.pid}-${event.day}` : String(event.pid),
  groupId: String(event.pid),
  title: decode(decode(event.name)),
  allDay: event.allday,
  start: event.startDate,
  // FullCalendar's end is exclusive
  end: event.endDate + 1,
  classNames: [
    `plugin-calendar-cal-event-category-${event.cid}`,
    `plugin-calendar-cal-event-response-${(event.responses && event.responses[uid]) || 'no'}`,
    event.topicDeleted ? 'plugin-calendar-cal-event-topic-deleted' : '',
  ].filter(Boolean),
  extendedProps: { original: event } as CalendarEventProps,
});

const convertToFC = (
  events: EventWithDeleted[],
  uid: number
): EventInput[] => events.map(mapper(uid));

export default convertToFC;

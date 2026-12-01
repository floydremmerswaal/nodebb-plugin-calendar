import type { EventInfo } from './event';

export type Render = (template: string, data: Record<string, unknown>) => Promise<string>;

// Shared between server (app.renderAsync) and client (Benchpress.render), so the
// render function is injected instead of imported.
export const makeEventTemplate = (render: Render) => async function eventTemplate({
  event,
  isEmail,
  uid,
  canRespond,
}: {
  event: EventInfo,
  isEmail?: boolean,
  uid?: number,
  canRespond?: boolean,
}): Promise<string> {
  const response = (uid && event.responses && event.responses[uid]) ? event.responses[uid] : 'no';
  const hasResponse = !!(uid && event.responses && event.responses[uid]);
  const active = {
    no: '',
    maybe: '',
    yes: '',
    ...(hasResponse ? { [response]: 'active' } : {}),
  };

  const units: ('day' | 'week' | 'month' | 'year')[] = ['day', 'week', 'month', 'year'];

  const repeatsEveryUnit = event.repeats && units.find(x => event.repeats?.every[x]);
  const repeatsEndDateFinite = Number.isFinite(event.repeats && event.repeats.endDate);
  const reminders = event.reminders.sort((a, b) => a - b);

  return await render('partials/calendar/event/post', {
    event,
    isEmail,
    uid,
    response,
    active,
    repeatsEveryUnit,
    repeatsEndDateFinite,
    reminders,
    canRespond,
    responseTypes: ['yes', 'maybe', 'no'],
  });
};

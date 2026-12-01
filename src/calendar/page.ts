// Page module `forum/calendar` (plugin.json "modules": "../client/calendar.js").
// ajaxify calls init() every time the `calendar` template has been rendered.
import { Calendar } from '@fullcalendar/core';
import type {
  CalendarOptions,
  EventClickArg,
  EventInput,
  EventSourceFuncArg,
  LocaleInput,
} from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import allLocales from '@fullcalendar/core/locales-all';
import { getLanguage, translate } from 'translator';

import type { EventWithDeleted } from '../lib/event';
import convertToFC, { CalendarEventProps, decode } from './convertToFC';
import displayEvent, {
  afterDisplay,
  disposeModal,
  DisplayedEvent,
  fillModal,
  showModal,
} from './modal';
import {
  alertError,
  currentPath,
  emit,
  getAjaxify,
  getConfig,
  getHooks,
  getUid,
} from './globals';

const MODAL_ID = 'plugin-calendar-cal-event-display';
const ONLY_YES_CLASS = 'plugin-calendar-cal-only-yes';

// ---------------------------------------------------------------------------
// views

// Old (FullCalendar 3) view names may still be stored in the settings
const LEGACY_VIEWS: Record<string, string> = {
  month: 'dayGridMonth',
  agendaWeek: 'timeGridWeek',
  agendaDay: 'timeGridDay',
  basicWeek: 'dayGridWeek',
  basicDay: 'dayGridDay',
};
const KNOWN_VIEWS = new Set([
  'dayGridMonth', 'dayGridWeek', 'dayGridDay', 'dayGridYear', 'dayGrid',
  'timeGridWeek', 'timeGridDay', 'timeGrid',
  'listDay', 'listWeek', 'listMonth', 'listYear', 'list',
]);
const DEFAULT_VIEWS = ['dayGridMonth', 'timeGridWeek', 'timeGridDay'];

export const parseViews = (setting?: string): string[] => {
  const views = (setting || '')
    .split(',')
    .map(x => x.trim())
    .filter(Boolean)
    .map(x => LEGACY_VIEWS[x] || x)
    .filter(x => KNOWN_VIEWS.has(x));
  const unique = Array.from(new Set(views));
  return unique.length ? unique : DEFAULT_VIEWS;
};

// ---------------------------------------------------------------------------
// locale

const getLang = (): string => {
  let lang = '';
  try {
    lang = getConfig().userLang || getLanguage() || '';
  } catch (e) {
    lang = '';
  }
  return lang.replace(/_/g, '-') || 'en';
};

// Same lookup FullCalendar does: "pt-BR" → "pt-br" → "pt"
const findLocale = (lang: string): LocaleInput | undefined => {
  const parts = lang.toLowerCase().split('-');
  for (let i = parts.length; i > 0; i -= 1) {
    const code = parts.slice(0, i).join('-');
    const found = allLocales.find(l => l.code === code);
    if (found) {
      return found;
    }
  }
  return undefined;
};

// All list views share the button text "list"; when several are configured,
// add the period so the buttons can be told apart.
const listViewOptions = (views: string[], lang: string): CalendarOptions['views'] => {
  const listViews = views.filter(v => v.startsWith('list'));
  if (listViews.length < 2) {
    return {};
  }
  const text = {
    list: 'list',
    day: 'day',
    week: 'week',
    month: 'month',
    year: 'year',
    ...(findLocale(lang)?.buttonText || {}),
  } as Record<string, string>;
  const result: NonNullable<CalendarOptions['views']> = {};
  listViews.forEach((view) => {
    const unit = view.slice(4).toLowerCase();
    if (text[unit]) {
      result[view] = { buttonText: `${text.list} (${text[unit]})` };
    }
  });
  return result;
};

// ---------------------------------------------------------------------------
// routes: calendar, calendar/event/:pid, calendar/event/:pid/:day

interface Route {
  pid?: number,
  day?: string,
}

const ROUTE_RE = /^calendar(?:\/event\/(\d+)(?:\/(\d{4}-\d{2}-\d{2}))?)?$/;

const parseRoute = (url: string): Route | null => {
  const path = url.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
  const match = path.match(ROUTE_RE);
  if (!match) {
    return null;
  }
  return {
    pid: match[1] ? parseInt(match[1], 10) : undefined,
    day: match[2] || undefined,
  };
};

const eventPath = ({ pid, day }: DisplayedEvent): string => (
  day ? `calendar/event/${pid}/${day}` : `calendar/event/${pid}`
);

// ---------------------------------------------------------------------------
// page state

interface PageState {
  calendar: Calendar,
  calendarEl: HTMLElement,
  modalEl: HTMLElement,
  displayed: DisplayedEvent | null,
  onlyYes: boolean,
  onModalHidden: () => void,
}

let page: PageState | null = null;
// bumped on every init/destroy so that a slow async init can tell it is stale
let generation = 0;

const destroy = (): void => {
  generation += 1;
  if (!page) {
    return;
  }
  const { calendar, modalEl, onModalHidden } = page;
  page = null;

  modalEl.removeEventListener('hidden.bs.modal', onModalHidden);
  disposeModal(modalEl);
  calendar.destroy();
};

const syncOnlyYesButton = (state: PageState): void => {
  const button = state.calendarEl.querySelector('.fc-onlyYes-button');
  if (button) {
    button.classList.toggle('fc-button-active', state.onlyYes);
    button.setAttribute('aria-pressed', String(state.onlyYes));
  }
};

const showEvent = (state: PageState, event: EventWithDeleted): void => {
  const displayed = { pid: event.pid, day: event.repeats ? event.day : undefined };
  state.displayed = displayed; // eslint-disable-line no-param-reassign
  displayEvent(state.modalEl, { ...event, day: displayed.day }, getUid()).catch((err) => {
    // eslint-disable-next-line no-console
    console.error('[calendar] could not display event', err);
    alertError(err);
  });
};

const findLoadedEvent = (state: PageState, { pid, day }: Route): EventWithDeleted | null => {
  const matches = state.calendar.getEvents()
    .map(fcEvent => (fcEvent.extendedProps as CalendarEventProps).original)
    .filter(original => original && original.pid === pid);
  const exact = matches.find(original => !day || original.day === day);
  if (exact) {
    return exact;
  }
  const fallback = matches[0] || null;
  // asked for a specific occurrence we have not loaded: a page load renders it properly
  return day ? null : fallback;
};

/** Handle navigation between calendar URLs in place; false means "let ajaxify load it" */
const handleRoute = (state: PageState, route: Route): boolean => {
  if (!route.pid) {
    if (state.modalEl.classList.contains('show')) {
      $(state.modalEl).modal('hide');
    }
    return true;
  }

  const { displayed } = state;
  if (
    displayed && displayed.pid === route.pid && displayed.day === route.day &&
    state.modalEl.querySelector('.plugin-calendar-event')
  ) {
    showModal(state.modalEl);
    return true;
  }

  const event = findLoadedEvent(state, route);
  if (!event) {
    return false;
  }
  showEvent(state, event);
  return true;
};

// Registered once (module scope). hooks.onPage() listeners would not work here:
// core unregisters them on action:ajaxify.start before ours could run.
const onAjaxifyStart = (data: { url: string | null }): void => {
  if (!page || typeof data.url !== 'string') {
    return;
  }

  const target = data.url;
  const route = parseRoute(target);
  const ajaxify = getAjaxify();
  // a refresh (same page) is a real reload; popstate/link to another calendar URL is handled here
  const isRefresh = target.split(/[?#]/)[0] === ajaxify.currentPage;

  if (route && !isRefresh && handleRoute(page, route)) {
    // eslint-disable-next-line no-param-reassign
    data.url = null; // abort the ajaxify request, see NodeBB public/src/ajaxify.js
    // back/forward already changed the location (replace), a link click did not (push)
    const alreadyThere = currentPath() === target.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
    ajaxify.updateHistory(target, alreadyThere);
    return;
  }

  destroy();
};

getHooks().then((hooks) => {
  hooks.on('action:ajaxify.start', onAjaxifyStart);
}, (err) => {
  // eslint-disable-next-line no-console
  console.error('[calendar] could not load hooks module', err);
});

// ---------------------------------------------------------------------------
// init

export async function init(): Promise<void> {
  destroy();
  const myGeneration = generation;

  const calendarEl = document.getElementById('calendar');
  // The modal must be a child of <body> to stack above Bootstrap's backdrop.
  // Remove the one left over from an earlier visit (should be gone already).
  const modalEl = document.querySelector<HTMLElement>(`#content #${MODAL_ID}`) ||
    document.getElementById(MODAL_ID);
  if (!calendarEl || !modalEl) {
    return;
  }
  document.querySelectorAll(`body > #${MODAL_ID}`).forEach((el) => {
    if (el !== modalEl) {
      el.remove();
    }
  });

  const data = getAjaxify().data;
  // Phones: a month grid is unreadable (titles cut to a few letters, fixed height
  // with its own scrollbar), so start with the month list and let it grow.
  const narrow = window.matchMedia('(max-width: 575.98px)').matches;
  const configured = parseViews(data.calendarViews);
  const views = narrow ? Array.from(new Set(['listMonth', ...configured])) : configured;
  const lang = getLang();

  let onlyYesText = 'Show only "Yes"';
  let onlyYesHint = '';
  try {
    [onlyYesText, onlyYesHint] = (await Promise.all([
      translate('[[calendar:only_yes]]'),
      translate('[[calendar:only_yes_long]]'),
    ])).map(decode);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[calendar] translation failed', err);
  }
  if (myGeneration !== generation || !calendarEl.isConnected) {
    return; // navigated away (or re-initialised) while waiting
  }

  document.body.appendChild(modalEl);

  const route = parseRoute(currentPath());
  const eventData = data.eventData || null;
  const initialEvent = eventData && route && route.pid === eventData.pid ? eventData : null;

  // eslint-disable-next-line prefer-const
  let state: PageState;

  const fetchEvents = (
    info: EventSourceFuncArg,
    success: (events: EventInput[]) => void,
    failure: (err: Error) => void
  ) => {
    emit('plugins.calendar.getEventsByDate', {
      startDate: info.start.valueOf(),
      endDate: info.end.valueOf(),
    }).then(
      events => success(convertToFC(events || [], getUid())),
      (err: Error) => {
        if (err && err.message) {
          alertError(err);
        }
        failure(err);
      }
    );
  };

  const options: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, listPlugin],
    themeSystem: 'standard',
    locales: allLocales,
    locale: lang,
    timeZone: 'local',
    initialView: views[0],
    ...(narrow ? { height: 'auto' } : {}),
    ...(initialEvent ? { initialDate: initialEvent.day || initialEvent.startDate } : {}),
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: `onlyYes ${views.join(',')}`,
    },
    customButtons: {
      onlyYes: {
        text: onlyYesText,
        hint: onlyYesHint || onlyYesText,
        click: () => {
          state.onlyYes = !state.onlyYes;
          calendarEl.classList.toggle(ONLY_YES_CLASS, state.onlyYes);
          syncOnlyYesButton(state);
        },
      },
    },
    views: listViewOptions(views, lang),
    // FullCalendar 3 rendered timed events as blocks in month view; keep that so
    // the category colours apply to every event
    eventDisplay: 'block',
    editable: false,
    events: fetchEvents,
    eventClick: ({ event, jsEvent }: EventClickArg) => {
      jsEvent.preventDefault();
      const { original } = event.extendedProps as CalendarEventProps;
      if (!original) {
        return;
      }
      showEvent(state, original);
      if (state.displayed) {
        getAjaxify().updateHistory(eventPath(state.displayed));
      }
    },
    datesSet: () => {
      if (state) {
        syncOnlyYesButton(state);
      }
    },
  };

  const calendar = new Calendar(calendarEl, options);

  const onModalHidden = () => {
    if (page !== state) {
      return;
    }
    state.displayed = null;
    // closed by the user (not by navigating back): return the URL to the calendar
    const current = parseRoute(currentPath());
    if (current && current.pid) {
      getAjaxify().updateHistory('calendar');
    }
    // the user may have changed their response in the modal
    calendar.refetchEvents();
  };

  state = {
    calendar,
    calendarEl,
    modalEl,
    displayed: null,
    onlyYes: false,
    onModalHidden,
  };
  page = state;

  modalEl.addEventListener('hidden.bs.modal', onModalHidden);
  calendar.render();

  if (initialEvent) {
    // card was rendered server-side into the template (eventHTML)
    const displayed = {
      pid: initialEvent.pid,
      day: initialEvent.repeats ? (route?.day || initialEvent.day) : undefined,
    };
    state.displayed = displayed;
    fillModal(modalEl, displayed);
    showModal(modalEl);
    // TODO(client): repeating events need the day picker in the card set up to
    // `displayed.day`; setupPost() is expected to take care of that.
    afterDisplay(modalEl, displayed);
  } else if (route && route.pid) {
    // event not found or not visible to this user
    getAjaxify().updateHistory('calendar', true);
  }
}

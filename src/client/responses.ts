import { translate } from 'translator';
import { render } from 'benchpress';
import * as alerts from 'alerts';
import type { Response, ResponseCollection, ResponseHistoryItem } from '../lib/responses';
import { translateCards } from './translation';
import { localDateToDay, dayToLocalDate } from './dateInputs';

// Day-picker helpers for repeating events (see dateInputs.ts)
export { localDateToDay, dayToLocalDate };

const responseValues: Response[] = ['yes', 'maybe', 'no'];

const reportError = (err: Error | null | undefined) => {
  if (err && err.message) {
    alerts.error(err);
  }
};

const getPid = (el: Element): number => parseInt(el.closest('[data-pid]')?.getAttribute('data-pid') || '', 10);

const getStartDate = (container: HTMLElement): number | undefined => {
  const start = parseInt(container.dataset.startDate || '', 10);
  return Number.isFinite(start) ? start : undefined;
};

const getResponses = (pid: number, day?: string) => new Promise<ResponseCollection>((
  resolve,
  reject
) => {
  socket.emit('plugins.calendar.getResponses', { pid, day: day || undefined }, (err, responses) => {
    if (err) {
      reject(err);
    } else {
      resolve(responses);
    }
  });
});

const getUserResponse = (pid: number, day?: string) => new Promise<Response | null>((
  resolve,
  reject
) => {
  socket.emit('plugins.calendar.getUserResponse', { pid, day: day || undefined }, (err, value) => {
    if (err) {
      reject(err);
    } else {
      resolve(value || null);
    }
  });
});

const getHistory = (pid: number, day?: string) => new Promise<ResponseHistoryItem[]>((
  resolve,
  reject
) => {
  socket.emit('plugins.calendar.getResponseHistory', { pid, day: day || undefined }, (err, entries) => {
    if (err) {
      reject(err);
    } else {
      resolve(entries || []);
    }
  });
});

const badgeClass: Record<Response, string> = {
  yes: 'text-bg-success',
  maybe: 'text-bg-secondary',
  no: 'text-bg-danger',
};

// e.g. "di 1 dec 2026, 14:32" in the forum language
const formatWhen = (timestamp: number): string => {
  const lang = (config.userLang || 'en-GB').replace(/_/g, '-');
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  try {
    return new Date(timestamp).toLocaleString(lang, options);
  } catch (e) {
    return new Date(timestamp).toLocaleString(undefined, options);
  }
};

// Display names arrive HTML-escaped (they are rendered as HTML elsewhere); decode for textContent.
const decodeEntities = (html: string): string => {
  const el = document.createElement('textarea');
  el.innerHTML = html;
  return el.value;
};

type SortMode = 'alpha' | 'time';
type CalendarConfig = { responsesDisplay?: string, responsesSort?: string };
const calendarConfig = (): CalendarConfig => (config as { calendar?: CalendarConfig }).calendar || {};

// The viewer's choice is remembered in their browser; the ACP setting is the default.
const SORT_STORAGE_KEY = 'plugin-calendar:responsesSort';
const getSortMode = (): SortMode => {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(SORT_STORAGE_KEY);
  } catch (e) {
    // storage unavailable (private mode, blocked site data)
  }
  const mode = stored || calendarConfig().responsesSort;
  return mode === 'time' ? 'time' : 'alpha';
};
const setSortMode = (mode: SortMode) => {
  try {
    window.localStorage.setItem(SORT_STORAGE_KEY, mode);
  } catch (e) {
    // ignore
  }
};

type Sortable = { displayname?: string, respondedAt?: number | null };
const byName = (a: Sortable, b: Sortable) => (a.displayname || '')
  .localeCompare(b.displayname || '', undefined, { sensitivity: 'base' });
// First come first: responses from before the history existed (no time) come first.
const byTime = (a: Sortable, b: Sortable) => {
  const ta = a.respondedAt ?? -Infinity;
  const tb = b.respondedAt ?? -Infinity;
  return ta === tb ? byName(a, b) : ta - tb;
};

const historyList = (container: HTMLElement) => container.querySelector<HTMLElement>('.plugin-calendar-event-responses-history-list');

const loadHistory = async (container: HTMLElement): Promise<void> => {
  const list = historyList(container);
  const pid = getPid(container);
  if (!list || !Number.isFinite(pid)) {
    return;
  }
  const day = container.dataset.day;
  const entries = await getHistory(pid, day);
  if (container.dataset.day !== day) {
    return; // another day was picked meanwhile
  }
  const html = await render('partials/calendar/event/response-history', {
    entries: entries.map(entry => ({
      ...entry,
      fromClass: entry.from ? badgeClass[entry.from] : '',
      toClass: badgeClass[entry.to],
      iso: new Date(entry.timestamp).toISOString(),
      when: formatWhen(entry.timestamp),
    })),
  });
  list.innerHTML = await translate(html);
  list.dataset.loaded = 'true';
};

const collapseHistory = (container: HTMLElement) => {
  const list = historyList(container);
  if (list) {
    list.classList.add('d-none');
    list.innerHTML = '';
    delete list.dataset.loaded;
  }
  container.querySelector('.plugin-calendar-event-responses-history-toggle')?.setAttribute('aria-expanded', 'false');
};

const onHistoryToggleClick = async (toggle: HTMLElement) => {
  const container = toggle.closest<HTMLElement>('.plugin-calendar-event-responses');
  const list = container && historyList(container);
  if (!container || !list) {
    return;
  }
  const show = list.classList.contains('d-none');
  if (show) {
    try {
      // always refetch: others may have changed their response meanwhile
      await loadHistory(container);
    } catch (err) {
      reportError(err as Error);
      return;
    }
  }
  list.classList.toggle('d-none', !show);
  toggle.setAttribute('aria-expanded', String(show));
};

const setActiveButton = (container: HTMLElement, value: Response | null) => {
  container.querySelectorAll<HTMLButtonElement>('.plugin-calendar-event-responses-user [data-value]').forEach((btn) => {
    const active = btn.dataset.value === value;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
};

const collapseLists = (container: HTMLElement) => {
  const lists = container.querySelector<HTMLElement>('.plugin-calendar-event-responses-lists');
  if (!lists) {
    return;
  }
  lists.dataset.loaded = 'false';
  lists.querySelectorAll<HTMLElement>('ul').forEach((ul) => {
    ul.classList.add('d-none');
    ul.innerHTML = '';
  });
  lists.querySelectorAll<HTMLElement>('.plugin-calendar-event-responses-toggle').forEach((btn) => {
    btn.setAttribute('aria-expanded', 'false');
  });
  lists.querySelectorAll<HTMLElement>('[data-preview]').forEach((el) => {
    el.textContent = '…';
  });
  container.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    el.textContent = '';
  });
};

const loadLists = async (container: HTMLElement): Promise<boolean> => {
  const lists = container.querySelector<HTMLElement>('.plugin-calendar-event-responses-lists');
  const pid = getPid(container);
  if (!lists || !Number.isFinite(pid)) {
    return false;
  }

  const day = container.dataset.day;
  const responses = await getResponses(pid, day);
  if (container.dataset.day !== day) {
    return false; // another day was picked meanwhile
  }
  if (!responses || !responses.yes || !responses.maybe || !responses.no) {
    return false;
  }

  // ACP setting (config.calendar, see clientConfig on the server)
  const names = calendarConfig().responsesDisplay === 'names';
  const sort = getSortMode();
  const compare = sort === 'time' ? byTime : byName;

  const sorted = responseValues.map(type => [...responses[type]].sort(compare));
  const nobody = await translate('[[calendar:nobody]]');
  const html = await Promise.all(responseValues.map((responseType, i) => render(
    'partials/calendar/event/response-list',
    {
      responseType,
      names,
      users: sorted[i].map(user => ({
        ...user,
        respondedAtText: user.respondedAt ? formatWhen(user.respondedAt) : '',
      })),
    }
  ).then(rendered => translate(rendered))));

  const sortGroup = lists.querySelector<HTMLElement>('.plugin-calendar-event-responses-sort');
  if (sortGroup) {
    sortGroup.classList.remove('d-none');
    sortGroup.querySelectorAll<HTMLElement>('[data-sort]').forEach((btn) => {
      const active = btn.dataset.sort === sort;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  responseValues.forEach((type, i) => {
    const ul = lists.querySelector<HTMLElement>(`.plugin-calendar-event-responses-list-${type}`);
    if (ul) {
      ul.innerHTML = html[i];
    }
    container.querySelectorAll<HTMLElement>(`[data-count="${type}"]`).forEach((count) => {
      count.textContent = String(responses[type].length);
    });
    const preview = lists.querySelector<HTMLElement>(`[data-preview="${type}"]`);
    if (preview) {
      preview.textContent = sorted[i].length ?
        sorted[i].map(user => decodeEntities(user.displayname || '')).join(', ') :
        nobody;
    }
  });
  lists.dataset.loaded = 'true';
  return true;
};

const setupDayInput = (container: HTMLElement) => {
  const input = container.querySelector<HTMLInputElement>('.plugin-calendar-event-responses-day input');
  if (!input) {
    return;
  }
  // empty `data-day` = responses for the event as a whole (no specific occurrence)
  input.value = dayToLocalDate(container.dataset.day || '', getStartDate(container));
};

/**
 * Set up the responses UI of one `.plugin-calendar-event-responses` element:
 * day picker value, visibility of the yes/maybe/no buttons, the current user's response.
 */
const setupResponses = async (container: HTMLElement): Promise<void> => {
  const pid = getPid(container);
  if (!Number.isFinite(pid)) {
    return;
  }
  // eslint-disable-next-line no-param-reassign
  container.dataset.setup = 'true';

  setupDayInput(container);

  // counts and the one-line name previews are shown without a click
  loadLists(container).catch(reportError);

  const buttons = container.querySelector<HTMLElement>('.plugin-calendar-event-responses-user');
  if (!buttons || !app.user.uid) {
    return;
  }

  try {
    const day = container.dataset.day;
    const value = await getUserResponse(pid, day);
    if (container.dataset.day !== day) {
      return; // another day was picked meanwhile
    }
    buttons.style.display = '';
    container.classList.add('plugin-calendar-can-respond');
    // no response yet: no button active (the counts would not match otherwise)
    setActiveButton(container, value);
  } catch (err) {
    if ((err as Error)?.message !== '[[error:no-privileges]]') {
      reportError(err as Error);
    }
  }
};

const onResponseClick = (button: HTMLElement) => {
  const container = button.closest<HTMLElement>('.plugin-calendar-event-responses');
  const value = button.dataset.value as Response;
  if (!container || !responseValues.includes(value)) {
    return;
  }
  const pid = getPid(container);
  const day = container.dataset.day || undefined;

  socket.emit('plugins.calendar.submitResponse', { pid, value, day }, (err) => {
    if (err) {
      reportError(err);
      return;
    }
    alerts.success();
    setActiveButton(container, value);
    loadLists(container).catch(reportError);
    if (historyList(container)?.dataset.loaded === 'true') {
      loadHistory(container).catch(reportError);
    }
  });
};

// Same breakpoint as event.scss: wider screens always show the full lists.
const listsAlwaysOpen = () => window.matchMedia('(min-width: 768px)').matches;

const onToggleClick = async (toggle: HTMLElement) => {
  if (listsAlwaysOpen()) {
    return;
  }
  const container = toggle.closest<HTMLElement>('.plugin-calendar-event-responses');
  const lists = container?.querySelector<HTMLElement>('.plugin-calendar-event-responses-lists');
  const type = toggle.dataset.type;
  if (!container || !lists || !type) {
    return;
  }
  const ul = lists.querySelector<HTMLElement>(`.plugin-calendar-event-responses-list-${type}`);
  if (!ul) {
    return;
  }

  const show = ul.classList.contains('d-none');
  if (show && lists.dataset.loaded !== 'true') {
    try {
      if (!await loadLists(container)) {
        return;
      }
    } catch (err) {
      reportError(err as Error);
      return;
    }
  }
  ul.classList.toggle('d-none', !show);
  toggle.setAttribute('aria-expanded', String(show));
};

const onDayChange = (input: HTMLInputElement) => {
  const container = input.closest<HTMLElement>('.plugin-calendar-event-responses');
  if (!container) {
    return;
  }
  container.dataset.day = localDateToDay(input.value, getStartDate(container));
  collapseLists(container);
  collapseHistory(container);
  setupResponses(container);
};

let initialized = false;

/** Register the delegated (document-level) event handlers. Idempotent. */
export const initialize = (): void => {
  if (initialized) {
    return;
  }
  initialized = true;

  document.body.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    if (!target || typeof target.closest !== 'function') {
      return;
    }
    const responseButton = target.closest<HTMLElement>('.plugin-calendar-event-responses-user [data-value]');
    if (responseButton) {
      e.preventDefault();
      onResponseClick(responseButton);
      return;
    }
    const sortButton = target.closest<HTMLElement>('.plugin-calendar-event-responses-sort [data-sort]');
    if (sortButton) {
      e.preventDefault();
      setSortMode(sortButton.dataset.sort === 'time' ? 'time' : 'alpha');
      // re-render every loaded list on the page in the new order
      document.querySelectorAll<HTMLElement>('.plugin-calendar-event-responses-lists[data-loaded="true"]').forEach((lists) => {
        const container = lists.closest<HTMLElement>('.plugin-calendar-event-responses');
        if (container) {
          loadLists(container).catch(reportError);
        }
      });
      return;
    }
    const historyToggle = target.closest<HTMLElement>('.plugin-calendar-event-responses-history-toggle');
    if (historyToggle) {
      e.preventDefault();
      onHistoryToggleClick(historyToggle);
      return;
    }
    const toggle = target.closest<HTMLElement>('.plugin-calendar-event-responses-toggle');
    if (toggle) {
      e.preventDefault();
      onToggleClick(toggle);
    }
  });

  document.body.addEventListener('change', (e) => {
    const target = e.target as Element | null;
    if (target && typeof target.matches === 'function' && target.matches('.plugin-calendar-event-responses-day input')) {
      onDayChange(target as HTMLInputElement);
    }
  });
};

const noop = () => {};

/**
 * Set up the responses UI of the event in post `pid`, everywhere it appears on the page
 * (topic, calendar page modal, ...). Translates the event card first if necessary
 * (translation replaces the card's innerHTML). Calls `cb` when done; also returns a promise.
 *
 * Calendar page usage: insert the card into an element with `data-pid`, set `data-day`
 * on the card's `[data-day]` element (for repeating events), then call this.
 */
export const setupPost = ({ pid }: { pid: number }, cb: () => void = noop): Promise<void> => {
  initialize();
  const scopes = [...document.querySelectorAll<HTMLElement>(`[data-pid="${pid}"]`)];

  return Promise.all(scopes.map(scope => translateCards(scope)))
    .then(() => {
      const containers = new Set<HTMLElement>();
      scopes.forEach((scope) => {
        scope.querySelectorAll<HTMLElement>('.plugin-calendar-event-responses').forEach((container) => {
          if (getPid(container) === pid) {
            containers.add(container);
          }
        });
      });
      return Promise.all([...containers].map(setupResponses));
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[calendar] failed to set up responses', err);
    })
    .then(() => cb());
};

/**
 * Set up every event card in `root` whose responses have not been set up yet.
 * Cards must already be translated. Cards inside the composer preview are skipped.
 */
export const setupAll = (root: ParentNode = document): Promise<void> => {
  initialize();
  const containers = [...root.querySelectorAll<HTMLElement>('.plugin-calendar-event-responses:not([data-setup])')]
    .filter(container => !container.closest('.composer'));
  return Promise.all(containers.map(setupResponses)).then(() => undefined);
};

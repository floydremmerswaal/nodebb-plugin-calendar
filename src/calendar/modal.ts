import { render } from 'benchpress';
import type { EventInfo } from '../lib/event';
import { makeEventTemplate } from '../lib/eventTemplate';
import { setupPost } from '../client/responses';
import { getConfig, getHooks } from './globals';

const eventTemplate = makeEventTemplate(render);

export interface DisplayedEvent {
  pid: number,
  day?: string,
}

/**
 * Wire up responses for the card in the modal, then fire
 * `action:calendar.event.display` (boot.js translates the card on that hook).
 * The hook fires after setupPost so translation sees the final markup; a timeout
 * makes sure it fires even if setupPost never calls back.
 */
export const afterDisplay = (modalEl: HTMLElement, { pid, day }: DisplayedEvent): void => {
  let fired = false;
  const fire = () => {
    if (fired) {
      return;
    }
    fired = true;
    getHooks().then(hooks => hooks.fire('action:calendar.event.display', {
      pid,
      day,
      modal: $(modalEl),
    }));
  };

  setTimeout(fire, 3000);
  try {
    setupPost({ pid }, fire);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[calendar] setting up responses failed', err);
    fire();
  }
};

/** Point the modal at `pid` and, if given, replace the card markup */
export const fillModal = (
  modalEl: HTMLElement,
  { pid, day }: DisplayedEvent,
  html?: string
): void => {
  const body = modalEl.querySelector<HTMLElement>('.modal-body');
  if (body) {
    body.setAttribute('data-pid', String(pid));
  }

  const content = modalEl.querySelector<HTMLElement>('.plugin-calendar-cal-event-content');
  if (content) {
    if (html !== undefined) {
      content.innerHTML = html;
    }
    if (day) {
      content.querySelectorAll('[data-day]').forEach(el => el.setAttribute('data-day', day));
    }
  }

  const link = modalEl.querySelector<HTMLAnchorElement>('.plugin-calendar-cal-go-to-post');
  if (link) {
    link.href = `${getConfig().relative_path}/post/${pid}`;
  }
};

export const showModal = (modalEl: HTMLElement): void => {
  $(modalEl).modal('show');
};

/**
 * Hide the modal and drop it from the DOM. Used when leaving the page: the modal
 * lives in <body> (see page.ts), so ajaxify would not remove it.
 */
export const disposeModal = (modalEl: HTMLElement): void => {
  const cleanup = () => {
    if (modalEl.isConnected) {
      $(modalEl).modal('dispose');
      modalEl.remove();
    }
    // Bootstrap ignores hide() while a show transition is running; make sure
    // no backdrop / scroll lock is left behind if that happened.
    if (!document.querySelector('.modal.show')) {
      document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('padding-right');
    }
  };

  if (!modalEl.classList.contains('show')) {
    cleanup();
    return;
  }
  modalEl.addEventListener('hidden.bs.modal', cleanup, { once: true });
  $(modalEl).modal('hide');
  setTimeout(cleanup, 1000);
};

/** Render the event card client-side and show it in the modal */
const displayEvent = async (
  modalEl: HTMLElement,
  event: EventInfo & { pid: number },
  uid: number
): Promise<void> => {
  const html = await eventTemplate({ event, uid });
  const displayed = { pid: event.pid, day: event.day || undefined };
  fillModal(modalEl, displayed, html);
  showModal(modalEl);
  afterDisplay(modalEl, displayed);
};

export default displayEvent;

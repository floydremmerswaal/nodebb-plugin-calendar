import { render } from 'benchpress';
import { translate } from 'translator';
import type { EventInfo, Keys } from '../lib/event';
import validateEvent from '../lib/validateEvent';
import { initialize as initTranslation } from './translation';
import remindersFactory from './reminders';
import repetitionFactory from './repetition';
import { toLocalInput, fromLocalInput, localTimeOfDay } from './dateInputs';

const MODAL_ID = 'plugin-calendar-event-editor';

/**
 * Result of the editor:
 * - `EventInfo`: save this event
 * - `null`: delete the event
 * - `undefined`: cancelled, leave everything as it is
 */
export type EditorResult = EventInfo | null | undefined;

export interface EditorOptions {
  canPostMandatory: boolean;
}

interface Editor {
  open(data: Partial<EventInfo>, options: EditorOptions): Promise<EditorResult>;
}

const makeDefaultEvent = (): EventInfo => {
  // next full hour, one hour long
  const start = new Date();
  start.setHours(start.getHours() + 1, 0, 0, 0);
  return {
    name: '',
    allday: false,
    startDate: start.valueOf(),
    endDate: start.valueOf() + (1000 * 60 * 60),
    reminders: [],
    location: '',
    description: '',
    mandatory: false,
    repeats: null,
  };
};

const createEditor = (modalEl: HTMLElement): Editor => {
  const $modal = $(modalEl);
  const q = <T extends HTMLElement>(selector: string) => modalEl.querySelector<T>(selector)!;

  const inputs = {
    name: q<HTMLInputElement>('#plugin-calendar-event-editor-name'),
    allday: q<HTMLInputElement>('#plugin-calendar-event-editor-allday'),
    startDate: q<HTMLInputElement>('#plugin-calendar-event-editor-startDate'),
    endDate: q<HTMLInputElement>('#plugin-calendar-event-editor-endDate'),
    location: q<HTMLInputElement>('#plugin-calendar-event-editor-location'),
    description: q<HTMLTextAreaElement>('#plugin-calendar-event-editor-description'),
    mandatory: q<HTMLInputElement>('#plugin-calendar-event-editor-mandatory'),
  };
  const mandatoryGroup = q<HTMLElement>('#plugin-calendar-event-editor-mandatory-group');
  const datesFeedback = q<HTMLElement>('#plugin-calendar-event-editor-dates-feedback');
  const submitButton = q<HTMLButtonElement>('#plugin-calendar-event-editor-submit');
  const deleteButton = q<HTMLButtonElement>('#plugin-calendar-event-editor-delete');
  const form = q<HTMLFormElement>('form');

  const reminders = remindersFactory(modalEl);
  const repetition = repetitionFactory(modalEl);

  // times to restore when "all day" is switched off again
  let savedTimes = { start: '09:00', end: '10:00' };

  const setDateInputs = (allday: boolean, start: number, end: number) => {
    const type = allday ? 'date' : 'datetime-local';
    inputs.startDate.type = type;
    inputs.endDate.type = type;
    inputs.startDate.value = toLocalInput(start, allday);
    inputs.endDate.value = toLocalInput(end, allday);
  };

  inputs.allday.addEventListener('change', () => {
    const allday = inputs.allday.checked;
    const start = fromLocalInput(inputs.startDate.value);
    const end = fromLocalInput(inputs.endDate.value);
    if (allday) {
      if (Number.isFinite(start) && Number.isFinite(end)) {
        savedTimes = { start: localTimeOfDay(start), end: localTimeOfDay(end) };
      }
      setDateInputs(true, start, end);
    } else {
      const startDay = inputs.startDate.value;
      const endDay = inputs.endDate.value;
      setDateInputs(
        false,
        startDay ? fromLocalInput(`${startDay}T${savedTimes.start}`) : NaN,
        endDay ? fromLocalInput(`${endDay}T${savedTimes.end}`) : NaN
      );
    }
  });

  const setInputs = (event: EventInfo) => {
    inputs.name.value = event.name;
    inputs.allday.checked = event.allday;
    setDateInputs(event.allday, event.startDate, event.endDate);
    if (!event.allday) {
      savedTimes = { start: localTimeOfDay(event.startDate), end: localTimeOfDay(event.endDate) };
    }
    reminders.setReminders(event.reminders || []);
    repetition.setRepeat(event.repeats);
    inputs.location.value = event.location;
    inputs.description.value = event.description;
    inputs.mandatory.checked = event.mandatory;
  };

  const getInputs = (): EventInfo => {
    const event: EventInfo = {
      name: inputs.name.value.trim(),
      allday: inputs.allday.checked,
      startDate: fromLocalInput(inputs.startDate.value),
      endDate: fromLocalInput(inputs.endDate.value),
      reminders: reminders.getReminders(),
      repeats: repetition.getRepeat(),
      location: inputs.location.value.trim(),
      description: inputs.description.value.trim(),
      mandatory: inputs.mandatory.checked,
    };

    if (event.allday && Number.isFinite(event.startDate) && Number.isFinite(event.endDate)) {
      const s = new Date(event.startDate);
      const e = new Date(event.endDate);

      s.setHours(0, 0, 0, 0);
      e.setHours(23, 59, 59, 999);

      event.startDate = s.valueOf();
      event.endDate = e.valueOf();
    }

    return event;
  };

  const invalidTargets = (failure: Keys | 'repeatEndDate'): HTMLElement[] => {
    switch (failure) {
      case 'name':
        return [inputs.name];
      case 'startDate':
        return [inputs.startDate];
      case 'endDate':
        return [inputs.endDate];
      case 'location':
        return [inputs.location];
      case 'description':
        return [inputs.description];
      case 'repeats':
        return [repetition.getSelect()];
      case 'repeatEndDate':
        return [repetition.getEndDateInput()];
      default:
        return [];
    }
  };

  const clearInvalid = () => {
    modalEl.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
    datesFeedback.classList.remove('d-block');
  };

  /** returns true if the event is invalid */
  const validate = (event: EventInfo): boolean => {
    clearInvalid();

    const [failed, failures] = validateEvent(event);
    if (failed) {
      failures.flatMap(invalidTargets).forEach(el => el.classList.add('is-invalid'));
      if (failures.includes('startDate') || failures.includes('endDate')) {
        datesFeedback.classList.add('d-block');
      }
    }
    const repetitionInvalid = repetition.validate();

    return failed || repetitionInvalid.length > 0;
  };

  let resolveCurrent: ((result: EditorResult) => void) | null = null;
  let validateOnChange = false;

  const finish = (result: EditorResult) => {
    const resolve = resolveCurrent;
    resolveCurrent = null;
    if (resolve) {
      resolve(result);
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
  });
  form.addEventListener('change', () => {
    if (validateOnChange) {
      validate(getInputs());
    }
  });

  submitButton.addEventListener('click', () => {
    const event = getInputs();
    validateOnChange = true;
    if (validate(event)) {
      const firstInvalid = modalEl.querySelector<HTMLElement>('.is-invalid');
      if (firstInvalid) {
        firstInvalid.focus();
      }
      return;
    }
    finish(event);
    $modal.modal('hide');
  });

  deleteButton.addEventListener('click', () => {
    finish(null);
    $modal.modal('hide');
  });

  modalEl.addEventListener('hidden.bs.modal', () => {
    // closed via cancel / X / Escape / backdrop
    finish(undefined);
  });

  return {
    open: (data, { canPostMandatory }) => {
      // a still-open previous request counts as cancelled
      finish(undefined);

      const event = { ...makeDefaultEvent(), ...data };
      setInputs(event);
      clearInvalid();
      validateOnChange = false;
      mandatoryGroup.classList.toggle('d-none', !canPostMandatory && !event.mandatory);

      return new Promise<EditorResult>((resolve) => {
        resolveCurrent = resolve;
        $modal.modal('show');
      });
    },
  };
};

let editor: Promise<Editor> | null = null;

const getEditor = (): Promise<Editor> => {
  if (editor) {
    return editor.then((ed) => {
      // the modal is appended to <body>; recreate it if something removed it
      if (document.getElementById(MODAL_ID)) {
        return ed;
      }
      editor = null;
      return getEditor();
    });
  }

  editor = (async () => {
    await initTranslation();
    const html = await translate(await render('partials/calendar/event-creation-modal', {}));

    const existing = document.getElementById(MODAL_ID);
    if (existing) {
      existing.remove();
    }
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html.trim();
    const modalEl = wrapper.firstElementChild as HTMLElement;
    document.body.appendChild(modalEl);

    return createEditor(modalEl);
  })();
  editor.catch(() => {
    editor = null;
  });

  return editor;
};

/** Load the editor modal in the background, so the first click opens it quickly */
export const preloadEditor = (): void => {
  getEditor().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('[calendar] failed to load event editor', err);
  });
};

/** Open the event editor modal with `data` prefilled */
export const editEvent = async (
  data: Partial<EventInfo>,
  options: EditorOptions
): Promise<EditorResult> => {
  const ed = await getEditor();
  return ed.open(data, options);
};

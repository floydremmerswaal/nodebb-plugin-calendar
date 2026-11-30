import type { Repeats } from '../lib/repetition';
import { toLocalInput, fromLocalInput } from './dateInputs';

type Unit = 'day' | 'week' | 'month' | 'year';
const units: Unit[] = ['day', 'week', 'month', 'year'];

const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;

export interface Repetition {
  setRepeat(repeat: Repeats | null): void;
  getRepeat(): Repeats | null;
  /** client-side checks that validateEvent does not cover; returns the invalid inputs */
  validate(): HTMLElement[];
  getSelect(): HTMLSelectElement;
  getEndDateInput(): HTMLInputElement;
}

/**
 * Repetition editor inside the event editor modal (`root`).
 * Markup: partials/calendar/event-creation-form.tpl + event-creation-custom-repeat.tpl
 */
const factory = (root: HTMLElement): Repetition => {
  const select = root.querySelector<HTMLSelectElement>('#plugin-calendar-event-editor-repetition')!;
  const custom = root.querySelector<HTMLElement>('#plugin-calendar-event-editor-repetition-custom')!;
  const daysOfWeek = custom.querySelector<HTMLElement>('#plugin-calendar-event-editor-repetition-custom-daysOfWeek')!;
  const daysFeedback = custom.querySelector<HTMLElement>('#plugin-calendar-event-editor-repetition-custom-daysOfWeek-feedback')!;
  const endDate = custom.querySelector<HTMLInputElement>('#plugin-calendar-event-editor-repetition-endDate')!;
  const dayInputs = [...daysOfWeek.querySelectorAll<HTMLInputElement>('input.btn-check')];
  const endRadio = (value: 'forever' | 'end') => custom.querySelector<HTMLInputElement>(`input[name="repetition-end"][value="${value}"]`)!;

  const isForever = () => !endRadio('end').checked;

  const updateVisibility = () => {
    custom.classList.toggle('d-none', select.value !== 'custom');
    endDate.classList.toggle('d-none', isForever());
  };

  const clearInvalid = () => {
    daysFeedback.classList.remove('d-block');
    endDate.classList.remove('is-invalid');
  };

  select.addEventListener('change', () => {
    updateVisibility();
  });
  custom.addEventListener('change', (e) => {
    if ((e.target as HTMLInputElement).name === 'repetition-end') {
      updateVisibility();
      if (!isForever() && !endDate.value) {
        endDate.value = toLocalInput(Date.now() + ONE_WEEK, true);
      }
    }
    if (dayInputs.some(input => input.checked)) {
      daysFeedback.classList.remove('d-block');
    }
  });

  const setDays = (days: number[]) => {
    dayInputs.forEach((input) => {
      // eslint-disable-next-line no-param-reassign
      input.checked = days.includes(parseInt(input.value, 10));
    });
  };

  const setEnd = (end: number | null) => {
    const forever = end == null || !Number.isFinite(end);
    endRadio(forever ? 'forever' : 'end').checked = true;
    endDate.value = toLocalInput(forever ? Date.now() + ONE_WEEK : end as number, true);
  };

  return {
    setRepeat: (repeat) => {
      clearInvalid();
      setDays([]);
      setEnd(null);

      if (!repeat || !repeat.every) {
        select.value = 'no-repeat';
      } else {
        const key = units.find(x => repeat.every[x]);
        if (key) {
          select.value = key;
        } else {
          select.value = 'custom';
          setDays(repeat.every.daysOfWeek || []);
          setEnd(repeat.endDate);
        }
      }
      updateVisibility();
    },
    getRepeat: () => {
      const value = select.value;
      if (value === 'no-repeat') {
        return null;
      }
      if ((units as string[]).includes(value)) {
        return {
          every: {
            [value]: true,
          },
          endDate: null,
        };
      }

      // custom: weekly on selected days
      const days = dayInputs
        .filter(input => input.checked)
        .map(input => parseInt(input.value, 10));

      if (isForever()) {
        return {
          every: { daysOfWeek: days },
          endDate: null,
        };
      }

      // inclusive: repeat until the end of the selected (local) day
      const end = fromLocalInput(`${endDate.value}T23:59:59.999`);
      return {
        every: { daysOfWeek: days },
        endDate: end,
      };
    },
    validate: () => {
      clearInvalid();
      const invalid: HTMLElement[] = [];
      if (select.value !== 'custom') {
        return invalid;
      }
      if (!dayInputs.some(input => input.checked)) {
        daysFeedback.classList.add('d-block');
        invalid.push(daysOfWeek);
      }
      if (!isForever() && !Number.isFinite(fromLocalInput(endDate.value))) {
        endDate.classList.add('is-invalid');
        invalid.push(endDate);
      }
      return invalid;
    },
    getSelect: () => select,
    getEndDateInput: () => endDate,
  };
};

export default factory;

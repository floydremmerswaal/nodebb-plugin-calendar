import moment from 'moment';

const units = {
  mm: 1000 * 60,
  hh: 1000 * 60 * 60,
  dd: 1000 * 60 * 60 * 24,
};

export interface Reminders {
  setReminders(reminders: number[]): void;
  getReminders(): number[];
  addReminder(n: number): void;
  removeReminder(n: number): void;
}

/**
 * Reminder editor inside the event editor modal (`root`).
 * Markup: partials/calendar/event-creation-form.tpl + event-creation-custom-reminder.tpl
 */
const factory = (root: HTMLElement): Reminders => {
  const list = root.querySelector<HTMLUListElement>('#plugin-calendar-event-editor-reminders')!;
  const select = root.querySelector<HTMLSelectElement>('#plugin-calendar-event-editor-reminders-add')!;
  const custom = root.querySelector<HTMLElement>('#plugin-calendar-event-editor-reminder-custom')!;
  const customNumber = custom.querySelector<HTMLInputElement>('#plugin-calendar-event-editor-reminder-custom-number')!;
  const customAdd = custom.querySelector<HTMLButtonElement>('#plugin-calendar-event-editor-reminder-custom-add')!;
  const customCancel = custom.querySelector<HTMLButtonElement>('#plugin-calendar-event-editor-reminder-custom-cancel')!;

  // already-translated "Delete" label of the modal's delete button
  const removeLabel = root.querySelector('#plugin-calendar-event-editor-delete')?.getAttribute('aria-label') || 'Delete';

  let reminders: number[] = [];

  const renderList = () => {
    const zero = moment(0);
    list.innerHTML = '';
    reminders.forEach((n) => {
      const li = document.createElement('li');
      li.className = 'plugin-calendar-event-editor-reminder badge text-bg-light border d-inline-flex align-items-center gap-1 fs-6 fw-normal';
      li.dataset.value = String(n);

      const text = document.createElement('span');
      text.textContent = zero.to(n, true);
      li.appendChild(text);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn-close remove';
      remove.style.fontSize = '0.6em';
      remove.setAttribute('aria-label', removeLabel);
      remove.title = removeLabel;
      li.appendChild(remove);

      list.appendChild(li);
    });
  };

  const hideCustom = () => {
    custom.classList.add('d-none');
  };

  const methods: Reminders = {
    setReminders: (values) => {
      reminders = [...new Set(values)].filter(n => Number.isFinite(n)).sort((a, b) => a - b);
      renderList();
      select.value = '';
      hideCustom();
    },
    getReminders: () => [...reminders],
    addReminder: (n) => {
      if (!Number.isFinite(n) || n <= 0 || reminders.includes(n)) {
        return;
      }
      reminders = [...reminders, n].sort((a, b) => a - b);
      renderList();
    },
    removeReminder: (n) => {
      reminders = reminders.filter(x => x !== n);
      renderList();
    },
  };

  select.addEventListener('change', () => {
    const { value } = select;
    if (value === 'custom') {
      custom.classList.remove('d-none');
      customNumber.focus();
    } else if (value) {
      methods.addReminder(parseInt(value, 10));
      hideCustom();
    }
    select.value = '';
  });

  customAdd.addEventListener('click', () => {
    const checked = custom.querySelector<HTMLInputElement>('input[name="reminder-custom-unit"]:checked');
    const unit = checked?.value as keyof typeof units | undefined;
    const number = parseInt(customNumber.value, 10);
    if (!unit || !units[unit] || !Number.isFinite(number) || number <= 0) {
      customNumber.classList.add('is-invalid');
      return;
    }
    customNumber.classList.remove('is-invalid');
    methods.addReminder(units[unit] * number);
    hideCustom();
  });

  customCancel.addEventListener('click', hideCustom);

  list.addEventListener('click', (e) => {
    const target = e.target as Element;
    const remove = target.closest('.remove');
    if (!remove) {
      return;
    }
    e.preventDefault();
    const n = parseInt(remove.closest<HTMLElement>('li')?.dataset.value || '', 10);
    methods.removeReminder(n);
  });

  return methods;
};

export default factory;

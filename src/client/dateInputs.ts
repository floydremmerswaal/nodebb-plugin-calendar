// Conversion between epoch milliseconds and the values of native
// <input type="datetime-local"> / <input type="date"> elements.
// Both input types work in the browser's local time zone.

const pad = (n: number): string => String(n).padStart(2, '0');

/** epoch ms -> `YYYY-MM-DD` (date only) or `YYYY-MM-DDTHH:MM`, in local time */
export const toLocalInput = (ms: number, dateOnly: boolean): string => {
  const d = new Date(ms);
  if (!Number.isFinite(ms) || Number.isNaN(d.valueOf())) {
    return '';
  }
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return dateOnly ? date : `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const inputPattern = /^(\d{4,})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;

/**
 * `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM[:SS[.mmm]]` (local time) -> epoch ms.
 * Parsed by hand, because `new Date('YYYY-MM-DD')` is interpreted as UTC.
 * Returns NaN for empty / invalid input.
 */
export const fromLocalInput = (value: string): number => {
  const m = inputPattern.exec(value.trim());
  if (!m) {
    return NaN;
  }
  const [, y, mo, d, h = '0', mi = '0', s = '0', ms = '0'] = m;
  const date = new Date(
    parseInt(y, 10),
    parseInt(mo, 10) - 1,
    parseInt(d, 10),
    parseInt(h, 10),
    parseInt(mi, 10),
    parseInt(s, 10),
    parseInt(ms.padEnd(3, '0'), 10)
  );
  return date.valueOf();
};

/** Local time-of-day of `ms` as `HH:MM` */
export const localTimeOfDay = (ms: number): string => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/**
 * Repeating events store responses per occurrence under a "day" key, which is
 * the UTC date (`YYYY-MM-DD`) of the occurrence's start
 * (see `getOccurencesOfRepetition` in src/lib/repetition.ts).
 *
 * Convert a local date picked in an <input type="date"> to that key, using the
 * time of day of the event start (`startDate`, epoch ms). Without a valid
 * `startDate` the picked date is used as-is.
 */
export const localDateToDay = (value: string, startDate?: number): string => {
  if (!value) {
    return '';
  }
  if (startDate == null || !Number.isFinite(startDate)) {
    return value;
  }
  const start = new Date(startDate);
  const local = fromLocalInput(`${value}T${pad(start.getHours())}:${pad(start.getMinutes())}`);
  if (!Number.isFinite(local)) {
    return value;
  }
  return new Date(local).toISOString().slice(0, 10);
};

/**
 * Inverse of `localDateToDay`: the "day" key of an occurrence -> the local
 * date (`YYYY-MM-DD`) on which that occurrence starts.
 */
export const dayToLocalDate = (day: string, startDate?: number): string => {
  if (!day) {
    return '';
  }
  if (startDate == null || !Number.isFinite(startDate)) {
    return day;
  }
  // Occurrences keep the local wall-clock time (the server adds days in its own
  // time zone), so their UTC time shifts across DST. Rather than guessing the UTC
  // time, pick the local date (day-1, day or day+1) that localDateToDay maps back
  // to this key, so both directions always agree.
  const base = Date.parse(`${day}T12:00:00Z`);
  if (!Number.isFinite(base)) {
    return day;
  }
  const candidates = [0, -1, 1].map(offset => new Date(base + offset * 86400000).toISOString().slice(0, 10));
  return candidates.find(candidate => localDateToDay(candidate, startDate) === day) || day;
};

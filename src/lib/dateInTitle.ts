// "Date in title": topics whose main post contains an event get a suffix such as
//   "Borrel (Vrijdag 4-12-2026 @ Sociëteit)"
// Folded in from nodebb-plugin-dateintitle (same suffix format, so existing titles
// are recognised), with two changes: the date is computed in a configured time zone
// instead of the server's, and the suffix is refreshed when the main post is edited.

import { parse } from "./parse";
import { getSettings } from "./settings";
import validateEvent from "./validateEvent";
import { privilegeNames } from "./privileges";

const privileges = (require.main as NodeJS.Module).require("./src/privileges");
const slugify = (require.main as NodeJS.Module).require("./src/slugify");

const MAX_LOCATION_LENGTH = 40;

const WEEKDAYS_NL = [
  "Zondag",
  "Maandag",
  "Dinsdag",
  "Woensdag",
  "Donderdag",
  "Vrijdag",
  "Zaterdag",
];

// Matches a suffix added by this feature or by the old dateintitle plugin, including
// the variants found in production titles: lowercase weekday, "@" without a space,
// brackets inside the location, 2-digit years, or no location at all.
const suffixRegExp = new RegExp(
  ` \\((?:${WEEKDAYS_NL.join("|")}) \\d{1,2}-\\d{1,2}-\\d{2,4}(?: ?@.*)?\\)$`,
  "i"
);

export const stripSuffix = (title: string): string =>
  title.replace(suffixRegExp, "");

// Calendar date parts of `ms` as seen in `timeZone`.
const datePartsIn = (ms: number, timeZone: string) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const weekdayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    get("weekday")
  );
  return {
    weekday: WEEKDAYS_NL[weekdayIndex],
    day: get("day"),
    month: get("month"),
    year: get("year"),
  };
};

export const makeSuffix = (
  startDate: number,
  location: string,
  timeZone: string
): string => {
  const { weekday, day, month, year } = datePartsIn(startDate, timeZone);
  // Titles are plain text; keep the location to one short line.
  let where = location.replace(/\s+/g, " ").replace(/[()]/g, "").trim() || "TBD";
  if (where.length > MAX_LOCATION_LENGTH) {
    where = `${where.slice(0, MAX_LOCATION_LENGTH - 1).trimEnd()}…`;
  }
  return ` (${weekday} ${day}-${month}-${year} @ ${where})`;
};

// Same conditions under which postSave keeps the event (otherwise it is stored as
// [event-invalid] and not shown): valid, and the user may post events in the category.
// (These hooks only see main posts, so mainPostOnly doesn't matter here.)
const eventCounts = async (
  event: NonNullable<ReturnType<typeof parse>>,
  cid: number,
  uid: number
): Promise<boolean> => {
  const [failed] = validateEvent(event);
  if (failed || !cid || !uid) {
    return false;
  }
  return !!(await privileges.categories.can(privilegeNames.canPost, cid, uid));
};

const titleWithDate = async (
  title: string,
  content: string,
  cid: number,
  uid: number
): Promise<string | null> => {
  const { dateInTitle, dateInTitleTimeZone } = await getSettings();
  if (!dateInTitle || typeof title !== "string" || typeof content !== "string") {
    return null;
  }
  const base = stripSuffix(title);
  const parsed = parse(content);
  const event = parsed && (await eventCounts(parsed, cid, uid)) ? parsed : null;
  if (!event) {
    // Event removed from the main post: drop a stale suffix.
    return base !== title ? base : null;
  }
  return base + makeSuffix(event.startDate, event.location, dateInTitleTimeZone);
};

interface TopicHookData {
  topic: { title?: string; slug?: string; tid?: number | string; cid?: number | string; uid?: number | string };
  data: { title?: string; content?: string; cid?: number | string; uid?: number | string };
}

const toInt = (x: unknown) => parseInt(String(x), 10) || 0;

export const topicCreate = async (data: TopicHookData): Promise<TopicHookData> => {
  const title = await titleWithDate(
    data.topic.title || "",
    data.data.content || "",
    toInt(data.topic.cid || data.data.cid),
    toInt(data.data.uid || data.topic.uid)
  );
  if (title !== null) {
    data.topic.title = title;
    data.data.title = title;
  }
  return data;
};

// Fired when the main post is edited; topic.title is only set if a title was sent.
export const topicEdit = async (data: TopicHookData): Promise<TopicHookData> => {
  // Only refresh titles that already carry a date: existing event topics without
  // one (e.g. from before the old plugin was installed) keep their title.
  if (!data.topic.title || stripSuffix(data.topic.title) === data.topic.title) {
    return data;
  }
  // data.uid is the editor (topic.uid is the original author), as in postSave
  const title = await titleWithDate(
    data.topic.title,
    data.data.content || "",
    toInt(data.topic.cid),
    toInt(data.data.uid || data.topic.uid)
  );
  if (title !== null) {
    data.topic.title = title;
    // core derives the slug from the title as sent (with the old date); keep it
    // based on the title without date, as on create, so links stay stable
    if (data.topic.tid && data.topic.slug) {
      data.topic.slug = `${data.topic.tid}/${slugify(stripSuffix(title)) || "topic"}`;
    }
  }
  return data;
};

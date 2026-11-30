// "Date in title": topics whose main post contains an event get a suffix such as
//   "Borrel (Vrijdag 4-12-2026 @ Sociëteit)"
// Folded in from nodebb-plugin-dateintitle (same suffix format, so existing titles
// are recognised), with two changes: the date is computed in a configured time zone
// instead of the server's, and the suffix is refreshed when the main post is edited.

import { parse } from "./parse";
import { getSettings } from "./settings";

const WEEKDAYS_NL = [
  "Zondag",
  "Maandag",
  "Dinsdag",
  "Woensdag",
  "Donderdag",
  "Vrijdag",
  "Zaterdag",
];

// Matches a suffix previously added by this feature (or the old plugin).
const suffixRegExp = new RegExp(
  ` \\((?:${WEEKDAYS_NL.join("|")}) \\d{1,2}-\\d{1,2}-\\d{4} @ [^()]*\\)$`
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
  const where = location.replace(/\s+/g, " ").replace(/[()]/g, "").trim() || "TBD";
  return ` (${weekday} ${day}-${month}-${year} @ ${where})`;
};

const titleWithDate = async (
  title: string,
  content: string
): Promise<string | null> => {
  const { dateInTitle, dateInTitleTimeZone } = await getSettings();
  if (!dateInTitle || typeof title !== "string" || typeof content !== "string") {
    return null;
  }
  const base = stripSuffix(title);
  const event = parse(content);
  if (!event) {
    // Event removed from the main post: drop a stale suffix.
    return base !== title ? base : null;
  }
  return base + makeSuffix(event.startDate, event.location, dateInTitleTimeZone);
};

interface TopicHookData {
  topic: { title?: string };
  data: { title?: string; content?: string };
}

export const topicCreate = async (data: TopicHookData): Promise<TopicHookData> => {
  const title = await titleWithDate(data.topic.title || "", data.data.content || "");
  if (title !== null) {
    data.topic.title = title;
    data.data.title = title;
  }
  return data;
};

// Fired when the main post is edited; topic.title is only set if a title was sent.
export const topicEdit = async (data: TopicHookData): Promise<TopicHookData> => {
  if (!data.topic.title) {
    return data;
  }
  const title = await titleWithDate(data.topic.title, data.data.content || "");
  if (title !== null) {
    data.topic.title = title;
  }
  return data;
};

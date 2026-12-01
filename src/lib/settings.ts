const meta = (require.main as NodeJS.Module).require("./src/meta");

export interface Settings {
  // reminder checking interval [seconds]
  checkingInterval: number;
  // tie respond privileges to reply, instead of view
  respondIfCanReply: boolean;
  // events can only be posted in the main post of a topic
  mainPostOnly: boolean;
  // views available in fullcalendar view
  calendarViews: string;
  // append "(Weekdag d-m-jjjj @ locatie)" to titles of topics with an event
  dateInTitle: boolean;
  // IANA time zone used for that date
  dateInTitleTimeZone: string;
  // how response lists show users: profile pictures or a list of names
  responsesDisplay: "avatars" | "names";
  // default order of response lists (viewers can switch in the card)
  responsesSort: "alpha" | "time";
}

// Stored via core's settings module (hash `settings:calendar`), which the ACP page
// writes through the `settings` client module. Values come back as strings, and
// checkboxes may be stored as 'on'. Older data (plugin-calendar:settings) is moved
// over by upgrades/settings_to_meta.
export const settingsKey = "calendar";

const bool = (x: unknown) => x === true || x === "true" || x === "on";

const validTimeZone = (x: unknown): string | null => {
  if (typeof x !== "string" || !x.trim()) {
    return null;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: x.trim() });
    return x.trim();
  } catch (e) {
    return null;
  }
};

const convert = {
  checkingInterval: (x: unknown) => parseInt(String(x), 10) || 60, // default 1 min
  respondIfCanReply: bool, // default false
  mainPostOnly: bool, // default false
  calendarViews: (x: unknown) =>
    (typeof x === "string" && x.trim()) || "dayGridMonth,timeGridWeek,timeGridDay",
  dateInTitle: bool, // default false
  dateInTitleTimeZone: (x: unknown) => validTimeZone(x) || "Europe/Amsterdam",
  responsesDisplay: (x: unknown): "avatars" | "names" => (x === "avatars" ? "avatars" : "names"),
  responsesSort: (x: unknown): "alpha" | "time" => (x === "time" ? "time" : "alpha"),
};

const getSettings = async (): Promise<Settings> => {
  const raw = (await meta.settings.get(settingsKey)) || {};
  return {
    checkingInterval: convert.checkingInterval(raw.checkingInterval),
    respondIfCanReply: convert.respondIfCanReply(raw.respondIfCanReply),
    mainPostOnly: convert.mainPostOnly(raw.mainPostOnly),
    calendarViews: convert.calendarViews(raw.calendarViews),
    dateInTitle: convert.dateInTitle(raw.dateInTitle),
    dateInTitleTimeZone: convert.dateInTitleTimeZone(raw.dateInTitleTimeZone),
    responsesDisplay: convert.responsesDisplay(raw.responsesDisplay),
    responsesSort: convert.responsesSort(raw.responsesSort),
  };
};

const getSetting = async <K extends keyof Settings>(
  key: K
): Promise<Settings[K]> => {
  if (!convert[key]) {
    throw Error("invalid-data");
  }
  const settings = await getSettings();
  return settings[key];
};

export { getSettings, getSetting };

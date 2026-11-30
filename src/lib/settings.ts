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
}

// Stored via core's settings module (hash `settings:calendar`), which the ACP page
// writes through the `settings` client module. Values come back as strings, and
// checkboxes may be stored as 'on'. Older data (plugin-calendar:settings) is moved
// over by upgrades/settings_to_meta.
export const settingsKey = "calendar";

const bool = (x: unknown) => x === true || x === "true" || x === "on";

const convert = {
  checkingInterval: (x: unknown) => parseInt(String(x), 10) || 60, // default 1 min
  respondIfCanReply: bool, // default false
  mainPostOnly: bool, // default false
  calendarViews: (x: unknown) =>
    (typeof x === "string" && x.trim()) || "dayGridMonth,timeGridWeek,timeGridDay",
};

const getSettings = async (): Promise<Settings> => {
  const raw = (await meta.settings.get(settingsKey)) || {};
  return {
    checkingInterval: convert.checkingInterval(raw.checkingInterval),
    respondIfCanReply: convert.respondIfCanReply(raw.respondIfCanReply),
    mainPostOnly: convert.mainPostOnly(raw.mainPostOnly),
    calendarViews: convert.calendarViews(raw.calendarViews),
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

const db = (require.main as NodeJS.Module).require("./src/database");
const meta = (require.main as NodeJS.Module).require("./src/meta");

// FullCalendar 3 view names were renamed in FullCalendar 6.
const viewNames: Record<string, string> = {
  month: "dayGridMonth",
  agendaWeek: "timeGridWeek",
  agendaDay: "timeGridDay",
  basicWeek: "dayGridWeek",
  basicDay: "dayGridDay",
};

const mapViews = (views: string): string =>
  views
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
    .map((v) => viewNames[v] || v)
    .join(",");

module.exports = {
  name: "Calendar: move settings to core settings and rename calendar views",
  timestamp: Date.UTC(2026, 10, 30),
  method: async () => {
    const old = await db.getObject("plugin-calendar:settings");
    const current = (await meta.settings.get("calendar")) || {};
    const merged: Record<string, string> = { ...(old || {}), ...current };
    if (merged.calendarViews) {
      merged.calendarViews = mapViews(merged.calendarViews);
    }
    // 2.x stored checkboxes as true/'true'; the ACP's settings module only ticks a
    // checkbox for 'on', and its first save would write 'off'.
    ["mainPostOnly", "respondIfCanReply", "dateInTitle"].forEach((key) => {
      const value: unknown = merged[key];
      if (value === true || value === "true") {
        merged[key] = "on";
      } else if (value === false || value === "false") {
        merged[key] = "off";
      }
    });
    if (Object.keys(merged).length) {
      await meta.settings.set("calendar", merged);
    }
    if (old) {
      await db.delete("plugin-calendar:settings");
    }
  },
};

// module scope for tsc (this file is loaded via module.exports)
export {};

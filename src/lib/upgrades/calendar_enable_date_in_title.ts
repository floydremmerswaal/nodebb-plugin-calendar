const db = (require.main as NodeJS.Module).require("./src/database");
const meta = (require.main as NodeJS.Module).require("./src/meta");

// nodebb-plugin-dateintitle is now part of this plugin. If the separate plugin was
// active, switch the built-in feature on so titles keep getting their date.
module.exports = {
  name: "Calendar: enable date-in-title if nodebb-plugin-dateintitle was active",
  timestamp: Date.UTC(2026, 10, 30, 12),
  method: async () => {
    const wasActive = await db.isSortedSetMember(
      "plugins:active",
      "nodebb-plugin-dateintitle"
    );
    if (wasActive) {
      await meta.settings.setOne("calendar", "dateInTitle", "on");
      // Both would append a date to new titles; this feature replaces the old plugin.
      await db.sortedSetRemove("plugins:active", "nodebb-plugin-dateintitle");
    }
  },
};

// module scope for tsc (this file is loaded via module.exports)
export {};

import { listKey, listByEndKey } from "../event";
import { removeAll as removeAllResponses } from "../responses";

const db = (require.main as NodeJS.Module).require("./src/database");
const posts = (require.main as NodeJS.Module).require("./src/posts");

// Clean up events left behind by old plugin versions:
// - events whose post no longer exists (purged before the purge hook removed them);
//   they are invisible but still listed;
// - repeats stored as an object instead of a JSON string (before ~2020).
module.exports = {
  name: "Calendar: remove orphaned events, normalise old repeat data",
  timestamp: Date.UTC(2026, 11, 1, 20),
  method: async () => {
    const keys: string[] = await db.getSortedSetRange(listKey, 0, -1);
    for (const key of keys) {
      const event = await db.getObject(key);
      const pid = parseInt(key.slice(`${listKey}:pid:`.length), 10);

      if (!event || !pid || !(await posts.exists(pid))) {
        await Promise.all([
          db.sortedSetRemove(listKey, key),
          db.sortedSetRemove(listByEndKey, key),
          db.delete(key),
          pid ? removeAllResponses(pid) : null,
        ]);
      } else if (event.repeats && typeof event.repeats === "object") {
        await db.setObjectField(key, "repeats", JSON.stringify(event.repeats));
      }
    }
  },
};

// module scope for tsc (this file is loaded via module.exports)
export {};

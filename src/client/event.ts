// Module "calendar/event" (plugin.json "modules"), loaded from public/boot.js.
import { initialize as initTranslation, translateCards } from './translation';
import { initialize as initResponses, setupAll } from './responses';

let running: Promise<void> | null = null;
let again = false;

const run = async (): Promise<void> => {
  await initTranslation();
  initResponses();
  await translateCards(document);
  await setupAll(document);
};

/**
 * Called on action:ajaxify.end, action:posts.loaded, action:posts.edited,
 * action:composer.preview and action:calendar.event.display.
 *
 * Translates untranslated event cards and wires up their responses UI.
 * Idempotent; calls arriving while a pass is running are coalesced into one extra pass.
 */
export function onPostsChanged(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = run()
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[calendar] failed to process events', err);
    })
    .then(() => {
      running = null;
      if (again) {
        again = false;
        return onPostsChanged();
      }
      return undefined;
    });
  return running;
}

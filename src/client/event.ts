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

/**
 * Called on action:posts.edited. With "date in title" the server changes the title
 * of an edited main post, but core shows the title the editor sent. Fetch the
 * stored title and update the topic page if it differs.
 */
export async function refreshTopicTitle(data?: { topic?: { tid?: number, isMainPost?: boolean, title?: string } }): Promise<void> {
  const topic = data && data.topic;
  if (!topic || !topic.isMainPost || !topic.tid) {
    return;
  }
  try {
    const res = await fetch(`${config.relative_path}/api/v3/topics/${topic.tid}`, { credentials: 'same-origin' });
    const body = await res.json();
    const title: string | undefined = body && body.response && body.response.title;
    if (!title || title === topic.title) {
      return;
    }
    (ajaxify.data as { title?: string }).title = title;
    if (topic.title && document.title.includes(topic.title)) {
      document.title = document.title.replace(topic.title, title);
    }
    document.querySelectorAll<HTMLElement>('[component="topic/title"], [component="breadcrumb/current"] span, [component="navbar/title"] span')
      .forEach((el) => {
        // eslint-disable-next-line no-param-reassign
        el.textContent = title;
      });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[calendar] could not refresh the topic title', err);
  }
}

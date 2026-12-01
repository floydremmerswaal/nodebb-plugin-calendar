import moment from 'moment';
import { Translator, getLanguage, translate } from 'translator';
import { initialize as initTranslatorModule } from '../lib/translatorModule';

let momentLang = 'en';

const loadMomentLocale = async (lang: string): Promise<string> => {
  if (lang === 'en' || lang === 'en-us') {
    return 'en';
  }
  try {
    await import(`moment/locale/${lang}`);
    return lang;
  } catch (err) {
    const [base] = lang.split('-');
    if (base !== lang && base !== 'en') {
      try {
        await import(`moment/locale/${base}`);
        return base;
      } catch (e) {
        // fall through
      }
    }
    // eslint-disable-next-line no-console
    console.info(`[calendar] could not load locale data (${lang}) for moment`, err);
    return 'en';
  }
};

let initialized: Promise<void> | undefined;

/**
 * Load moment locale data for the forum language and register the `[[moment:…]]`
 * translator module. Safe to call any number of times.
 *
 * Must run on every page (not only when events are visible): notifications
 * contain `[[moment:…]]` tokens as well.
 */
export const initialize = (): Promise<void> => {
  if (!initialized) {
    initialized = (async () => {
      const lang = getLanguage().toLowerCase().replace(/_/g, '-');
      momentLang = await loadMomentLocale(lang);
      moment.locale(momentLang);
      initTranslatorModule(Translator);
    })().catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[calendar] failed to initialize translations', err);
      initTranslatorModule(Translator);
    });
  }
  return initialized;
};

export const getMomentLang = (): string => momentLang;

const translating = new WeakMap<HTMLElement, Promise<void>>();

/**
 * Translate one event card (`.plugin-calendar-event[data-translated="false"]`) in place.
 * The card HTML is cached per post (not per language), so it carries `[[…]]` tokens
 * which have to be translated in the browser. Replaces the card's innerHTML, so any
 * DOM state inside the card must be set up *after* this resolves.
 */
export const translateCard = (card: HTMLElement): Promise<void> => {
  const pending = translating.get(card);
  if (pending) {
    return pending;
  }
  if (card.dataset.translated !== 'false') {
    return Promise.resolve();
  }
  card.dataset.translated = 'true';

  // User-entered fields must not go through the translator: the server escapes
  // `[[` as an entity, but innerHTML serialisation turns it back into a live token.
  // Swap those nodes for placeholders while translating and put them back after.
  let kept: HTMLElement[] = [];
  const restoreKept = () => {
    card.querySelectorAll<HTMLElement>('.plugin-calendar-keep').forEach((placeholder) => {
      const original = kept[parseInt(placeholder.dataset.index || '', 10)];
      if (original) {
        placeholder.replaceWith(original);
      }
    });
  };
  const promise = initialize()
    .then(() => {
      kept = [...card.querySelectorAll<HTMLElement>('.plugin-calendar-user-content')];
      kept.forEach((el, i) => {
        const placeholder = document.createElement('span');
        placeholder.className = 'plugin-calendar-keep';
        placeholder.dataset.index = String(i);
        el.replaceWith(placeholder);
      });
      return translate(card.innerHTML);
    })
    .then((html) => {
      // eslint-disable-next-line no-param-reassign
      card.innerHTML = html;
      restoreKept();
      card.querySelectorAll<HTMLElement>('.plugin-calendar-time-date-view[title]').forEach((el) => {
        el.setAttribute('title', (el.getAttribute('title') || '').replace(/<br\s*\/?>/g, ' | '));
      });
    })
    .catch((err) => {
      // the card stays untranslated, but must not lose the user's fields
      restoreKept();
      // eslint-disable-next-line no-console
      console.error('[calendar] failed to translate event', err);
    });
  translating.set(card, promise);
  return promise;
};

/** Translate all untranslated event cards inside `root` (default: the whole document) */
export const translateCards = (root: ParentNode = document): Promise<void> => {
  // include cards whose translation is still in progress, so callers can wait for them
  const cards = root.querySelectorAll<HTMLElement>('.plugin-calendar-event[data-translated]');
  return Promise.all([...cards].map(translateCard)).then(() => undefined);
};

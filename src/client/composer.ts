// Module "calendar/composer" (plugin.json "modules"), loaded from public/boot.js
// on action:composer.enhanced.
import hooks from 'hooks';
import { translate } from 'translator';
import * as formatting from 'composer/formatting';
import { parse, inPost } from '../lib/parse';
import rawTemplate from './templates';
import { editEvent, preloadEditor } from './eventEditor';

const FORMAT_NAME = 'plugin-calendar-event';
const DELETE_CANCELLED = '[[calendar:event_delete_cancelled]]';
const eventInTextRX = /\[event(?:-invalid)?\][\s\S]+\[\/event(?:-invalid)?\]/g;

interface ComposerPostData {
  action?: string;
  pid?: number | string;
  tid?: number | string;
  cid?: number | string;
  isMain?: boolean;
  body?: string;
}

interface Permissions {
  canPost: boolean;
  canPostMandatory: boolean;
}

// per composer (data-uuid): latest permission check
const permissions = new Map<string, Permissions>();
const requestIds = new Map<string, number>();

const toNumber = (x: unknown): number | undefined => {
  const n = parseInt(String(x), 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

const getUuid = (postContainer: JQuery): string => String(postContainer.attr('data-uuid') || '');

const getButtonItem = (postContainer: JQuery): JQuery => postContainer
  .find(`.formatting-bar [data-format="${FORMAT_NAME}"]`)
  .closest('li');

const canPostEvent = (postData: ComposerPostData) => new Promise<Permissions>((
  resolve,
  reject
) => {
  // only send the relevant id: the server checks pid, then tid, then cid (last one present wins)
  const request: { pid?: number, tid?: number, cid?: number, isMain?: boolean } = {
    isMain: !!postData.isMain,
  };
  if (postData.action === 'posts.edit') {
    request.pid = toNumber(postData.pid);
  } else if (postData.action === 'posts.reply') {
    request.tid = toNumber(postData.tid);
  } else if (postData.action === 'topics.post') {
    request.cid = toNumber(postData.cid);
  } else {
    request.pid = toNumber(postData.pid);
    request.tid = toNumber(postData.tid);
    request.cid = toNumber(postData.cid);
  }

  if (!request.pid && !request.tid && !request.cid) {
    resolve({ canPost: false, canPostMandatory: false });
    return;
  }

  socket.emit('plugins.calendar.canPostEvent', request, (err, result) => {
    if (err) {
      reject(err);
    } else {
      resolve({
        canPost: !!(result && result.canPost),
        canPostMandatory: !!(result && result.canPostMandatory),
      });
    }
  });
});

/** Show/hide the formatting button of one composer according to the user's privileges */
const refresh = async (postContainer: JQuery, postData: ComposerPostData): Promise<void> => {
  const uuid = getUuid(postContainer);
  const requestId = (requestIds.get(uuid) || 0) + 1;
  requestIds.set(uuid, requestId);

  let result: Permissions = { canPost: false, canPostMandatory: false };
  try {
    result = await canPostEvent(postData);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[calendar] canPostEvent failed', err);
  }
  if (requestIds.get(uuid) !== requestId) {
    // a newer check for this composer is in flight
    return;
  }

  permissions.set(uuid, result);
  getButtonItem(postContainer).toggleClass('d-none', !result.canPost);
};

const onFormatClick = async (textarea: HTMLTextAreaElement) => {
  const $textarea = $(textarea);
  const postContainer = $textarea.closest('[component="composer"]');
  const uuid = getUuid(postContainer);
  const perms = permissions.get(uuid);
  if (perms && !perms.canPost) {
    return;
  }

  try {
    formatting.exitFullscreen();
  } catch (e) {
    // not available / not in fullscreen
  }

  const oldVal = String($textarea.val());
  const oldEvent = parse(oldVal.replace(/\[(\/?)event-invalid\]/g, '[$1event]'));

  const result = await editEvent(oldEvent || {}, {
    canPostMandatory: !!(perms && perms.canPostMandatory),
  });
  if (result === undefined) {
    // cancelled
    return;
  }

  // re-read: the textarea may have changed while the modal was open
  const currentVal = String($textarea.val());
  const text = result ? rawTemplate(result) : '';
  let newVal;
  if (inPost.test(currentVal)) {
    // must use function to avoid `$` being treated specially
    newVal = currentVal.replace(eventInTextRX, () => text);
  } else if (text) {
    newVal = currentVal ? `${currentVal}\n\n${text}` : text;
  } else {
    return;
  }

  $textarea.val(newVal).trigger('input').trigger('change');
  textarea.focus();
};

let initialized = false;

const initialize = () => {
  if (initialized) {
    return;
  }
  initialized = true;

  formatting.addButtonDispatch(FORMAT_NAME, (textarea) => {
    onFormatClick(textarea).catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[calendar] event editor failed', err);
    });
  });

  // Ask before saving an edit that removes an existing event.
  // The composer reads payload.error after this hook; setting it aborts the submit.
  hooks.on('filter:composer.check', async (payload: {
    postData?: ComposerPostData,
    bodyEl?: JQuery,
  }) => {
    const { postData, bodyEl } = payload || {};
    if (!postData || postData.action !== 'posts.edit' || !bodyEl) {
      return payload;
    }
    const hadEvent = inPost.test(String(postData.body || ''));
    const hasEvent = inPost.test(String(bodyEl.val() || ''));
    if (!hadEvent || hasEvent) {
      return payload;
    }

    const question = await translate('[[calendar:confirm_delete_event]]');
    const ok = await new Promise<boolean>((resolve) => {
      bootbox.confirm(question, okay => resolve(!!okay));
    });
    if (!ok) {
      Object.assign(payload, { error: DELETE_CANCELLED });
    }
    return payload;
  });

  // Don't show an error alert when the user cancelled the confirmation themselves
  hooks.on('filter:composer.error', (data: { message?: string, showAlert?: boolean }) => {
    if (data && data.message === DELETE_CANCELLED) {
      // eslint-disable-next-line no-param-reassign
      data.showAlert = false;
    }
    return data;
  });

  // composer-default only triggers this one through jQuery
  $(window).on('action:composer.changeCategory', (e, data: {
    postContainer?: JQuery,
    postData?: ComposerPostData,
  }) => {
    if (data && data.postContainer && data.postData) {
      refresh(data.postContainer, data.postData);
    }
  });

  $(window).on('action:composer.discard', (e, data: { post_uuid?: string }) => {
    if (data && data.post_uuid) {
      permissions.delete(data.post_uuid);
      requestIds.delete(data.post_uuid);
    }
  });
};

/**
 * Called on action:composer.enhanced with `{ postContainer, postData, draft }`.
 * Can be called repeatedly and for several composers.
 */
export function enhance(data: { postContainer?: JQuery, postData?: ComposerPostData }): void {
  initialize();

  const { postContainer, postData } = data || {};
  if (!postContainer || !postContainer.length || !postData) {
    return;
  }

  // hidden until the privilege check says otherwise
  if (!permissions.get(getUuid(postContainer))?.canPost) {
    getButtonItem(postContainer).addClass('d-none');
  }
  refresh(postContainer, postData);
  preloadEditor();
}

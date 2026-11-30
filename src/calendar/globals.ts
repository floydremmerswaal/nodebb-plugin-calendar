// Typed access to the NodeBB client globals the calendar page needs.
// Kept local (instead of relying on the ambient declarations in public.d.ts)
// so the page module does not depend on how other client code types them.
import type { Event } from '../lib/event';
import type { SocketReqRes } from '../lib/sockets';

export interface CalendarPageData {
  template: { name: string, [key: string]: unknown },
  url?: string,
  title?: string,
  calendarViews?: string,
  calendarEventsStyle?: string,
  eventData?: Event | null,
  eventHTML?: string,
}

interface AjaxifyLike {
  data: CalendarPageData,
  currentPage: string,
  updateHistory(url: string, quiet?: boolean): void,
}

interface ConfigLike {
  relative_path: string,
  userLang?: string,
  defaultLang?: string,
}

interface AppLike {
  user: { uid: number },
  require(module: string): Promise<unknown>,
}

interface SocketLike {
  emit(event: string, data: unknown, cb: (err: Error | null, res: unknown) => void): void,
}

export interface HooksLike {
  on(hookName: string, method: (data: never) => unknown): unknown,
  off(hookName: string, method: (data: never) => unknown): unknown,
  fire(hookName: string, data?: unknown): unknown,
}

interface AlertsLike {
  error(err: Error | string): void,
}

const win = window as unknown as {
  ajaxify: AjaxifyLike,
  config: ConfigLike,
  app: AppLike,
  socket: SocketLike,
};

export const getAjaxify = (): AjaxifyLike => win.ajaxify;
export const getConfig = (): ConfigLike => win.config;
export const getUid = (): number => (win.app && win.app.user && win.app.user.uid) || 0;

let hooksPromise: Promise<HooksLike> | null = null;
// app.require unwraps `.default`, so AMD and ESM core modules both come back usable
export const getHooks = (): Promise<HooksLike> => {
  if (!hooksPromise) {
    hooksPromise = win.app.require('hooks') as Promise<HooksLike>;
  }
  return hooksPromise;
};

export const alertError = (err: Error | string): void => {
  (win.app.require('alerts') as Promise<AlertsLike>).then(
    alerts => alerts.error(err),
    // eslint-disable-next-line no-console
    () => console.error('[calendar]', err)
  );
};

export function emit<K extends keyof SocketReqRes>(
  event: K,
  data: SocketReqRes[K]['Request']
): Promise<SocketReqRes[K]['Response']> {
  return new Promise((resolve, reject) => {
    win.socket.emit(event, data, (err, res) => {
      if (err) {
        reject(err);
      } else {
        resolve(res as SocketReqRes[K]['Response']);
      }
    });
  });
}

/** Current path without relative_path and surrounding slashes, e.g. `calendar/event/12` */
export const currentPath = (): string => {
  const { relative_path: relativePath } = getConfig();
  let path = window.location.pathname;
  if (relativePath && path.startsWith(relativePath)) {
    path = path.slice(relativePath.length);
  }
  return path.replace(/^\/+|\/+$/g, '');
};

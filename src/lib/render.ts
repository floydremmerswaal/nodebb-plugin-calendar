const webserver = (require.main as NodeJS.Module).require('./src/webserver');

// app.renderAsync looks up the current user's language via AsyncLocalStorage unless
// the data already has an own `_i18n` key. The event partial keeps `[[...]]` tokens
// (parsed posts are cached across languages and translated client-side), and the
// reminder daemon has no request context, so we always skip that lookup.
const render = (name: string, data: Record<string, unknown>): Promise<string> =>
  webserver.app.renderAsync(name, { _i18n: undefined, ...data });

export default render;

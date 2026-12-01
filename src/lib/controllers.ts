import { Router, RequestHandler, Request } from "express";

import { getEvent, escapeEvent } from "./event";
import { canViewPost } from "./privileges";
import eventTemplate from "./templates";
import { getUserResponse } from "./responses";
import { getSetting } from "./settings";

const { filterCids } = (require.main as NodeJS.Module).require("./src/privileges").categories;
const { getAllCategoryFields } = (require.main as NodeJS.Module).require("./src/categories");
const routeHelpers = (require.main as NodeJS.Module).require("./src/routes/helpers");

// Category colours are admin input; only let plain colour values into the <style> tag
const safeColor = (value: unknown): string =>
  typeof value === "string" && /^[#a-zA-Z0-9(),.%\s-]{1,64}$/.test(value.trim()) ? value.trim() : "";

/* eslint-disable */
function shadeColor2(color: string, percent: number) {
  var f = parseInt(color.slice(1), 16),
    t = percent < 0 ? 0 : 255,
    p = percent < 0 ? percent * -1 : percent,
    R = f >> 16,
    G = (f >> 8) & 0x00ff,
    B = f & 0x0000ff;
  return (
    "#" +
    (
      0x1000000 +
      (Math.round((t - R) * p) + R) * 0x10000 +
      (Math.round((t - G) * p) + G) * 0x100 +
      (Math.round((t - B) * p) + B)
    )
      .toString(16)
      .slice(1)
  );
}
/* eslint-enable */

// eslint-disable-next-line
// Category colours are picked for small labels; as an event block the text colour
// can be unreadable on its background (e.g. goldenrod on white). Fall back to black
// or white, whichever reads best, when the contrast is below 4.5:1.
const NAMED: Record<string, string> = { white: "#ffffff", black: "#000000" };
const hexToRgb = (value: string): [number, number, number] | null => {
  const hex = NAMED[value.toLowerCase()] || value;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
  if (!m) {
    return null;
  }
  const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const luminance = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const readableOn = (bg: string, fg: string): string => {
  if (!bg) {
    // the event keeps the skin's primary colour as background, which the category
    // text colour was never chosen for: keep the default text colour for it
    return "";
  }
  const bgRgb = hexToRgb(bg);
  if (!bgRgb) {
    return fg;
  }
  const lb = luminance(bgRgb);
  const fgRgb = fg ? hexToRgb(fg) : null;
  if (fgRgb && contrast(lb, luminance(fgRgb)) >= 4.5) {
    return fg;
  }
  return contrast(lb, 0) >= contrast(lb, 1) ? "#000000" : "#ffffff";
};

const controllers = (router: Router, middleware: any): void => {
  // Settings are loaded/saved client-side through core's `settings` module
  // (hash settings:calendar), so the page only needs a title for the header partial.
  const renderAdmin: RequestHandler = (req, res) => {
    res.render("admin/plugins/calendar", { title: "Calendar" });
  };
  routeHelpers.setupAdminPageRoute(router, "/admin/plugins/calendar", renderAdmin);

  const renderPage = async ({ uid, params }: Request) => {
    const [cats, calendarViews] = await Promise.all([
      getAllCategoryFields(["cid", "bgColor", "color"]) as {
        cid: number | string;
        bgColor: string;
        color: string;
      }[],
      getSetting("calendarViews"),
    ]);
    // v4 may include remote (ActivityPub) categories with non-numeric cids
    const localCats = cats.filter((c) => /^\d+$/.test(String(c.cid)));
    const filtered = new Set(
      (
        await filterCids(
          "read",
          localCats.map((c) => c.cid),
          uid
        )
      ).map(String)
    );

    const colors = localCats.filter((c) => filtered.has(String(c.cid)));

    // FullCalendar 6 colours events through these variables (block, list dot
    // and time grid events alike), so set them instead of plain properties.
    const style = colors.map(({ cid, bgColor, color }) => {
      const bg = safeColor(bgColor);
      const fg = readableOn(bg, safeColor(color));
      if (!bg && !fg) {
        return "";
      }
      const border = bg && /^#[0-9a-f]{6}$/i.test(bg) ? shadeColor2(bg, -0.2) : bg;
      return `
    .plugin-calendar-cal-event-category-${cid} {${
      bg ? `
      --fc-event-bg-color: ${bg};
      --fc-event-border-color: ${border};` : ""
    }${
      fg ? `
      --fc-event-text-color: ${fg};` : ""
    }
    }`;
    });

    const calendarEventsStyle = style.filter(Boolean).join("\n");

    const pid = parseInt(params.eventPid, 10);
    const day: string | undefined = /^\d{4}-\d{2}-\d{2}$/.test(params.eventDay || "")
      ? params.eventDay
      : undefined;

    if (!pid || !(await canViewPost(pid, uid))) {
      return {
        calendarEventsStyle,
        title: "[[calendar:calendar]]",
        eventData: null,
        calendarViews,
      };
    }

    // a pid without event data makes getEvent throw; show the plain calendar then
    const raw = await getEvent(pid).catch(() => null);
    if (!raw) {
      return {
        calendarEventsStyle,
        title: "[[calendar:calendar]]",
        eventData: null,
        calendarViews,
      };
    }
    const [event, userResponse] = await Promise.all([
      escapeEvent(raw),
      getUserResponse({ pid, day, uid }).catch((err): "unable" => {
        if (err.message === "[[error:no-privileges]]") {
          return "unable";
        }
        throw err;
      }),
    ]);
    event.day = day || undefined;

    if (event.repeats && event.day) {
      const { startDate, endDate } = event;
      const occurenceDate = new Date(event.day);
      const s = new Date(startDate);

      // one call: setting the day before the month rolls over (31 Jan on a Feb base)
      s.setUTCFullYear(
        occurenceDate.getUTCFullYear(),
        occurenceDate.getUTCMonth(),
        occurenceDate.getUTCDate()
      );

      event.startDate = s.valueOf();
      event.endDate = event.startDate + (endDate - startDate);
    }

    event.responses = {};
    if (userResponse !== "unable") {
      event.responses[uid] = userResponse;
    }

    // eventData reaches the client through ajaxify.data (no inline script)
    return {
      calendarEventsStyle,
      title: "[[calendar:calendar]]",
      eventData: event,
      eventHTML: await eventTemplate({
        event,
        uid,
        canRespond: userResponse !== "unable",
      }),
      calendarViews,
    };
  };

  const renderPageHandler: RequestHandler = async (req, res) => {
    res.render("calendar", await renderPage(req));
  };

  routeHelpers.setupPageRoute(router, "/calendar", renderPageHandler);
  routeHelpers.setupPageRoute(router, "/calendar/event/:eventPid", renderPageHandler);
  routeHelpers.setupPageRoute(router, "/calendar/event/:eventPid/:eventDay", renderPageHandler);
};

export default controllers;

import { Router, RequestHandler, Request } from "express";

import { getEvent, escapeEvent } from "./event";
import { canViewPost } from "./privileges";
import eventTemplate from "./templates";
import { getUserResponse } from "./responses";
import { getSetting, getSettings, setSettings } from "./settings";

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
const controllers = (router: Router, middleware: any): void => {
  const renderAdmin: RequestHandler = (req, res, next) => {
    getSettings()
      .then((settings) => {
        res.render("admin/plugins/calendar", {
          settings,
        });
      })
      .catch(next);
  };
  router.get(
    "/admin/plugins/calendar",
    middleware.admin.buildHeader,
    renderAdmin
  );
  router.get("/api/admin/plugins/calendar", renderAdmin);

  router.get("/api/admin/plugins/calendar/save", (req, res, next) => {
    Promise.resolve()
      .then(() => setSettings(JSON.parse(req.query.settings as string)))
      .then(() => {
        res.sendStatus(200);
      })
      .catch(next);
  });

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
      const fg = safeColor(color);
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

      s.setUTCFullYear(occurenceDate.getUTCFullYear());
      s.setUTCDate(occurenceDate.getUTCDate());
      s.setUTCMonth(occurenceDate.getUTCMonth());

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

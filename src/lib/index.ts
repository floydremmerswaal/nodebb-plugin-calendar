import "source-map-support/register";

import init from "./init";
import { getSetting } from "./settings";
import { parsePost, parseRaw, postSummary, topicTeaser } from "./parseFilters";
import { postSave } from "./postSave";
import { privilegesInit } from "./privileges";
import { topicCreate, topicEdit } from "./dateInTitle";
import { deleteEvent, restoreEvent, purgeEvent } from "./event";
import "./sockets";
import { initialize as initTranslatorModule } from "./translatorModule";
import {
  action__post_delete,
  action__posts_purge,
  action__post_restore,
  filter__admin_header_build,
  filter__composer_formatting,
  filter__navigation_available,
  filter__sanitize_config,
} from "./hooks";

const { Translator } = (require.main as NodeJS.Module).require("./src/translator");
initTranslatorModule(Translator);

const addNavigation: filter__navigation_available = async (navs) => {
  navs.push({
    route: "/calendar",
    title: "[[calendar:calendar]]",
    iconClass: "fa-calendar",
    textClass: "d-lg-none",
    text: "[[calendar:calendar]]",
  });
  return navs;
};
const adminMenu: filter__admin_header_build = async (header) => {
  header.plugins.push({
    route: "/plugins/calendar",
    icon: "fa-calendar",
    name: "Calendar",
  });
  return header;
};

const composerFormatting: filter__composer_formatting = async (data) => {
  // Category privileges are checked client-side per composer (canPostEvent);
  // here we only hide the button on replies when events are main-post-only.
  const mainPostOnly = await getSetting("mainPostOnly");
  data.options.push({
    name: "plugin-calendar-event",
    className: "fa fa-calendar-o plugin-calendar-composer-edit-event",
    title: "[[calendar:edit_event]]",
    visibility: { reply: !mainPostOnly },
  });
  return data;
};

// Client-side settings, available as config.calendar in the browser.
const clientConfig = async (config: Record<string, unknown>) => {
  config.calendar = {
    responsesDisplay: await getSetting("responsesDisplay"),
    responsesSort: await getSetting("responsesSort"),
  };
  return config;
};

/* eslint-disable no-param-reassign */
const sanitizeConfig: filter__sanitize_config = async (config) => {
  config.allowedTags.push("input");
  config.allowedAttributes.input = ["class", "title", "type"];

  // in case we're on an older NodeBB version
  config.allowedClasses = config.allowedClasses || {};
  config.allowedClasses.input = ["form-control"];

  return config;
};
/* eslint-enable no-param-reassign */

const postDelete: action__post_delete = (data) => {
  deleteEvent(data);
};
const postRestore: action__post_restore = (data) => {
  restoreEvent(data);
};
const postsPurge: action__posts_purge = ({ posts }) => {
  posts.forEach((post) => purgeEvent({ post }));
};

export {
  init,
  addNavigation,
  adminMenu,
  parsePost,
  parseRaw,
  postSummary,
  topicTeaser,
  postSave as postCreate,
  postSave as postEdit,
  privilegesInit,
  topicCreate,
  topicEdit,
  clientConfig,
  composerFormatting,
  sanitizeConfig,
  postDelete,
  postRestore,
  postsPurge,
};

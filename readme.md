# nodebb-plugin-calendar

This plugin adds a site-wide calendar to NodeBB, letting you create and customize events.

![Event](https://i.imgur.com/klcV8kh.png)

![Calendar](https://i.imgur.com/HCAvVqT.png)

## Installation
 1. Install and activate this plugin on the ACP "Plugins" page
 2. Restart and rebuild your NodeBB

#### Manual Installation
Current alpha/beta version can be installed by doing the following:

 1. Open a terminal in the NodeBB root directory
 2. Install the latest *nodebb-plugin-calendar*:
    `npm install nodebb-plugin-calendar@latest`
 3. Restart nodebb and activate the plugin

## Upgrading from the 2.x plugin (NodeBB 2) to NodeBB 4
 - Run `./nodebb upgrade` after installing: it moves the settings to NodeBB's settings
   store and renames the FullCalendar 3 view names. Event and response data are used as-is.
 - Run NodeBB with the time zone of your users, e.g. `TZ=Europe/Amsterdam`. Repeating
   events are expanded in the server's time zone; in a container that defaults to UTC,
   so weekly events would shift by an hour during summer time.
 - *Date in title* replaces `nodebb-plugin-dateintitle`. It is switched on automatically
   if that plugin was active; deactivate and uninstall the old plugin, or titles get the
   date twice.
 - Response history starts with this version; earlier changes were never recorded.
 - This fork is not on npm: install it from git or a tarball
   (`npm install github:<user>/nodebb-plugin-calendar#<tag>`), and run `./nodebb upgrade -s`
   (schema only). A full `./nodebb upgrade` would try to reinstall the plugin from npm.
 - NodeBB 4.16.x on a MongoDB database created by NodeBB 2: `./nodebb upgrade` aborts on an
   index conflict (MongoDB error 86 for `expireAt`). Before upgrading, run in the mongo shell
   `db.objects.dropIndex('expireAt_1')`; the upgrade recreates the index.
- Terra F only: after the upgrade, run `mongosh nodebb dev/terra-repeats-2017.mongosh.js` to give
  three weekly 2017 events (stored in a pre-2020 format, now read again) an end date.
 - Tested: a NodeBB 2.8.20 + plugin 1.3.0 database (events of every kind, per-day responses
   of repeating events, settings, category privileges) upgraded to NodeBB 4.16.9 with this
   fork; everything carried over.

## Configuration
Before do anything with the Calendar, make sure you have the correct settings set up in the ACP plugin settings page. Also, configure permissions for who can post events in the category management section of the ACP.

## Features
 * Events created, edited, and deleted as part of a post
 * Native NodeBB category permissions are used to determine who can post and view events
 * Public events as part of the same permissions system
 * Response system for easy user responses (yes, maybe, no)
 * Configurable automated reminders for upcoming events using NodeBB's notifications system
 * Centralized calendar interface to view all upcoming events
 * Response history: who changed their response, from what to what, and when
 * Optional date and location in the topic title (*Date in title*)

## How event creation works
 - Open the composer for creating a new topic or replying to a post. If you have permissions to post an event, you'll see a calendar icon in the toolbar. Click it to add an event to the post or edit an existing event.
 - Enter an **Event name**, this will show up on the calendar and on the previews.
 - **All day** defines if the event has a particular time or if you only want to be specific to the day.
 - Enter the start and end **Dates**. The end date must be after the start date.
 - The **Location** is parsed like a post, but can only be one line.
 - Put details in the **Description** field, which is also parsed like a post.
 - Add **Reminders** determine when subscribers get notifications about the event.
 - **Mandatory** events disable responses and send all reminders to any user that can view the event.

#### In The Works
 * iCal export
 * Simplistic, graceful calendar UI (infinite scroll) with mobile support

## Suggestions? Encountered a Bug?
Please submit all feature requests and bugs with the [Issue tracker at Github.](https://github.com/pitaj/nodebb-plugin-calendar/issues) Thanks!

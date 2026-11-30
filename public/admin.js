'use strict';

// Page module admin/plugins/calendar (registered under "modules" in plugin.json);
// ajaxify calls init() whenever the page is opened.
import { load, save } from 'settings';

export function init() {
	const form = $('.plugin-calendar-settings');
	load('calendar', form);
	$('#save').on('click', () => save('calendar', form));
}

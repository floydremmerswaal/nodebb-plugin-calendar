'use strict';

// Concatenated into NodeBB's scripts-client bundle, so no top-level import/export here.
// The real client code lives in the AMD-style modules registered in plugin.json.
require(['hooks'], function (hooks) {
	function onPostsChanged() {
		require(['calendar/event'], function (m) { m.onPostsChanged(); });
	}

	[
		'action:ajaxify.end',
		'action:posts.loaded',
		'action:posts.edited',
		'action:composer.preview',
		'action:calendar.event.display',
	].forEach(function (hook) { hooks.on(hook, onPostsChanged); });

	hooks.on('action:composer.enhanced', function (data) {
		require(['calendar/composer'], function (m) { m.enhance(data); });
	});
});

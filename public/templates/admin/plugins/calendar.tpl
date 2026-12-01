<div class="acp-page-container">
	<!-- IMPORT admin/partials/settings/header.tpl -->

	<div class="row m-0">
		<div id="spy-container" class="col-12 col-md-8 px-0 mb-4" tabindex="0">
			<form class="form plugin-calendar-settings">
				<div class="mb-4">
					<h5 class="fw-bold tracking-tight settings-header">{{tx("calendar_admin:settings")}}</h5>

					<div class="mb-3">
						<label class="form-label" for="checkingInterval">{{tx("calendar_admin:checking_interval")}}</label>
						<input type="number" min="5" class="form-control" id="checkingInterval" name="checkingInterval" placeholder="60">
					</div>

					<div class="form-check form-switch mb-3">
						<input type="checkbox" class="form-check-input" id="mainPostOnly" name="mainPostOnly">
						<label class="form-check-label" for="mainPostOnly">{{tx("calendar_admin:main_post_only")}}</label>
					</div>

					<div class="form-check form-switch mb-3">
						<input type="checkbox" class="form-check-input" id="respondIfCanReply" name="respondIfCanReply">
						<label class="form-check-label" for="respondIfCanReply">{{tx("calendar_admin:respond_if_can_reply")}}</label>
					</div>

					<div class="mb-3">
						<label class="form-label" for="responsesDisplay">{{tx("calendar_admin:responses_display")}}</label>
						<select class="form-select" id="responsesDisplay" name="responsesDisplay">
							<option value="names">{{tx("calendar_admin:responses_display_names")}}</option>
							<option value="avatars">{{tx("calendar_admin:responses_display_avatars")}}</option>
						</select>
					</div>

					<div class="mb-3">
						<label class="form-label" for="responsesSort">{{tx("calendar_admin:responses_sort")}}</label>
						<select class="form-select" id="responsesSort" name="responsesSort">
							<option value="alpha">{{tx("calendar_admin:responses_sort_alpha")}}</option>
							<option value="time">{{tx("calendar_admin:responses_sort_time")}}</option>
						</select>
						<p class="form-text">{{tx("calendar_admin:responses_sort_help")}}</p>
					</div>

					<div class="mb-3">
						<label class="form-label" for="calendarViews">{{tx("calendar_admin:calendar_views")}}</label>
						<input type="text" class="form-control" id="calendarViews" name="calendarViews" placeholder="dayGridMonth,timeGridWeek,timeGridDay">
						<p class="form-text">
							<code>dayGridMonth</code>, <code>dayGridWeek</code>, <code>timeGridWeek</code>, <code>timeGridDay</code>,
							<code>listDay</code>, <code>listWeek</code>, <code>listMonth</code>, <code>listYear</code> —
							<a href="https://fullcalendar.io/docs/v6" target="_blank" rel="noopener">FullCalendar docs</a>
						</p>
					</div>
				</div>

				<div class="mb-4">
					<h5 class="fw-bold tracking-tight settings-header">{{tx("calendar_admin:date_in_title_header")}}</h5>

					<div class="form-check form-switch mb-1">
						<input type="checkbox" class="form-check-input" id="dateInTitle" name="dateInTitle">
						<label class="form-check-label" for="dateInTitle">{{tx("calendar_admin:date_in_title")}}</label>
					</div>
					<p class="form-text mb-3">{{tx("calendar_admin:date_in_title_help")}}</p>

					<div class="mb-3">
						<label class="form-label" for="dateInTitleTimeZone">{{tx("calendar_admin:date_in_title_timezone")}}</label>
						<input type="text" class="form-control" id="dateInTitleTimeZone" name="dateInTitleTimeZone" placeholder="Europe/Amsterdam">
					</div>
				</div>
			</form>
		</div>

		<!-- IMPORT admin/partials/settings/toc.tpl -->
	</div>
</div>

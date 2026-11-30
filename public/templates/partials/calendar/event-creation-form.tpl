<form class="plugin-calendar-event-editor-form" novalidate>
  <div class="mb-3">
    <input type="text" class="form-control form-control-lg" id="plugin-calendar-event-editor-name"
    placeholder="[[calendar:event_name]]" aria-label="[[calendar:event_name]]" autocomplete="off">
    <div class="invalid-feedback">[[calendar:name_too_short]]</div>
  </div>

  <div class="form-check form-switch mb-3">
    <input class="form-check-input" type="checkbox" role="switch" id="plugin-calendar-event-editor-allday">
    <label class="form-check-label" for="plugin-calendar-event-editor-allday">[[calendar:all_day]]</label>
  </div>

  <div class="mb-3">
    <label class="form-label" for="plugin-calendar-event-editor-startDate">
      <i class="fa fa-fw fa-clock-o" aria-hidden="true"></i> [[calendar:dates]]
    </label>
    <div class="row g-2">
      <div class="col-12 col-sm-6">
        <div class="input-group" title="[[calendar:start_date]]">
          <span class="input-group-text"><i class="fa fa-fw fa-play" aria-hidden="true"></i></span>
          <input type="datetime-local" class="form-control" id="plugin-calendar-event-editor-startDate"
          aria-label="[[calendar:start_date]]">
        </div>
      </div>
      <div class="col-12 col-sm-6">
        <div class="input-group" title="[[calendar:end_date]]">
          <span class="input-group-text"><i class="fa fa-fw fa-stop" aria-hidden="true"></i></span>
          <input type="datetime-local" class="form-control" id="plugin-calendar-event-editor-endDate"
          aria-label="[[calendar:end_date]]">
        </div>
      </div>
    </div>
    <div class="invalid-feedback" id="plugin-calendar-event-editor-dates-feedback">[[calendar:invalid_date]]</div>
  </div>

  <div class="mb-3">
    <label class="form-label" for="plugin-calendar-event-editor-location">
      <i class="fa fa-fw fa-location-arrow" aria-hidden="true"></i> [[calendar:location]]
    </label>
    <input type="text" class="form-control" id="plugin-calendar-event-editor-location"
    placeholder="[[calendar:location_ext]]">
    <div class="invalid-feedback">[[calendar:invalid_location]]</div>
  </div>

  <div class="mb-3">
    <label class="form-label" for="plugin-calendar-event-editor-description">
      <i class="fa fa-fw fa-info-circle" aria-hidden="true"></i> [[calendar:description]]
    </label>
    <textarea class="form-control" rows="6" id="plugin-calendar-event-editor-description"
    placeholder="[[calendar:description_ext]]"></textarea>
  </div>

  <div class="form-check form-switch mb-3" id="plugin-calendar-event-editor-mandatory-group">
    <input class="form-check-input" type="checkbox" role="switch" id="plugin-calendar-event-editor-mandatory">
    <label class="form-check-label" for="plugin-calendar-event-editor-mandatory">[[calendar:mandatory]]</label>
  </div>

  <div class="mb-3 plugin-calendar-event-reminders">
    <label class="form-label" for="plugin-calendar-event-editor-reminders-add">
      <i class="fa fa-fw fa-bell" aria-hidden="true"></i> [[calendar:reminders]]
    </label>
    <ul class="list-unstyled d-flex flex-wrap gap-1 mb-2" id="plugin-calendar-event-editor-reminders"></ul>
    <select class="form-select plugin-calendar-event-editor-select" id="plugin-calendar-event-editor-reminders-add">
      <option value="" selected>[[calendar:add_reminder]]</option>
      <option value="600000">[[moment:locale-data, relativeTime, 10, true, mm]]</option>
      <option value="1800000">[[moment:locale-data, relativeTime, 30, true, mm]]</option>
      <option value="3600000">[[moment:locale-data, relativeTime, 1, true, hh]]</option>
      <option value="86400000">[[moment:locale-data, relativeTime, 1, true, dd]]</option>
      <option value="custom">[[calendar:reminder_custom]]</option>
    </select>
    <!-- IMPORT partials/calendar/event-creation-custom-reminder.tpl -->
  </div>

  <div class="mb-0 plugin-calendar-event-repetition">
    <label class="form-label" for="plugin-calendar-event-editor-repetition">
      <i class="fa fa-fw fa-repeat" aria-hidden="true"></i> [[calendar:repetition]]
    </label>
    <select class="form-select plugin-calendar-event-editor-select" id="plugin-calendar-event-editor-repetition">
      <option value="no-repeat" selected>[[calendar:no_repeat]]</option>
      <option value="day">[[calendar:every_day]]</option>
      <option value="week">[[calendar:every_week]]</option>
      <option value="month">[[calendar:every_month]]</option>
      <option value="year">[[calendar:every_year]]</option>
      <option value="custom">[[calendar:repetition_custom]]</option>
    </select>
    <!-- IMPORT partials/calendar/event-creation-custom-repeat.tpl -->
  </div>
</form>

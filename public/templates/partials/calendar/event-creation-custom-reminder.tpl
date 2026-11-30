<div class="card card-body bg-body-tertiary p-2 mt-2 d-none" id="plugin-calendar-event-editor-reminder-custom">
  <label class="form-label" for="plugin-calendar-event-editor-reminder-custom-number">[[calendar:reminder_custom_title]]</label>
  <div class="d-flex flex-wrap gap-2 align-items-center">
    <input type="number" min="1" step="1" class="form-control plugin-calendar-event-editor-reminder-custom-number" value="2"
    id="plugin-calendar-event-editor-reminder-custom-number">
    <div class="btn-group" role="group" id="plugin-calendar-event-editor-reminder-custom-unit">
      <input type="radio" class="btn-check" name="reminder-custom-unit" value="mm" autocomplete="off"
      id="plugin-calendar-event-editor-reminder-custom-unit-mm">
      <label class="btn btn-outline-secondary" for="plugin-calendar-event-editor-reminder-custom-unit-mm">[[moment:locale-data, relativeTime, , true, mm]]</label>
      <input type="radio" class="btn-check" name="reminder-custom-unit" value="hh" autocomplete="off" checked
      id="plugin-calendar-event-editor-reminder-custom-unit-hh">
      <label class="btn btn-outline-secondary" for="plugin-calendar-event-editor-reminder-custom-unit-hh">[[moment:locale-data, relativeTime, , true, hh]]</label>
      <input type="radio" class="btn-check" name="reminder-custom-unit" value="dd" autocomplete="off"
      id="plugin-calendar-event-editor-reminder-custom-unit-dd">
      <label class="btn btn-outline-secondary" for="plugin-calendar-event-editor-reminder-custom-unit-dd">[[moment:locale-data, relativeTime, , true, dd]]</label>
    </div>
    <button type="button" class="btn btn-primary" id="plugin-calendar-event-editor-reminder-custom-add" title="[[topic:composer.submit]]">
      <i class="fa fa-check" aria-hidden="true"></i>
      <span class="visually-hidden">[[topic:composer.submit]]</span>
    </button>
    <button type="button" class="btn btn-light" id="plugin-calendar-event-editor-reminder-custom-cancel" title="[[modules:bootbox.cancel]]">
      <i class="fa fa-times" aria-hidden="true"></i>
      <span class="visually-hidden">[[modules:bootbox.cancel]]</span>
    </button>
  </div>
</div>

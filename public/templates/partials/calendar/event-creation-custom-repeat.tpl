<div class="card card-body bg-body-tertiary p-2 mt-2 d-none" id="plugin-calendar-event-editor-repetition-custom">
  <div class="form-label" id="plugin-calendar-event-editor-repetition-custom-daysOfWeek-label">[[calendar:repeat_weekly]]</div>
  <div class="d-flex flex-wrap gap-1" role="group" aria-labelledby="plugin-calendar-event-editor-repetition-custom-daysOfWeek-label"
  id="plugin-calendar-event-editor-repetition-custom-daysOfWeek">
    <input type="checkbox" class="btn-check" value="0" autocomplete="off" id="plugin-calendar-event-editor-dow-0">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-0">[[moment:locale-data, weekdaysShort, 0]]</label>
    <input type="checkbox" class="btn-check" value="1" autocomplete="off" id="plugin-calendar-event-editor-dow-1">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-1">[[moment:locale-data, weekdaysShort, 1]]</label>
    <input type="checkbox" class="btn-check" value="2" autocomplete="off" id="plugin-calendar-event-editor-dow-2">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-2">[[moment:locale-data, weekdaysShort, 2]]</label>
    <input type="checkbox" class="btn-check" value="3" autocomplete="off" id="plugin-calendar-event-editor-dow-3">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-3">[[moment:locale-data, weekdaysShort, 3]]</label>
    <input type="checkbox" class="btn-check" value="4" autocomplete="off" id="plugin-calendar-event-editor-dow-4">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-4">[[moment:locale-data, weekdaysShort, 4]]</label>
    <input type="checkbox" class="btn-check" value="5" autocomplete="off" id="plugin-calendar-event-editor-dow-5">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-5">[[moment:locale-data, weekdaysShort, 5]]</label>
    <input type="checkbox" class="btn-check" value="6" autocomplete="off" id="plugin-calendar-event-editor-dow-6">
    <label class="btn btn-outline-primary rounded-circle plugin-calendar-dow" for="plugin-calendar-event-editor-dow-6">[[moment:locale-data, weekdaysShort, 6]]</label>
  </div>
  <div class="invalid-feedback" id="plugin-calendar-event-editor-repetition-custom-daysOfWeek-feedback">[[calendar:repeat_no_days]]</div>

  <div class="plugin-calendar-event-editor-repetition-custom-end mt-2">
    <div class="form-check">
      <input class="form-check-input" type="radio" name="repetition-end" value="forever" checked
      id="plugin-calendar-event-editor-repetition-end-forever">
      <label class="form-check-label" for="plugin-calendar-event-editor-repetition-end-forever">[[calendar:repeat_forever]]</label>
    </div>
    <div class="form-check">
      <input class="form-check-input" type="radio" name="repetition-end" value="end"
      id="plugin-calendar-event-editor-repetition-end-date">
      <label class="form-check-label" for="plugin-calendar-event-editor-repetition-end-date">[[calendar:repeat_until_date]]</label>
    </div>
    <input type="date" class="form-control mt-1 d-none plugin-calendar-event-editor-repetition-endDate"
    id="plugin-calendar-event-editor-repetition-endDate" aria-label="[[calendar:repeat_until_date]]">
    <div class="invalid-feedback">[[calendar:invalid_date]]</div>
  </div>
</div>

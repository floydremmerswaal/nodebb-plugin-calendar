<span class="hidden">plugin-calendar-event-wrapper:start |||{{event.name}}|||</span>
<div class="plugin-calendar-event card border-success mb-3" data-translated="false">
  <div class="plugin-calendar-event-name card-header text-bg-success fw-semibold">
    <span class="plugin-calendar-user-content">{{event.name}}</span>
  </div>
  <div class="card-body d-flex flex-column gap-2">
    <div class="plugin-calendar-event-date d-flex gap-2">
      <i class="fa fa-fw fa-clock-o mt-1" aria-hidden="true"></i>
      <a
        title="[[moment:time-date-view, utc, {event.startDate}, {event.endDate}, {event.allday}]] UTC"
        class="plugin-calendar-time-date-view"
      >[[moment:time-date-view, local, {event.startDate}, {event.endDate}, {event.allday}]]</a>
    </div>
    {{{ if event.location }}}
    <div class="plugin-calendar-event-location d-flex gap-2">
      <i class="fa fa-fw fa-location-arrow mt-1" aria-hidden="true"></i>
      <span class="plugin-calendar-user-content">{{event.location}}</span>
    </div>
    {{{ end }}}
    {{{ if event.description }}}
    <div class="plugin-calendar-event-description d-flex gap-2">
      <i class="fa fa-fw fa-info-circle mt-1" aria-hidden="true"></i>
      <div class="flex-grow-1 text-break plugin-calendar-user-content">{{event.description}}</div>
    </div>
    {{{ end }}}
    {{{ if reminders.length }}}
    <div class="plugin-calendar-event-reminders d-flex gap-2">
      <i class="fa fa-fw fa-bell mt-1" aria-hidden="true"></i>
      <ul class="list-unstyled d-flex flex-wrap gap-1 m-0">
        {{{ each reminders }}}
        <li class="badge text-bg-light border" data-value="{@value}">[[moment:time-duration, {@value}]]</li>
        {{{ end }}}
      </ul>
    </div>
    {{{ end }}}
    {{{ if repeatsEveryUnit }}}
    <div class="plugin-calendar-event-repeats d-flex gap-2">
      <i class="fa fa-fw fa-repeat mt-1" aria-hidden="true"></i>
      <span>[[calendar:every_{repeatsEveryUnit}]]</span>
    </div>
    {{{ end }}}
    {{{ if event.repeats.every.daysOfWeek }}}
    <div class="plugin-calendar-event-repeats d-flex gap-2">
      <i class="fa fa-fw fa-repeat mt-1" aria-hidden="true"></i>
      <span>
        {{{ if repeatsEndDateFinite }}}
        [[calendar:repeats_weekly_on_until, [[moment:time-date-view, utc, {event.repeats.endDate}, {event.repeats.endDate}, true]]]]
        {{{ else }}}
        [[calendar:repeats_weekly_on_forever]]
        {{{ end }}}

        {{{ each event.repeats.every.daysOfWeek }}}
          [[moment:locale-data, weekdaysShort, {@value}]]{{{ if !@last }}}, {{{ end }}}
        {{{ end }}}
      </span>
    </div>
    {{{ end }}}
    {{{ if event.mandatory }}}
    <div class="plugin-calendar-event-mandatory d-flex gap-2 text-danger">
      <i class="fa fa-fw fa-exclamation-circle mt-1" aria-hidden="true"></i>
      <span>[[calendar:mandatory]]</span>
    </div>
    {{{ else }}}
    <!-- IMPORT partials/calendar/event/responses.tpl -->
    {{{ end }}}
  </div>
</div>
<span class="hidden">plugin-calendar-event-wrapper:end</span>

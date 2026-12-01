<div class="plugin-calendar-event-responses d-flex gap-2" data-day="{event.day}" data-start-date="{event.startDate}">
  <i class="fa fa-fw fa-reply mt-1" aria-hidden="true"></i>
  <div class="d-flex flex-column gap-2 flex-grow-1">
    {{{ if event.repeats }}}
    <div class="input-group input-group-sm plugin-calendar-event-responses-day" style="max-width: 16rem;">
      <span class="input-group-text"><i class="fa fa-fw fa-calendar-check-o" aria-hidden="true"></i></span>
      <input class="form-control" title="[[calendar:select_day]]" type="date">
    </div>
    {{{ end }}}

    <div class="plugin-calendar-event-responses-user btn-group btn-group-sm align-self-start" {{{ if !canRespond }}}style="display: none;"{{{ end }}}>
      <button data-value="no" type="button" class="btn btn-outline-danger {active.no}">[[calendar:response_no]]</button>
      <button data-value="maybe" type="button" class="btn btn-outline-secondary {active.maybe}">[[calendar:response_maybe]]</button>
      <button data-value="yes" type="button" class="btn btn-outline-success {active.yes}">[[calendar:response_yes]]</button>
    </div>

    <div class="plugin-calendar-event-responses-lists d-flex flex-column gap-1" data-loaded="false">
      <div class="plugin-calendar-event-responses-sort btn-group btn-group-sm align-self-start d-none" role="group" title="[[calendar:sort_label]]">
        <button type="button" class="btn btn-outline-secondary" data-sort="alpha">[[calendar:sort_alpha]]</button>
        <button type="button" class="btn btn-outline-secondary" data-sort="time">[[calendar:sort_time]]</button>
      </div>
      <button class="plugin-calendar-event-responses-toggle btn btn-sm btn-link text-reset text-decoration-none px-0 align-self-start" data-type="yes" type="button" aria-expanded="false">
        <i class="fa fa-fw fa-chevron-down" aria-hidden="true"></i>
        [[calendar:response_yes]]
        {{{ if !event.repeats }}}
        <span class="plugin-calendar-event-responses-list-yes-count badge text-bg-success">{event.responsesCount.yes}</span>
        {{{ end }}}
      </button>
      <ul class="plugin-calendar-event-responses-list-yes list-unstyled d-flex flex-wrap align-items-center gap-1 m-0 d-none"></ul>

      <button class="plugin-calendar-event-responses-toggle btn btn-sm btn-link text-reset text-decoration-none px-0 align-self-start" data-type="maybe" type="button" aria-expanded="false">
        <i class="fa fa-fw fa-chevron-down" aria-hidden="true"></i>
        [[calendar:response_maybe]]
        {{{ if !event.repeats }}}
        <span class="plugin-calendar-event-responses-list-maybe-count badge text-bg-secondary">{event.responsesCount.maybe}</span>
        {{{ end }}}
      </button>
      <ul class="plugin-calendar-event-responses-list-maybe list-unstyled d-flex flex-wrap align-items-center gap-1 m-0 d-none"></ul>

      <button class="plugin-calendar-event-responses-toggle btn btn-sm btn-link text-reset text-decoration-none px-0 align-self-start" data-type="no" type="button" aria-expanded="false">
        <i class="fa fa-fw fa-chevron-down" aria-hidden="true"></i>
        [[calendar:response_no]]
        {{{ if !event.repeats }}}
        <span class="plugin-calendar-event-responses-list-no-count badge text-bg-danger">{event.responsesCount.no}</span>
        {{{ end }}}
      </button>
      <ul class="plugin-calendar-event-responses-list-no list-unstyled d-flex flex-wrap align-items-center gap-1 m-0 d-none"></ul>
    </div>

    <div class="plugin-calendar-event-responses-history d-flex flex-column gap-1">
      <button class="plugin-calendar-event-responses-history-toggle btn btn-sm btn-link text-reset text-decoration-none px-0 align-self-start" type="button" aria-expanded="false">
        <i class="fa fa-fw fa-history" aria-hidden="true"></i>
        [[calendar:response_history]]
      </button>
      <ol class="plugin-calendar-event-responses-history-list list-unstyled small m-0 d-none"></ol>
    </div>
  </div>
</div>

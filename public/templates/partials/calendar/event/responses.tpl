<div class="plugin-calendar-event-responses d-flex gap-2" data-day="{event.day}" data-start-date="{event.startDate}">
  <i class="fa fa-fw fa-reply mt-1" aria-hidden="true"></i>
  <div class="d-flex flex-column gap-2 flex-grow-1 min-w-0">
    {{{ if event.repeats }}}
    <div class="input-group input-group-sm plugin-calendar-event-responses-day" style="max-width: 16rem;">
      <span class="input-group-text"><i class="fa fa-fw fa-calendar-check-o" aria-hidden="true"></i></span>
      <input class="form-control" title="[[calendar:select_day]]" type="date">
    </div>
    {{{ end }}}

    <div class="plugin-calendar-event-responses-user d-flex flex-column gap-1" {{{ if !canRespond }}}style="display: none;"{{{ end }}}>
      <div class="small fw-semibold text-body-secondary">[[calendar:your_response]]</div>
      <div class="plugin-calendar-event-responses-buttons">
        <button data-value="yes" type="button" class="btn btn-outline-success fw-semibold {active.yes}">
          [[calendar:response_yes]] <span class="plugin-calendar-response-count" data-count="yes">{{{ if !event.repeats }}}{event.responsesCount.yes}{{{ end }}}</span>
        </button>
        <button data-value="maybe" type="button" class="btn btn-outline-secondary fw-semibold {active.maybe}">
          [[calendar:response_maybe]] <span class="plugin-calendar-response-count" data-count="maybe">{{{ if !event.repeats }}}{event.responsesCount.maybe}{{{ end }}}</span>
        </button>
        <button data-value="no" type="button" class="btn btn-outline-danger fw-semibold {active.no}">
          [[calendar:response_no]] <span class="plugin-calendar-response-count" data-count="no">{{{ if !event.repeats }}}{event.responsesCount.no}{{{ end }}}</span>
        </button>
      </div>
    </div>

    <div class="plugin-calendar-event-responses-lists d-flex flex-column" data-loaded="false">
      <div class="d-flex align-items-center gap-2 mb-1">
        <div class="small fw-semibold text-body-secondary me-auto">[[calendar:who]]</div>
        <div class="plugin-calendar-event-responses-sort btn-group btn-group-sm d-none" role="group" title="[[calendar:sort_label]]">
          <button type="button" class="btn btn-outline-secondary py-0" data-sort="alpha">[[calendar:sort_alpha]]</button>
          <button type="button" class="btn btn-outline-secondary py-0" data-sort="time">[[calendar:sort_time]]</button>
        </div>
      </div>
      {{{ each responseTypes }}}
      <button class="plugin-calendar-event-responses-toggle" data-type="{@value}" type="button" aria-expanded="false">
        <span class="plugin-calendar-event-responses-label plugin-calendar-response-{@value}">[[calendar:response_{@value}]] <span class="plugin-calendar-event-responses-rowcount" data-count="{@value}"></span></span>
        <span class="plugin-calendar-event-responses-preview text-body-secondary" data-preview="{@value}">…</span>
        <i class="fa fa-fw fa-chevron-down text-body-secondary" aria-hidden="true"></i>
      </button>
      <ul class="plugin-calendar-event-responses-list-{@value} list-unstyled d-flex flex-wrap align-items-center gap-1 m-0 d-none"></ul>
      {{{ end }}}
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

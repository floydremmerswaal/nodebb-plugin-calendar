<div class="plugin-calendar-cal d-flex flex-column gap-3">
  <h1 class="visually-hidden">{{tx("calendar:calendar")}}</h1>
  <div id="calendar"></div>
</div>

<style type="text/css" class="plugin-calendar-cal-styles">{{calendarEventsStyle}}</style>

<div class="modal fade" id="plugin-calendar-cal-event-display" tabindex="-1" aria-labelledby="plugin-calendar-cal-event-display-title" aria-hidden="true">
  <div class="modal-dialog modal-lg modal-dialog-scrollable">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="plugin-calendar-cal-event-display-title">{{tx("calendar:event_title")}}</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="{{tx("global:buttons.close")}}"></button>
      </div>
      <div class="modal-body p-0" data-pid="{eventData.pid}">
        <div class="posts plugin-calendar-cal-event-content">{{eventHTML}}</div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">{{tx("global:buttons.close")}}</button>
        <a href="{relative_path}/post/{eventData.pid}" class="btn btn-primary plugin-calendar-cal-go-to-post">{{tx("calendar:go_to_post")}}</a>
      </div>
    </div>
  </div>
</div>

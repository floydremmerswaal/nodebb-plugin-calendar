<div class="modal fade" id="plugin-calendar-event-editor" tabindex="-1" aria-labelledby="plugin-calendar-event-editor-title" aria-hidden="true">
  <div class="modal-dialog modal-lg modal-fullscreen-sm-down">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="plugin-calendar-event-editor-title">[[calendar:edit_event]]</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="[[global:buttons.close]]"></button>
      </div>
      <div class="modal-body">
        <!-- IMPORT partials/calendar/event-creation-form.tpl -->
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-danger me-auto" id="plugin-calendar-event-editor-delete" title="[[topic:delete]]" aria-label="[[topic:delete]]">
          <i class="fa fa-trash-o" aria-hidden="true"></i>
        </button>
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">[[modules:bootbox.cancel]]</button>
        <button type="button" class="btn btn-primary" id="plugin-calendar-event-editor-submit">
          <i class="fa fa-save" aria-hidden="true"></i> [[global:save-changes]]
        </button>
      </div>
    </div>
  </div>
</div>

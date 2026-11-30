{{{ if entries.length }}}
{{{ each entries }}}
<li class="d-flex flex-wrap align-items-center gap-2 py-1 border-bottom">
  <a href="{config.relative_path}/user/{./user.userslug}" class="d-flex align-items-center gap-1 text-reset text-decoration-none">
    {{buildAvatar(./user, "20px", true)}}
    <span class="fw-semibold">{./user.displayname}</span>
  </a>
  <span class="d-flex align-items-center gap-1">
    {{{ if ./from }}}
    <span class="badge {./fromClass}">[[calendar:response_{./from}]]</span>
    <i class="fa fa-fw fa-arrow-right text-muted" aria-hidden="true"></i>
    {{{ end }}}
    <span class="badge {./toClass}">[[calendar:response_{./to}]]</span>
  </span>
  <time class="text-muted ms-auto" datetime="{./iso}" title="{./iso}">{./when}</time>
</li>
{{{ end }}}
{{{ else }}}
<li class="text-muted py-1">[[calendar:response_history_empty]]</li>
{{{ end }}}

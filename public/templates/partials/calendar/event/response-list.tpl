{{{ if users.length }}}
{{{ each users }}}
<li>
  <a href="{config.relative_path}/user/{./userslug}" title="{./username}">{{buildAvatar(@value, "32px", true)}}</a>
</li>
{{{ end }}}
{{{ else }}}
<li class="text-muted small">[[calendar:no_x_responses, [[calendar:response_{responseType}]]]]</li>
{{{ end }}}

{{{ if users.length }}}
{{{ each users }}}
{{{ if names }}}
<li class="plugin-calendar-response-name"><a href="{config.relative_path}/user/{./userslug}" title="{./respondedAtText}">{./displayname}</a></li>
{{{ else }}}
<li>
  <a href="{config.relative_path}/user/{./userslug}" title="{./displayname}{{{ if ./respondedAtText }}} · {./respondedAtText}{{{ end }}}">{{buildAvatar(@value, "32px", true)}}</a>
</li>
{{{ end }}}
{{{ end }}}
{{{ else }}}
<li class="text-muted small">[[calendar:no_x_responses, [[calendar:response_{responseType}]]]]</li>
{{{ end }}}

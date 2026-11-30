#!/bin/sh
# Dev entrypoint: first run does a non-interactive setup (driven by NODEBB_* env vars)
# and activates the calendar plugin; every start rebuilds assets so plugin changes show up.
set -e
cd /usr/src/app

CONFIG=/opt/config/config.json

if [ ! -f "$CONFIG" ]; then
  echo "[dev] running first-time setup"
  ./nodebb setup --config="$CONFIG"
  ./nodebb activate nodebb-plugin-calendar --config="$CONFIG"
fi

./nodebb build --config="$CONFIG"
exec node loader.js --config="$CONFIG" --no-daemon --no-silent

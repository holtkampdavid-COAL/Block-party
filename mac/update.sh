#!/bin/bash
# Every 15 minutes: pick up new Block Party versions from GitHub. Files go live right away.
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$HOME/BrainrotGames/blockparty/app" || exit 0
BR="$(git rev-parse --abbrev-ref HEAD)"
git fetch -q origin "$BR" || exit 0
OLD="$(git rev-parse HEAD)" NEW="$(git rev-parse "origin/$BR")"
[ "$OLD" = "$NEW" ] && exit 0
git reset -q --hard "origin/$BR"
echo "$(date '+%F %T') updated $BR ${OLD:0:7} -> ${NEW:0:7}"
git diff --name-only "$OLD" "$NEW" | grep -qE '^(server|shared)/' && launchctl kickstart -k "gui/$(id -u)/com.brainrotgames.blockparty" && echo "  restarted"
exit 0

#!/bin/bash
# Puts Block Party on this Mac next to Gobble Town: https://blockparty.<domain>
# Needs the Gobble Town setup first (Homebrew, node, cloudflared, the "brainrotgames" tunnel).
# Safe to run again.   bash install.sh   (or BRANCH=some-branch bash install.sh)
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
ROOT="$HOME/BrainrotGames"; BP="$ROOT/blockparty"; APP="$BP/app"; LA="$HOME/Library/LaunchAgents"; ID="com.brainrotgames"
REPO="https://github.com/holtkampdavid-COAL/block-party.git"; BRANCH="${BRANCH:-main}"; PORT=8788
DOMAIN="${DOMAIN:-davidsbrainrotgames.com}"; SUB="blockparty"

echo "1. Game files in $APP"
mkdir -p "$BP/logs"
if [ -d "$APP/.git" ]; then
  git -C "$APP" fetch -q origin "$BRANCH"; git -C "$APP" checkout -q -B "$BRANCH" "origin/$BRANCH"; git -C "$APP" reset -q --hard "origin/$BRANCH"
else git clone -q -b "$BRANCH" "$REPO" "$APP"; fi
echo "  $(git -C "$APP" rev-parse --short HEAD) on $BRANCH"

agent() { # agent NAME "args" EXTRA_XML
  local label="$ID.$1" plist="$LA/$ID.$1.plist" args="" a
  for a in $2; do args="$args    <string>$a</string>
"; done
  mkdir -p "$LA"
  cat > "$plist" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array>
$args  </array>
  <key>EnvironmentVariables</key><dict>
    <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>PORT</key><string>$PORT</string><key>GAME_DIR</key><string>$APP</string>
  </dict>
  <key>WorkingDirectory</key><string>$BP</string>
  <key>StandardOutPath</key><string>$BP/logs/$1.log</string><key>StandardErrorPath</key><string>$BP/logs/$1.log</string>
$3
</dict></plist>
PL
  launchctl bootout "gui/$(id -u)/$label" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$plist"; echo "  started $label"
}
echo "2. Background services"
agent blockparty "$(command -v node) $APP/server/serve.js" '  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>10</integer>'
agent blockparty-update "/bin/bash $APP/mac/update.sh" '  <key>StartInterval</key><integer>900</integer>'

echo "3. Internet address https://$SUB.$DOMAIN"
CFG="$ROOT/tunnel/config.yml"
if [ -f "$CFG" ]; then
  if ! grep -q "hostname: $SUB\." "$CFG"; then
    awk -v s="$SUB" -v p="$PORT" '/^ingress:/{print; print "  - hostname: " s ".'"$DOMAIN"'"; print "    service: http://127.0.0.1:" p; next}1' "$CFG" > "$CFG.new" && mv "$CFG.new" "$CFG"
    echo "  added $SUB to the tunnel"
  fi
  cloudflared tunnel route dns --overwrite-dns brainrotgames "$SUB.$DOMAIN" || echo "  (DNS route step failed; run it again later)"
  launchctl kickstart -k "gui/$(id -u)/$ID.tunnel" 2>/dev/null && echo "  tunnel restarted" || echo "  tunnel agent not found"
else echo "  No tunnel config at $CFG yet. Set up Gobble Town's tunnel first."; fi

echo "4. Check"
for i in 1 2 3 4 5 6 7 8; do curl -fs "http://127.0.0.1:$PORT/health" >/dev/null && break; sleep 1; done
curl -fs "http://127.0.0.1:$PORT/health" >/dev/null && echo "  Block Party is running: http://localhost:$PORT and https://$SUB.$DOMAIN" || { echo "  Did not start. See $BP/logs/blockparty.log"; exit 1; }

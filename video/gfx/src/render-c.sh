#!/usr/bin/env bash
# Direction C graphics: renders every overlay as a transparent PNG into ../out-c/.
# The notification stack (stack*.png) is reused unchanged from ../out/ (real app logos).
cd "$(dirname "$0")"
CH="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell"
O="$(pwd)/../out-c"; mkdir -p "$O"
r(){ U=$(mktemp -d); "$CH" --headless --disable-gpu --hide-scrollbars --user-data-dir="$U" --default-background-color=00000000 --allow-file-access-from-files --virtual-time-budget=3000 --window-size=${3:-1920,1080} --force-device-scale-factor=${4:-1} --screenshot="$O/$1.png" "file://$(pwd)/gfx-c.html#$2" >/dev/null 2>&1; rm -rf "$U"; }
# VHS opening: textures + OSD (one PNG per timecode second)
r tex-stripes "stripes"; r tex-band "band" 1920,60; r tex-flood "floodg"
r osd-s1-2 "osd|s1|-0:00:02"; r osd-s1-1 "osd|s1|-0:00:01"; r osd-s1-0 "osd|s1|-0:00:00"
r osd-s2-2 "osd|s2|0:00:02"; r osd-s2-3 "osd|s2|0:00:03"; r osd-s2-4 "osd|s2|0:00:04"
r osd-s3-4 "osd|s3|0:00:04"; r osd-s3-5 "osd|s3|0:00:05"; r osd-s3-6 "osd|s3|0:00:06"
r osd-fl-6 "osd|flood|0:00:06"; r osd-fl-7 "osd|flood|0:00:07"
r sub01 "sub|every day, the whole world knocks on your door."
r sub02 "sub|most of it… is noise."
r word-noise "bloom|NOISE."
# Direction C
r sub03 "sub|so we built you a smaller door."
r sub04 "sub|a visitor knocks, and makes their case. out loud."
r sub05 "sub|i listen."
r sub06 "sub|i ask one question."
r sub07 "sub|then… i decide."
r sub08 "sub|if it's worth your time, you'll know at once."
r blk-door "block|bl|So we built|A smaller door|"
r blk-knock "block|tr|Chapter one|Knock|Speak your case aloud"
r blk-listen "block|tr||Listens|Every word, transcribed"
r blk-question "block|tr|Chapter two|One question|Never more than one"
r blk-stamp "block|tr|Chapter three|The ruling|Passed, or kindly turned away"
r blk-word "block|tr|Chapter four|Word arrives|Email · Telegram · Pinned"
r keeper-lt "lt"
r tech "tech"; r logo "logo"; r tag "tag"; r built "built"
# product screens, rendered at 2x so the camera push stays sharp
r scr-door "screen|C2-door.jpg|960" 1920,1080 2
r scr-challenge "screen|C2-challenge.jpg|656" 1920,1080 2
r scr-verdict "screen|C2-verdict.jpg|960" 1920,1080 2
# frames for the real screen recording (cx|cy|w)
for g in "960|500|1216|a" "710|500|1120|b"; do IFS='|' read -r cx cy w n <<<"$g"
  for part in shade ring mask; do r "frame-$n-$part" "frame|$cx|$cy|$w|$part"; done; done

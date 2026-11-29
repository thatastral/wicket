#!/usr/bin/env bash
# render.sh <file.html> <hash> <out.jpg>
CH="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell"
U=$(mktemp -d); "$CH" --headless --hide-scrollbars --user-data-dir="$U" --allow-file-access-from-files --force-device-scale-factor=1.5 --window-size=1440,900 --virtual-time-budget=7000 --screenshot="/tmp/_r.png" "file://$(pwd)/$1#$2" >/dev/null 2>&1
sips -s format jpeg -s formatOptions 90 /tmp/_r.png --out "$3" >/dev/null

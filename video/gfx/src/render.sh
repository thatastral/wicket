#!/usr/bin/env bash
# Renders every graphic as a transparent 1920x1080 PNG.
cd "$(dirname "$0")"
CH="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell"
r(){ U=$(mktemp -d); "$CH" --headless --disable-gpu --hide-scrollbars --user-data-dir="$U" --default-background-color=00000000 --allow-file-access-from-files --window-size=1920,1080 --screenshot="$(pwd)/../out/$1.png" "file://$(pwd)/gfx.html#$2" >/dev/null 2>&1; }
r sub01 "sub|every day, the whole world knocks on your door."
r sub02 "sub|most of it… is noise."
r sub03 "sub|so we built you a smaller door."
r sub04 "sub|a visitor knocks, and makes their case. out loud."
r sub05 "sub|i listen."
r sub06 "sub|i ask one question."
r sub07 "sub|then… i decide."
r sub08 "sub|if it's worth your time, you'll know at once."
r word-noise "word|NOISE."
r tech "tech"
r logo "logo"
r tag "tag"
i=0
while IFS='|' read -r x y rot app color who what when; do
  i=$((i+1)); r "win$(printf %02d $i)" "win|$x|$y|$rot|$app|$color|$who|$what|$when"
done <<'W'
1320|160|0|WhatsApp|x|Unknown number|URGENT: are you free for a quick call?|now
1320|295|0|LinkedIn|x|Priya N.|Following up again. Did you see my message?|now
1320|430|0|Gmail|x|Marcus, GrowthCo|Last chance: only 3 spots left today|1m
1320|565|0|Instagram|x|founder.daily|Saw your post!! DM me ASAP 🔥|1m
1320|700|0|X|x|@growthdeals|You won't believe this offer. Reply now.|2m
150|300|0|Slack|x|Dev Agency|Need 5 mins of your time. Today?|2m
150|450|0|Gmail|x|Tom W.|Re: Re: Re: Quick favour (2 mins!)|3m
150|600|0|WhatsApp|x|+44 7700 900•••|Hello?? Please respond 🙏|3m
W
r blk-knocks "block|tl|Every day,|THE WORLD KNOCKS|4,812 UNREAD · AND COUNTING"
r blk-door "block|bl|So we built|A SMALLER DOOR|"
r blk-knock "block|tr|Chapter one|KNOCK|SPEAK YOUR CASE ALOUD"
r blk-listen "block|bl|The Keeper|LISTENS|EVERY WORD, TRANSCRIBED"
r blk-question "block|tr|Chapter two|ONE QUESTION|NEVER MORE THAN ONE"
r blk-stamp "block|tr|Chapter three|THE RULING|PASSED, OR KINDLY TURNED AWAY"
r blk-word "block|tr|Chapter four|WORD ARRIVES|EMAIL · TELEGRAM · PINNED"
S1="WhatsApp~Unknown number~URGENT: are you free for a quick call?~now"
S2="LinkedIn~Priya N.~Following up again. Did you see my message?~now"
S3="Gmail~Marcus, GrowthCo~Last chance: only 3 spots left today~1m ago"
S4="Instagram~founder.daily~Saw your post!! DM me ASAP 🔥~2m ago"
S5="X~@growthdeals~You won't believe this offer. Reply now.~3m ago"
r stack1 "stack|1280|170|0|0|$S1"
r stack1-mask "stackm|1280|170|0|0|$S1"
r stack2 "stack|1280|170|0|0|$S2|$S1"
r stack2-mask "stackm|1280|170|0|0|$S2|$S1"
r stack3 "stack|1280|170|0|0|$S3|$S2|$S1"
r stack3-mask "stackm|1280|170|0|0|$S3|$S2|$S1"
r stack4 "stack|1280|170|0|0|$S4|$S3|$S2|$S1"
r stack4-mask "stackm|1280|170|0|0|$S4|$S3|$S2|$S1"
r stack5 "stack|1280|170|0|47|$S5|$S4|$S3|$S2|$S1"
r stack5-mask "stackm|1280|170|0|47|$S5|$S4|$S3|$S2|$S1"
r stackc "stack|160|380|1|47|Slack~Dev Agency~Need 5 mins of your time. Today?~now"

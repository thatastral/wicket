#!/usr/bin/env python3
"""Wicket launch film, direction C ("arcade noir"). Same 45 s timeline, music, VO and SFX as build.py.

python3 build_c.py [--preview T0,T1,...]
Writes exports/wicket-launch-c.mp4 (rainy bed) and exports/wicket-open-vhs-c.mp4 (first 6 s).
Changes vs build.py: VHS-deck treatment + amber OSD on the three stock shots, the old site UI shots
replaced by the C2 screens, every graphic restyled (gfx/src/gfx-c.html -> gfx/out-c), a Keeper lower-third.
"""
import argparse, os, subprocess, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP = ROOT.parent / "app"
IN, CACHE, OUT, GFX = ROOT / "inputs", ROOT / "cache-c", ROOT / "exports", ROOT / "gfx" / "out-c"
GFX_OLD = ROOT / "gfx" / "out"   # the notification stack (real app logos) is reused as-is
SFX = APP / "public" / "assets" / "sfx"
FPS, W, H, DUR = 30, 1920, 1080, 45.0
for d in (CACHE, OUT):
    d.mkdir(exist_ok=True)

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(" ".join(map(str, cmd))[:2000]); print(r.stderr[-3000:]); raise SystemExit(1)

# --- Picture ------------------------------------------------------------------
# (film_start, film_end, source, source_in, grade, zoom_from, zoom_to, transition_in, drift_x, drift_y)
# drift = how far the camera travels across the frame (fraction of width/height) during the shot.
STOCK, SCENE, CARD = "stock", "scene", "card"
SCREEN = "screen"
SCREENC = "screenc"
FLOWC = "flowc"       # the real demo flow, screen-recorded (tools/capture-flow.cjs), in a rounded panel
FLOW_REC = CACHE / "flow" / "flow.webm"
# shot index -> (source in, speed, panel geometry). 6: the typed plea + submit; 8: his question
# appears + the answer typed; 11: the ruling card pops on the beat at film 27.6 (source 65.9).
FLOWSHOT = {6: (33.0, 2.0, "a"), 8: (41.2, 2.0, "b"), 11: (65.6, 1.0, "a")}   # a pre-composed 3840x2160 still of a C2 product screen
# transition_in types: fade · hblur (motion smear) · fadewhite (door light) · smoothleft (swipe) · fadeblack
SHOTS = [
    (0.0, 2.9, IN/"stock/crosswalk.mp4", 3.0, STOCK, 1.06, 1.20, 0, -0.04, 0.00, "fade"),
    (2.6, 4.9, IN/"stock/subway.mp4", 2.0, STOCK, 1.20, 1.08, 0.3, 0.00, 0.03, "hblur"),
    (4.6, 7.44, IN/"stock/phone-message.mp4", 1.0, STOCK, 1.06, 1.20, 0.3, 0.04, -0.02, "hblur"),
    (7.4, 8.4, "black", 0, SCENE, 1, 1, 0.034, 0, 0, "fade"),                                 # the one hard cut
    (7.8, 12.9, IN/"footage/door.webm", 8.5, SCENE, 1.04, 1.22, 0.6, 0.00, -0.02, "fade"),
    (12.6, 15.9, IN/"footage/door.webm", 14.6, SCENE, 1.14, 1.26, 0.3, 0.01, 0.0, "fade"),
    (15.5, 18.1, FLOW_REC, 6, FLOWC, 1.0, 1.05, 0.4, 0.0, 0.0, "fadewhite"),
    (17.8, 20.4, IN/"footage/office.webm", 13.0, SCENE, 1.06, 1.16, 0.3, -0.03, 0.0, "fade"),
    (20.1, 24.1, FLOW_REC, 8, FLOWC, 1.0, 1.05, 0.3, 0.0, 0.0, "fade"),
    (23.8, 25.9, IN/"footage/office.webm", 22.5, SCENE, 1.06, 1.18, 0.3, 0.04, 0.0, "fade"),
    (25.7, 27.6, IN/"footage/office.webm", 24.9, SCENE, 1.16, 1.06, 0.2, 0.0, 0.0, "fade"),
    (27.3, 29.4, FLOW_REC, 11, FLOWC, 1.0, 1.05, 0.3, 0.0, 0.0, "fadewhite"),   # the peak
    # the real interfaces: open wide so you know where you are, then travel into what matters
    (29.0, 32.7, IN/"footage/gmail-full.png", 0, SCREEN, 1.02, 1.45, 0.5, -0.06, -0.13, "smoothleft"),
    (32.2, 35.9, IN/"footage/telegram-full.png", 0, SCREEN, 1.02, 1.40, 0.5, 0.0, -0.13, "smoothleft"),
    (35.5, 38.6, IN/"footage/office.webm", 28.6, SCENE, 1.16, 1.06, 0.4, 0.0, 0.0, "fadeblack"),
    (38.2, 45.0, "black", 0, SCENE, 1, 1, 0.4, 0, 0, "fadeblack"),
]

def ease_expr(a, b, d):
    """Smootherstep from a to b over d seconds, in zoompan's frame clock."""
    p = f"(on/{FPS}/{d})"
    return f"({a}+({b}-{a})*({p}*{p}*{p}*({p}*({p}*6-15)+10)))"

def scanlines(alpha):
    out = CACHE / f"scan{alpha}.png"
    if not out.exists():
        run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"color=c=black:s={W}x{H},format=rgba",
             "-vf", f"geq=r=0:g=0:b=0:a='if(lt(mod(Y,3),1),{alpha},0)'", "-frames:v", "1", out])
    return out

def camera(d, z0, z1, dx, dy):
    """Eased push/pull with a slow drift and a gentle handheld sway, on a 4K upscale."""
    z = ease_expr(z0, z1, d)
    sx = ease_expr(0, dx, d)
    sy = ease_expr(0, dy, d)
    sway_x = "(7*sin(on*0.071)+4*sin(on*0.19+1.3))"
    sway_y = "(5*sin(on*0.057+0.7)+3*sin(on*0.23))"
    x = f"iw/2-(iw/zoom/2)+{sx}*iw+{sway_x}"
    y = f"ih/2-(ih/zoom/2)+{sy}*ih+{sway_y}"
    return (f"scale=3840:2160:flags=lanczos,zoompan=z='{z}':x='max(0,min(iw-iw/zoom,{x}))':"
            f"y='max(0,min(ih-ih/zoom,{y}))':d=1:s={W}x{H}:fps={FPS},setsar=1")

# The reference's treatment, on the stock footage only: near monochrome, crushed contrast,
# a hint of colour fringing, projector flicker and heavy scanlines + grain.
# VHS deck: greyscale plate, sodium-amber multiply (#ff8a2a at .38 over a .86 exposure), a little
# head misregistration, tape flicker and grain. Phosphor stripes, scanlines, the tracking band,
# vignette and the OSD are layered on top in render_shot.
STOCK_LOOK = ("hue=s=0,eq=contrast=1.28:brightness=-0.03:gamma=0.92,"
              "colorchannelmixer=rr=0.90:gg=0.745:bb=0.615,"
              "rgbashift=rh=2:bh=-2,eq=brightness='0.03*sin(t*17)*sin(t*5.3)':eval=frame,"
              "noise=alls=10:allf=t")
# OSD per stock shot: (png, local_t0, local_t1); one PNG per timecode second
OSD = {
    0: [("osd-s1-2.png", 0, 1.0), ("osd-s1-1.png", 1.0, 2.0), ("osd-s1-0.png", 2.0, 9)],
    1: [("osd-s2-2.png", 0, 0.4), ("osd-s2-3.png", 0.4, 1.4), ("osd-s2-4.png", 1.4, 9)],
    2: [("osd-s3-4.png", 0, 0.4), ("osd-s3-5.png", 0.4, 1.4), ("osd-s3-6.png", 1.4, 1.65),
        ("osd-fl-6.png", 1.65, 2.4), ("osd-fl-7.png", 2.4, 9)],
}
FLOOD = {2: 1.65}   # shot index -> local time the signal floods amber (film 6.25, on "NOISE.")
SCENE_LOOK = "eq=saturation=0.86:contrast=1.06"

def render_shot(i, shot):
    start, end, src, sin, grade, z0, z1, _, dx, dy, _t = shot
    d = round(end - start, 3)
    out = CACHE / f"shot{i:02d}.mp4"
    if src == "black":
        run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"color=c=0x050505:s={W}x{H}:r={FPS}:d={d}",
             "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", out])
        return out
    cam = camera(d, z0, z1, dx, dy)
    if grade == CARD:
        # the real screenshot floats left of centre on night-black, soft shadow, room for the title
        vf = (f"[0:v]scale=-2:700:flags=lanczos,format=rgba[c];"
              f"[c]split[c1][c2];[c2]colorchannelmixer=rr=0:gg=0:bb=0:aa=0.6,boxblur=30:2[sh];"
              f"color=c=0x0b0a09:s={W}x{H}:r={FPS}:d={d}[bg];"
              f"[bg][sh]overlay=(W-w)/2-170+16:(H-h)/2+30[b1];[b1][c1]overlay=(W-w)/2-170:(H-h)/2,{cam},format=yuv420p[v]")
        run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", src, "-filter_complex", vf, "-map", "[v]",
             "-t", str(d), "-r", str(FPS), "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", out])
        return out
    if grade == SCREEN:
        # a real screen, full interface; anything personal (other labels, avatar) is blurred
        blur = ""
        if "gmail" in str(src):
            blur = ("split=3[m][a][b];[a]crop=260:80:10:445,boxblur=12:3[la];[b]crop=70:70:1440:0,boxblur=12:3[av];"
                    "[m][la]overlay=10:445[m2];[m2][av]overlay=1440:0,")
        vf = (f"[0:v]format=rgba,{blur}scale={W}:{H}:force_original_aspect_ratio=decrease:flags=lanczos,"
              f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2:color=0x0d0c0f,{cam},format=yuv420p[v]")
        run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", src, "-filter_complex", vf, "-map", "[v]",
             "-t", str(d), "-r", str(FPS), "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", out])
        return out
    if grade == FLOWC:
        fin, sp, g = FLOWSHOT[sin]
        cx, w = {"a": (960, 1216), "b": (710, 1120)}[g]
        hh = round(w * 9 / 16); x0, y0 = cx - w // 2, 500 - hh // 2
        fc = (f"[0:v]setpts=(PTS-STARTPTS)/{sp},fps={FPS},scale={W}:{H},split[a][b];"
              f"[b]scale=480:270,gblur=sigma=10,scale={W}:{H},eq=brightness=-0.24:saturation=0.85,format=rgba[bg];"
              f"[a]scale={w}:{hh}:flags=lanczos,pad={W}:{H}:{x0}:{y0}:color=black,format=rgba[pn];[3:v]format=gray[m];"
              f"[pn][m]alphamerge[pm];[1:v]format=rgba[sh];[2:v]format=rgba[rg];"
              f"[bg][sh]overlay[b1];[b1][pm]overlay[b2];[b2][rg]overlay,format=rgb24,{cam},format=yuv420p[v]")
        run(["ffmpeg", "-y", "-v", "error", "-ss", str(fin), "-t", str(round(d * sp + 0.2, 2)), "-i", src,
             "-loop", "1", "-i", GFX / f"frame-{g}-shade.png", "-loop", "1", "-i", GFX / f"frame-{g}-ring.png",
             "-loop", "1", "-i", GFX / f"frame-{g}-mask.png", "-filter_complex", fc, "-map", "[v]",
             "-t", str(d), "-r", str(FPS), "-an", "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", out])
        return out
    if grade == SCREENC:
        run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", src, "-vf", f"format=rgb24,{cam},format=yuv420p",
             "-t", str(d), "-r", str(FPS), "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", out])
        return out
    if grade == STOCK:
        ins = ["-ss", str(sin), "-i", src, "-loop", "1", "-i", GFX / "tex-band.png",
               "-loop", "1", "-i", GFX / "tex-stripes.png", "-loop", "1", "-i", GFX / "tex-flood.png"]
        pre = "eq=gamma=0.72:brightness=-0.06," if i == 2 else ""   # the phone plate is a bright white room
        fc = [f"[0:v]fps={FPS},{cam},{pre}{STOCK_LOOK},format=gbrp[g]"]
        if i in FLOOD:
            ft = FLOOD[i]
            # the flood: a darker, softer plate hard-lit by a red-amber radial, faded in on the beat
            fc.append(f"[g]split[g1][g2];[3:v]format=gbrp,scale={W}:{H}[fg];"
                      f"[g2]gblur=sigma=1.5,eq=brightness=-0.22:contrast=1.35:gamma=0.85,format=gbrp[g3];[g3][fg]blend=all_mode=hardlight:all_opacity=0.85,"
                      f"format=rgba,fade=t=in:st={ft}:d=0.06:alpha=1[fl];[g1]format=rgba[g4];"
                      f"[g4][fl]overlay=0:0:enable='gte(t,{ft})'[gf]")
            src_lbl = "[gf]"
        else:
            src_lbl = "[g]"
        # tracking band rolls slowly down the frame; phosphor stripes + scanlines; deep vignette
        fc.append(f"[1:v]format=rgba[bd];{src_lbl}format=rgba[g5];[g5][bd]overlay=x=0:y='mod(t*170+{120 + i * 260},{H + 60})-60':eval=frame[g6];"
                  f"[2:v]format=rgba[st];[g6][st]overlay=0:0,vignette=PI/3.3,format=rgba[t0]")
        prev, n = "[t0]", 4
        for k, (png, a, b) in enumerate(OSD.get(i, [])):
            ins += ["-loop", "1", "-i", GFX / png]
            fc.append(f"[{n}:v]format=rgba[os{k}];{prev}[os{k}]overlay=0:0:enable='between(t,{a},{b})'[t{k + 1}]")
            prev, n = f"[t{k + 1}]", n + 1
        fc.append(f"{prev}format=yuv420p[v]")
        run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-t", str(d),
             "-an", "-c:v", "libx264", "-crf", "14", out])
        return out
    run(["ffmpeg", "-y", "-v", "error", "-ss", str(sin), "-i", src, "-t", str(d),
         "-vf", f"fps={FPS},{SCENE_LOOK},{cam},format=yuv420p", "-an", "-c:v", "libx264", "-crf", "14", out])
    return out

def assemble(files):
    """Chain the shots with dissolves; offsets come straight from the film timeline."""
    inputs, fc = [], []
    for f in files:
        inputs += ["-i", f]
    prev = "[0:v]"
    for i in range(1, len(SHOTS)):
        start, trans, kind = SHOTS[i][0], SHOTS[i][7], SHOTS[i][10]
        lbl = f"[x{i}]"
        fc.append(f"{prev}[{i}:v]xfade=transition={kind}:duration={trans}:offset={start}{lbl}")
        prev = lbl
    out = CACHE / "picture.mp4"
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc), "-map", prev,
         "-t", str(DUR), "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", out])
    return out

# --- Graphics -------------------------------------------------------------------
# (png, in, out, fade)
# the lock screen fills up one notification at a time (each image is the whole stack so far)
STACK = [("stack1.png", 1.2, 1.75), ("stack2.png", 1.75, 2.3), ("stack3.png", 2.3, 2.85),
         ("stack4.png", 2.85, 3.4), ("stack5.png", 3.4, 6.2)]   # stays up through the phone shot
# "THE WORLD KNOCKS / 4,812 UNREAD" now lives in the VHS OSD (KNOCKS 4,812 UNREAD), so blk-knocks is gone.
OVERLAYS = [(p, t0, t1, 0.06) for p, t0, t1 in STACK] + [
    ("sub01.png", 1.0, 4.6, 0.2), ("sub02.png", 4.8, 6.2, 0.2), ("word-noise.png", 6.25, 7.4, 0.08),
    ("blk-door.png", 8.9, 12.4, 0.4), ("sub03.png", 8.7, 11.2, 0.25),
    ("blk-knock.png", 12.9, 15.7, 0.35), ("sub04.png", 13.0, 16.7, 0.2),
    ("blk-listen.png", 17.9, 20.2, 0.35), ("keeper-lt.png", 17.9, 20.2, 0.35), ("sub05.png", 18.3, 19.5, 0.2),
    ("blk-question.png", 20.4, 23.9, 0.35), ("sub06.png", 20.6, 22.6, 0.2),
    ("blk-stamp.png", 24.0, 27.5, 0.35), ("sub07.png", 24.3, 26.4, 0.2),
    ("blk-word.png", 32.5, 35.7, 0.4), ("sub08.png", 29.3, 32.5, 0.2),
    ("tech.png", 35.9, 38.4, 0.4), ("logo.png", 38.6, 45.0, 0.7), ("tag.png", 39.6, 45.0, 0.6), ("built.png", 40.4, 45.0, 0.6), ("flash.png", 25.95, 26.35, 0.12),
]
# which way each title block slides in from (its own corner), in pixels
SLIDE = {"blk-door": -48, "blk-listen": 48, "keeper-lt": -48, "blk-stamp": 48,
         "blk-knock": 48, "blk-question": 48, "blk-word": 48}

def gfx(png):
    return (GFX_OLD if png.startswith("stack") or png == "flash.png" else GFX) / png

def finish(picture):
    """Overlays, then the film look across everything: grain, light scanlines, vignette, letterbox."""
    inputs = ["-i", picture]
    fc, prev = [], "[0:v]"
    k = 0
    # frosted glass: the picture behind each notification card is blurred and lifted through the card's shape
    for png, t0, t1, f in OVERLAYS:
        if not png.startswith("stack"):
            continue
        k += 1
        inputs += ["-loop", "1", "-t", str(DUR), "-i", gfx(png.replace(".png", "-mask.png"))]
        y = f"-22*pow(max(0,1-(t-{t0})/0.25),2)"
        fc.append(f"{prev}split[gb{k}][gs{k}];[gs{k}]boxblur=26:2,eq=brightness=0.07:saturation=0.6[gbl{k}];"
                  f"[{k}:v]format=rgba,alphaextract[gm{k}];[gbl{k}][gm{k}]alphamerge[gg{k}];"
                  f"[gb{k}][gg{k}]overlay=x=0:y='{y}':enable='between(t,{t0},{t1})':eval=frame[gv{k}]")
        prev = f"[gv{k}]"
    base = k
    for j, (png, t0, t1, f) in enumerate(OVERLAYS, start=1):
        k = base + j
        inputs += ["-loop", "1", "-t", str(DUR), "-i", gfx(png)]
        fc.append(f"[{k}:v]format=rgba,fade=t=in:st={t0}:d={f}:alpha=1,fade=t=out:st={t1 - f}:d={f}:alpha=1[o{k}]")
        key = png[:-4]
        y = f"-22*pow(max(0,1-(t-{t0})/0.25),2)" if png.startswith("stack") else "0"
        x = f"{SLIDE[key]}*pow(max(0,1-(t-{t0})/0.6),3)" if key in SLIDE else "0"
        fc.append(f"{prev}[o{k}]overlay=x='{x}':y='{y}':enable='between(t,{t0},{t1})':eval=frame[v{k}]")
        prev = f"[v{k}]"
    bar = round((H - W / 2.39) / 2)
    inputs += ["-loop", "1", "-t", str(DUR), "-i", scanlines(14)]
    n = k + 1
    fc.append(f"[{n}:v]format=rgba[sl];{prev}noise=alls=8:allf=t,vignette=PI/4.0,format=rgba[g];[g][sl]overlay=0:0,"
              f"drawbox=x=0:y=0:w=iw:h={bar}:color=black:t=fill,drawbox=x=0:y=ih-{bar}:w=iw:h={bar}:color=black:t=fill,"
              f"fade=t=in:st=0:d=0.5,fade=t=out:st={DUR - 0.6}:d=0.6,format=yuv420p[out]")
    out = CACHE / "picture-final.mp4"
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc), "-map", "[out]",
         "-t", str(DUR), "-r", str(FPS), "-c:v", "libx264", "-crf", "21", "-preset", "slow", "-tune", "grain", "-maxrate", "20M", "-bufsize", "40M", "-pix_fmt", "yuv420p", out])
    return out

# --- Sound ----------------------------------------------------------------------
VO = IN / "vo/take-a.mp3"
# phrase (src_in, src_out) -> film time
PHRASES = [(0.00, 3.55, 1.0), (3.55, 5.60, 4.8), (5.60, 7.92, 8.7), (7.92, 11.50, 13.0), (11.50, 12.44, 18.3),
           (12.44, 14.17, 20.6), (14.17, 16.07, 24.3), (16.07, 19.16, 29.3), (19.16, 19.97, 38.6), (19.97, 22.72, 40.0)]
# (file, film_time, gain_db, trim_s or None, extra filters)
# "Designed" layers are our own Pixabay recordings, pitched and treated: a stamp slowed to half
# speed with a long tail becomes the low impact; city sirens sit under the stock footage.
CHIME = "atrim=0:0.6,asetrate=48000*1.9,aresample=48000,afade=t=out:st=0.18:d=0.14,highpass=f=900"
BOOM = "asetrate=48000*0.5,aresample=48000,lowpass=f=420,aecho=0.8:0.7:90|180:0.35|0.22"
CUES = [
    ("alley-city.mp3", 0.0, -16, 7.4, ""),                       # distant city under the opening
    ("bell.mp3", 1.2, -12, None, CHIME), ("bell.mp3", 1.75, -12, None, CHIME), ("bell.mp3", 2.3, -11, None, CHIME),
    ("bell.mp3", 2.85, -11, None, CHIME), ("bell.mp3", 3.4, -10, None, CHIME),
    ("stamp.mp3", 6.25, -4, None, ""),                           # NOISE. lands on a plain stamp
    ("alley-rain.mp3", 7.8, -13, 8.0, ""), ("neon-buzz.mp3", 8.0, -22, 7.6, ""),
    ("knock.mp3", 12.88, -2, None, ""), ("door-open.mp3", 13.72, -6, None, ""),
    ("office-room.mp3", 15.5, -20, 13.0, ""),                    # (paper swish on the cut removed)
    ("bell.mp3", 20.55, -8, None, ""), ("paper.mp3", 23.9, -10, None, ""),
    ("stamp.mp3", 25.98, -1, None, ""),                           # the ruling: the real stamp only
    ("pen.mp3", 29.1, -14, None, ""), ("bell.mp3", 32.25, -10, None, ""),
    ("lamp-click.mp3", 38.55, -5, None, ""), ("knock.mp3", 38.6, -4, None, ""),    # the wordmark arrives
]
# "The Triple Move (Adventure Spy Jazz)" by 9JackJack8, Pixabay Content License. 120 BPM, beats on x.49/x.99.
# Two pieces, both on the same beat phase (film beats at 0.1 + k*0.5): the hook from the top of the track,
# then a splice inside the hard-cut breath (7.6) into the run that ends on the track's final hit (75.49 -> film 38.6).
MUSIC_FILE = IN / "music/the-triple-move-9jackjack8.mp3"
MASTER_DB = 3.8
MUSIC_A, MUSIC_SPLICE, MUSIC_B, MUSIC_DB = 2.39, 7.6, 75.49 - 38.6 + 7.6, -24

def mix(name="c"):
    inputs = ["-i", MUSIC_FILE, "-i", MUSIC_FILE]
    fc, labels = [], []
    xf = 0.06
    # duck lightly under each Keeper line only
    duck = "*".join(f"(1-0.42*max(0,min(1,min((t-{t - 0.15:.2f})/0.15,({t + (b - a):.2f}+0.1-t)/0.25))))" for a, b, t in PHRASES)
    fc.append(f"[0:a]atrim={MUSIC_A}:{MUSIC_A + MUSIC_SPLICE + xf},asetpts=PTS-STARTPTS,aresample=48000[ma];"
              f"[1:a]atrim={MUSIC_B}:{MUSIC_B + DUR - MUSIC_SPLICE},asetpts=PTS-STARTPTS,aresample=48000[mb];"
              f"[ma][mb]acrossfade=d={xf}:c1=tri:c2=tri,atrim=0:{DUR},volume={MUSIC_DB}dB,"
              f"volume='if(between(t,7.35,8.6),0.4,1)*{duck}':eval=frame,afade=t=in:st=0:d=0.3,afade=t=out:st={DUR - 2.0}:d=2.0[mus]")
    labels.append("[mus]")
    idx = 2
    for a, b, t in PHRASES:
        inputs += ["-i", VO]
        fc.append(f"[{idx}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.02,"
                  f"afade=t=out:st={b - a - 0.05:.2f}:d=0.05,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=8:release=120,"
                  f"equalizer=f=3500:t=q:w=1.2:g=2,volume=3dB,adelay={int(t * 1000)}|{int(t * 1000)}[vo{idx}]")
        labels.append(f"[vo{idx}]"); idx += 1
    for f, t, g, trim, extra in CUES:
        inputs += ["-i", SFX / f]
        tr = f"atrim=0:{trim},afade=t=out:st={max(trim - 0.8, 0)}:d=0.8," if trim else ""
        fx = f"{extra}," if extra else ""
        fc.append(f"[{idx}:a]aresample=48000,{tr}{fx}volume={g}dB,adelay={int(t * 1000)}|{int(t * 1000)}[s{idx}]")
        labels.append(f"[s{idx}]"); idx += 1
    fc.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,"
              f"atrim=0:{DUR},volume={MASTER_DB}dB,alimiter=limit=0.89:level=false[a]")
    out = CACHE / "mix-c.wav"
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc), "-map", "[a]", "-ar", "48000", out])
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skip-picture", action="store_true")
    ap.add_argument("--only-shots", default="", help="comma list of shot indexes to re-render (others reuse cache)")
    a = ap.parse_args()
    if not a.skip_picture:
        only = {int(x) for x in a.only_shots.split(",") if x}
        files = [(CACHE / f"shot{i:02d}.mp4") if (only and i not in only and (CACHE / f"shot{i:02d}.mp4").exists())
                 else render_shot(i, sh) for i, sh in enumerate(SHOTS)]
        final = finish(assemble(files))
    else:
        final = CACHE / "picture-final.mp4"
    wav = mix()
    out = OUT / "wicket-launch-c.mp4"
    run(["ffmpeg", "-y", "-v", "error", "-i", final, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
         "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out])
    print("wrote", out)
    clip = OUT / "wicket-open-vhs-c.mp4"
    run(["ffmpeg", "-y", "-v", "error", "-i", out, "-t", "6", "-c:v", "libx264", "-crf", "18", "-preset", "slow",
         "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-af", "afade=t=out:st=5.6:d=0.4", "-movflags", "+faststart", clip])
    print("wrote", clip)

if __name__ == "__main__":
    main()

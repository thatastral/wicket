#!/usr/bin/env python3
"""Wicket launch film (45 s, 16:9). Deterministic ffmpeg build.

python3 build.py [--music rainy|investigator|both] [--preview]
Writes exports/wicket-launch-<music>.mp4. Every timing lives in this file.
"""
import argparse, os, subprocess, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
APP = ROOT.parent / "app"
IN, CACHE, OUT, GFX = ROOT / "inputs", ROOT / "cache", ROOT / "exports", ROOT / "gfx" / "out"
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
# transition_in types: fade · hblur (motion smear) · fadewhite (door light) · smoothleft (swipe) · fadeblack
SHOTS = [
    (0.0, 1.0, "black", 0, SCENE, 1, 1, 0, 0, 0, "fade"),                                    # hook: knocks on black
    (0.95, 2.9, IN/"stock/crosswalk.mp4", 3.0, STOCK, 1.06, 1.18, 0.05, -0.04, 0.00, "fade"),
    (2.6, 4.9, IN/"stock/subway.mp4", 2.0, STOCK, 1.20, 1.08, 0.3, 0.00, 0.03, "hblur"),
    (4.6, 7.44, IN/"stock/phone-message.mp4", 1.0, STOCK, 1.06, 1.20, 0.3, 0.04, -0.02, "hblur"),
    (7.4, 8.4, "black", 0, SCENE, 1, 1, 0.034, 0, 0, "fade"),                                 # the one hard cut
    (7.8, 12.9, IN/"footage/door.webm", 8.5, SCENE, 1.04, 1.22, 0.6, 0.00, -0.02, "fade"),
    (12.6, 15.9, IN/"footage/door.webm", 14.6, SCENE, 1.14, 1.26, 0.3, 0.01, 0.0, "fade"),
    (15.5, 18.1, IN/"footage/journey.webm", 15.6, SCENE, 1.06, 1.14, 0.4, 0.03, 0.0, "fadewhite"),
    (17.8, 20.4, IN/"footage/office.webm", 13.0, SCENE, 1.06, 1.16, 0.3, -0.03, 0.0, "fade"),
    (20.1, 24.1, IN/"footage/journey.webm", 27.4, SCENE, 1.06, 1.14, 0.3, 0.0, -0.02, "fade"),
    (23.8, 25.9, IN/"footage/office.webm", 22.5, SCENE, 1.06, 1.18, 0.3, 0.04, 0.0, "fade"),
    (25.7, 27.6, IN/"footage/office.webm", 24.9, SCENE, 1.16, 1.06, 0.2, 0.0, 0.0, "fade"),
    (27.3, 29.4, IN/"footage/journey.webm", 50.4, SCENE, 1.06, 1.14, 0.3, -0.02, 0.0, "fade"),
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
STOCK_LOOK = ("hue=s=0.08,eq=contrast=1.45:brightness=-0.11:gamma=0.80,"
              "rgbashift=rh=3:bh=-3,eq=brightness='0.035*sin(t*17)*sin(t*5.3)':eval=frame,"
              "noise=alls=12:allf=t")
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
    if grade == STOCK:
        fc = (f"[0:v]fps={FPS},{cam},{STOCK_LOOK},format=rgba[s];[1:v]format=rgba[l];"
              f"[s][l]overlay=0:0,format=yuv420p[v]")
        run(["ffmpeg", "-y", "-v", "error", "-ss", str(sin), "-i", src, "-loop", "1", "-i", scanlines(78),
             "-filter_complex", fc, "-map", "[v]", "-t", str(d), "-an", "-c:v", "libx264", "-crf", "14", out])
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
OVERLAYS = [(p, t0, t1, 0.06) for p, t0, t1 in STACK] + [
    ("blk-knocks.png", 1.2, 4.4, 0.35),
    ("sub01.png", 1.0, 4.6, 0.2), ("sub02.png", 4.8, 6.2, 0.2), ("word-noise.png", 6.25, 7.4, 0.08),
    ("blk-door.png", 8.9, 12.4, 0.4), ("sub03.png", 8.7, 11.2, 0.25),
    ("blk-knock.png", 12.9, 15.7, 0.35), ("sub04.png", 13.0, 16.7, 0.2),
    ("blk-listen.png", 17.9, 20.2, 0.35), ("sub05.png", 18.3, 19.5, 0.2),
    ("blk-question.png", 20.4, 23.9, 0.35), ("sub06.png", 20.6, 22.6, 0.2),
    ("blk-stamp.png", 24.0, 27.5, 0.35), ("sub07.png", 24.3, 26.4, 0.2),
    ("blk-word.png", 32.5, 35.7, 0.4), ("sub08.png", 29.3, 32.5, 0.2),
    ("tech.png", 35.9, 38.4, 0.4), ("logo.png", 38.6, 45.0, 0.7), ("tag.png", 40.1, 45.0, 0.6),
]
# which way each title block slides in from (its own corner), in pixels
SLIDE = {"blk-knocks": -48, "blk-door": -48, "blk-listen": -48, "blk-stamp": 48,
         "blk-knock": 48, "blk-question": 48, "blk-word": 48}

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
        inputs += ["-loop", "1", "-t", str(DUR), "-i", GFX / png.replace(".png", "-mask.png")]
        y = f"-22*pow(max(0,1-(t-{t0})/0.25),2)"
        fc.append(f"{prev}split[gb{k}][gs{k}];[gs{k}]boxblur=26:2,eq=brightness=0.07:saturation=0.6[gbl{k}];"
                  f"[{k}:v]format=rgba,alphaextract[gm{k}];[gbl{k}][gm{k}]alphamerge[gg{k}];"
                  f"[gb{k}][gg{k}]overlay=x=0:y='{y}':enable='between(t,{t0},{t1})':eval=frame[gv{k}]")
        prev = f"[gv{k}]"
    base = k
    for j, (png, t0, t1, f) in enumerate(OVERLAYS, start=1):
        k = base + j
        inputs += ["-loop", "1", "-t", str(DUR), "-i", GFX / png]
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
    ("knock.mp3", 0.12, -1, None, ""), ("alley-city.mp3", 0.95, -16, 6.45, ""),                       # distant city under the opening
    ("bell.mp3", 1.2, -12, None, CHIME), ("bell.mp3", 1.75, -12, None, CHIME), ("bell.mp3", 2.3, -11, None, CHIME),
    ("bell.mp3", 2.85, -11, None, CHIME), ("bell.mp3", 3.4, -10, None, CHIME),
    ("stamp.mp3", 6.25, -1, None, BOOM),                         # NOISE. lands as a low hit
    ("alley-rain.mp3", 7.8, -13, 8.0, ""), ("neon-buzz.mp3", 8.0, -22, 7.6, ""),
    ("knock.mp3", 12.88, -2, None, ""), ("door-open.mp3", 13.72, -6, None, ""),
    ("paper.mp3", 15.55, -9, None, ""), ("office-room.mp3", 15.5, -20, 13.0, ""),
    ("bell.mp3", 20.55, -8, None, ""), ("paper.mp3", 23.9, -10, None, ""),
    ("stamp.mp3", 25.98, -1, None, ""), ("stamp.mp3", 25.98, -6, None, BOOM),   # the ruling has weight
    ("drawer.mp3", 27.45, -9, None, ""),
    ("pen.mp3", 29.1, -14, None, ""), ("bell.mp3", 32.25, -10, None, ""),
    ("lamp-click.mp3", 38.55, -5, None, ""), ("knock.mp3", 38.6, -4, None, BOOM),  # the wordmark arrives
]
MUSIC = {"rainy": (IN / "music/rainy-city-jazz-noir.mp3", 0.0, -19),
         "investigator": (IN / "music/mysterious-investigator.mp3", 0.0, -18)}

def mix(name):
    path, music_in, music_db = MUSIC[name]
    inputs, fc, labels = ["-ss", str(music_in), "-t", str(DUR), "-i", path], [], []
    # steady music bed; one deliberate breath at the hard cut, then back up for the door
    fc.append(f"[0:a]aresample=48000,volume={music_db}dB,"
              f"volume='if(between(t,7.35,8.6),0.35,1)':eval=frame,afade=t=in:st=0:d=0.8,afade=t=out:st={DUR - 3.0}:d=3.0[mus]")
    labels.append("[mus]")
    idx = 1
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
              f"atrim=0:{DUR},loudnorm=I=-15:TP=-1.5:LRA=11[a]")
    out = CACHE / f"mix-{name}.wav"
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc), "-map", "[a]", "-ar", "48000", out])
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--music", default="both")
    ap.add_argument("--skip-picture", action="store_true")
    a = ap.parse_args()
    if not a.skip_picture:
        files = [render_shot(i, s) for i, s in enumerate(SHOTS)]
        final = finish(assemble(files))
    else:
        final = CACHE / "picture-final.mp4"
    names = ["rainy", "investigator"] if a.music == "both" else [a.music]
    for n in names:
        wav = mix(n)
        out = OUT / f"wicket-launch-{n}.mp4"
        run(["ffmpeg", "-y", "-v", "error", "-i", final, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
             "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out])
        print("wrote", out)

if __name__ == "__main__":
    main()

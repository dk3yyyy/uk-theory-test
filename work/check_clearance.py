#!/usr/bin/env python3
"""Render every sign with headless Chrome and measure clearance of black artwork
from the red border (rows where both exist)."""
import json
import os
import subprocess
from PIL import Image

HS = "/home/ubuntu/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell"
SIGN_DIR = "/home/ubuntu/uk-theory-test/assets/signs"
TMP = "/home/ubuntu/.hermes/cache/scratch/png"
os.makedirs(TMP, exist_ok=True)

idx = json.load(open("/home/ubuntu/uk-theory-test/work/signs.json"))
slugs = [s["slug"] for s in idx]

for slug in slugs:
    out = os.path.join(TMP, slug + ".png")
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(os.path.join(SIGN_DIR, slug + ".svg")):
        continue
    subprocess.run(
        [HS, "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
         "--window-size=600,600", f"--screenshot={out}",
         f"file://{SIGN_DIR}/{slug}.svg"],
        check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

for slug in slugs:
    im = Image.open(os.path.join(TMP, slug + ".png")).convert("RGB")
    px = im.load()
    w, h = im.size
    worst = None  # (gap, y, side)
    for y in range(h):
        black_xs = []
        red_xs = []
        for x in range(w):
            r, g, b = px[x, y]
            if r < 90 and g < 90 and b < 90:
                black_xs.append(x)
            elif r > 110 and g < 90 and b < 110:
                red_xs.append(x)
        if not black_xs or not red_xs:
            continue
        # left gap: leftmost black vs nearest red to its left
        bl = min(black_xs)
        reds_left = [x for x in red_xs if x < bl]
        if reds_left:
            gap = bl - max(reds_left)
            if worst is None or gap < worst[0]:
                worst = (gap, y, "L")
        br = max(black_xs)
        reds_right = [x for x in red_xs if x > br]
        if reds_right:
            gap = min(reds_right) - br
            if worst is None or gap < worst[0]:
                worst = (gap, y, "R")
    print(f"{slug:34s} min horizontal gap to red border: {worst}")

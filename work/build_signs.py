#!/usr/bin/env python3
"""Build original UK-style road sign SVGs from scratch (no downloads, no copied artwork)."""
import html
import json
import math
import os

RED = "#C8102E"
BLUE = "#005EB8"
BLK = "#000000"

OUT_DIR = "/home/ubuntu/uk-theory-test/assets/signs"
MIRROR_DIR = "/home/ubuntu/uk-theory-test/site/assets/signs"
INDEX_PATH = "/home/ubuntu/uk-theory-test/work/signs.json"


def svg(vb, body, label):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" '
        f'aria-label="{html.escape(label, quote=True)}">\n'
        f"{body}\n</svg>\n"
    )


def triangle(inner, label):
    body = (
        f'  <path d="M100 15 L186 164 L14 164 Z" fill="#ffffff" stroke="{RED}" '
        f'stroke-width="15" stroke-linejoin="round"/>\n' + inner
    )
    return svg("0 0 200 180", body, label)


def inverted_triangle(inner, label):
    body = (
        f'  <path d="M100 167 L186 18 L14 18 Z" fill="#ffffff" stroke="{RED}" '
        f'stroke-width="15" stroke-linejoin="round"/>\n' + inner
    )
    return svg("0 0 200 180", body, label)


def circle_sign(inner, label, fill="#ffffff"):
    body = (
        f'  <circle cx="100" cy="100" r="90" fill="{fill}" stroke="{RED}" stroke-width="16"/>\n' + inner
    )
    return svg("0 0 200 200", body, label)


def blue_rect(inner, label, h=160):
    body = f'  <rect x="6" y="6" width="188" height="{h - 12}" rx="12" fill="{BLUE}"/>\n' + inner
    return svg(f"0 0 200 {h}", body, label)


def text(x, y, s, size, fill="#000000", weight="bold", extra=""):
    return (
        f'  <text x="{x}" y="{y}" font-family="sans-serif" font-size="{size}" '
        f'font-weight="{weight}" fill="{fill}" text-anchor="middle"{extra}>{s}</text>\n'
    )


def car(cx, cy, s, color, window="#ffffff"):
    return (
        f'  <g transform="translate({cx} {cy}) scale({s})">\n'
        f'    <rect x="-32" y="-6" width="64" height="34" rx="9" fill="{color}"/>\n'
        f'    <path d="M-23 -6 L-15 -28 Q-13 -33 -8 -33 H8 Q13 -33 15 -28 L23 -6 Z" fill="{color}"/>\n'
        f'    <path d="M-17 -9 L-11 -26 Q-10 -28 -7 -28 H7 Q10 -28 11 -26 L17 -9 Z" fill="{window}"/>\n'
        f'    <rect x="-28" y="24" width="18" height="10" rx="4" fill="{color}"/>\n'
        f'    <rect x="10" y="24" width="18" height="10" rx="4" fill="{color}"/>\n'
        f"  </g>\n"
    )


def moto(cx, cy, s, color=BLK):
    """Side-view motorcycle facing right (two wheels, tank, bars, exhaust)."""
    return (
        f'  <g transform="translate({cx} {cy}) scale({s})">\n'
        f'    <circle cx="-18" cy="14" r="10.5" fill="{color}"/>\n'
        f'    <circle cx="-18" cy="14" r="4" fill="#ffffff"/>\n'
        f'    <circle cx="18" cy="14" r="10.5" fill="{color}"/>\n'
        f'    <circle cx="18" cy="14" r="4" fill="#ffffff"/>\n'
        f'    <path d="M-23 5 Q-21 -8 -8 -8 H6 Q14 -8 15 1 L16 7 H-17 Z" fill="{color}"/>\n'
        f'    <path d="M14 -4 L21 -18" stroke="{color}" stroke-width="4" fill="none"/>\n'
        f'    <rect x="17" y="-25" width="11" height="5" rx="2.5" fill="{color}"/>\n'
        f'    <path d="M22 -17 L19 4" stroke="{color}" stroke-width="4" fill="none"/>\n'
        f'    <rect x="-29" y="9" width="19" height="5" rx="2" fill="{color}"/>\n'
        f'    <rect x="-24" y="-13" width="13" height="5" rx="2" fill="{color}"/>\n'
        f"  </g>\n"
    )


def arc_arrow(cx, cy, r, a0, a1, w=11, head=19, hw=11.5):
    def pt(a):
        return cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))

    x0, y0 = pt(a0)
    x1, y1 = pt(a1)
    large = 1 if (a1 - a0) > 180 else 0
    path = (
        f'  <path d="M{x0:.1f} {y0:.1f} A{r} {r} 0 {large} 1 {x1:.1f} {y1:.1f}" '
        f'fill="none" stroke="{BLK}" stroke-width="{w}"/>\n'
    )
    tx, ty = -math.sin(math.radians(a1)), math.cos(math.radians(a1))
    px, py = -ty, tx
    hx, hy = x1 + tx * head, y1 + ty * head
    head_d = (
        f"M{hx:.1f} {hy:.1f} L{x1 + px * hw:.1f} {y1 + py * hw:.1f} "
        f"L{x1 - px * hw:.1f} {y1 - py * hw:.1f} Z"
    )
    return path + f'  <path d="{head_d}" fill="{BLK}"/>\n'


SIGNS = []


def add(slug, name, meaning, category, markup):
    SIGNS.append(
        {"slug": slug, "file": f"assets/signs/{slug}.svg", "name": name, "meaning": meaning,
         "category": category, "svg": markup}
    )


# 1 Give way -------------------------------------------------------------
add(
    "give-way", "Give way", "Give way to traffic on the road you are joining or crossing.", "priority",
    inverted_triangle(
        text(100, 98, "Give", 28, extra=' textLength="56" lengthAdjust="spacingAndGlyphs"')
        + text(100, 122, "way", 26, extra=' textLength="40" lengthAdjust="spacingAndGlyphs"'),
        "Give way sign",
    ),
)

# 2 Stop -----------------------------------------------------------------
R = 94
pts = []
for k in range(8):
    a = math.radians(22.5 + 45 * k)
    pts.append(f"{100 + R * math.cos(a):.1f},{100 + R * math.sin(a):.1f}")
octagon = "M" + " L".join(pts) + " Z"
add(
    "stop", "Stop", "Stop completely at the line and give way to traffic on the major road.", "priority",
    svg(
        "0 0 200 200",
        f'  <path d="{octagon}" fill="{RED}" stroke="{RED}" stroke-width="10" stroke-linejoin="round"/>\n'
        f'  <path d="{octagon}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" '
        f'transform="translate(100 100) scale(0.9) translate(-100 -100)"/>\n'
        + text(100, 121, "STOP", 58, "#ffffff", extra=' letter-spacing="1"'),
        "Stop sign",
    ),
)

# 3 No entry -------------------------------------------------------------
add(
    "no-entry", "No entry", "No vehicles may enter this road.", "prohibition",
    svg(
        "0 0 200 200",
        f'  <circle cx="100" cy="100" r="96" fill="{RED}"/>\n'
        f'  <rect x="24" y="76" width="152" height="48" rx="2" fill="#ffffff"/>\n',
        "No entry sign",
    ),
)

# 4-9 Speed limits -------------------------------------------------------
for n in (20, 30, 40, 50, 60, 70):
    add(
        f"speed-limit-{n}", f"Speed limit {n} mph", f"Maximum speed {n} mph.", "prohibition",
        circle_sign(text(100, 128, str(n), 78), f"Speed limit {n} sign"),
    )

# 10 National speed limit ------------------------------------------------
add(
    "national-speed-limit", "National speed limit",
    "The national speed limit applies: 60 mph on single carriageways and 70 mph on dual carriageways and motorways for cars.",
    "prohibition",
    svg(
        "0 0 200 200",
        f'  <clipPath id="natclip"><circle cx="100" cy="100" r="86"/></clipPath>\n'
        f'  <circle cx="100" cy="100" r="90" fill="#ffffff" stroke="{BLK}" stroke-width="8"/>\n'
        f'  <g clip-path="url(#natclip)">\n'
        f'    <path d="M30 30 L170 170" stroke="{BLK}" stroke-width="34"/>\n'
        f"  </g>\n",
        "National speed limit sign",
    ),
)

# 11 No overtaking -------------------------------------------------------
add(
    "no-overtaking", "No overtaking",
    "You must not overtake any moving vehicle on this stretch of road until the restriction ends.",
    "prohibition",
    circle_sign(car(64, 107, 0.82, BLK) + car(138, 99, 0.82, RED), "No overtaking sign"),
)

# 12 No left turn --------------------------------------------------------
no_left = (
    f'  <path d="M104 156 L104 104 Q104 78 78 78 L74 78" fill="none" stroke="{BLK}" '
    f'stroke-width="13" stroke-linecap="butt"/>\n'
    f'  <path d="M52 78 L80 58 L80 98 Z" fill="{BLK}"/>\n'
    f'  <clipPath id="nlt"><circle cx="100" cy="100" r="84"/></clipPath>\n'
    f'  <g clip-path="url(#nlt)">\n'
    f'    <path d="M36 156 L164 44" stroke="{RED}" stroke-width="15"/>\n'
    f"  </g>\n"
)
add(
    "no-left-turn", "No left turn", "No left turn for vehicular traffic.", "prohibition",
    circle_sign(no_left, "No left turn sign"),
)

# 13 No right turn -------------------------------------------------------
no_right = (
    f'  <path d="M96 156 L96 104 Q96 78 122 78 L126 78" fill="none" stroke="{BLK}" '
    f'stroke-width="13" stroke-linecap="butt"/>\n'
    f'  <path d="M148 78 L120 58 L120 98 Z" fill="{BLK}"/>\n'
    f'  <clipPath id="nrt"><circle cx="100" cy="100" r="84"/></clipPath>\n'
    f'  <g clip-path="url(#nrt)">\n'
    f'    <path d="M164 156 L36 44" stroke="{RED}" stroke-width="15"/>\n'
    f"  </g>\n"
)
add(
    "no-right-turn", "No right turn", "No right turn for vehicular traffic.", "prohibition",
    circle_sign(no_right, "No right turn sign"),
)

# 14 Roundabout ----------------------------------------------------------
rb = "".join(arc_arrow(100, 91, 31, i * 120 + 19, i * 120 + 101) for i in range(3))
add("roundabout", "Roundabout ahead", "Roundabout ahead.", "warning", triangle(rb, "Roundabout sign"))

# 15 Bend to the right ---------------------------------------------------
add(
    "bend-to-right", "Bend to the right", "Bend to the right ahead.", "warning",
    triangle(
        f'  <path d="M78 136 L78 112 C78 90 94 78 116 78 L138 78" fill="none" stroke="{BLK}" stroke-width="14"/>\n',
        "Bend to the right sign",
    ),
)

# 16 Bend to the left ----------------------------------------------------
add(
    "bend-to-left", "Bend to the left", "Bend to the left ahead.", "warning",
    triangle(
        f'  <path d="M122 136 L122 112 C122 90 106 78 84 78 L62 78" fill="none" stroke="{BLK}" stroke-width="14"/>\n',
        "Bend to the left sign",
    ),
)

# 17 Crossroads ----------------------------------------------------------
add(
    "crossroads", "Crossroads ahead", "Crossroads ahead.", "warning",
    triangle(
        f'  <rect x="93" y="56" width="14" height="74" fill="{BLK}"/>\n'
        f'  <rect x="58" y="86" width="84" height="14" fill="{BLK}"/>\n',
        "Crossroads sign",
    ),
)

# 18 T-junction ----------------------------------------------------------
add(
    "t-junction", "T-junction ahead", "T-junction ahead.", "warning",
    triangle(
        f'  <rect x="58" y="80" width="84" height="14" fill="{BLK}"/>\n'
        f'  <rect x="93" y="94" width="14" height="38" fill="{BLK}"/>\n',
        "T-junction sign",
    ),
)


# 19 School crossing -----------------------------------------------------
def child(cx, cy, s, dress):
    head = f'  <circle cx="{cx}" cy="{cy - 40 * s:.1f}" r="{8.5 * s:.1f}" fill="{BLK}"/>\n'
    if dress:
        body = (
            f'  <path d="M{cx - 7 * s:.1f} {cy - 30 * s:.1f} L{cx + 7 * s:.1f} {cy - 30 * s:.1f} '
            f'L{cx + 15 * s:.1f} {cy + 2 * s:.1f} L{cx - 15 * s:.1f} {cy + 2 * s:.1f} Z" fill="{BLK}"/>\n'
        )
    else:
        body = (
            f'  <rect x="{cx - 8 * s:.1f}" y="{cy - 30 * s:.1f}" width="{16 * s:.1f}" '
            f'height="{28 * s:.1f}" rx="{4 * s:.1f}" fill="{BLK}"/>\n'
        )
    legs = (
        f'  <path d="M{cx - 5 * s:.1f} {cy + 2 * s:.1f} L{cx - 5 * s:.1f} {cy + 28 * s:.1f}" '
        f'stroke="{BLK}" stroke-width="{6.5 * s:.1f}" fill="none"/>\n'
        f'  <path d="M{cx + 5 * s:.1f} {cy + 2 * s:.1f} L{cx + 5 * s:.1f} {cy + 28 * s:.1f}" '
        f'stroke="{BLK}" stroke-width="{6.5 * s:.1f}" fill="none"/>\n'
    )
    return head + body + legs


school = (
    child(78, 90, 1.0, True)
    + child(122, 92, 0.95, False)
    + f'  <path d="M87 66 L100 84" stroke="{BLK}" stroke-width="5" fill="none"/>\n'
    + f'  <path d="M113 69 L100 84" stroke="{BLK}" stroke-width="5" fill="none"/>\n'
)
add(
    "school-crossing", "School crossing",
    "School crossing ahead: children may be crossing or waiting to cross the road.", "warning",
    triangle(school, "School crossing sign"),
)

# 20 Pedestrian crossing place ------------------------------------------
ped = (
    f'  <circle cx="100" cy="48" r="8" fill="{BLK}"/>\n'
    f'  <path d="M100 59 L100 82" stroke="{BLK}" stroke-width="14" fill="none"/>\n'
    f'  <path d="M100 82 L114 102" stroke="{BLK}" stroke-width="9" fill="none"/>\n'
    f'  <path d="M100 82 L86 100" stroke="{BLK}" stroke-width="9" fill="none"/>\n'
    f'  <path d="M99 66 L115 76" stroke="{BLK}" stroke-width="7" fill="none"/>\n'
    f'  <path d="M101 66 L85 78" stroke="{BLK}" stroke-width="7" fill="none"/>\n'
    f'  <rect x="68" y="106" width="64" height="8" fill="{BLK}"/>\n'
    f'  <rect x="78" y="116" width="44" height="8" fill="{BLK}"/>\n'
)
add(
    "pedestrian-crossing", "Pedestrian crossing ahead",
    "Pedestrian crossing ahead: be ready to stop for people waiting or crossing.", "warning",
    triangle(ped, "Pedestrian crossing sign"),
)

# 21 Traffic signals -----------------------------------------------------
add(
    "traffic-signals", "Traffic signals ahead", "Traffic signals ahead; the lights may be against you.", "warning",
    triangle(
        f'  <rect x="82" y="54" width="36" height="74" rx="7" fill="{BLK}"/>\n'
        f'  <circle cx="100" cy="70" r="9" fill="{RED}"/>\n'
        f'  <circle cx="100" cy="90" r="9" fill="#F2A900"/>\n'
        f'  <circle cx="100" cy="110" r="9" fill="#00A651"/>\n',
        "Traffic signals sign",
    ),
)

# 22 Road works ----------------------------------------------------------
works = (
    f'  <path d="M70 112 Q86 96 102 112 Z" fill="{BLK}"/>\n'
    f'  <circle cx="118" cy="54" r="7.5" fill="{BLK}"/>\n'
    f'  <path d="M118 63 L108 88" stroke="{BLK}" stroke-width="12" fill="none"/>\n'
    f'  <path d="M108 88 L102 112" stroke="{BLK}" stroke-width="8" fill="none"/>\n'
    f'  <path d="M108 88 L118 110" stroke="{BLK}" stroke-width="8" fill="none"/>\n'
    f'  <path d="M114 68 L98 82" stroke="{BLK}" stroke-width="6" fill="none"/>\n'
    f'  <path d="M97 72 L84 104" stroke="{BLK}" stroke-width="5" fill="none"/>\n'
    f'  <path d="M78 100 L92 100 L94 113 L80 113 Z" fill="{BLK}"/>\n'
)
add("road-works", "Road works ahead", "Road works ahead; there may be temporary speed limits and lane closures.", "warning", triangle(works, "Road works sign"))

# 23 Level crossing with barrier -----------------------------------------
gate = (
    f'  <rect x="72" y="64" width="9" height="58" fill="{BLK}"/>\n'
    f'  <rect x="119" y="64" width="9" height="58" fill="{BLK}"/>\n'
    f'  <rect x="81" y="82" width="38" height="6" fill="{BLK}"/>\n'
    f'  <rect x="81" y="94" width="38" height="6" fill="{BLK}"/>\n'
    f'  <rect x="81" y="106" width="38" height="6" fill="{BLK}"/>\n'
    f'  <rect x="81" y="117" width="38" height="6" fill="{BLK}"/>\n'
    f'  <path d="M81 112 L119 87" stroke="{BLK}" stroke-width="5" fill="none"/>\n'
)
add(
    "level-crossing-with-barrier", "Level crossing with barrier",
    "Level crossing with a gate or barrier ahead: stop when the lights show and never zig-zag around a barrier.",
    "warning", triangle(gate, "Level crossing with barrier sign"),
)

# 24 Level crossing without barrier --------------------------------------
loco = (
    f'  <rect x="70" y="82" width="46" height="20" rx="9" fill="{BLK}"/>\n'
    f'  <rect x="110" y="68" width="22" height="34" rx="3" fill="{BLK}"/>\n'
    f'  <rect x="108" y="64" width="26" height="5" rx="2" fill="{BLK}"/>\n'
    f'  <rect x="115" y="74" width="11" height="10" rx="2" fill="#ffffff"/>\n'
    f'  <rect x="76" y="66" width="9" height="17" fill="{BLK}"/>\n'
    f'  <rect x="73" y="63" width="15" height="5" rx="2" fill="{BLK}"/>\n'
    f'  <circle cx="97" cy="82" r="7" fill="{BLK}"/>\n'
    f'  <rect x="62" y="88" width="8" height="10" rx="2" fill="{BLK}"/>\n'
    f'  <circle cx="80" cy="110" r="7" fill="{BLK}"/>\n'
    f'  <circle cx="99" cy="110" r="7" fill="{BLK}"/>\n'
    f'  <circle cx="118" cy="110" r="7" fill="{BLK}"/>\n'
    f'  <rect x="80" y="108" width="38" height="4" fill="{BLK}"/>\n'
    f'  <circle cx="70" cy="57" r="5" fill="{BLK}"/>\n'
    f'  <circle cx="60" cy="50" r="6.5" fill="{BLK}"/>\n'
)
add(
    "level-crossing-without-barrier", "Level crossing without barrier",
    "Level crossing without a gate or barrier ahead: stop, look and listen for trains before crossing.",
    "warning", triangle(loco, "Level crossing without barrier sign"),
)

# 25 Wild animals --------------------------------------------------------
deer = (
    f'  <ellipse cx="104" cy="92" rx="21" ry="9" transform="rotate(-18 104 92)" fill="{BLK}"/>\n'
    f'  <path d="M84 88 L96 84 L84 64 L74 66 Z" fill="{BLK}"/>\n'
    f'  <ellipse cx="74" cy="58" rx="10" ry="5" transform="rotate(-35 74 58)" fill="{BLK}"/>\n'
    f'  <path d="M80 56 L86 46 L88 58 Z" fill="{BLK}"/>\n'
    f'  <path d="M84 54 L88 44 M86 48 L93 42 M80 49 L72 42" stroke="{BLK}" stroke-width="3" fill="none" stroke-linecap="round"/>\n'
    f'  <path d="M93 98 L81 112" stroke="{BLK}" stroke-width="6" fill="none"/>\n'
    f'  <path d="M99 100 L88 115" stroke="{BLK}" stroke-width="5.5" fill="none"/>\n'
    f'  <path d="M116 95 L130 104" stroke="{BLK}" stroke-width="6" fill="none"/>\n'
    f'  <path d="M114 99 L125 112" stroke="{BLK}" stroke-width="5.5" fill="none"/>\n'
    f'  <path d="M122 88 L132 83 L128 94 Z" fill="{BLK}"/>\n'
)
add(
    "wild-animals", "Wild animals", "Wild animals such as deer may be in the road ahead; slow down and watch the verges.",
    "warning", triangle(deer, "Wild animals sign"),
)

# 26 Slippery road -------------------------------------------------------
slippy = car(100, 76, 0.64, BLK, "#ffffff") + (
    f'  <path d="M64 105 q8 -6 16 0 t16 0 t16 0 t16 0" fill="none" stroke="{BLK}" stroke-width="5.5"/>\n'
    f'  <path d="M76 116 q8 -6 16 0 t16 0 t16 0" fill="none" stroke="{BLK}" stroke-width="5.5"/>\n'
)
add(
    "slippery-road", "Slippery road ahead", "Slippery road ahead: drive more slowly and leave more room to stop.",
    "warning", triangle(slippy, "Slippery road sign"),
)

# 27 No motor vehicles ---------------------------------------------------
add(
    "no-motor-vehicles", "No motor vehicles",
    "No motor vehicles allowed: cars and motorcycles are prohibited.", "prohibition",
    circle_sign(car(67, 106, 0.68, BLK) + moto(134, 100, 0.9), "No motor vehicles sign"),
)

# 28 One-way traffic -----------------------------------------------------
add(
    "one-way-traffic", "One-way traffic",
    "One-way traffic: all traffic must flow in the direction of the arrow.", "information",
    blue_rect(
        f'  <rect x="28" y="68" width="106" height="24" fill="#ffffff"/>\n'
        f'  <path d="M126 38 L176 80 L126 122 Z" fill="#ffffff"/>\n',
        "One-way sign",
    ),
)

# 29 Motorway start -----------------------------------------------------
mw = (
    f'  <rect x="70" y="42" width="16" height="80" fill="#ffffff"/>\n'
    f'  <rect x="114" y="42" width="16" height="80" fill="#ffffff"/>\n'
    f'  <rect x="52" y="48" width="96" height="12" fill="#ffffff"/>\n'
    f'  <rect x="52" y="60" width="10" height="26" fill="#ffffff"/>\n'
    f'  <rect x="138" y="60" width="10" height="26" fill="#ffffff"/>\n'
)
add("motorway-start", "Start of motorway", "Start of a motorway: motorway rules apply from this point.", "information", blue_rect(mw, "Motorway sign"))

# 30 Clearway (no stopping) ----------------------------------------------
add(
    "no-stopping", "No stopping",
    "No stopping (clearway): you must not stop on the road at any time, except in an emergency.", "prohibition",
    circle_sign(
        f'  <clipPath id="nsc"><circle cx="100" cy="100" r="82"/></clipPath>\n'
        f'  <g clip-path="url(#nsc)">\n'
        f'    <path d="M28 28 L172 172" stroke="{RED}" stroke-width="16"/>\n'
        f'    <path d="M172 28 L28 172" stroke="{RED}" stroke-width="16"/>\n'
        f"  </g>\n",
        "No stopping sign",
        fill=BLUE,
    ),
)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(MIRROR_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(INDEX_PATH), exist_ok=True)

    index = []
    for s in SIGNS:
        for d in (OUT_DIR, MIRROR_DIR):
            with open(os.path.join(d, s["slug"] + ".svg"), "w", encoding="utf-8") as f:
                f.write(s["svg"])
        index.append({k: s[k] for k in ("slug", "file", "name", "meaning", "category")})

    with open(INDEX_PATH, "w", encoding="utf-8") as f:
        json.dump(index, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"wrote {len(index)} signs to {OUT_DIR} (mirrored to {MIRROR_DIR})")


if __name__ == "__main__":
    main()

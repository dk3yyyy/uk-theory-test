#!/usr/bin/env python3
"""Validate the sign set: XML well-formedness, viewBox, forbidden content, index consistency."""
import glob
import json
import os
import re
import xml.etree.ElementTree as ET

ROOT = "/home/ubuntu/uk-theory-test"
DIRS = [os.path.join(ROOT, "assets/signs"), os.path.join(ROOT, "site/assets/signs")]
IDX = os.path.join(ROOT, "work/signs.json")

idx = json.load(open(IDX))
slugs = [s["slug"] for s in idx]
print("index entries:", len(idx), "unique slugs:", len(set(slugs)))
assert len(idx) == 30 and len(set(slugs)) == 30

req = {"slug", "file", "name", "meaning", "category"}
for s in idx:
    assert req <= set(s), s
    assert s["file"] == f"assets/signs/{s['slug']}.svg", s
    assert s["meaning"] and len(s["meaning"]) > 10, s

NS = "{http://www.w3.org/2000/svg}"
problems = []
for d in DIRS:
    files = sorted(glob.glob(os.path.join(d, "*.svg")))
    names = [os.path.basename(f)[:-4] for f in files]
    if sorted(names) != sorted(slugs):
        problems.append(f"{d}: file/slug mismatch extra={set(names)-set(slugs)} missing={set(slugs)-set(names)}")
    for f in files:
        txt = open(f, encoding="utf-8").read()
        try:
            root = ET.fromstring(txt)
        except ET.ParseError as e:
            problems.append(f"{f}: XML error {e}")
            continue
        if root.tag != NS + "svg":
            problems.append(f"{f}: root tag {root.tag}")
        if "viewBox" not in root.attrib:
            problems.append(f"{f}: no viewBox")
        probe = txt.replace('xmlns="http://www.w3.org/2000/svg"', "")
        for bad in ("<script", "xlink:href", "href=", "http://", "https://", "url(http", "@font-face", "<image", "<use"):
            if bad in probe:
                problems.append(f"{f}: contains {bad}")
        for fam in set(re.findall(r'font-family="([^"]+)"', txt)):
            if fam != "sans-serif":
                problems.append(f"{f}: font-family {fam}")
        for el in root.iter():
            tag = el.tag.replace(NS, "")
            if tag not in {"svg", "path", "circle", "rect", "ellipse", "text", "g", "clipPath", "title"}:
                problems.append(f"{f}: unexpected element {tag}")

print("problems:", problems if problems else "none")
print("files per dir:", {d: len(glob.glob(os.path.join(d, "*.svg"))) for d in DIRS})
json.dump({"ok": not problems, "problems": problems}, open(os.path.join(ROOT, "work/signs-validation.json"), "w"), indent=2)

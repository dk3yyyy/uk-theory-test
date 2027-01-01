#!/usr/bin/env python3
"""Merge hints and images into data/questions.json and regenerate data/questions.js.

Usage: python3 scripts/merge_data.py
Reads work/hints_*.jsonl ({"id","hint"}) and optional work/images.json
({"Q017": "assets/signs/xyz.svg"}), writes hint/image onto each question,
then rewrites data/questions.json and the browser global in data/questions.js.
"""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QJSON = os.path.join(ROOT, "data", "questions.json")
QJS = os.path.join(ROOT, "data", "questions.js")
WORK = os.path.join(ROOT, "work")


def load_bank():
    with open(QJSON, encoding="utf-8") as f:
        return json.load(f)


def main():
    bank = load_bank()
    by_id = {q["id"]: q for q in bank}
    seen = set()
    for path in sorted(glob.glob(os.path.join(WORK, "hints_*.jsonl"))):
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                row = json.loads(line)
                q = by_id.get(row["id"])
                if not q:
                    continue
                q["hint"] = row["hint"].strip()
                seen.add(q["id"])
    images_path = os.path.join(WORK, "images.json")
    if os.path.exists(images_path):
        with open(images_path, encoding="utf-8") as f:
            images = json.load(f)
        for qid, img in images.items():
            if qid in by_id:
                by_id[qid]["image"] = img

    missing = [q["id"] for q in bank if not q.get("hint")]
    with open(QJSON, "w", encoding="utf-8") as f:
        json.dump(bank, f, ensure_ascii=False, indent=1)
        f.write("\n")
    js = (
        "// Clearway UK - Question Bank\n"
        "// Questions are original practice material written around the DVSA 15-topic\n"
        "// syllabus and the Highway Code. Not official DVSA questions.\n\n"
        "const QUESTIONS = " + json.dumps(bank, ensure_ascii=False, indent=1) + ";\n\n"
        "if (typeof module !== 'undefined' && module.exports) {\n"
        "  module.exports = { QUESTIONS };\n"
        "}\n"
    )
    with open(QJS, "w", encoding="utf-8") as f:
        f.write(js)
    print(f"bank={len(bank)} hints={len(seen)} missing_hints={len(missing)} images={sum(1 for q in bank if q.get('image'))}")


if __name__ == "__main__":
    main()

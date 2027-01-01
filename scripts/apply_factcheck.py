import json, re, os

R = "/home/ubuntu/uk-theory-test"
qj = os.path.join(R, "data", "questions.json")
bank = json.load(open(qj, encoding="utf-8"))
by = {q["id"]: q for q in bank}

# ---- 1. hcRule corrections suggested by the fact-check passes ----
fc = os.path.join(R, "work")
rule_fixes = {}
for name in ("factcheck_a.jsonl", "factcheck_b.jsonl"):
    for line in open(os.path.join(fc, name), encoding="utf-8"):
        line = line.strip()
        if not line:
            continue
        r = json.loads(line)
        fix = r.get("suggested_fix", "")
        m = re.search(r"(?:Change|Cite|Replace the citation with|Change the citation to|Change it to)\s+Rule\s*(\d+)", fix)
        if not m:
            m = re.search(r"hcRule[^.]*?Rule\s*(\d+)", fix)
        if m:
            rule_fixes[r["id"]] = "Rule " + m.group(1)
        elif "Remove the" in fix or "Drop the" in fix:
            rule_fixes[r["id"]] = "Highway Code — traffic signs and markings"
for qid, rule in rule_fixes.items():
    if qid in by:
        by[qid]["hcRule"] = rule

# ---- 2. content fixes ----
def set_q(qid, **kw):
    by[qid].update(kw)

# Q149 head restraint: DVSA wording
q = by["Q149"]
q["options"] = ["A. At shoulder height", "B. At the height of your chin",
                "C. At least as high as your eyes or the top of your ears",
                "D. Below the nape of your neck"]
q["correct"] = "C"
q["explanation"] = "Adjust the head restraint so its top is at least as high as your eyes or the top of your ears. Too low and it acts as a pivot rather than a support in a crash."

# Q167 street lighting spacing is 200 yards, not metres
q = by["Q167"]
q["explanation"] = q["explanation"].replace("200 metres", "200 yards")

# Q185 blue circle upward arrow = ahead only
q = by["Q185"]
q["options"] = ["A. Right of way for oncoming traffic",
                "B. Ahead only — you must proceed straight ahead at the junction",
                "C. Road narrows — keep left", "D. Motorway ahead"]
q["correct"] = "B"
q["explanation"] = "Blue circles give positive instructions you must follow. A white arrow pointing up means ahead only: at the junction you must go straight on. A one-way street is a blue rectangle, not a circle."

# Q189 no-overtaking sign is white with a red ring, two cars
q = by["Q189"]
q["question"] = "A circular sign with a red border and a white background shows two cars side by side. What does it prohibit?"
q["options"] = ["A. Parking", "B. Overtaking", "C. Waiting", "D. Two-way traffic"]
q["correct"] = "B"
q["explanation"] = "The no-overtaking sign is a white circle with a red border showing two cars side by side. You must not overtake while it applies."

# Q192 plain train triangle = level crossing WITHOUT barrier
q = by["Q192"]
q["question"] = "A triangular warning sign with a red border shows a train, with no barrier or gate drawn. What does it warn of?"
q["options"] = ["A. Speed camera ahead",
                "B. Level crossing without a barrier or gate ahead",
                "C. Railway station ahead", "D. Train yard — no entry"]
q["correct"] = "B"
q["explanation"] = "The triangle showing a train without a barrier or gate warns of an unguarded level crossing. A train behind a fence means a crossing with a barrier or gate."

# Q196 two-way traffic sign has vertical arrows
q = by["Q196"]
q["question"] = "A triangular warning sign shows two vertical arrows pointing in opposite directions (one up, one down). What does it warn of?"
q["options"] = ["A. Crossroads ahead", "B. Two-way traffic ahead",
                "C. One-way system ends", "D. Road narrows"]
q["correct"] = "B"
q["explanation"] = "Two-way traffic ahead: oncoming vehicles will share the road, often after a one-way section or over a narrow bridge. Keep left and be ready to slow."

# Q203 urban clearway: stopping to pick up or set down passengers IS allowed
q = by["Q203"]
q["options"] = ["A. Parking is free during the stated times",
                "B. You must not stop during the times shown, except to pick up or set down passengers",
                "C. No vehicles during the stated times",
                "D. No loading or unloading during the stated times"]
q["correct"] = "B"
q["explanation"] = "On an urban clearway you must not stop during the hours shown, except briefly to let passengers out or in (Rule 240). Loading can also be restricted on the ground."

# Q204: no such triangular sign exists — replace with the parking sign question
q = by["Q204"]
q["subcategory"] = "information-signs"
q["question"] = "What does a blue rectangular sign with a white letter 'P' mean?"
q["options"] = ["A. No parking at any time", "B. Parking is permitted in the area indicated",
                "C. Play street ahead", "D. Pedestrian zone only"]
q["correct"] = "B"
q["explanation"] = "A blue sign with a white 'P' shows parking is permitted. Any restrictions, such as a time limit or permit bay, are shown on the same sign or a plate beneath it."

# Q208 V5C transfer process
q = by["Q208"]
q["explanation"] = "When you buy a vehicle the seller completes the sale details in section 2 of the V5C and you take the tear-off V5C/2 slip as proof of purchase. The seller sends the rest to DVLA to record you as the registered keeper. You then get your own V5C."

# Q224 retention document is green, valid 10 years
q = by["Q224"]
q["options"] = ["A. Red", "B. Green", "C. Blue", "D. Yellow"]
q["correct"] = "B"
q["explanation"] = "The V778 retention certificate, issued when you take a personalised number off a vehicle and keep it, is green. It is valid for 10 years and can be renewed."

# Q228 CPR rate: 120 is inside the 100-120 range, so move the distractor out
q = by["Q228"]
q["options"] = ["A. 30 compressions per minute", "B. 60 compressions per minute",
                "C. 100 compressions per minute", "D. 160 compressions per minute"]
q["correct"] = "C"

# Q258 maximum width 2.55 m
q = by["Q258"]
q["options"] = ["A. 2.0 metres", "B. 2.55 metres", "C. 3.0 metres", "D. 3.5 metres"]
q["correct"] = "B"
q["explanation"] = "The maximum permitted width for a standard vehicle or trailer combination is 2.55 metres. Wider loads need special authorisation and may need an escort."

# Q279 Highways England became National Highways in 2021
q = by["Q279"]
q["options"] = ["A. If you have missed your exit",
                "B. If directed to do so by a police officer or National Highways traffic officer",
                "C. Never under any circumstances", "D. When the motorway is closed ahead"]
q["correct"] = "B"
q["explanation"] = "Reversing on a motorway is prohibited except when you are directed to do so by a uniformed police officer or a National Highways traffic officer in an emergency."

# Q298 coasting wording
q = by["Q298"]
q["options"][1] = "B. Easing off the accelerator early lets the engine slow the car in gear, saving fuel compared to hard braking then re-accelerating"
q["explanation"] = "Easing off the accelerator well before a red light lets the engine slow the car in gear, which cuts fuel to the engine. Hard braking then accelerating back up to speed uses far more fuel."

with open(qj, "w", encoding="utf-8") as f:
    json.dump(bank, f, ensure_ascii=False, indent=1)
    f.write("\n")
print("applied", len(rule_fixes), "rule fixes and 15 content fixes")

# Review 2 — new sign questions and edited hints

Scope: Q305–Q335 (31 sign questions) and the 14 fixed questions (Q149, Q167, Q185, Q189, Q192, Q196, Q203, Q204, Q208, Q224, Q240, Q228, Q258, Q279, Q298), plus the 22 hints changed in commit f0b62ed.

Result: **16 findings — 1 high, 8 medium, 7 low.** All 31 answer keys match their SVGs; the residual problems are one regional error in Q167, two wrong descriptions of the gated level-crossing sign, duplicate/lookalike questions, four hints that give the answer away, and citations that were left behind.

## How the signs were verified

- Read the source of all 31 SVGs and rendered each to PNG with the Playwright headless Chromium shell (`--headless --screenshot`); inspected the renders as ASCII/pixel maps because the vision service timed out on the contact sheet.
- Compared every SVG's text/symbols and the keyed option for its question (all 31 agree, including the 20/30/40/50/60/70 series and the redrawn no-entry, no-motor-vehicles and no-stopping signs).
- Checked meanings against GOV.UK / Highway Code Rule 124, 240, 263, 277, 291, and DfT sign 770/771 descriptions (gate = barrier, train = no barrier).
- Looked up V778 colour/validity and current V5C practice on GOV.UK.

## High

- **Q167** — 30 mph default is only correct for England and Scotland. Highway Code Rule 124 (current): 20 mph on roads with street lighting in **Wales**. The stem does not restrict the nation, so the keyed answer is wrong in Wales. Qualify the stem or the explanation/hint.

## Medium

- **Q327** — explanation says "The train shown inside a fence"; sign 770 is a gate/fence, no train. Fix the sentence.
- **Q192** — explanation's "A train behind a fence means a crossing with a barrier or gate" is the same error; the train sign means *no* barrier.
- **Q204** — now an exact duplicate of Q335 (same P sign, same four options, same key, near-identical explanation).
- **Q167, Q203, Q204, Q298 hints** — each gives the answer away: "the default limit is 30 mph"; "picking up and setting down passengers is allowed"; "parking is allowed"; "letting the engine slow the car".
- **Q185, Q189, Q196, Q204** — `hcRule` is still Rule 74 (cyclists turning), which is irrelevant; should be Rule 109 (obey traffic signs). The hint text was cleaned of this citation but the displayed `hcRule` was not.

## Low

- **Q208, Q224** — `hcRule` Rule 144 (dangerous/careless driving) is unrelated to DVLA documents; clear it.
- **Q305–Q335** — all 31 share one identical generic hint; no sign-specific clue, and the shape taxonomy omits the STOP octagon and the national-speed-limit white circle.
- **Q307, Q309, Q330** — repeat existing Q198, Q193, Q200 (and Q076).
- **work/signs.json** — 30 entries for 31 signs; the `parking` entry is missing.
- **bend-to-left.svg / bend-to-right.svg** — no arrowhead on the curved arrow; official 512.1/512.2 symbols have one.
- **Q203** — "Loading can also be restricted on the ground" is garbled.
- **Q208** — V5C explanation cites "section 2" for the green slip (V5C/2, section 6 on the 2019+ form) and says the seller posts "the rest"; seller now notifies DVLA online.

## Checked and sound

Q149 (head restraint), Q185 key/explanation (ahead only), Q189, Q192 key/stem, Q196, Q203 key, Q208 key, Q224 (V778 green, 10 years), Q228 (100 within 100–120/min; 5–6 cm), Q240 (Rule 277 blowout advice), Q258 (2.55 m), Q279 (police/traffic officer, Rule 263), Q298 content. All answers within 100–120/min or width/dimension facts were checked against GOV.UK. The 22 hint edits in f0b62ed did not introduce contradictions; the only problems are the four leaks above.

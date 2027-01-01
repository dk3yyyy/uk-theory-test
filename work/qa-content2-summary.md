# Content QA 2 — fact-check of question bank and rule citations

Scope: 335 questions in `data/questions.json`; 310 rules in `data/highway-code.json`; 31 sign SVGs in `assets/signs/`. No files edited.

## Counts

- Questions checked: **335**
- Numeric rule citations checked: **286** (`hcRule` matching `^Rules? \d+`); 41 citations use a section label (`Traffic signs`, `Annex 3`, `Annex 5`); 8 are blank.
- Citation mismatches: **14** where the cited rule is about a different subject or another rule holds the exact tested fact. A further **8** citations point to a rule that does not contain the fact at all (unsupported, not wrong-subject).
- Findings written: **27** — High 2, Medium 13, Low 12.

## Structural checks (all pass)

- Key letter exists and maps to a lettered option: 335/335.
- Exactly four options A–D per question: 335/335.
- Duplicate options ignoring the letter prefix: **0**.
- Hint quoting the correct option verbatim: **0** at the ≥8-word threshold. Longest overlap is 6 words (Q280), a paraphrase, not a quote.
- No hint/citation rule-number conflicts: cited rule in `hcRule`, `hint` and `explanation` always agree.

## The five rewritten questions

| ID | Rule cited | Verdict |
|---|---|---|
| Q041 | Rule 126 | Correct. 30 mph = 9 m thinking + 14 m braking = 23 m. Options 12/23/36/53 are the 20/30/40/50 mph totals. |
| Q077 | Rule 195 | Correct. Rule 195 says "be patient" and give way to people waiting / MUST once on the crossing. |
| Q082 | Rule 195 | Answer C correct, but the stem's "must" overstates the waiting-pedestrian duty (Rule 195 uses "should" before the kerb; MUST only after stepping onto the crossing). Hint's "duty" is also too strong. Medium finding. |
| Q106 | Rule 222 | Correct. Rule 222: large vehicles block your view, pull back to increase separation; Rule 221 adds the mirror/blind-spot point. |
| Q107 | Rule 220 | **Wrong.** Rule 220 is "Powered vehicles used by disabled people" (8 mph; amber beacon only on dual carriageways over 50 mph). Rule 225 is "Vehicles with flashing amber beacons… slow-moving or stationary vehicle… approach with caution". Hint repeats Rule 220. High finding. |

## Answer distribution

A = 23, B = 237, C = 65, D = 10. B is 70.7% of keys. Options are not shuffled at runtime (`assets/js/quiz.js` shuffles question order only), so always answering B scores ~71%. Medium finding.

## Citation mismatches (14)

- Q064 Rule 211 → Rule 206 (parked-car/door hazard; 211 is motorcyclist visibility)
- Q099 Rule 206 → Rule 202 (reversing blind spot)
- Q101 Rule 163 → Rule 233 (wind turbulence from large vehicles)
- Q107 Rule 220 → Rule 225 (amber beacons)
- Q129 Rule 114 → Rule 115 (dipped headlights)
- Q177 Rule 261 → Rule 273 (leaving motorway for an exit)
- Q188 Rule 195 → Rule 210 (school crossing patrol stop duty)
- Q204 Rule 127 → Rule 129 (double white lines, nearer line solid)
- Q236 Rule 274 → Rule 276 (45 m warning triangle)
- Q262 Rule 254 → Rule 200 (reversing; no trailer-articulation rule exists)
- Q270 Rule 261 → Rule 263 (missed exit, continue to next)
- Q271 Rule 264 → Rule 269 (hard shoulder use)
- Q273 Rule 288 → Rule 290 (contraflow)
- Q304 Rule 123 → no supporting rule (roof racks absent from the Code)

## Citations that do not contain the tested fact (8)

Q157 (135 cm/age 12 absent; Rule 102 covers child seats but not the threshold), Q207 (MOT), Q222 (CIE), Q234 and Q244 (extinguisher types), Q246 (GVW), Q297 (green number plate), Q303 (Euro standards).

Also systemic: Rule 89 is cited 19 times, Rule 123 18 times, Rule 283 10 times, Rule 97 16 times, Rule 98 17 times, mostly as one-line umbrella citations that do not state the tested fact.

## Sign questions Q305–Q335

All **31/31** verified against their SVGs: give-way inverted triangle, STOP octagon, no-entry disc, 20/30/40/50/60/70 red rings, national-speed-limit diagonal bar, no-overtaking two cars, no-left/no-right arrows, roundabout three arrows, bend right/left, crossroads, T-junction, school crossing, pedestrian crossing, traffic signals, road works, level crossing with and without barrier, wild animals, slippery road, no motor vehicles, one-way, motorway start, no stopping, parking. Question, keyed answer and explanation match each sign. All use `hcRule: "Traffic signs"`.

## Two defensible answers

- **Q148 (High)** — C ("children under 3 may travel without restraint in a taxi's rear seat") is true under the same exemption the explanation describes; both B and C are correct. Fix by replacing C with an untrue front-seat variant.
- **Q108 (Medium)** — B ("see the entire lorry in your rear-view mirror") and C ("see the front of the lorry") become true at the same instant. Fix by replacing B with a clearly premature cue.

## Notes

- Q077 and Q082 are near-duplicate scenarios (zebra crossing, pedestrian waiting). Not counted as a factual defect, but worth merging or differentiating.
- No duplicate option text, no key/letter mismatch, and no explanation that contradicts its key were found outside the items above.

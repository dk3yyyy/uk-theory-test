# Clearway UK — driving theory test practice

A free, offline-capable practice site for the UK car theory test. No sign-up, no ads, no accounts.

Live: **https://dk3yyyy.github.io/uk-theory-test/**

## What is in it

- **335 original practice questions** across the 15 DVSA topic areas (alertness, attitude, safety margins, hazard awareness, vulnerable road users, other vehicles, vehicle safety, safety first, rules of the road, road signs, documents, accidents, vehicle loading, motorway rules, environmental issues).
- **Hints** on every question. A hint names the principle or the Highway Code rule to think about without giving the answer away. Hints are hidden in mock exam mode, as in the real test.
- **31 road-sign questions** (warning triangles, speed limits, prohibitions, blue information and motorway signs). 30 of the signs are official Crown-copyright traffic-sign images from the DfT's [Traffic sign images for reproduction](https://www.gov.uk/guidance/traffic-sign-images) set, converted to WebP; the 70 mph sign is drawn locally because that pack has no 70 image.
- **Practice modes**: by category with instant feedback and the correct answer shown on a wrong answer, weak-area drill from your own wrong answers, and bookmarks.
- **Mock test**: 50 questions, 57-minute timer, 43 to pass (86%), answers and explanations shown only after you submit.
- **Hazard perception practice**: five simulated clips where one hazard develops and you click in the scoring window. 5 marks per clip; more than 5 clicks scores 0. Clearly labelled as a simulation — the real test uses 14 filmed clips and needs 44/75.
- **Local progress**: accuracy per category, streaks, best mock score, saved in the browser's localStorage. No server, nothing leaves the device.

## What it is not

- The questions are original practice material written against the DVSA syllabus and the Highway Code. They are **not** official DVSA questions, and this site is not affiliated with or endorsed by the DVSA.
- The hazard clips are simple simulations for learning the timing rule, not real footage.
- 335 questions is a practice bank, not the full question set of the real exam. Use it alongside official DVSA learning material.

## Sources and accuracy

- Question wording and explanations follow the rules in the current [Highway Code](https://www.gov.uk/highway-code).
- Answers and rule references were drafted, then fact-checked in two independent passes against the Highway Code (2022+ edition); known errors were corrected (see `work/factcheck_a_summary.md` and `work/factcheck_b_summary.md`).
- The 15 category names are the DVSA topic list.
- The starting question bank came from the MIT-licensed [passmate-uk](https://github.com/SahirVhora/passmate-uk) project by Sahir Vhora; hints, sign images, sign questions, hazard clips, content fixes and UI changes are new. Original MIT licence retained in `LICENSE`.

## Run locally

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

No build step. Plain HTML, CSS and ES modules.

## Tests

```bash
node run-tests.js
```

## Structure

```
index.html, pages/         app pages (CSS/JS in assets/)
data/questions.json        the bank (335 records)
data/questions.js          same data as a browser global
assets/signs/              30 official sign images (WebP) + 1 local SVG
assets/js/                 quiz, storage, scoring, api
work/                      drafts: hints, fact-check reports, sign index
scripts/                   merge_data.py, add_sign_questions.py, apply_factcheck.py
```

## Licence and disclaimer

MIT for the site's own code and content. Traffic-sign images are Crown copyright and reproduced under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/); Highway Code text is used under the same licence. Independent project — not affiliated with, endorsed by, or connected to the DVSA, DVLA or any government body.

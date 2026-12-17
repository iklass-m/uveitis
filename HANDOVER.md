# Handover: Uveitis Workup tool

For whichever Claude session (or person) continues this work. Last updated 2026-12-17.

## What this is
- Owner: Dr Ikhlas Mahmoud, NHS ophthalmologist (RVI Newcastle). Android phone and tablet, Windows PC. No Apple devices.
- A front-of-patient uveitis clinic tool. Live at https://iklass-m.github.io/uveitis/
- Hard rules: plain HTML/JS/CSS in one `index.html`, no build step, no API calls, no paid services, works offline, English only, no patient data leaves the device, nothing identifying is ever entered. Cream background, navy and rust accents, serif headings.
- GitHub Pages deploys from `main` (root) automatically. `sw.js` is network-first for the page, so installed devices update when online. Bump `CACHE` in `sw.js` on each change.
- The owner is not a developer. She has asked Claude to merge PRs itself ("U do it"). Explain in plain language; flag anything clinical that is not verified.
- An old copy lives on her laptop at `D:\ebooks\uveitis-tool\`. It is out of date. Always pull from GitHub first.

## What is built (all on main)
- Tabs: Quick DDx, History, Review of systems, Eye signs, Imaging, Investigations, Results, Treatment, SUN criteria, Summary.
- One weighted differential (`computeEvidence` in `index.html`): typed findings (`QRULES`, `QABBR`, `QAGAINST`), Yes answers, tapped signs (`EYE`, `IMG`), lab interpreter (`interpret`). Weights: `specW`, `DXPRIOR` (judgement, not data).
- Imaging tab: tappable findings plus per-condition cards (`IMGATLAS`) with "what to look for", signature, pearl, links.
- Autosave of the current case on the device (`SAVE_KEY`), tablet layout, compact phone header.
- Clinical read-through done (PR #7). See "Open clinical points" below.
- Phase 2 visits (Dec 2026, spec `docs/phase2-visits.md`): tab `◉ Visits`. Right/left eye cards per dated visit (`VIS`, `VF`/`VFX` field lists), change since last visit (`visChange`, reusing `CF.logmar`/`CF.sun`), four guide prompts (`VGUIDE`), copy forward, two-tap delete, JSON export/import with strict validation (`visValidate`), saved in the autosave snapshot and cleared by New patient. Only the LATEST visit feeds the differential and alerts (`visDerived`: IOP >21 → "Raised IOP with the uveitis"; hypopyon/fibrin, KP type, posterior synechiae, serous RD → their Eye-sign ids; retinitis, vitreous cells, haze and flare → the alert rules only).
- Several anonymised cases (amendment 17 Dec 2026 in `docs/phase2-visits.md`): the `▣ <name>` tab (first tab, sticky) opens the Cases page and shows the open case on every tab. List in `uveitis-workup:cases:v1` (`CIDX`), each case's whole `snapshot()` in `uveitis-workup:case:<id>`; switching = `saveNow` → `resetAll` → `applySaved` (`caseOpen`). `caseNew`/`caseDuplicate`/`caseExport`/`caseDelete` (two-tap, never zero cases), search on name + top 3 of the differential + SUN criteria met, sort by opened or latest visit. Import adds a new case (or replaces the open one only if chosen). The old single save `uveitis-workup:v1` is migrated to the first case once; the 12-hour resume prompt is gone (the last open case reopens).
- Phase 3 retinal vasculitis + scleritis/episcleritis (Dec 2026, spec `docs/phase3-vasculitis-scleritis.md`): per-eye fields in two collapsed sections of each Visits eye card (`VRV` retinal vasculitis, `VSC` scleritis) plus a collapsed both-eyes block saved as `visit.B` (`VB`: systemic clues, vascular risk, drug exposure, tempo); `visValidate` and copy-forward know them. One engine reads the LATEST visit: `p3Analyse` (per-eye `p3RvEye` classes in `P3CLS` — leakage alone is never labelled retinal vasculitis; `p3ScEye` scleritis vs episcleritis, necrotising, infectious, posterior), `p3Pattern` (sentence), `p3Guide`/`p3GuideHTML` (box `#p3g` on Visits: pattern, must-not-miss, next tests in order, causes with supports/against, vein-occlusion-versus-vasculitis discriminators, what changes the decision, when to get help), `p3SummaryLines` (Summary, with pending results and review interval). It feeds `computeEvidence` (new DXMETA keys Susac, IRVAN, Eales, FBA, RVO, sysvasc, episcl, sclant, sclnec, sclinf), `buildPanel` (Investigations) and `computeAlerts`: SAF-02 `fba` variant (frosted branch), SAF-12 `ischaemic-vasculitis`, SAF-13 `susac` (+ `ask` warning for an arterial occlusion alone), SAF-14 `scleritis-urgent` (main = necrotising, `infectious`, `posterior`; posterior suppresses SAF-06). Terms cited from IUSG ReViSe Reports 1, 2, 5, 6 (Cifuentes-González et al.).

- Phase 4 treatment and monitoring planner (Dec 2026, spec `docs/phase4-planner.md`): top of the Treatment tab (`#txpt`). It replaces the Phase 1 "This patient's treatment" chips: the chips are now quick-add buttons (same `.txchip[data-t]` keys) plus a "More treatments…" select, and `TXP.d` is a getter derived from the planner (alert classes in `TXP_DRUGS`; drugs in `PDRUGS`/`PDK`). Saved per case as `snapshot().plan` (`PLAN`: `tx` entries, `base` checklist answers, `pend` pending results, `mon` dated results log, `uln`, `eyeRev`); `txp` is still written for old copies. Old saves/exports with only `txp` migrate through `planMigrate` (status "to confirm", dates kept, a confirm note); `planSanitize` checks every load/import. Engine: `planSched` (csDMARD week 2 → monthly to 6 months → 3-monthly from the start or last dose increase; CNI 2-weekly until 6 weeks stable then monthly, capped at monthly unless the specialist tick; biologic/JAK/cyclophosphamide need an entered interval; HCQ annual from 5 years, 1 year with a risk factor). "Overdue" only when drug, start, dose-change (or "no change since start"), last-done date and schedule are all known; otherwise "monitoring not recorded / confirm schedule". `planBaseline` (`PBASE`, auto-filled only from recorded Results/History/Visits/calculator values, source shown), `planAbn` (BSR thresholds with trend), `planPendState`, `planEyeReview`, `planVisitPrompts` (latest visit), `planEntryPrompts`, `planState`, `planSummaryLines`. SAF-10 now reads the planner (variant `overdue`); leflunomide counts as a teratogen in SAF-08; HCQ/sulfasalazine are not counted for SAF-09. Today = `todayISO()`, injectable with `window.UV_TODAY` for tests.

## Tests (run before every merge)
```
python3 -m http.server 8765 &        # from the repo root
node tests/quick-cases.js tests/cases-clinic.json      # expect 20 lines starting OK
node tests/quick-cases.js tests/cases-shorthand.json   # expect 8 lines starting OK
node tests/click-all.js                                # expect "clicked 330 ERRS []" (count may grow)
node tests/unified.js /tmp                             # typed+tapped, restore, widths 375/800/1280
node tests/alerts.js                                   # safety alerts: expect "ALL PASS"
node tests/calculators.js                              # calculator pack (docs/calculator-pack.md): every test vector, expect "ALL PASS"
node tests/visits.js                                   # Phase 2 visits (docs/phase2-visits.md): acceptance tests 1–11, expect "ALL PASS"
node tests/cases.js                                    # several cases (amendment 17 Dec 2026): A1–A6 + migration + widths, expect "ALL PASS"
node tests/phase3.js                                   # Phase 3 vasculitis/scleritis (docs/phase3-vasculitis-scleritis.md): acceptance tests 1–11, shorthand, widths, expect "ALL PASS"
node tests/phase4.js                                   # Phase 4 planner (docs/phase4-planner.md): acceptance tests 1–11, migration, widths (today injected as 2026-12-17), expect "ALL PASS"
```
Playwright and Chromium are preinstalled in Claude cloud sessions. Also check `document.documentElement.scrollWidth` equals the viewport at 375 px on any new tab.

## Review corrections (applied 2026-11-15)
The external review of PR #7 has been applied: MS figure (1–5% overall), methotrexate wording for men and women, sIL-2R context, cranial nerve examination and LP conditions in ocular syphilis, BASHH 2024 regimens.

Both previously unresolved points are now settled (2026-11-15, second pass):
- **Methotrexate washout for women.** BSR 2022 itself: stop at least 1 month before planned conception, switch to a pregnancy-compatible drug, folic acid 5 mg daily to 12 weeks if exposed in that month. The tool says this and notes the licence says longer.
- **Lysozyme in IWOS 2019.** Confirmed: elevated serum lysozyme is item 4 of the 8 systemic investigations in Mochizuki, BJO 2019;103:1418 (table reproduced in PMC10507006). No change needed.

## Still to build (owner said yes)
A. **Treatment & monitoring tab**: FIRST VERSION DONE (2026-11-15). `TX` in `index.html`, 18 cards, tab `7 · Treatment`. Content came from her Notion "imt / imd combined" notes plus UK guidance. Still to do on it:
   - VERIFIED (2026-11-15) and labels removed: NICE TA460 criteria and stop rule (quoted from nice.org.uk); BSR 2025 csDMARD monitoring (keaf522: week 2, monthly to 3-6 months, then 3-monthly; CNIs fortnightly to stable 6 weeks; Table 5 actions); BSR 2022 pregnancy statements; MHRA Feb 2018 mycophenolate advice for men; tacrolimus (Luis 2021 Moorfields: median 3 mg/day, trough 5-10 ng/mL); CMV (DHHS/EACS); intravitreal antimicrobials (Relhan, Retina 2017 table: ceftazidime 2.25 mg, voriconazole 50-100 micrograms); prednisolone ceiling and flare rule (Jabs 2000). The taper steps are labelled as an example, since no guideline fixes them.
   - Gaps FILLED (2026-11-15): 6 new cards in 4 groups: uveitic macular oedema (POINT, MERIT, NICE TA590), cataract surgery and uveitic glaucoma (BCSC Section 9 2026 ch.16, from her D:ebooks copy), JIA uveitis screening and treatment ladder (ACR/AF 2019, SYCAMORE, SHARE), vaccination (Green Book ch.6 2017 and ch.28a Aug 2025, BSR 2025 rec 10). Not used: her Notion "Practical from telegram" pre-phaco notes (could be merged into the Cataract card later). UK JIA screening intervals (RCOphth/BSPAR 2006) were not quoted because the PDF could not be retrieved; the card points to it.
B. **SUN grading**: DONE (2026-11-15). Selects on the Eye signs tab (`SUN`, `SUNKEY`, `sunVal`), saved with the case and written to the Summary.
C. **SUN 2021 classification criteria**: DONE (2026-11-15). Tab `✓ SUN criteria` (`CRI` findings, `SUNC` 26 entities incl. VKH early and late, `critSel`, `renderCrit`, `cStatus`). Transcribed from the criteria table of each SUN paper (PMC full text, Am J Ophthalmol 2021;228). A finding ticked once counts for every entity; rule nodes all/any/min/not; exclusions with the SUN "unless" exceptions (retinitis co-infection PCR, toxo seronegative, sarcoid vs TB biopsy). Saved with the case (`crit`), cleared by New patient, met entities written to the Summary. Not linked to the weighted differential (deliberately: classification, not diagnosis).
D. Add references to each Imaging card (PubMed connector was failing to connect; retry).
E. Optional: her Notion pearls into matching cards; "save several cases on the device".

## Known limits to tell the owner about
- Quick DDx is keyword matching, not AI. It shows a "Not recognised" list.
- Weights and prevalence scaling are judgement. Adjust on feedback.
- Figures quoted from her textbooks (Joye & Gonzales, Foster, Wills, the Handbook) were only checked for plausibility.
- This cloud environment cannot open PMC, EyeWiki or the live site directly; WebSearch works.

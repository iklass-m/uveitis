# Uveitis app — Phase 6: absent vs not assessed scoring

Status: prepared 17 Dec 2026 for Claude implementation. Nothing live until the user says go.

## Aim
Make the differential smarter without making it falsely reassuring: present findings support, explicitly absent findings argue against, and not-assessed findings change nothing but show what to ask/check next.
Comprehensive in the background, simple in clinic. Sensible sensitive defaults. Must-not-miss diagnoses must not disappear because of one negative answer. Report only what changed, test pass/fail, major decisions, and any clinic-case ranking changes.

## Three-state rule everywhere
Every relevant history, review-of-systems, eye-sign, imaging and investigation item has three states:
- Present / yes
- Absent / no, explicitly assessed
- Not assessed / blank

Defaults:
- Blank always means not assessed.
- Old saved cases migrate blanks to not assessed, never absent.
- Quick DDx negatives such as "no vitritis", "no hypopyon", "no back pain" count as absent only for that named finding.
- Conflicting entries show a conflict prompt and do not silently cancel each other.
- Right/left eye findings stay eye-specific; absent in one eye does not make it absent in the other.

## Scoring behaviour
- Present: existing positive weights unchanged unless a test shows a safety problem.
- Absent: lowers a diagnosis only where that finding is genuinely expected or discriminating. Use modest negative weights; absence of a non-specific feature should barely move ranking.
- Not assessed: zero weight, but contributes to uncertainty and next-question suggestions.
- Negative results lower probability only within test limits: e.g. negative IGRA makes TB less likely but does not exclude ocular TB; negative treponemal test strongly lowers syphilis; normal ACE does not exclude sarcoid; HLA-B27 negative lowers but does not exclude B27-associated disease.
- No diagnosis is labelled excluded from absent symptoms/signs alone. "Excluded" only where existing Results/SUN rules already justify it, with reason shown.
- Must-not-miss panel stays visible for syphilis, TB, viral retinitis/ARN, endophthalmitis, lymphoma, necrotising/infectious scleritis, occlusive vasculitis/ischaemia and Susac whenever pattern or uncertainty warrants, even if ranked lower.
- Safety alerts are not cleared by absent findings unless the existing alert rule specifically says so.

## Explainability
For each top diagnosis show three short lists:
- Supports: present findings
- Against: explicitly absent findings or negative results
- Not yet assessed: key missing discriminators

Show confidence/uncertainty in plain language: "ranking is provisional — key findings not assessed" when important discriminators are missing. Do not present scores as probabilities.

## Next most useful question/check
Add one clear prompt at top of differential:
- "Ask/check next: … because it separates X from Y."

Choose the missing item with greatest discriminating value among top diagnoses and must-not-miss conditions, preferring bedside history/examination before tests where safe.
Examples:
- Granulomatous KPs, iris nodules, choroidal granuloma, chest symptoms for sarcoid/TB/syphilis separation.
- Hearing loss/tinnitus and neurology symptoms when retinal artery occlusion present.
- Pain severity/tenderness/vision when scleritis versus episcleritis uncertain.
- Vitreous cells/haze, retinitis, sheathing/occlusion when posterior disease uncertain.
- Back pain, psoriasis, bowel symptoms, urethritis/diarrhoea, mouth/genital ulcers, rash, arthritis pattern for systemic associations.

Tapping the prompt should jump to the relevant field where feasible.

## Interface
- History/ROS: Yes / No / Not asked controls, quick to tap, default Not asked.
- Eye signs/imaging: Present / Absent / Not assessed where clinically meaningful; grades remain grades, with 0 recorded explicitly different from blank.
- Differential panel shows supports / against / not assessed without clutter; details fold away on phone.
- Summary and clinic outputs list important absent findings and key not-assessed items separately.
- Search/favourites are not part of this phase unless already present.

## Regression safety
- Run all 20 clinic cases and 8 shorthand cases before/after. Report any top-3 ranking change and why.
- A ranking change is acceptable only if explained by explicit absent/negative data or correction of blank-as-absent behaviour.
- No must-not-miss diagnosis may drop out of visible warnings solely because a non-specific feature is absent.
- Existing alerts, visits, cases, Phase 3, planner, outputs and calculators must keep passing.

## Acceptance tests
1. Blank vitritis field: no score change, listed not assessed. Explicit "no vitritis": posterior/infectious diagnoses lowered modestly, not excluded.
2. "No back pain" lowers B27/axial disease slightly; blank back-pain field does not.
3. Negative IGRA lowers TB but TB remains visible with "does not exclude ocular TB" wording.
4. Negative treponemal test strongly lowers syphilis; RPR/VDRL alone does not clear syphilis alert.
5. Normal ACE does not exclude sarcoid.
6. Retinal artery occlusion with hearing not assessed prompts hearing/neurology check for Susac.
7. Red eye with pain/tenderness not assessed prompts those checks before episcleritis is favoured.
8. Conflicting present/absent entries show conflict prompt and do not cancel silently.
9. Old saved case opens with blanks as not assessed and no invented absent findings.
10. Right-eye absent finding does not change left-eye record.
11. Top diagnosis shows supports / against / not yet assessed; uncertainty wording appears when key discriminators missing.
12. All 20 clinic cases, 8 shorthand cases and every older test pass; ranking changes reported with reasons.

## Instruction from the clinician
Implement Phase 6 only: absent versus not assessed scoring. Keep it comprehensive in the background and simple in clinic, with sensible sensitive defaults; do not ask me to decide small edge cases. Blank always means not assessed and changes nothing; explicit absent findings lower diagnoses modestly and never exclude must-not-miss disease by themselves. Add supports / against / not-yet-assessed explanations and one "ask/check next" prompt. Run the 20 clinic cases before/after and report any top-3 ranking change with its reason. Do not add rarer diagnoses or later phases. Return only what changed, test pass/fail, ranking changes, and major decisions. Nothing goes live until I say go.

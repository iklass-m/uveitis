# Uveitis app — Phase 2: right/left-eye dated visits

Status: clinician brief, 16 Dec 2026. Nothing live until the user says go.

## Aim
Answer at a glance: what is each eye like today, what has changed since last visit, and what needs doing next? Comprehensive in the background, simple in clinic, sensible defaults; no small edge-case questions to the user.

## Privacy / governance defaults
- Anonymised cases only. Prominent reminder: do not enter name, date of birth, hospital number or other identifiers.
- Optional non-identifying case label only (e.g. "Case A").
- Data stays on the device/browser unless the user explicitly exports it.
- Export/import a case as a file; clear one visit and clear whole case, with confirmation.
- No accounts, cloud sync or sharing in this phase.

## Simple clinic screen
A "Visits" section reachable in one tap, with:
1. Today — Right eye card
2. Today — Left eye card
3. Change-since-last-visit summary at the top
4. Add visit button, defaulting to today's date
5. Previous visits by date, newest first
Quick to complete in clinic. Blank = not assessed; never treat blank as normal/absent.

## Per-eye fields for every dated visit
Core (always visible): date; VA with format selector (Snellen / logMAR / ETDRS letters / CF / HM / PL / NPL); IOP mmHg plus method (Goldmann / iCare / other); pupils/RAPD (present / absent / not assessed); AC cells; AC flare; vitreous cells; vitreous haze; lens (clear / cataract / pseudophakic / aphakic / not assessed + text); macula: CMO present/absent/not assessed, CMT µm; optic disc (normal / swollen / pale / not assessed + text); activity impression (active / improving / inactive / worsening / not assessed); treatment for that eye today (drops frequency, local steroid/injection); adverse effects/concerns; plan and review interval.
Expandable "more detail": KPs, synechiae, iris changes, hypopyon/fibrin; retinal vasculitis / retinitis / choroiditis / serous RD / neovascularisation; imaging done today (OCT, FFA, ICG, FAF, B-scan, other); free-text exam note.
Reuse existing Eye signs, SUN grades, safety alerts and calculators. A finding entered here feeds the existing differential/alert logic exactly as elsewhere; no second disconnected record.

## Change since last visit
Compare today with the previous dated visit for each eye, in plain language, e.g. "Right eye: VA 6/18 → 6/12, IOP 14 → 28 mmHg, AC cells 2+ → 0.5+, CMT 420 → 310 µm." / "Left eye: no previous visit recorded."
Flag clearly: VA worsening, IOP rise, AC/vitreous grade increase, new CMO, new RAPD, new hypopyon/fibrin, treatment escalation. Use the existing SUN activity rules for grade change; no separate activity score. A field blank at either visit → "not recorded", never "no change".

## Visit handling
Add, edit, delete (delete needs confirmation). Copy previous visit forward as a starting point, clearly marked copied and editable. Autosave on device. "New patient · clear all" clears visits as well as alerts/acknowledgements. Summary includes latest visit, previous-visit comparison, current treatment and plan, as copyable plain text.

## Guide prompts (short, senior-like)
- IOP raised or risen: recheck IOP/angle, review steroid potency/frequency, record plan and review interval.
- Activity worsens on taper: pause/step back and seek senior advice rather than continuing automatically.
- VA worse with quiet anterior segment: check macula, disc, retina/vessels and IOP before assuming uveitis activity alone.
- One eye much worse: check RAPD, disc, macula and posterior segment carefully.

No new diagnoses, scoring changes, treatment regimens or calculators in this phase.

## Acceptance tests
1. Visit today with different R/L VA, IOP, AC cells, CMT: both eyes display separately.
2. Add a previous visit: change summary shows correct direction and numbers for VA, IOP, AC cells, vitreous haze, CMT.
3. Blank fields show "not recorded", never normal/absent/no change.
4. Copy previous visit forward, edit one field: the original visit is unchanged.
5. Edit and delete a visit; delete requires confirmation.
6. Raised IOP in Visits triggers the existing raised-IOP alert once, no duplicate.
7. Hypopyon/fibrin in Visits feeds existing safety/differential logic.
8. Summary includes latest visit, comparison, treatment and plan.
9. Clear all removes visits, alerts and acknowledgements.
10. Export then import restores visits exactly.
11. Phone, tablet, desktop: no sideways scroll; existing alert, clinic-case, shorthand and calculator tests still pass.

## Amendment, 17 Dec 2026 — multiple anonymised cases (required before Phase 2 is published)
One case per device is not acceptable for clinic use.
- Case list showing each user-chosen made-up name/pseudonym, latest visit date, working diagnosis/top differential if recorded, next review date if recorded. Prompt: "Made-up name only — no real name, initials, DOB or hospital/NHS number" (e.g. "Blue Bird", "Sarcoid 12").
- Buttons: New case, Open, Duplicate, Export, Delete.
- Switching cases never mixes visits, alerts, acknowledgements, differential inputs, results, treatment or summary between cases.
- Each case keeps its own visits, history, eye signs, imaging, investigations, results, treatment, calculators, alerts/acknowledgements and summary.
- Autosave the open case; show clearly which case is open on every tab.
- "New patient" creates a new blank case; it does not wipe the previous case.
- Delete one case only, with confirmation; export/import one case without overwriting others unless the user explicitly chooses replace.
- Search/filter by label or diagnosis keyword; sort by most recently opened or latest visit date.
- Keep the anonymised-only reminder and identifier warning. Data stays on device unless exported. No accounts/cloud sync.

Acceptance tests (amendment):
A1. Create Case A and Case B with different visits, IOP, alerts and treatment; switching shows only that case's data.
A2. Create a new case; previous cases remain intact.
A3. Export Case A, delete it, import it; Case B unchanged.
A4. Delete Case A; Case B remains.
A5. Search finds a case by label/diagnosis keyword.
A6. Reload app; case list and open case restore correctly.
A7. Existing Phase 2, alert, calculator, clinic-case, shorthand, click-everything and layout tests still pass.

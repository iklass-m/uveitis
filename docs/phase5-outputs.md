# Uveitis app — Phase 5: clinic outputs

Status: prepared 17 Dec 2026 for Claude implementation. Nothing live until the user says go.

## Aim
Turn the open anonymised case into ready-to-edit clinic documents in one tap: clinic letter, GP/shared-care request, patient taper sheet, flare action plan, and follow-up/pending-result actions.
Comprehensive in the background, simple in clinic. Outputs are drafts for clinician editing. The app must not send, email, print automatically, or insert real patient identifiers. Report only what changed, test pass/fail, and major decisions.

## Privacy and safety defaults
- Use made-up case name only, with placeholders such as [Patient name], [DOB], [Hospital number], [GP name], [Clinic date] for clinician completion outside the app.
- Warn before copy/print: check identifiers, diagnosis certainty, doses, dates and recipient.
- Never present differential as confirmed diagnosis. Wording: "working diagnosis", "differential includes", "investigations pending".
- Blank/not recorded fields must say "not recorded" or be omitted with a visible gap list; never invent normal findings, results, doses or dates.
- Active critical alerts and baseline gaps must appear in clinician outputs until resolved/acknowledged with senior plan.
- Patient outputs use plain language, large readable text, no differential ranking scores, no alarming unexplained terms.

## Outputs
### 1. Clinic letter draft
- Reason for review / presenting problem
- Relevant history and systemic features
- Examination today, right and left eye separately: VA, IOP, AC cells/flare, vitreous cells/haze, lens, macula/CMT, disc, vasculitis/scleritis pattern
- Change since last visit
- Imaging and investigations done/pending, with dates
- Working diagnosis and differential, with uncertainty
- Treatment current/planned, taper, monitoring due, adverse effects
- Plan: next eye review, monitoring, pending-result actions, escalation/referral, patient advice given
- Copy to placeholders

### 2. GP / shared-care request
- Diagnosis/working diagnosis and why treatment/monitoring is needed
- Drug, dose/frequency as clinician-entered, start/dose-change dates
- Baseline tests done/gaps, monitoring tests and interval, next due date, who owns each action
- Abnormal-result action thresholds as prompts to seek specialist/shared-care advice, not auto-stop instructions
- Vaccination, infection, pregnancy/contraception and interaction prompts where relevant
- Clear request list: prescribe / monitor / chase result / refer urgently if symptoms, each editable
- Contact/escalation placeholders

### 3. Patient taper sheet
- Drug name, starting dose, dated taper table from existing taper planner, tablets per dose and per day spelled out
- What to do if a dose is missed, using clinician-editable standard wording
- Do not stop suddenly after prolonged steroid course; steroid card/sick-day prompt where relevant
- Side effects to watch for and when to seek urgent help
- Next appointment/monitoring date placeholders
- Large print, plain language, print/PDF friendly

### 4. Flare action plan
- Symptoms that may mean flare: increasing pain, redness, light sensitivity, floaters, blurred/reduced vision, new distortion
- Same-day urgent symptoms: severe pain, marked vision drop, hypopyon/white level, severe headache/nausea with eye pain, trauma, chemical injury, fever/infection while immunosuppressed
- What patient should do: contact eye clinic/urgent eye service, do not start leftover steroid/antibiotic drops unless clinician has specifically written that step in the plan
- Clinician-editable personalised steps, current drops/treatment, next review
- Immunosuppression infection warning and vaccination/live-vaccine warning where relevant

### 5. Follow-up and pending-result actions
- Next eye review date/interval, monitoring due/overdue, pending investigations with owner and expected date
- Action if result positive/abnormal/overdue, editable
- Referral/escalation list: rheumatology, neurology, audiology, infectious diseases, glaucoma, vitreoretinal, paediatrics where relevant
- Checklist format with tick boxes for clinic use

## Editing and export
- Each output opens as editable text before copy/print.
- Buttons: Copy, Print/PDF, Reset to generated draft.
- Regenerating must warn if clinician edits would be lost.
- Outputs belong to open case; switching cases must not mix drafts.
- Export/import preserves saved drafts if clinician chooses save draft; otherwise generated fresh from case data.
- Summary tab links to outputs; outputs do not replace Summary.

## Acceptance tests
1. Clinic letter includes right/left findings, change since last visit, working diagnosis uncertainty, treatment, monitoring and plan; blanks show not recorded/gap list.
2. GP/shared-care request includes drug, monitoring interval, next due date, owner actions and abnormal-result advice prompt.
3. Patient taper sheet matches taper planner dates/doses/tablets exactly and uses plain language.
4. Flare plan includes same-day urgent symptoms and does not instruct starting leftover drops unless clinician edits that step in.
5. Follow-up actions list pending results, owners, expected dates and overdue flags.
6. Critical alert/baseline gap appears in clinician outputs; patient output does not show differential scores.
7. Copy and print/PDF work; editing then regenerating warns before losing edits.
8. Switching saved cases does not mix output drafts; export/import preserves saved drafts.
9. Identifier warning appears before copy/print and placeholders remain placeholders.
10. Existing cases, visits, Phase 3, Phase 4, alerts, calculators, clinic-case, shorthand, click-everything and phone/tablet/desktop layout tests still pass.

## Instruction from the clinician
Implement Phase 5 only: clinic outputs. Keep it comprehensive in the background and simple in clinic, with sensible sensitive defaults; do not ask me to decide small edge cases. Outputs are editable drafts only. Use made-up case name and placeholders only, never real identifiers, never send anything, and never invent missing findings/results/doses/dates. Reuse saved cases, visits, Phase 3, treatment planner, alerts, calculators and Summary; do not start absent-versus-not-assessed scoring or later phases. Return only what changed, pass/fail for the acceptance tests, and major decisions. Nothing goes live until I say go.

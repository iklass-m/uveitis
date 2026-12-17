# Uveitis app — Phase 4: treatment and monitoring planner
Status: prepared 17 Dec 2026 for Claude implementation. Nothing live until the user says go.

## Aim
Answer in clinic: What treatment is this case on or planned, what checks are due, what is overdue, and when do I escalate or seek senior/specialist help? Comprehensive in the background, simple in clinic. Sensible sensitive defaults. The planner organises clinician-chosen treatment; it does not auto-prescribe or choose the drug/dose.

## Simple planner screen (for the open anonymised case)
1. Current / planned treatment list
2. Due now / overdue checks at the top
3. Next monitoring date and next eye review date
4. Baseline checklist for any planned systemic treatment
5. Escalation prompts
Each treatment entry: drug, route, dose/frequency as entered by clinician, start date, last dose-change date, status (current/planned/stopped), indication, prescriber/shared-care owner if entered, adverse effects, adherence concern, notes.
Include topical/local treatment per eye and systemic treatment. Link prednisolone entries to the existing taper planner; link renal/BMI/BSA calculators where relevant.
Drugs/treatments to support: topical steroid, cycloplegic, IOP-lowering drops, periocular/intravitreal steroid, oral prednisolone, IV methylprednisolone recorded as given/planned, methotrexate, mycophenolate, azathioprine, ciclosporin, tacrolimus, leflunomide, sulfasalazine, hydroxychloroquine, adalimumab, infliximab, golimumab, certolizumab, tocilizumab, rituximab, JAK inhibitor recorded by name, antimicrobial/antiviral treatment recorded by name, other.

## Baseline checklist before systemic immunosuppression/biologic (done / not done / not applicable; never assume done)
- Diagnosis/indication and senior/specialist plan
- Syphilis treponemal test and TB IGRA/TST interpretation recorded
- FBC, U&E/creatinine/eGFR, LFT/albumin, CRP/ESR where relevant
- Hepatitis B/C and HIV screening for csDMARD/biologic pathways, except where specialist protocol says otherwise
- Varicella immunity/vaccination history; vaccination review, live vaccines avoided during immunosuppression
- Pregnancy status/contraception where relevant; teratogen alert for methotrexate/mycophenolate/cyclophosphamide
- BP, weight/BMI, glucose/HbA1c and lipids where relevant to steroid/ciclosporin/tacrolimus/JAK inhibitor
- TPMT before azathioprine; folic acid and once-weekly day for methotrexate; magnesium and drug-level plan for ciclosporin/tacrolimus
- Malignancy/infection history, demyelination/heart-failure screen for anti-TNF where relevant, eye baseline VA/IOP/lens/macula
- Patient counselling: infection symptoms, when to seek urgent help, monitoring burden, shared-care owner
Existing safety alerts must still fire: infection screen unknown, pregnancy/teratogen, live vaccine, raised IOP, retinitis without cover, necrotising/infectious scleritis.

## Monitoring schedule defaults
Schedules are editable defaults labelled "check local/shared-care protocol". If drug, start date, dose-change date or schedule is missing, say "monitoring not recorded / confirm schedule"; do not invent overdue status.
Conventional DMARD default (methotrexate, mycophenolate, azathioprine, leflunomide, sulfasalazine): baseline, week 2, then monthly for first 3–6 months or after dose increase, then about 3-monthly when stable. Tests: FBC, U&E/creatinine, LFT/albumin; BP/weight where relevant. Higher-risk patients/drugs may need more frequent monitoring; local protocol overrides.
Ciclosporin/tacrolimus default: baseline, every 2 weeks until stable, then monthly; do not relax to 3-monthly unless specialist/local protocol explicitly entered. Tests: FBC, U&E/creatinine/eGFR, LFT, magnesium, glucose, BP; lipids/urate and drug levels where local protocol requires.
Biologics/JAK inhibitors: baseline infection screen as above; monitoring interval entered from specialist/local protocol. Prompt FBC/LFT/creatinine/CRP, infection review, vaccination status, lipids for JAK inhibitors/tocilizumab where relevant, and disease-activity review. If no interval entered: "confirm specialist monitoring schedule", not overdue.
Hydroxychloroquine: baseline eye assessment recorded; annual retinal screening from 5 years, earlier if risk factors/local protocol; dose-by-weight prompt using BMI/weight fields, clinician confirms.
Steroid monitoring: Eye — IOP and lens/cataract at each visit; macula/activity response. Systemic — BP, weight, glucose/HbA1c, mood/sleep, infection, bone protection assessment, gastric protection where relevant, vaccination, adrenal-suppression/taper warning after prolonged course. Prompt steroid-sparing discussion if control needs >7.5–10 mg/day prednisolone beyond about 3 months, repeated flares on taper, or unacceptable adverse effects.

## Due / overdue logic
- Next due date = last done date + selected interval.
- Due soon within 14 days; overdue after due date, with days overdue.
- Dose increase or new drug resets to early monitoring pattern unless clinician edits schedule.
- Abnormal result entered in Results prompts "seek senior/specialist/shared-care advice" with trend shown; the app does not auto-stop treatment.
- Pending investigations list with date ordered, expected review date, owner, and action when resulted.

## Escalation prompts (plain senior-guide)
- Active sight-threatening disease despite treatment, worsening VA/activity, new ischaemia/neovascularisation, serous RD, necrotising scleritis: urgent senior review.
- Flare on taper: pause/step back per senior plan; consider steroid-sparing escalation.
- No meaningful improvement by expected review date entered by clinician: reassess diagnosis, adherence, infection, drug level/dose and specialist switch options.
- Serious infection, cytopenia, liver/kidney injury, pregnancy on teratogen, live vaccine given: urgent specialist advice.
- Review interval suggestions editable and labelled guide only; disease severity and senior plan override.

## Integration
- Planner belongs to the open anonymised case; switching cases must not mix treatment/monitoring.
- Latest visit treatment, IOP, activity, VA and CMT feed planner prompts.
- Summary includes current/planned treatment, baseline gaps, due/overdue checks, pending results, next monitoring/review dates and escalation plan.
- Export/import preserves planner exactly.
- Do not add clinic-letter outputs, absent-versus-not-assessed scoring overhaul, new diagnoses or auto-prescribing in this phase.

## Acceptance tests
1. Add methotrexate planned with syphilis/TB unknown: baseline gaps and infection-check alert show.
2. Methotrexate start date + last bloods date entered: next due date follows week-2/monthly/3-monthly default and is editable.
3. Dose increase resets monitoring to early pattern.
4. Ciclosporin schedule stays at least monthly unless specialist interval explicitly entered; BP/magnesium prompts show.
5. Biologic with no interval entered says confirm specialist schedule, not overdue.
6. Prednisolone >7.5 mg/day for >3 months prompts steroid-sparing discussion and steroid checks.
7. Pregnancy + methotrexate/mycophenolate fires existing teratogen alert.
8. Overdue monitoring shows days overdue; due-soon shows within 14 days.
9. Pending result past expected review date is flagged.
10. Switching saved cases does not mix planner data; export/import preserves it.
11. Summary includes treatment, baseline gaps, due/overdue checks, pending results and next dates.
12. Existing cases, visits, Phase 3, alerts, calculators, clinic-case, shorthand, click-everything and phone/tablet/desktop layout tests still pass.

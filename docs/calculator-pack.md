# Uveitis app — guided calculator verification pack

Status: APPROVED by the clinician 14 Dec 2026, including the common taper templates. This is the spec; every test vector must pass before release and after every change.

Purpose: the user is inexperienced in uveitis and wants a guide, not a reference book. Beside every number show: what to do next, why, what would change the decision, what not to miss, and when to stop and ask a senior. Clinic mode shows the short version; Learn mode shows the reasoning and source. Keep it comprehensive in the background and simple in clinic, with sensible defaults.

Governing rule: there is no single world-verified uveitis or steroid-taper calculator. Each calculator is a recognised formula, implemented locally (offline), labelled "formula verified against [source] on [date]". The app never chooses the drug, indication or regimen: the clinician selects those, then the app does arithmetic and dates. The result label is always "calculated — clinician to confirm", never "prescription".

## 1. Steroid equivalence (BNF)
Source checked 12 Dec 2026: BNF/BNFC glucocorticoid therapy equivalence table, via NICE. Prednisolone 1 mg ≡ betamethasone 150 micrograms ≡ deflazacort 1.2 mg ≡ dexamethasone 150 micrograms ≡ hydrocortisone 4 mg ≡ methylprednisolone 800 micrograms ≡ triamcinolone 800 micrograms. The table takes no account of mineralocorticoid effects or duration of action; say so on screen.
Multipliers from prednisolone mg: methylprednisolone ×0.8, dexamethasone ×0.15, hydrocortisone ×4, deflazacort ×1.2, betamethasone ×0.15, triamcinolone ×0.8.
Test vectors (prednisolone → equivalent):
- 40 mg → methylprednisolone 32, dexamethasone 6, hydrocortisone 160, deflazacort 48
- 30 mg → methylprednisolone 24, dexamethasone 4.5, hydrocortisone 120
- 7.5 mg → methylprednisolone 6, dexamethasone 1.125, hydrocortisone 30
- 5 mg → methylprednisolone 4, dexamethasone 0.75, hydrocortisone 20
- Reverse: methylprednisolone 32 → prednisolone 40 (÷0.8)
Traps to surface:
- Betamethasone: BNF gives 0.75 mg per 5 mg prednisolone; several non-UK tables give 0.6 mg. Use BNF and show the discrepancy note.
- Dexamethasone salts: 1 mg dexamethasone (tablets) ≡ 1.3 mg dexamethasone sodium phosphate (injection/oral solution). Formulation must be selected before conversion.
- Equivalence is anti-inflammatory potency only, not clinical interchangeability (duration, mineralocorticoid effect, trial dosing). Senior-check prompt on any switch.

## 2. eGFR — CKD-EPI 2021 (creatinine)
Source checked 12 Dec 2026: National Kidney Foundation / NIDDK.
eGFR = 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1.200 × 0.9938^age × 1.012 if female. Scr in mg/dL = µmol/L ÷ 88.4; the app accepts µmol/L only, converts internally and shows both. κ 0.7 F / 0.9 M; α −0.241 F / −0.302 M. Units mL/min/1.73 m². Adults only; block under 18.
Test vectors (age, sex, creatinine µmol/L → eGFR): 40 F 70 → 96.6; 40 F 88 → 73.4; 65 M 110 → 64.3; 65 F 110 → 48.1; 80 F 150 → 30.2; 30 M 60 → 128.3.
Guide prompts: steady-state creatinine assumed (warn if AKI / rapidly changing); eGFR is indexed to 1.73 m² so it is not automatically what a drug label wants (see §3); muscle-mass extremes mislead.

## 3. Creatinine clearance — Cockcroft–Gault
Source checked 12 Dec 2026: MDCalc review.
CrCl (mL/min) = (140 − age) × weight kg × (0.85 if female) ÷ (72 × Scr mg/dL). SI: men (140 − age) × weight × 1.23 ÷ Scr µmol/L; women × 1.04. IBW (Devine): men 50 + 2.3 × (height in − 60); women 45.5 + 2.3 × (height in − 60). Adjusted weight = IBW + 0.4 × (actual − IBW).
The weight used (actual / ideal / adjusted) is an explicit clinician choice, shown with the result; the app must not choose silently.
Test vectors (age, sex, weight kg, creatinine µmol/L → CrCl): 40 F 70 70 → 104.4; 65 M 80 110 → 67.0; 65 F 65 110 → 46.3; 80 F 55 150 → 23.0.
Guide: use CrCl when the label/protocol names CrCl, eGFR when it names eGFR; never substitute without saying so (antiviral and immunosuppressant dosing checks).

## 4. BMI and BSA (Mosteller)
BMI = kg ÷ m². BSA = √(cm × kg ÷ 3600).
70 kg 170 cm → BMI 24.2, BSA 1.82; 55 kg 160 cm → 21.5, 1.56; 90 kg 175 cm → 29.4, 2.09.

## 5. Visual acuity conversion
logMAR = −log10(Snellen fraction). ETDRS letters ≈ 85 − 50 × logMAR (labelled approximate).
6/6 → 0.00, ~85; 6/9 → 0.18, ~76; 6/12 → 0.30, ~70; 6/18 → 0.48, ~61; 6/24 → 0.60, ~55; 6/36 → 0.78, ~46; 6/60 → 1.00, ~35.
CF / HM / PL are categories, recorded as such and never converted to a precise logMAR. 0.30 logMAR change = 15 letters = 3 lines (doubling/halving of visual angle); show change in lines and letters.

## 6. SUN activity classifier (rule)
Source checked 12 Dec 2026: SUN Working Group, Jabs et al., AJO 2005. AC cells: 0 (<1), 0.5+ (1–5), 1+ (6–15), 2+ (16–25), 3+ (26–50), 4+ (>50) in a 1×1 mm field; vitreous haze NEI scale, "trace" = 0.5+.
- Inactive: grade 0 cells (0.5+ is NOT inactive).
- Improved: two-step decrease, or decrease to grade 0.
- Worsening: two-step increase, or 3+ → 4+.
- Remission: inactive > 3 months after stopping all treatment for eye disease.
Steps on the ladder [0, 0.5+, 1+, 2+, 3+, 4+]; show the step count.
Tests: 3+→1+ improved; 1+→0 improved (to grade 0); 0.5+→0 not two-step but reaches inactive (report both facts separately); 2+→4+ worsening; 3+→4+ worsening.

## 7. Steroid taper executor (dates, tablets, cumulative dose)
No universal validated taper exists. Preload commonly used, sourced templates as editable defaults, plus custom. The clinician selects and edits; the app calculates calendar dates, tablets per day from 1 mg and 5 mg prednisolone, total tablets to dispense, cumulative prednisolone-equivalent dose, and flags crossing 7.5 mg and 5 mg (physiological range: slow down, adrenal-insufficiency counselling, steroid card / sick-day rules, senior check).
Templates (all editable; taper only once inflammation is controlled; pause or step back for flare; senior check):
- Standard non-infectious uveitis taper (Jabs et al. suggested schedule): commonly 1 mg/kg/day, max 60 mg/day, held until controlled, usually ≤4 weeks at the starting dose. Then 60→30 by 10 mg weekly, 30→15 by 5 mg weekly, 15→7.5 by 2.5 mg weekly, below 7.5 by 1–2.5 mg every 1–4 weeks. Target ≤7.5 mg/day for chronic disease; discuss steroid-sparing treatment if control needs >7.5–10 mg/day beyond about 3 months or flares recur on taper.
  - From 60 mg, one week per dose: 60, 50, 40, 30, 25, 20, 15, 12.5, 10, 7.5 → 70 days, cumulative 1,890 mg.
  - From 40 mg, one week per dose: 40, 30, 25, 20, 15, 12.5, 10, 7.5 → 56 days, cumulative stated in the pack as 1,190 mg (see note).
- Rapid taper (same decrements, every 2 days): only for selected acute/short-course cases chosen by the clinician/senior; not the default for chronic posterior/panuveitis. From 60 mg standard sequence at 2 days per dose → 20 days, cumulative 540 mg.
- Slow / chronic or relapsing taper: same decrements at twice the standard interval (every 2 weeks above 15 mg; every 2–4 weeks at 15 mg and below), editable. For chronic, relapsing, VKH/scleritis-like behaviour or previous taper flare; disease-specific senior/local protocols override it.
- Custom: clinician enters every dose step and duration.
- Disease-specific templates only with a named source/protocol; never silently substituted.
Worked vector: 40 × 14 d, 30 × 14, 20 × 14, 15 × 14, 10 × 14, 7.5 × 28 → 98 days, cumulative 1,820 mg. Any implementation that does not reproduce this fails.
Tablet test: 7.5 mg/day = 1 × 5 mg + 2.5 × 1 mg is not whole tablets: flag non-whole-tablet doses and ask the clinician to choose (e.g. alternate-day or liquid); never round silently.

Note (added by Claude, 14 Dec 2026): the 40 mg weekly sequence sums to 160 mg × 7 = 1,120 mg, not 1,190 mg. The app computes 1,120 mg; the pack figure looks like an arithmetic slip, flagged to the clinician.

## 8. Goldmann–Witmer coefficient and IL-10/IL-6
GWC = (aqueous specific ÷ aqueous total IgG) ÷ (serum specific ÷ serum total IgG). Test: 120, 10, 8, 2 → 12 ÷ 4 = 3.0.
IL-10/IL-6 = simple ratio. Cut-offs are laboratory-specific: show the ratio beside the lab's own cut-off; never hard-code a universal threshold. A ratio supports, it does not diagnose; sample before steroid where possible; discuss lymphoma-range results with the uveitis / ocular oncology team.

## 9. Reference-only (no live calculator)
Choice/dose of immunosuppressant or biologic, intravitreal drug/dose, IV methylprednisolone decision, anti-TB and chemotherapy regimens, FRAX/QRISK (link to the official calculator). Guide only: indication, baseline tests, contraindication checklist, monitoring schedule, senior-check prompt, source link.

## 10. Safeguards on every calculator
Locked UK units printed in the input box; plausible-range blocks that stop (not warn-and-continue); missing input = no result; formula, source and date beside the result; the original calculation kept in the Summary even if edited; changelog and rollback (git); all test vectors re-run after every change.

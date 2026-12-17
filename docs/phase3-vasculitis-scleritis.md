# Uveitis app — Phase 3: retinal vasculitis / ReViSe + scleritis/episcleritis
Status: prepared 17 Dec 2026 for Claude implementation. Nothing live until the user says go.

## Aim
Help the clinician answer in clinic: Is this true retinal vasculitis, vascular leakage/vasculopathy, scleritis or episcleritis; what pattern is it; what must not be missed; and what do I do next? Comprehensive in the background, simple in clinic. Sensible, sensitive defaults. Do not ask the user to decide small edge cases.

## Core terminology guardrail (IUSG/ReViSe consensus language)
- Fluorescein vascular leakage is a sign, not a diagnosis.
- Retinal vasculitis requires intraocular inflammation plus retinal vascular abnormality and/or retinal damage attributable to inflammatory vessel-wall involvement, judged in clinical context.
- Separate: retinal vasculitis, infectious retinal vasculitis, non-infectious retinal vasculitis, primary retinal vasculitis, retinal perivasculitis, retinal vasculopathy, vascular leakage, far-peripheral vascular leakage.
- Isolated far-peripheral leakage alone must not label a case retinal vasculitis.
- Leakage from diabetes, vein occlusion, adjacent inflammation or hydrostatic factors is vasculopathy/leakage unless inflammatory vessel-wall disease is supported.

## Retinal vasculitis phenotype, per eye (structured fields feeding differential, alerts, investigations and Summary)
- Vessel involved: artery / vein / capillary / mixed / not assessed
- Occlusive: yes / no / not assessed
- Distribution: posterior pole / mid-periphery / far periphery / diffuse; quadrants if easy
- Vessel signs: sheathing, wall staining, leakage, occlusion, attenuated/ghost vessels, aneurysms, neovascularisation
- Retinal consequences: haemorrhages, cotton-wool spots, capillary non-perfusion/ischaemia, macular oedema, serous RD, vitreous haemorrhage, disc swelling/hyperfluorescence
- Inflammation: AC cells/flare, vitreous cells/haze, retinitis/choroiditis present or absent
- Laterality and symmetry; tempo: acute / subacute / chronic / relapsing
- Activity versus damage: active leakage/sheathing/inflammation separate from old occlusion, ghost vessels, atrophy and collateral vessels
Guide output in plain language: 1) pattern summary, e.g. "Bilateral occlusive venular retinal vasculitis with peripheral ischaemia."; 2) most likely causes and what supports/opposes each; 3) must-not-miss causes; 4) next tests in order; 5) what finding would change the decision; 6) when to seek senior/specialist help.

## Differential additions / strengthening
- Susac syndrome: branch retinal artery occlusions, hearing loss/tinnitus, encephalopathy; prompt audiology/MRI/neurology pathway; do not require full triad.
- IRVAN: idiopathic retinal vasculitis, aneurysms and neuroretinitis; macroaneurysms, exudation, ischaemia/neovascularisation.
- Eales disease: peripheral occlusive periphlebitis, ischaemia, neovascularisation/vitreous haemorrhage; TB association considered; diagnosis of exclusion.
- Frosted branch angiitis: severe sheathing, often infectious/inflammatory trigger; urgent senior review.
- Behçet, sarcoid, TB, syphilis, viral retinitis, toxoplasmosis, MS, SLE/PAN/GPA and other systemic vasculitides, IBD, birdshot, pars planitis/intermediate uveitis peripheral leakage.
- Retinal vein occlusion versus occlusive vasculitis: age/vascular risk, bilaterality, vitritis/AC activity, sheathing beyond one venous territory, arterial involvement, recurrent/multifocal occlusions, systemic features. Age or hypertension must never exclude vasculitis.
- Drug-associated retinal vasculitis prompt when relevant treatment/exposure is recorded.

## Investigations guide
- Ultra-widefield FFA of both eyes as pivot test when vasculitis versus leakage/vasculopathy is uncertain, unless contraindicated.
- OCT for macular oedema/ischaemia clues; OCTA as adjunct, not replacement for FFA for this distinction.
- Core infection/systemic screen through existing Investigations panel: syphilis and TB before immunosuppression, plus targeted tests by pattern.
- Aqueous/vitreous PCR prompt when retinitis, frosted branch, immunocompromise or atypical infection is possible.
- Susac prompts: audiogram, MRI brain/corpus callosum, neurology/rheumatology.
- Ischaemia/neovascularisation prompts: senior review, PRP/anti-VEGF decision by specialist pathway, close follow-up.
- Pending results and review interval included in Summary.

## Safety alerts
- Occlusive vasculitis with ischaemia/neovascularisation: urgent senior review.
- Retinitis/frosted branch: infection pathway, sampling/antimicrobial cover before steroid-only treatment.
- Susac pattern: do not wait for full triad; urgent neurology/audiology/MRI pathway.
- Steroid/immunosuppression recorded with syphilis/TB unknown: existing infection-check alert still fires.

## Scleritis / episcleritis module
- Episcleritis: sectoral/diffuse; usually mild discomfort/irritation, no severe pain, vision usually normal.
- Anterior scleritis: diffuse / nodular / necrotising with inflammation / necrotising without inflammation (scleromalacia perforans).
- Posterior scleritis: pain, reduced vision, serous RD, disc swelling, choroidal folds, T-sign on B-scan.
- Fields per eye: pain severity, pain waking at night, tenderness, redness pattern, discharge, vision change, IOP, corneal involvement, uveitis, scleral thinning/necrosis, nodule, prior surgery/trauma, contact lens/infection risk, systemic features.
- Phenylephrine blanching may be recorded but must not be presented as definitive.
- Discriminators: severe deep pain, tenderness, violaceous hue, scleral oedema/thinning, reduced vision, associated uveitis/keratitis, posterior signs favour scleritis; mild irritation, sectoral redness, normal vision favour episcleritis.
- Must-not-miss: necrotising scleritis, infectious scleritis, surgically induced necrotising scleritis, posterior scleritis with serous RD, systemic vasculitis/GPA/RA/relapsing polychondritis/IBD, syphilis/TB/herpes.
- Investigations through existing panel: BP, FBC, U&E, LFT, ESR/CRP, urinalysis, ANCA, RF/CCP, ANA where indicated, syphilis/TB screen before immunosuppression, chest imaging/targeted systemic tests by features; B-scan/OCT/FFA/ICG for posterior disease.
- Treatment guide only, no auto-prescribing: episcleritis supportive/topical pathway; scleritis usually systemic NSAID/steroid/immunosuppression by severity and senior/local protocol; necrotising/infectious/posterior disease urgent senior/specialist review; avoid local steroid injection in necrotising/infectious scleritis unless specialist directs.

## Integration
- Fields belong to the open anonymised case and latest visit where appropriate; switching cases must not mix data.
- Summary includes vasculitis/scleritis pattern, must-not-miss prompts, investigations ordered/pending, treatment and review interval.
- Quick DDx shorthand recognises: RV, occlusive vasculitis, sheathing, Susac, IRVAN, Eales, frosted branch, scleritis, episcleritis, necrotising scleritis, posterior scleritis, T-sign.
- Do not add treatment planner, clinic-letter outputs, absent-versus-not-assessed scoring overhaul, or rarer diagnoses beyond this phase.

## Acceptance tests
1. Leakage only, no inflammation/damage: app says vascular leakage/vasculopathy, not definite retinal vasculitis.
2. Bilateral occlusive venular sheathing + vitritis + peripheral ischaemia: pattern summary and vasculitis differential generated; urgent senior/ischaemia prompt fires.
3. Young bilateral recurrent occlusions + vitritis: vasculitis not excluded by age/hypertension fields; RVO-versus-vasculitis discriminators shown.
4. Branch retinal artery occlusions + hearing loss: Susac rises and audiology/MRI/neurology prompts appear without requiring encephalopathy.
5. Macroaneurysms + vasculitis + neuroretinitis: IRVAN appears.
6. Peripheral occlusive periphlebitis + neovascularisation: Eales considered, TB prompt included, labelled diagnosis of exclusion.
7. Severe deep pain + tenderness + violaceous redness: anterior scleritis favoured over episcleritis.
8. Mild sectoral redness, normal vision, no severe pain: episcleritis favoured, with return/escalation advice.
9. Necrotising scleritis or posterior scleritis with serous RD: urgent senior alert and systemic/infection work-up prompts.
10. Steroid planned with syphilis/TB unknown in vasculitis/scleritis: existing infection-check alert fires once.
11. Switching saved cases does not mix vasculitis/scleritis fields.
12. Existing cases, visits, alerts, calculators, clinic-case, shorthand, click-everything and phone/tablet/desktop layout tests still pass.

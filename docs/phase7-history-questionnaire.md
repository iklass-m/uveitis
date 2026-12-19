# Uveitis app — Phase 7: Whitcup history questionnaire

Status: brief received 19 Dec 2026. Nothing live until the user says go.

Source: Whitcup and Nussenblatt's Uveitis 5th ed., Appendix pp.408–409 + Ch.2 method pp.29–30, clinic additions marked [added], plus merged online-form items (CEENTA, Pautler, VISTA, Wheaton). The clinician approved the final patient form (uveitis-questionnaire-patient.pdf, 5 A4 pages, 19 Dec 2026) as the exact match target. Its full text is in the section "Approved form text" below.

## Build
1. Add a structured history-questionnaire section to the History tab (or a clearly named sub-section), grouped exactly as the approved form: 1 Your eye story, 2 Family history, 3 Social history and exposures, 4 Medicines, allergies and operations, 5 Past illnesses, 6 Review of systems (past 6 to 12 months), 7 Before immune-suppressing treatment.
2. Every item: Yes / No / Maybe / Not assessed as distinct states (where the form gives Yes/No only, the app gives Yes / No / Not assessed). Blank/not-assessed never counts as absent (align with Phase 6).
3. "Maybe" and positive answers surface in a "follow up verbally" list for the clinician (Ch.2: questionnaires contain errors). Re-ask critical negatives — TB, STI/syphilis, IVDU, trauma, prior episodes, pregnancy plans — shown as a short verify checklist.
4. Cluster prompts (senior-guide, sensitive defaults, no auto-diagnosis):
   - mouth + genital ulcers + skin + joints → consider Behçet
   - cough + erythema nodosum + arthritis → sarcoid
   - inflammatory back pain → AS/HLA-B27
   - hearing loss/tinnitus + poliosis/vitiligo → VKH
   - painful ear lobes + nasal + scleritis → relapsing polychondritis
   - nosebleeds/sinus + haemoptysis + haematuria → GPA
   - fever/night sweats/weight loss → TB/lymphoma
   - diarrhoea/bloody stool + arthritis → IBD/reactive
   - photosensitivity + rash + hair loss → SLE
   - tattoo swelling + uveitis → consider sarcoidosis
   Prompts suggest targeted questions/tests; they do not change scores silently.
5. Per-case storage with the existing saved-cases system; questionnaire answers export/import with the case; Summary gains a history-questionnaire section listing positives, Maybes and not-assessed critical items.
6. Keep complexity hidden: collapsed groups, sensible defaults, no micro-decisions for the clinician. Phone/tablet/desktop layouts, no sideways scrolling.

## Merged online-form additions (user-approved merge, 19 Dec 2026)
Source-labelled in code/content: CEENTA eye-flare history (first flare, flare count, interval, prior work-up, treatments), injuries/hospitalisations, bisphosphonates by name, weight/height; Pautler eye-symptom detail (onset, triggers, symptom list, past treatments, tattoo swelling/irritation, occupation/hobby exposures); VISTA region travel + 6-month ROS timeframe; Wheaton recent illness/vaccines, incarceration, family eye inflammation/blindness/glaucoma. Each merged item present once, no duplicates with Whitcup items.

## Acceptance tests
- All groups/items from the approved form present, no extra or missing items; [added] items labelled.
- Yes/No/Maybe/Not assessed stored distinctly per case; switching cases does not mix answers.
- Maybe/positive follow-up list and critical-negative verify checklist appear correctly.
- Each cluster prompt fires on its item combination and only as a prompt (incl. tattoo swelling + uveitis → sarcoidosis).
- Export/import round-trips questionnaire answers; Summary section correct.
- Existing tests (cases, visits, alerts, calculators, layouts, click-everything) still pass.
- Nothing goes live until user says go.

## Approved form text (uveitis-questionnaire-patient.pdf, pasted by the clinician 19 Dec 2026)

Uveitis History Questionnaire
Please complete this before your examination. We will review it with you and clarify any answers together. If you are unsure about a question, tick Maybe rather than leaving it blank.
Name / Date of birth / Date today

### 1. Your eye story
- What eye problem brings you here?
- When was your first flare / episode? (month and year)
- Which eye is affected? ☐ Right eye ☐ Left eye ☐ Both eyes ☐ Both at the same time ☐ Alternates between eyes ☐ Not sure
- How many flares have you had, and how long between flares?
- How does a flare start, and how long does it last? ☐ Starts suddenly ☐ Starts gradually ☐ Lasts days ☐ Lasts weeks ☐ Lasts months ☐ Never fully settles
- Anything that brings a flare on, or makes it better or worse?
- Do eye symptoms follow an illness or problem elsewhere in the body?
- Symptoms — tick all that apply: ☐ Pain ☐ Redness ☐ Watering / tearing ☐ Light sensitivity ☐ Floating dots ☐ Blurred vision ☐ Loss of vision ☐ Blind spots ☐ Straight lines look wavy
- Past eye inflammation, or diagnoses you have been given:
- Blood tests, X-rays or scans already done for this:
- Treatments tried (drops, injections, tablets) — and did they help?
- Does it come back when steroids are reduced? Any steroid side effects?
- Eye operations, laser, injections or implants (with dates):
- Eye injuries, especially penetrating injuries:
- Contact lens wear:
- Cold sores or shingles affecting the eye:

### 2. Family history
Parents, grandparents, children, brothers and sisters, aunts and uncles. Please write which relative beside anything you tick Yes for. (Yes / No / Maybe)
Cancer; Diabetes; Allergies; Arthritis / rheumatism; Syphilis; Tuberculosis; Sickle cell disease / trait; Lyme disease; Eye inflammation (iritis / uveitis / scleritis); Warm, red, swollen joints; Inflammatory bowel disease; Low back pain / stiffness; Autoimmune disease, or sees a rheumatologist; Blindness (please note cause); Glaucoma / high eye pressure.
Family medical problems affecting the: Eyes; Skin; Kidneys; Lungs; Stomach / bowel; Nervous system / brain.

### 3. Social history and exposures
- Age:
- Current job, past jobs and hobbies:
- Country of birth and ancestry:
- Have you lived outside the UK? Where, and when?
- Travel in the past 10 years (where?):
- Is your job harmful to your eyes? How?
(Yes / No) Owned a dog; Owned a cat; Eaten raw meat / uncooked sausage; Exposed to sick animals; Drunk untreated stream, well or lake water; Eaten unpasteurised dairy; Soil, gardening or farm exposure; Freshwater exposure (rivers / lakes); Smoke cigarettes; Injected drugs; Ever been in prison; Take the contraceptive pill; Sexually transmitted infection, or tested for one.
- Alcoholic drinks per day:
- Anything about your sexual history relevant to infection risk:

### 4. Medicines, allergies and operations
- Are you allergic to any medicines? Which ones?
- Medicines you take now, including non-prescription ones (for example aspirin, ibuprofen, paracetamol, antihistamines, heartburn medicines):
- Eye drops you use now:
- Bone medicines — alendronate, risedronate or ibandronate?
- Rifabutin, checkpoint inhibitors, BRAF/MEK inhibitors or biologic medicines?
- Recent antibiotics, antivirals or vaccines?
- Height / Usual weight / Current weight
- Other operations, with dates:
- Serious injuries or hospital admissions:
- Can you take medicines reliably and attend regular blood monitoring?

### 5. Past illnesses — have you ever had any of these? (Yes / No / Maybe)
Cancer; Diabetes; Hepatitis; High blood pressure; Anaemia; Pneumonia / pleurisy; Tuberculosis; Herpes (cold sores); Chickenpox; Shingles; Rubella (German measles); Measles; Mumps; Chlamydia / trachoma; Syphilis; Other sexually transmitted infection; Leprosy; Leptospirosis; Lyme disease; Zika; Histoplasmosis; Candidiasis (thrush); Coccidioidomycosis; Sporotrichosis; Cryptococcal infection; Toxoplasmosis; Amoeba infection; Giardiasis; Toxocariasis; Cysticercosis; Trichinosis; Whipple disease; HIV / AIDS; Hay fever / allergies; Vasculitis; Arthritis; Rheumatoid arthritis; Lupus (SLE); Scleroderma; Reactive arthritis; Colitis; Crohn disease; Ulcerative colitis; Behçet disease; Sarcoidosis; Ankylosing spondylitis; Erythema nodosum; Temporal arteritis; Multiple sclerosis; Serpiginous choroidopathy; Fuchs heterochromic iridocyclitis; VKH syndrome.

### 6. Review of systems — in the past 6 to 12 months (Yes / No)
- General: Chills; Persistent or recurrent fevers; Night sweats; Fatigue; Poor appetite; Unexplained weight loss; Feeling sick; Recent cold, flu or viral illness.
- Nervous system: Frequent or severe headaches; Fainting; Numbness or tingling; Weakness or paralysis; Seizures; Psychiatric conditions.
- Ears: Hearing loss; Ringing in the ears; Frequent or severe ear infections; Painful or swollen ear lobes.
- Nose and throat: Sores in the nose or mouth; Severe or recurrent nosebleeds; Frequent sneezing; Sinus trouble; Persistent hoarseness; Tooth or gum infections.
- Skin: Rashes; Skin sores; Burn easily in the sun (photosensitivity); White patches of skin or hair; Hair loss; Tick or severe insect bites; Painfully cold fingers; Severe itching; Tattoo swelling or irritation.
- Chest and breathing: Severe or frequent colds; Constant coughing; Coughing up blood; Wheezing or asthma; Difficulty breathing.
- Heart and blood: Chest pain; Shortness of breath; Leg swelling; Easy bruising; Easy bleeding; Blood transfusions.
- Stomach and bowel: Trouble swallowing; Diarrhoea; Bloody stools; Stomach ulcers; Jaundice / yellow skin.
- Bones and joints: Stiff joints; Painful or swollen joints; Stiff lower back; Back pain in bed or on waking; Muscle aches.
- Kidneys, bladder and genitals: Kidney problems; Bladder trouble; Blood in urine; Urinary discharge; Genital sores or ulcers; Prostatitis; Testicular pain; Currently pregnant; Planning pregnancy.

### 7. Before immune-suppressing treatment
These help us plan treatment safely. Tick Maybe if you are unsure. (Yes / No / Maybe)
Contact with tuberculosis, or treated for TB; Tested for hepatitis; Tested for HIV; Immune to chickenpox, or vaccinated; Recent live vaccines; Cancer, current or past; Heart failure; Multiple sclerosis or demyelination; Pregnancy or contraception plans.
- Anything else you think we should know?
- What bothers you most about your eyes or vision?
- How does it affect your work, driving or daily life?

Thank you. Please bring this form, and a list of your current medicines, to your appointment.

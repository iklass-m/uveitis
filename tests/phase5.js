// Phase 5 clinic outputs (docs/phase5-outputs.md): acceptance tests 1–9 through the real UI, plus widths 375 / 800 / 1280.
// Test 10 = the other test files (see HANDOVER.md). Run with the site served on :8765: node tests/phase5.js
// "Today" is injected (window.UV_TODAY = 2026-12-17) so due / overdue dates are deterministic. window.print is stubbed.
const {chromium}=require('playwright');const os=require('os'),path=require('path'),fs=require('fs');
const TODAY='2026-12-17';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:8765'});
 await ctx.addInitScript(t=>{window.UV_TODAY=t;window.__prints=[];window.print=()=>{const o=document.getElementById('oprint');
  window.__prints.push({cls:document.body.className,text:o?o.textContent:'',big:o?o.classList.contains('big'):false});};},TODAY);
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});
 await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info&&!c?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
// treatment planner
const lastId=p=>p.evaluate(()=>PLAN.tx[PLAN.tx.length-1].id);
const add=async(p,k)=>{await tab(p,'tx');if(await p.$(`.txchip[data-t="${k}"]`))await p.click(`.txchip[data-t="${k}"]`);else await p.selectOption('#pladd',k);return lastId(p);};
const P=(id,f)=>`#pllist .pin[data-id="${id}"][data-f="${f}"]`;
const set=async(p,id,f,v)=>{const s=P(id,f),tag=await p.$eval(s,e=>e.tagName+':'+e.type);
 if(tag.startsWith('SELECT'))await p.selectOption(s,v);else if(tag.endsWith('checkbox')){if(await p.$eval(s,e=>e.checked)!==v)await p.click(s);}else await p.fill(s,String(v));};
const setAll=async(p,id,o)=>{for(const [f,v] of Object.entries(o))await set(p,id,f,v);};
// visits
const F=(e,k)=>`#vedit .vin[data-e="${e}"][data-f="${k}"]`;
const vset=async(p,e,k,v)=>{const s=F(e,k);if(await p.$eval(s,x=>x.tagName)==='SELECT'){const val=await p.$eval(s,(x,v)=>([...x.options].find(o=>o.value===v||o.value.split(' ')[0]===v)||{}).value,v);await p.selectOption(s,val);}
 else{await p.fill(s,String(v));await p.$eval(s,x=>x.dispatchEvent(new Event('change',{bubbles:true})));}};
const visit=async(p,date,o)=>{await tab(p,'visits');await p.click('[data-act="vadd"]');const s='#vedit .vin[data-f="date"]';await p.fill(s,date);await p.$eval(s,el=>el.dispatchEvent(new Event('change',{bubbles:true})));
 for(const [e,fs_] of Object.entries(o))for(const [k,v] of Object.entries(fs_))await vset(p,e,k,v);};
// outputs
const outputs=async p=>{await tab(p,'summary');await p.click('#v-summary button:has-text("Clinic outputs")');await p.waitForSelector('#v-outputs.on');};
const pick=async(p,k)=>{await p.click(`#opick [data-ok="${k}"]`);return p.$eval('#otext',e=>e.value);};
const allOut=async p=>{await outputs(p);const o={};for(const k of ['letter','gp','taper','flare','follow'])o[k]=await pick(p,k);return o;};
const name=async(p,n)=>{await tab(p,'cases');await p.fill('#cname',n);await p.$eval('#cname',el=>el.dispatchEvent(new Event('change',{bubbles:true})));};
const openCase=async(p,n)=>{await tab(p,'cases');const cid=await p.evaluate(n=>CIDX.list.find(c=>c.name===n).id,n);await p.click(`#clist [data-cact="open"][data-id="${cid}"]`);await p.waitForTimeout(100);};
const conf=p=>p.$eval('#oconf',e=>e.innerText);
let ctx,p,o;

// ---------- one clinic case drives tests 1, 2, 5 and 6 ----------
[ctx,p]=await page();await name(p,'Owl');
await visit(p,'2026-12-01',{R:{va:'6/12',iop:'18',cells:'2+',flare:'1+',lens:'clear',rev:'2 weeks'},L:{va:'6/9',iop:'15'}});
await visit(p,'2026-12-17',{R:{va:'6/18',iop:'28',cells:'3+',vcells:'1+',lens:'clear',cmo:'present',cmt:'420',disc:'normal',act:'worsening',drops:'4×/day',rev:'1 week'},L:{va:'6/9'}});
await tab(p,'quick');await p.fill('#qtext','35 yo man, unilateral, HLA-B27 positive, back pain, fibrin');await p.evaluate(()=>{quickAnalyse();});
let id=await add(p,'mtx');await setAll(p,id,{st:'current',dose:'15 mg once weekly',chgT:'none',start:'2026-01-01',last:'2026-08-01',own:'GP practice'});
await p.click('#plpend>summary');await p.click('[data-pact="padd"]');const pid=await p.evaluate(()=>PLAN.pend[0].id);const Q=f=>`#plpend .ppd[data-id="${pid}"][data-f="${f}"]`;
await p.fill(Q('test'),'IGRA');await p.fill(Q('ord'),'2026-12-01');await p.fill(Q('rev'),'2026-12-10');await p.fill(Q('own'),'uveitis nurse');await p.fill(Q('act'),'if positive: refer to the TB clinic before more immunosuppression');
const topDx=await p.evaluate(()=>computeScores().slice(0,3).map(r=>(DXMETA[r[0]]||{}).name||r[0]));
o=await allOut(p);

// 1 clinic letter
const L=o.letter;
ok('1 clinic letter: right and left eye separately (VA, IOP, AC cells/flare, vitreous, lens, macula/CMT, disc, vasculitis/scleritis pattern), change since last visit, working-diagnosis uncertainty, treatment, monitoring and plan',
 /RIGHT EYE:\n    VA 6\/18\n    IOP 28 mmHg/.test(L)&&/AC cells 3\+/.test(L)&&/Vitreous cells 1\+/.test(L)&&/Macula CMO present, CMT 420 µm/.test(L)&&/Optic disc normal/.test(L)&&/Vasculitis \/ scleritis pattern: not recorded/.test(L)
 &&/LEFT EYE:\n    VA 6\/9\n    IOP not recorded/.test(L)&&/CHANGE SINCE LAST VISIT\n  Right eye \(vs 1 Dec 2026\):/.test(L)&&/IOP/.test(L.split('CHANGE SINCE LAST VISIT')[1].split('IMAGING')[0])
 &&/Working diagnosis: \[clinician to state\] — leading consideration on the findings recorded so far: .+ \(not confirmed\)/.test(L)&&/Differential includes: /.test(L)&&/Investigations pending: IGRA/.test(L)
 &&/• Methotrexate — current · dose 15 mg once weekly · started 1 Jan 2026/.test(L)&&/Monitoring \(monitoring bloods\): overdue by 46 days/.test(L)
 &&/PLAN\n  Next eye review: 24 Dec 2026/.test(L)&&/Pending result action — IGRA: if positive: refer to the TB clinic/.test(L)&&/Steroid drops 4×\/day|steroid drops 4×\/day/.test(L),L.slice(0,1500));
const gaps1=L.split('GAPS (not recorded in the app')[1]||'';
ok('1b blanks say "not recorded" and the letter ends with a visible Gaps list (left eye IOP, AC cells…, reason for review); no normal finding invented',
 /Left eye: IOP, AC cells, AC flare, Vitreous cells, Vitreous haze, Lens, Macula, Optic disc, Activity/.test(gaps1)&&/Reason for review/.test(gaps1)&&/AC cells not recorded/.test(L)&&!/LEFT EYE:[\s\S]*?(AC cells 0|Lens clear)[\s\S]*?CHANGE/.test(L),gaps1);

// 2 GP / shared-care request
const G=o.gp;
ok('2 GP request: drug, dose as entered, start / dose-change dates, monitoring tests and interval, next due (OVERDUE), owner, abnormal-result "seek advice" prompt (no stop instruction), request list, contacts',
 /• Methotrexate — current/.test(G)&&/Dose \/ frequency: 15 mg once weekly/.test(G)&&/Started: 1 Jan 2026 · Last dose change: none since start/.test(G)&&/Monitoring tests: FBC, U&E\/creatinine, LFT\/albumin/.test(G)
 &&/Interval: default: week 2, then monthly to 6 months, then 3-monthly/.test(G)&&/Next due: OVERDUE — overdue by 46 days \(due 1 Nov 2026\)/.test(G)&&/Owner of monitoring: GP practice/.test(G)
 &&/PLEASE SEEK SPECIALIST \/ SHARED-CARE ADVICE \(prompts, not stop rules/.test(G)&&/neutrophils below 1\.6/.test(G)&&!/\b(stop|withhold|hold)\s+(the\s+)?(methotrexate|drug|treatment)/i.test(G)
 &&/☐ Prescribe: Methotrexate, 15 mg once weekly/.test(G)&&/☐ Monitor: Methotrexate monitoring bloods/.test(G)&&/☐ Chase result: IGRA, expected by 10 Dec 2026 \(owner: uveitis nurse\)/.test(G)&&/☐ Refer urgently \(same day\)/.test(G)
 &&/Vaccination: avoid live vaccines/.test(G)&&/Pregnancy \/ contraception: Methotrexate — known teratogen/.test(G)&&/Uveitis clinic: \[Clinic phone\]/.test(G)&&/\nGAPS \(not recorded/.test(G),G.slice(0,1200));

// 5 follow-up actions
const FU=o.follow;
ok('5 follow-up: checklist with pending IGRA (ordered, owner, expected date, OVERDUE flag, action if positive), monitoring OVERDUE with owner, next eye review, referral prompts',
 /☐ IGRA — ordered 1 Dec 2026 — owner uveitis nurse — expected by 10 Dec 2026 — OVERDUE: past its expected review date by 7 days/.test(FU)&&/If positive \/ abnormal: if positive: refer to the TB clinic/.test(FU)
 &&/☐ Methotrexate monitoring bloods \(FBC[^)]*\): OVERDUE — overdue by 46 days \(due 1 Nov 2026\) — owner: GP practice/.test(FU)&&/NEXT EYE REVIEW\n  ☐ 24 Dec 2026/.test(FU)
 &&/☐ Rheumatology — prompted by: steroid-sparing/.test(FU)&&/☐ Glaucoma — prompted by: IOP over 21 mmHg \(right eye\)/.test(FU)&&/\nGAPS \(not recorded/.test(FU),FU.slice(0,1500));

// 6 critical alert + baseline gap in clinician outputs; patient outputs: no differential, no scores
const crit=s=>/! \[CRITICAL\] SAF-01 Infection check before immunosuppression — not acknowledged/.test(s)&&/Baseline gaps before \/ on systemic treatment \(\d+\):\n    ☐ /.test(s);
const pat=o.taper+'\n'+o.flare;
ok('6 critical alert (SAF-01) and baseline gaps appear in the letter, GP request and follow-up; the patient sheets show no differential, diagnosis names, scores or alert codes',
 crit(L)&&crit(G)&&crit(FU)&&!/differential|SAF-|score|working diagnosis|logMAR|\d+%/i.test(pat)&&!topDx.some(d=>pat.includes(d)),topDx.join(','));
// acknowledged -> moves to "acknowledged" (no longer an active item)
await p.click('#alertpanel .al[data-id="steroid-before-infection"] .al-top');await p.click('#alertpanel .al[data-id="steroid-before-infection"] .al-ack');
const FU2=await (async()=>{await outputs(p);return pick(p,'follow');})();
ok('6b once acknowledged in clinic, SAF-01 is listed as acknowledged, not as an active critical alert',!/! \[CRITICAL\] SAF-01/.test(FU2)&&/Acknowledged in clinic \(plan documented\): SAF-01/.test(FU2));

// 4 flare action plan
const FL=o.flare;
ok('4 flare plan: flare symptoms, same-day urgent list (severe pain, vision drop, white level, headache/nausea, trauma, chemical, fever while immunosuppressed), no "start leftover drops", empty personal-steps line, current treatment, infection and live-vaccine warning',
 /More pain or ache/.test(FL)&&/Light hurting your eyes/.test(FL)&&/More floaters/.test(FL)&&/bent or wavy/.test(FL)&&/GET HELP THE SAME DAY/.test(FL)&&/Severe eye pain/.test(FL)&&/A big drop in your vision/.test(FL)
 &&/A white level/.test(FL)&&/severe headache, or feeling or being sick, together with eye pain/.test(FL)&&/Any injury to the eye/.test(FL)&&/A chemical in the eye/.test(FL)&&/high temperature, chills or feeling very unwell while you take medicine that lowers your immunity/.test(FL)
 &&/Do not start any leftover steroid or antibiotic eye drops/.test(FL)&&!/\b(start|use|restart)\s+(your\s+)?(leftover|old|previous)/i.test(FL.replace(/Do not start any leftover[^\n]*/,''))
 &&/Your clinician’s personal steps: _{10,}/.test(FL)&&/Steroid drops, right eye: 4 times a day/.test(FL)&&/• Methotrexate/.test(FL)&&/“live” vaccine/.test(FL)&&/YOUR NEXT EYE APPOINTMENT: 24 Dec 2026/.test(FL),FL);
// the clinician can write a drop step in; it is kept (and saved) as typed
await pick(p,'flare');const FLe=FL.replace(/Your clinician’s personal steps: _+/,'Your clinician’s personal steps: start the dexamethasone drops 4 times a day and phone the clinic');
await p.fill('#otext',FLe);await p.click('[data-oact="save"]');
ok('4b a drop step appears only when the clinician writes it in; Save draft keeps it with the case',(await p.$eval('#otext',e=>e.value))===FLe&&(await p.evaluate(()=>OUT.flare.t))===FLe&&/Saved draft/.test(await p.textContent('#ostat')));
await ctx.close();

// 3 patient taper sheet = the taper planner exactly
[ctx,p]=await page();
await tab(p,'tx');await p.click('#calcwrap>summary');await p.click('details[data-card="taper"]>summary');
const cset=async(k,v)=>{const s=`details[data-card="taper"] [data-k="${k}"]`;if(await p.$eval(s,e=>e.tagName)==='SELECT')await p.selectOption(s,v);else{await p.fill(s,String(v));await p.$eval(s,e=>e.dispatchEvent(new Event('change',{bubbles:true})));}};
await outputs(p);const noTp=await pick(p,'taper'),noTpG=await p.textContent('#ogaps');
await tab(p,'tx');await cset('tp.date','2026-12-17');await cset('tp.tpl','standard');await cset('tp.start',40);
const plannerRows=await p.$$eval('.tprow',rs=>rs.map(r=>({d:r.querySelector('[data-f="d"]').value,n:r.querySelector('[data-f="n"]').value,t:r.querySelector('.tpo').textContent})));
const sheet=await (async()=>{await outputs(p);return pick(p,'taper');})();
let match=plannerRows.length===8;
plannerRows.forEach((r,i)=>{const m=r.t.match(/^(.+?) → (.+?) · (\d+) × 5 mg \+ ([\d.]+) × 1 mg a day/);if(!m){match=false;return;}
 const blk=(sheet.split('Step '+(i+1)+' — ')[1]||'').split('\nStep ')[0];
 const whole=Number(m[4])===Math.round(Number(m[4]));
 if(!blk.startsWith(m[1]+' to '+m[2]+' ('+r.n+' days)'))match=false;
 if(!blk.includes('Dose: '+r.d+' mg once a day'))match=false;
 if(whole){const n5=+m[3],n1=+m[4];if(!blk.includes(' tablets ('+n5+' × 5 mg + '+n1+' × 1 mg a day)')&&!blk.includes(' tablet ('+n5+' × 5 mg + '+n1+' × 1 mg a day)'))match=false;if(!blk.includes('Tablets each day: '+(n5+n1)+' ('))match=false;
  if(n5&&!blk.includes(n5+' (')&&!blk.includes(n5+' × 5 mg'))match=false;}
 else if(!/needs part of a tablet: \[how to take this dose — clinician to write\]/.test(blk))match=false;});
ok('3 taper sheet matches the taper planner exactly: 8 steps (40 → 7.5 mg), same dates, doses, tablets per dose and per day (12.5 and 7.5 mg flagged as part-tablet steps for the clinician to write)',
 match&&/Step 1 — Thu, 17 Dec 2026 to Wed, 23 Dec 2026 \(7 days\)\n   Dose: 40 mg once a day\n   Tablets for each dose: 8 \(eight\) × 5 mg tablets\n   Tablets each day: 8 \(eight\)/.test(sheet)&&/Starting dose: 40 mg a day, from Thu, 17 Dec 2026/.test(sheet),JSON.stringify(plannerRows)+'\n'+sheet.slice(0,1400));
ok('3b plain language, missed-dose wording, do-not-stop-suddenly + steroid card / sick-day prompt, side effects and urgent help, appointment placeholders; large print',
 /IF YOU MISS A DOSE/.test(sheet)&&/Never take 2 doses at once/.test(sheet)&&/Do not stop taking prednisolone suddenly/.test(sheet)&&/steroid card/.test(sheet)&&/Sick-day rules/.test(sheet)&&/SIDE EFFECTS TO WATCH FOR/.test(sheet)&&/Get urgent medical help/.test(sheet)
 &&/Next eye appointment: \[date\]/.test(sheet)&&!/\b(IOP|logMAR|mg\/kg|SUN|differential|HPA|adrenal insufficiency)\b/.test(sheet)&&(await p.$eval('#otext',e=>e.classList.contains('big')&&parseFloat(getComputedStyle(e).fontSize)>=16)));
ok('3c no taper set: the sheet says so and shows placeholders (and the clinician sees the gap outside the sheet)',/No reducing plan \(taper\) has been set up yet/.test(noTp)&&/\[from date\] to \[to date\]/.test(noTp)&&/No taper set in the taper planner/.test(noTpG));
// a dose edited on the planner flows into an untouched sheet
await tab(p,'tx');await p.fill('.tprow[data-i="0"] [data-f="d"]','45');await p.$eval('.tprow[data-i="0"] [data-f="d"]',e=>e.dispatchEvent(new Event('change',{bubbles:true})));
const sheet2=await (async()=>{await outputs(p);return pick(p,'taper');})();
ok('3d an untouched sheet follows the planner (step 1 edited to 45 mg → 9 × 5 mg tablets)',/Dose: 45 mg once a day\n   Tablets for each dose: 9 \(nine\) × 5 mg tablets/.test(sheet2));

// 7 copy, print / PDF; editing then resetting warns
await pick(p,'letter');const gen=await p.$eval('#otext',e=>e.value);
await p.evaluate(()=>navigator.clipboard.writeText('nothing yet'));
await p.click('[data-oact="copy"]');const c1=await conf(p),clip0=await p.evaluate(()=>navigator.clipboard.readText());
await p.click('[data-oact="docopy"]');await p.waitForTimeout(150);const clip1=(await p.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n');   // the Windows clipboard returns CRLF
const c1b=await conf(p);ok('7 Copy: the check appears first (nothing copied yet); "Checked — copy" copies the draft text exactly',/Before you copy or print, check/.test(c1)&&clip0==='nothing yet'&&clip1===gen&&/Copied/.test(c1b),[c1.slice(0,60),clip0,clip1.slice(0,60),gen.slice(0,60),c1b].join(' || '));
await p.click('[data-oact="print"]');const pr0=await p.evaluate(()=>window.__prints.length);
await p.click('[data-oact="doprint"]');const pr=await p.evaluate(()=>window.__prints);
await pick(p,'taper');await p.click('[data-oact="print"]');await p.click('[data-oact="doprint"]');const pr2=await p.evaluate(()=>window.__prints[1]);
// the print stylesheet shows only that output
await p.evaluate(()=>{document.body.classList.add('oprinting');});await p.emulateMedia({media:'print'});
const vis=await p.evaluate(()=>({main:getComputedStyle(document.querySelector('.layout')).display,tabs:getComputedStyle(document.querySelector('.tabs')).display,op:getComputedStyle(document.getElementById('oprint')).display,fs:parseFloat(getComputedStyle(document.getElementById('oprint')).fontSize)}));
await p.emulateMedia({media:'screen'});await p.evaluate(()=>{document.body.classList.remove('oprinting');});
ok('7b Print / PDF: never automatic; after the check window.print() is called once with only this draft (clinician: normal print; patient sheet: large print)',
 pr0===0&&pr.length===1&&/oprinting/.test(pr[0].cls)&&pr[0].text===gen&&!pr[0].big&&pr2.big&&/YOUR STEROID TABLET PLAN/.test(pr2.text)&&vis.main==='none'&&vis.tabs==='none'&&vis.op==='block'&&vis.fs>=20,JSON.stringify(vis));
await pick(p,'letter');await p.fill('#otext',gen+'\nEdited by the clinician.');const st1=await p.textContent('#ostat');
await p.click('[data-oact="reset"]');const c7=await conf(p),still=await p.$eval('#otext',e=>e.value);
await p.click('#oconf [data-oact="cancel"]');const kept=await p.$eval('#otext',e=>e.value);
// case data changes while the draft is edited: the edit is not overwritten
await tab(p,'visits');await p.click('[data-act="vadd"]');await outputs(p);const kept2=await pick(p,'letter');
await p.click('[data-oact="reset"]');await p.click('#oconf [data-oact="doreset"]');const fresh=await p.$eval('#otext',e=>e.value);
ok('7c edit → status "Edited: not saved"; Reset warns before losing edits (Keep my text keeps them; new case data never overwrites them); confirming makes a fresh draft from the case data',
 /Edited: not saved/.test(st1)&&/Your edits will be lost/.test(c7)&&still.endsWith('Edited by the clinician.')&&kept.endsWith('Edited by the clinician.')&&kept2.endsWith('Edited by the clinician.')
 &&!fresh.includes('Edited by the clinician.')&&/EXAMINATION \(17 Dec 2026\)/.test(fresh)&&/Generated from the case data/.test(await p.textContent('#ostat')),c7);
await ctx.close();

// 8 two cases: drafts never mix; export / import keeps saved drafts; old files without drafts still import; bad drafts are refused
[ctx,p]=await page();await name(p,'Owl');await outputs(p);await pick(p,'letter');
const owlTxt=(await p.$eval('#otext',e=>e.value))+'\nOwl letter edit.';await p.fill('#otext',owlTxt);await p.click('[data-oact="save"]');
await p.click('.controls button:text-is("New case")');await name(p,'Lark');await outputs(p);const larkLetter=await pick(p,'letter');
await pick(p,'flare');await p.fill('#otext','Lark flare note.');await p.click('[data-oact="save"]');
await openCase(p,'Owl');await outputs(p);const owlBack=await pick(p,'letter'),owlFlare=await pick(p,'flare');
await openCase(p,'Lark');await outputs(p);const larkBack=await pick(p,'letter'),larkFlare=await pick(p,'flare');
ok('8 switching cases: Owl keeps its saved letter, Lark gets a fresh letter and its own saved flare plan; nothing mixed',
 owlBack===owlTxt&&!/Owl letter edit/.test(larkLetter)&&!/Owl letter edit/.test(larkBack)&&larkFlare==='Lark flare note.'&&owlFlare!=='Lark flare note.'&&!/Lark flare/.test(owlFlare));
const aid=await p.evaluate(()=>CIDX.list.find(c=>c.name==='Owl').id);await tab(p,'cases');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click(`#clist [data-cact="export"][data-id="${aid}"]`)]);
const file=path.join(os.tmpdir(),'uv-p5-test-'+Date.now()+'.json');await dl.saveAs(file);const J=JSON.parse(fs.readFileSync(file,'utf8'));
await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp [data-imp="add"]');await p.click('#cimp [data-imp="add"]');await p.waitForTimeout(150);
const impName=await p.evaluate(()=>caseName());await outputs(p);const impLetter=await pick(p,'letter');
ok('8b export Owl → import as a new case: the saved draft comes back exactly',J.workup.out&&J.workup.out.letter.t===owlTxt&&impName==='Owl (2)'&&impLetter===owlTxt);
const old=JSON.parse(JSON.stringify(J));delete old.workup.out;fs.writeFileSync(file,JSON.stringify(old));
await tab(p,'cases');await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp [data-imp="add"]');await p.click('#cimp [data-imp="add"]');await p.waitForTimeout(150);
await outputs(p);const oldLetter=await pick(p,'letter');
const bad=JSON.parse(JSON.stringify(J));bad.workup.out={letter:{t:'x',at:'yesterday'},xx:{t:'y',at:'2026-12-17T10:00:00.000Z'}};fs.writeFileSync(file,JSON.stringify(bad));
await tab(p,'cases');const nBefore=await p.evaluate(()=>CIDX.list.length);await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp .vimpbox');const badMsg=await p.textContent('#cimp');
fs.unlinkSync(file);
ok('8c an older export without drafts still imports (drafts generated fresh); a file with invalid drafts is refused and nothing changes',
 /CLINIC LETTER — DRAFT/.test(oldLetter)&&!/Owl letter edit/.test(oldLetter)&&/Not imported: The saved output drafts in the file are not valid/.test(badMsg)&&(await p.evaluate(()=>CIDX.list.length))===nBefore,badMsg);
await p.reload();await p.waitForTimeout(300);await outputs(p);
ok('8d reload: the open case (imported from the old file) has no saved drafts, and none leak in from other cases',(await pick(p,'letter'))!==owlTxt&&!(await p.evaluate(()=>Object.keys(OUT).length)));
await openCase(p,'Owl');await outputs(p);ok('8e reload then reopen Owl: saved letter still there',(await pick(p,'letter'))===owlTxt);

// 9 identifier warning, placeholders stay placeholders, the made-up name is never written into a draft
await pick(p,'letter');const t9=await p.$eval('#otext',e=>e.value);
o=await allOut(p);o=await p.evaluate(()=>OGEN);
const phOK=Object.entries(o).every(([k,s])=>/\[Patient name\]/.test(s)&&!/\bOwl\b/.test(s))&&/\[DOB\]/.test(o.letter)&&/\[Hospital number\]/.test(o.gp)&&/\[GP name\]/.test(o.gp)&&/\[Clinic date\]/.test(o.flare)&&/\[Clinic phone\]/.test(o.flare);
await pick(p,'gp');await p.click('[data-oact="copy"]');const w9=await conf(p);await p.click('#oconf [data-oact="cancel"]');
await p.fill('#otext',o.gp.replace('[Hospital number]','943 476 5919'));await p.click('[data-oact="print"]');const w9b=await conf(p);const n9=await p.evaluate(()=>window.__prints.length);
await p.click('#oconf [data-oact="cancel"]');
ok('9 placeholders in every draft ([Patient name], [DOB], [Hospital number], [GP name], [Clinic date], [Clinic phone]), the made-up case name in none; the warning (identifiers, diagnosis certainty, doses, dates, recipient) comes before copy / print and names remaining placeholders',
 phOK&&/Identifiers:/.test(w9)&&/Diagnosis certainty:/.test(w9)&&/Doses:/.test(w9)&&/Dates:/.test(w9)&&/Recipient:/.test(w9)&&/Placeholders still in the text: \d+ \(e\.g\. \[/.test(w9)&&!/looks like an identifier/.test(w9));
ok('9b a typed identifier (NHS-style number) is flagged in the warning; nothing printed until confirmed',/looks like an identifier \(“943 476 5919”\)/.test(w9b)&&n9===0,w9b);
await ctx.close();

// widths: the Outputs page fits at phone, tablet and desktop; Summary keeps its content and its link
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,m);
 await add(p,'syssteroid');await tab(p,'summary');const sum=await p.textContent('#summaryout');await outputs(p);
 const g=await p.evaluate(()=>{const ta=document.getElementById('otext').getBoundingClientRect(),bs=[...document.querySelectorAll('#v-outputs .obtns button,#opick button')].map(b=>b.getBoundingClientRect());
  return {sw:document.documentElement.scrollWidth,iw:innerWidth,ta:ta.right<=innerWidth&&ta.width>200,bt:bs.every(r=>r.right<=innerWidth+0.5&&r.width>0),chip:(()=>{const r=document.querySelector('.tab.casechip').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})()};});
 ok(`widths ${w}px: no sideways scroll, text box and buttons fit, case name still pinned, Summary unchanged with the outputs link`,g.sw===g.iw&&g.ta&&g.bt&&g.chip&&/UVEITIS WORKUP — SUMMARY/.test(sum)&&/TREATMENT AND MONITORING PLAN/.test(sum),JSON.stringify(g));
 await ctx.close();}

console.log('ERRS',errs);if(errs.length)fails++;
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

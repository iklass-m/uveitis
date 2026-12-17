// Phase 6 absent vs not assessed (docs/phase6-absent-vs-not-assessed.md): acceptance tests 1–11 through the real UI, plus widths 375 / 800 / 1280.
// Test 12 = the other test files and the 20 + 8 Quick DDx cases (see HANDOVER.md). Run with the site served on :8765: node tests/phase6.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info&&!c?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const quick=async(p,t)=>{await tab(p,'quick');await p.fill('#qtext',t);await p.evaluate(()=>{quickAnalyse();buildSummary();});};
const sc=(p,d)=>p.evaluate(d=>{const r=computeScores().find(x=>x[0]===d);return r?Math.round(r[1]*1000)/1000:0;},d);
const rank=(p,d)=>p.evaluate(d=>computeScores().findIndex(x=>x[0]===d)+1,d);
const st=(p,k)=>p.evaluate(k=>computeEvidence().p6[k].st,k);
const box=p=>p.$eval('#qout',e=>{const x=e.querySelector('.p6box');return x?x.innerText:'';});
const against=(p,d)=>p.evaluate(d=>(computeEvidence().against[d]||[]).join(' · '),d);
const ans=async(p,id,a)=>{await tab(p,id[0]==='h'?'hx':'ros');await p.click(`#${id} .tbtn.${a}`);};
const absent=async(p,k)=>{const t=await p.evaluate(k=>P6K[k].ar[0]==='img'?'img':'exam',k);await tab(p,t);await p.click(`.eabs[data-f="${k}"]`);};
const keys=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
const lab=async(p,id,v)=>{await tab(p,'labs');await p.selectOption(`.fsel[data-id="${id}"]`,v);};
const addVisit=async p=>{await tab(p,'visits');await p.click('[data-act="vadd"]');};
const fill=async(p,e,o)=>{await tab(p,'visits');for(const [k,v] of Object.entries(o)){const s=`#vedit .vin[data-e="${e}"][data-f="${k}"]`;
 await p.$eval(s,el=>{const d=el.closest('details');if(d)d.open=true;});
 if(await p.$eval(s,el=>el.tagName)==='SELECT'){const val=await p.$eval(s,(el,pre)=>{const o=[...el.options].find(o=>o.value===pre||o.value.startsWith(pre+' '));return o?o.value:null;},String(v));
  if(val===null)throw new Error('no option '+v+' for '+k);await p.selectOption(s,val);}
 else{await p.fill(s,String(v));await p.$eval(s,x=>x.dispatchEvent(new Event('change',{bubbles:true})));}}};
let ctx,p;

// ---------- 1 vitritis: blank = no change and listed "not assessed"; explicit absent = posterior / infectious diagnoses lowered modestly, not excluded ----------
[ctx,p]=await page();
await quick(p,'focal retinitis next to a pigmented scar, peripheral necrotising retinitis, 70 yo');
const t0=await sc(p,'toxoplasma'),a0=await sc(p,'ARN'),l0=await sc(p,'lymphoma'),st0=await st(p,'vit');
const na1=await p.evaluate(()=>p6NA(computeEvidence(),'toxoplasma',6).map(f=>f.l).join('; '));
const q1=await p.$$eval('#qout .qrow',x=>x.slice(0,3).map(e=>e.textContent).join(' || '));
await absent(p,'vit');
const t1=await sc(p,'toxoplasma'),a1=await sc(p,'ARN'),l1=await sc(p,'lymphoma'),st1=await st(p,'vit'),ag1=await against(p,'toxoplasma');
await absent(p,'vit');   // tap again: back to not assessed
const t2=await sc(p,'toxoplasma');
await quick(p,'focal retinitis next to a pigmented scar, peripheral necrotising retinitis, 70 yo, no vitritis');
const t3=await sc(p,'toxoplasma'),st3=await st(p,'vit');
ok('1a blank vitritis: state "not assessed", listed under "Not yet assessed" for toxoplasmosis, scores as without the field',st0==='na'&&/Vitreous cells \/ haze/.test(na1)&&/Not yet assessed/.test(q1)&&t2===t0,[st0,na1,t0,t2].join(' | '));
ok('1b explicit "no vitritis" (Eye signs, Checked absent): toxoplasmosis, ARN and lymphoma lowered modestly (at most half), none excluded, "no vitritis" shown against',
 st1==='a'&&t1<t0&&t1>=t0*.5&&t1>0&&a1<a0&&a1>0&&l1<=l0&&l1>0&&/no vitritis/.test(ag1),[t0,t1,a0,a1,l0,l1].join(' '));
ok('1c typed "no vitritis" marks only vitritis absent and gives the same lowering as the Eye-signs control',st3==='a'&&t3===t1&&(await st(p,'ret'))==='p',t3+' vs '+t1);
await ctx.close();

// ---------- 2 "No back pain" lowers HLA-B27 slightly; a blank back-pain field does not ----------
[ctx,p]=await page();
await quick(p,'acute anterior uveitis, unilateral, fibrin, HLA-B27 positive');
const b0=await sc(p,'HLA-B27'),bs0=await st(p,'back');
await ans(p,'r1_0','no');const b1=await sc(p,'HLA-B27'),r1=await rank(p,'HLA-B27'),bs1=await st(p,'back');
const naOn=await p.$eval('#r1_0 .tbtn.na',e=>e.classList.contains('on')),noOn=await p.$eval('#r1_0 .tbtn.no',e=>e.classList.contains('on'));
await ans(p,'r1_0','na');const b2=await sc(p,'HLA-B27');
await quick(p,'acute anterior uveitis, unilateral, fibrin, HLA-B27 positive, no back pain');const b3=await sc(p,'HLA-B27');
ok('2 ROS "No" to inflammatory back pain lowers HLA-B27 slightly (still ranked first); "Not asked" (default) and blank leave it unchanged; typed "no back pain" the same',
 bs0==='na'&&bs1==='a'&&b1<b0&&b0-b1<=1&&r1===1&&noOn&&!naOn&&b2===b0&&b3===b1,[b0,b1,b2,b3,r1].join(' '));
await ctx.close();

// ---------- 3 negative IGRA lowers TB but TB stays visible with "does not exclude ocular TB" ----------
[ctx,p]=await page();
await quick(p,'bilateral granulomatous panuveitis, choroidal granuloma, from India');
const tb0=await sc(p,'TB');await lab(p,'igra','negative');const tb1=await sc(p,'TB');
await tab(p,'quick');const bx3=await box(p),ag3=await against(p,'TB');
ok('3 IGRA negative: TB lowered but still ranked and in the must-not-miss panel, worded "does not exclude ocular TB"',
 tb1<tb0&&tb1>0&&/Tuberculosis[^\n]*IGRA negative: less likely — does not exclude ocular TB/.test(bx3)&&/does not exclude ocular TB/.test(ag3),[tb0,tb1].join(' ')+' '+bx3.slice(0,300));
await ctx.close();

// ---------- 4 treponemal negative strongly lowers syphilis; RPR / VDRL alone does not clear the syphilis alert ----------
[ctx,p]=await page();
await quick(p,'bilateral placoid lesions, rash on palms');
await tab(p,'tx');await p.click('.txchip[data-t="syssteroid"]');
const s0=await sc(p,'syphilis');await lab(p,'rpr','non-reactive');
const s1=await sc(p,'syphilis'),k1=await keys(p),tr1=await p.$eval('#alertpanel .al[data-id="steroid-before-infection"] .al-tr',e=>e.textContent);
await tab(p,'quick');const bx4=await box(p);
await lab(p,'trep','non-reactive');const s2=await sc(p,'syphilis'),k2=await keys(p),tr2=await p.$eval('#alertpanel .al[data-id="steroid-before-infection"] .al-tr',e=>e.textContent).catch(()=>'');
await tab(p,'quick');const bx4b=await box(p);
ok('4a RPR / VDRL non-reactive alone: syphilis still ranked, the SAF-01 alert still asks for the syphilis screen, panel says it does not exclude syphilis',
 s1===s0&&s1>0&&k1.includes('steroid-before-infection:main')&&/syphilis screen not recorded negative/.test(tr1)&&/RPR \/ VDRL non-reactive alone does not exclude syphilis/.test(bx4),tr1);
ok('4b treponemal test non-reactive: syphilis strongly lowered (excluded only by the existing Results rule, reason shown); the alert no longer asks for syphilis',
 s2===0&&!/syphilis screen/.test(tr2)&&/Syphilis[^\n]*treponemal test non-reactive: excluded by the Results rule \(treponemal tests stay reactive for life/.test(bx4b),tr2+' | '+bx4b.slice(0,200));
await ctx.close();

// ---------- 5 normal ACE does not exclude sarcoid ----------
[ctx,p]=await page();
await quick(p,'bilateral granulomatous anterior uveitis, mutton-fat KP, iris nodules, cough');
const sa0=await sc(p,'sarcoid');await tab(p,'labs');await p.fill('.fnum[data-id="ace"]','40');await p.$eval('.fnum[data-id="ace"]',e=>e.dispatchEvent(new Event('input',{bubbles:true})));
const sa1=await sc(p,'sarcoid'),ra5=await rank(p,'sarcoid'),ag5=await against(p,'sarcoid');
ok('5 normal ACE: sarcoid lowered but still ranked, shown as "lowers but does not exclude"',sa1<sa0&&sa1>0&&ra5>0&&ra5<=3&&/ACE normal \(40 IU\/L\) — lowers but does not exclude/.test(ag5),[sa0,sa1,ra5,ag5].join(' | '));
await ctx.close();

// ---------- 6 retinal artery occlusion, hearing not assessed: prompt to check hearing / neurology for Susac; tap jumps there ----------
[ctx,p]=await page();
await quick(p,'branch retinal artery occlusion');
const bx6=await box(p);
await p.click('#qout .p6ask');await p.waitForTimeout(200);
const on6=await p.evaluate(()=>document.querySelector('.tab.on').dataset.v),fl6=await p.$eval('#r8_0',e=>{const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;});
await ans(p,'r8_0','no');await ans(p,'r9_2','no');await tab(p,'quick');const bx6b=await box(p),k6=await keys(p);
ok('6 arterial occlusion with hearing not assessed: "Ask/check next: hearing loss, tinnitus or vertigo, and new headache, confusion… because it separates Susac syndrome from …"; tapping opens Review of systems at the hearing question',
 /Ask\/check next: hearing loss, tinnitus or vertigo, and new headache, confusion or other neurology, because it separates Susac syndrome from /.test(bx6)&&on6==='ros'&&fl6,bx6.slice(0,240));
ok('6b once both are answered No the prompt moves on; Susac is lowered not excluded and the SAF-13 alert is not cleared by the absent answers',
 !/separates Susac syndrome/.test(bx6b)&&k6.includes('susac:ask')&&(await rank(p,'Susac'))>0,bx6b.slice(0,200)+' | '+k6.join(','));
await ctx.close();

// ---------- 7 red eye with pain / tenderness not assessed: prompt for them before episcleritis is favoured ----------
[ctx,p]=await page();
await addVisit(p);await fill(p,'R',{scRed:'sectoral',scHue:'bright red / salmon pink',scVis:'normal for this eye'});
await tab(p,'quick');const bx7=await box(p),r7e=await rank(p,'episcl'),r7s=await rank(p,'sclant');
const g7=await p.evaluate(()=>p3Analyse().sc.eyes.R.label);
await p.click('#qout .p6ask');await p.waitForTimeout(200);const on7=await p.evaluate(()=>document.querySelector('.tab.on').dataset.v);
await fill(p,'R',{scPain:'mild discomfort / irritation',scTend:'no'});await tab(p,'quick');const r7b=await rank(p,'episcl'),bx7b=await box(p);
ok('7 sectoral redness, pain and tenderness blank: prompt asks pain severity and tenderness first ("separates Anterior scleritis from Episcleritis"), episcleritis not favoured; tap opens the Visits pain field',
 /Ask\/check next: ask about pain severity \(deep, boring, waking at night\) and check globe tenderness, because it separates Anterior scleritis from Episcleritis/.test(bx7)&&r7s>0&&r7e>r7s&&/not yet assessed — check them before favouring episcleritis/.test(g7)&&on7==='visits',[r7e,r7s,g7].join(' | '));
ok('7b once mild pain and no tenderness are recorded, episcleritis is favoured and the prompt moves on',r7b===1&&!/pain severity/.test(bx7b),r7b);
await ctx.close();

// ---------- 8 conflicting entries: a conflict prompt, nothing cancelled silently ----------
[ctx,p]=await page();
await quick(p,'68 yo, vitritis, subretinal infiltrates');
const c0=await sc(p,'lymphoma');await absent(p,'vit');
const c1=await sc(p,'lymphoma'),st8=await st(p,'vit');await tab(p,'quick');const bx8=await box(p),side8=await p.$eval('#p6side',e=>e.innerText);
const sum8=await p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
ok('8 typed "vitritis" + Eye signs "no vitritis": conflict prompt in the differential and the Summary; the present finding is used (no lowering), not cancelled',
 st8==='c'&&c1===c0&&/Conflict: Vitreous cells \/ haze is recorded as present \(“vitritis” \(Quick DDx\)\) and as absent \(no vitritis \(recorded absent\) \(Eye signs\)\)\. Check and correct one; until then the present finding is used\./.test(bx8)&&/Conflict:/.test(side8)&&/CONFLICTING ENTRIES/.test(sum8),bx8.slice(0,300));
await ctx.close();

// ---------- 9 an old saved case opens with blanks as not assessed, no absent findings invented ----------
// written from another page of the same site, so the app never runs before the old save is in place (as in tests/cases.js)
[ctx,p]=await page();await p.goto('http://localhost:8765/sw.js');
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('uveitis-workup:v1',JSON.stringify({t:Date.now()-864e5,tab:'quick',yes:['r1_0'],no:[],chips:['0_0'],unit:{},num:{},sel:{},pb:{},sun:{},crit:[],
 txp:{d:[],start:'',bloods:''},ack:[],q:'bilateral granulomatous anterior uveitis',vis:{label:'Old Owl',seq:1,visits:[{id:'v1',n:1,date:'2026-11-01',R:{va:'6/9',cells:'2+ (16–25)',kp:'not assessed'},L:{}}]}}));});
await p.goto('http://localhost:8765/');await p.waitForTimeout(400);
const m9=await p.evaluate(()=>{const E=computeEvidence(),S=Object.values(E.p6);return {abs:S.filter(s=>s.st==='a').map(s=>s.f.k),pres:S.filter(s=>s.st==='p').map(s=>s.f.k).sort().join(','),
 denied:denied.size,ex:examAbs.size,na:document.querySelectorAll('.q .tbtn.na.on').length,q:document.querySelectorAll('.q').length,name:caseName(),
 sum:(buildSummary(),document.getElementById('summaryout').textContent)};});
// an old export (no Phase 6 fields) still imports; a file with an answer both Yes and No, or a sign both present and absent, is refused
const good={app:'uveitis-workup',kind:'case',version:1,visits:{label:'Old Export',seq:0,visits:[]},workup:{yes:['r3_0'],no:['r1_0'],chips:['2_0'],q:'hypopyon'}};
const bad1=JSON.parse(JSON.stringify(good));bad1.workup.no=['r3_0'];
const bad2=JSON.parse(JSON.stringify(good));bad2.workup.abs=['hyp'];
const imp=async o=>{await tab(p,'cases');await p.setInputFiles('#cfile',{name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(o))});await p.waitForTimeout(150);return p.$eval('#cimp',e=>e.innerText);};
const i1=await imp(bad1),i2=await imp(bad2),i0=await imp(good);
ok('9 old saved case (no Phase 6 fields): opens with its Yes answer and sign present, every other question "Not asked", nothing recorded absent, no absent list in the Summary',
 m9.abs.length===0&&m9.denied===0&&m9.ex===0&&m9.na===m9.q-1&&/back/.test(m9.pres)&&/kp/.test(m9.pres)&&m9.name==='Old Owl'&&!/IMPORTANT ABSENT FINDINGS/.test(m9.sum)&&/KEY FINDINGS NOT YET ASSESSED/.test(m9.sum),JSON.stringify(m9).slice(0,300));
ok('9b import: a file answering a question both Yes and No, or with a sign both present and absent, is refused; an old export without the new fields still imports',
 /answered both Yes and No/.test(i1)&&/recorded both present and absent/.test(i2)&&/Add it as a new case\?/.test(i0),[i1,i2,i0].map(x=>x.slice(0,90)).join(' | '));
await ctx.close();

// ---------- 10 right-eye absent finding does not change the left-eye record ----------
[ctx,p]=await page();
await addVisit(p);await fill(p,'R',{vcells:'0',hyp:'absent'});
const v10=await p.evaluate(()=>{const v=visLatest();return {R:v.R,L:v.L,E:computeEvidence().p6.vit.E,st:computeEvidence().p6.vit.st};});
await fill(p,'L',{vcells:'2+'});
const v10b=await p.evaluate(()=>{const v=visLatest(),E=computeEvidence();return {R:v.R.vcells,L:v.L.vcells,st:E.p6.vit.st,E:E.p6.vit.E,conf:p6Conflicts(E).length};});
ok('10 right eye "vitreous cells 0" / "no hypopyon": left-eye record untouched; left eye 2+ later = present (eye-specific, no conflict), right eye still recorded absent',
 v10.R.vcells==='0'&&v10.L.vcells===undefined&&v10.L.hyp===undefined&&v10.E.R==='a'&&!v10.E.L&&v10.st==='a'&&v10b.R==='0'&&v10b.L==='2+'&&v10b.st==='p'&&v10b.E.R==='a'&&v10b.E.L==='p'&&v10b.conf===0,JSON.stringify([v10,v10b]));
await ctx.close();

// ---------- 11 top diagnosis shows supports / against / not yet assessed; uncertainty wording when key discriminators missing ----------
[ctx,p]=await page(1280,900,false);
await quick(p,'acute anterior uveitis, unilateral, fibrin, HLA-B27 positive');await ans(p,'r1_0','no');await tab(p,'quick');
const r11=await p.$eval('#qout .qrow',e=>e.innerText),bx11=await box(p);
const sum11=await p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
ok('11 top diagnosis: Supports, Against ("no inflammatory back pain") and Not yet assessed; "Ranking is provisional — key findings not assessed" shown; one ask/check-next prompt',
 /HLA-B27/.test(r11)&&/Supports: /.test(r11)&&/Against: [^\n]*no inflammatory back pain/.test(r11)&&/Not yet assessed \(\d\)/.test(r11)&&/Ranking is provisional — key findings not assessed: /.test(bx11)&&(bx11.match(/Ask\/check next: /g)||[]).length===1,r11.slice(0,400)+' || '+bx11.slice(0,300));
ok('11b Summary lists important absent findings and key not-assessed items separately',/IMPORTANT ABSENT FINDINGS \(explicitly recorded\):\n  • Inflammatory back pain — absent: /.test(sum11)&&/KEY FINDINGS NOT YET ASSESSED/.test(sum11)&&/Ask\/check next: /.test(sum11),sum11.slice(sum11.indexOf('WORKING'),sum11.indexOf('WORKING')+600));
// Phase 5 clinician draft lists them too; patient sheets unchanged
await tab(p,'summary');await p.click('#v-summary button:has-text("Clinic outputs")');await p.waitForSelector('#v-outputs.on');
const let11=await p.$eval('#otext',e=>e.value);await p.click('#opick [data-ok="flare"]');const fl11=await p.$eval('#otext',e=>e.value);
ok('11c clinic letter: "Important absent findings" and "Key findings not yet assessed" in the diagnosis section; the patient flare sheet has neither',
 /Important absent findings \(explicitly recorded\): Inflammatory back pain — absent/.test(let11)&&/Key findings not yet assessed: /.test(let11)&&!/absent findings|not yet assessed/i.test(fl11),let11.slice(let11.indexOf('DIAGNOSIS'),let11.indexOf('DIAGNOSIS')+500));
await ctx.close();

// ---------- layout at 375 / 800 / 1280: no sideways scroll; Yes / No / Not asked tappable; details folded on the phone ----------
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,900,false]]){[ctx,p]=await page(w,h,m);
 await quick(p,'bilat AU, KPs mutton fat, no LBP, cough');
 const L=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,box:!!document.querySelector('#qout .p6box .p6ask'),qna:[...document.querySelectorAll('#qout .qna')].map(d=>d.open)}));
 await tab(p,'ros');const T=await p.$eval('#r1_0 .toggle',e=>[...e.children].map(b=>{const r=b.getBoundingClientRect();return [b.textContent,Math.round(r.width),Math.round(r.height),r.right<=innerWidth];}));
 const sw2=await p.evaluate(()=>document.documentElement.scrollWidth);
 await tab(p,'exam');const ab=await p.$eval('.eabs[data-f="hyp"]',e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right<=innerWidth;});const sw3=await p.evaluate(()=>document.documentElement.scrollWidth);
 await tab(p,'summary');const sw4=await p.evaluate(()=>document.documentElement.scrollWidth);
 ok(`layout ${w}px: no sideways scroll (Quick DDx, ROS, Eye signs, Summary), prompt shown, Yes / No / Not asked visible${m?' (≥40 px tall)':''}, "Checked, absent" chip visible, not-assessed lists ${w<700?'folded':'open'}`,
  L.sw===w&&sw2===w&&sw3===w&&sw4===w&&L.box&&T.length===3&&T.every(x=>x[3])&&T[2][0]==='Not asked'&&(!m||T.every(x=>x[2]>=40))&&ab&&L.qna.length>0&&L.qna.every(o=>o===(w>=700)),JSON.stringify([L,T,sw2,sw3,sw4]));
 await ctx.close();}

console.log('ERRS',errs);console.log(fails||errs.length?'FAILURES: '+fails:'ALL PASS');await b.close();})();

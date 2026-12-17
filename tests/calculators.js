// Calculator pack acceptance tests (docs/calculator-pack.md). Every test vector in the pack, asserted through the real UI
// on the Treatment tab, to the decimal places the pack gives. Run with the site served on :8765: node tests/calculators.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;const rows=[];
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const vec=(name,exp,got)=>{const pass=String(exp)===String(got);if(!pass)fails++;rows.push([name,exp,got,pass?'PASS':'FAIL']);};
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const openCalc=async(p,card)=>{await p.click('.tab[data-v="tx"]');if(!await p.$eval('#calcwrap',e=>e.open))await p.click('#calcwrap>summary');
 if(!await p.$eval(`details[data-card="${card}"]`,e=>e.open))await p.click(`details[data-card="${card}"]>summary`);};
// type into a calculator box, then commit it (Tab -> change), as a user would
const set=async(p,card,k,v)=>{const s=`details[data-card="${card}"] [data-k="${k}"]`;
 if(await p.$eval(s,e=>e.tagName)==='SELECT')await p.selectOption(s,v);else{await p.fill(s,String(v));await p.$eval(s,e=>e.dispatchEvent(new Event('change',{bubbles:true})));}};
const out=(p,o)=>p.$eval(`.cv[data-o="${o}"]`,e=>e.textContent.trim()).catch(()=>'(no result)');
const res=(p,id)=>p.$eval(`.cout[data-c="${id}"]`,e=>e.innerText).catch(()=>'');
let ctx,p;

// §1 steroid equivalence (BNF)
[ctx,p]=await page();await openCalc(p,'ster');
for(const [pred,exp] of [[40,{mp:'32',dex:'6',hc:'160',defl:'48'}],[30,{mp:'24',dex:'4.5',hc:'120'}],[7.5,{mp:'6',dex:'1.125',hc:'30'}],[5,{mp:'4',dex:'0.75',hc:'20'}]]){
 await set(p,'ster','st.from','pred');await set(p,'ster','st.dose',pred);
 for(const [k,v] of Object.entries(exp))vec(`§1 prednisolone ${pred} mg → ${({mp:'methylprednisolone',dex:'dexamethasone',hc:'hydrocortisone',defl:'deflazacort'})[k]}`,v,await out(p,'st.'+k));}
await set(p,'ster','st.from','mp');await set(p,'ster','st.dose',32);vec('§1 reverse: methylprednisolone 32 mg → prednisolone','40',await out(p,'st.pred'));
const s1=await res(p,'ster');
ok('§1 betamethasone discrepancy note, dexamethasone formulations listed separately, label + formula + source/date + 5 guide lines',
 /non-UK tables \(0\.6 mg/.test(s1)&&/sodium phosphate/.test(s1)&&/calculated — clinician to confirm/.test(s1)&&/Formula verified against .*BNF.* on 12 Dec 2026/.test(s1)&&['Next step','Why','What changes it','What not to miss','Senior check'].every(x=>s1.includes(x+':')));
await set(p,'ster','st.from','dex');await set(p,'ster','st.dose',6);const s1d=await res(p,'ster');
ok('§1 dexamethasone 6 mg (tablets) → sodium phosphate 7.8 mg, formulation flag shown',(await out(p,'st.dexsp'))==='7.8'&&/not the same mg/.test(s1d));
await set(p,'ster','st.from','pred');await set(p,'ster','st.dose',2000);ok('§1 implausible dose (2,000 mg prednisolone) stops, no result',/Stopped — no result/.test(await res(p,'ster'))&&!(await p.$('.cout[data-c="ster"] .cv')));
await ctx.close();

// §2 CKD-EPI 2021 and §3 Cockcroft–Gault
[ctx,p]=await page();await openCalc(p,'kid');
for(const [a,s,c,e] of [[40,'female',70,'96.6'],[40,'female',88,'73.4'],[65,'male',110,'64.3'],[65,'female',110,'48.1'],[80,'female',150,'30.2'],[30,'male',60,'128.3']]){
 await set(p,'kid','pt.age',a);await set(p,'kid','pt.sex',s);await set(p,'kid','pt.creat',c);vec(`§2 eGFR ${a} ${s[0].toUpperCase()} ${c} µmol/L`,e,await out(p,'egfr'));}
const r2=await res(p,'egfr');ok('§2 shows mg/dL too, units mL/min/1.73 m², source NKF/NIDDK 12 Dec 2026',/= 0\.68 mg\/dL/.test(r2)&&/mL\/min\/1\.73 m²/.test(r2)&&/National Kidney Foundation \/ NIDDK on 12 Dec 2026/.test(r2));
await set(p,'kid','pt.age',15);ok('§2 under 18 blocked',/Adults only/.test(await res(p,'egfr'))&&/Adults only/.test(await res(p,'crcl')));
await set(p,'kid','pt.age',40);await set(p,'kid','pt.creat',5);ok('§10 creatinine 5 µmol/L (implausible) stops the calculation',/Stopped — no result/.test(await res(p,'egfr')));
await set(p,'kid','pt.creat','');ok('§10 missing input = no result',/No result yet — enter: Serum creatinine/.test(await res(p,'egfr')));
await set(p,'kid','pt.age',40);await set(p,'kid','pt.sex','female');await set(p,'kid','pt.creat',70);await set(p,'kid','pt.wt',70);
ok('§3 weight choice is required: no CrCl until actual / ideal / adjusted is chosen',/No result yet — enter: Weight to use/.test(await res(p,'crcl')));
for(const [a,s,w,c,e] of [[40,'female',70,70,'104.4'],[65,'male',80,110,'67.0'],[65,'female',65,110,'46.3'],[80,'female',55,150,'23.0']]){
 await set(p,'kid','cg.w','actual');await set(p,'kid','pt.age',a);await set(p,'kid','pt.sex',s);await set(p,'kid','pt.wt',w);await set(p,'kid','pt.creat',c);vec(`§3 CrCl ${a} ${s[0].toUpperCase()} ${w} kg ${c} µmol/L (actual weight)`,e,await out(p,'crcl'));}
await set(p,'kid','cg.w','ideal');ok('§3 ideal weight needs height first',/enter: Height/.test(await res(p,'crcl')));
await set(p,'kid','pt.ht',165);const ibw=await out(p,'cg.wt');await set(p,'kid','cg.w','adjusted');const adj=await out(p,'cg.wt');
ok('§3 ideal (Devine, F 165 cm = 56.9 kg) and adjusted (56.9 + 0.4 × (55 − 56.9) = 56.1) shown with the result, with a flag that actual < ideal',ibw==='56.9'&&adj==='56.1'&&/not above ideal/.test(await res(p,'crcl')),ibw+' / '+adj);
await ctx.close();

// §4 BMI and BSA
[ctx,p]=await page();await openCalc(p,'bmi');
for(const [w,h,bm,bs] of [[70,170,'24.2','1.82'],[55,160,'21.5','1.56'],[90,175,'29.4','2.09']]){
 await set(p,'bmi','pt.wt',w);await set(p,'bmi','pt.ht',h);vec(`§4 ${w} kg ${h} cm → BMI`,bm,await out(p,'bmi'));vec(`§4 ${w} kg ${h} cm → BSA`,bs,await out(p,'bsa'));}
await ctx.close();

// §5 visual acuity
[ctx,p]=await page();await openCalc(p,'va');
for(const [d,lm,lt] of [[6,'0.00','85'],[9,'0.18','76'],[12,'0.30','70'],[18,'0.48','61'],[24,'0.60','55'],[36,'0.78','46'],[60,'1.00','35']]){
 await set(p,'va','va.den',d);vec(`§5 6/${d} → logMAR`,lm,await out(p,'va.lm'));vec(`§5 6/${d} → ETDRS letters (~)`,lt,await out(p,'va.let'));}
await set(p,'va','va.den',6);await set(p,'va','va.pcat','snellen');await set(p,'va','va.pden',12);
vec('§5 change 6/12 → 6/6: lines','3.0',await out(p,'va.lines'));vec('§5 change 6/12 → 6/6: letters','15',await out(p,'va.letters'));
await set(p,'va','va.cat','CF');const r5=await res(p,'va');
ok('§5 CF recorded as a category, never converted to logMAR; no change calculated',(await out(p,'va.cat'))==='CF'&&!(await p.$('.cv[data-o="va.lm"]'))&&/Change not calculated/.test(r5));
await ctx.close();

// §6 SUN activity
[ctx,p]=await page();await openCalc(p,'sun');
for(const [a,c,exp,extra] of [['3+','1+','Improved',null],['1+','0','Improved',null],['0.5+','0','Improved',['no','yes']],['2+','4+','Worsening',null],['3+','4+','Worsening',null]]){
 await set(p,'sun','sun.prev',a);await set(p,'sun','sun.now',c);const cls=await out(p,'sun.class');
 vec(`§6 ${a} → ${c}`,exp,cls.split(' ')[0]);
 if(extra){vec(`§6 ${a} → ${c}: two-step change?`,extra[0],await out(p,'sun.two'));vec(`§6 ${a} → ${c}: reaches inactive (grade 0)?`,extra[1],await out(p,'sun.inactive'));}}
await set(p,'sun','sun.prev','1+');await set(p,'sun','sun.now','0.5+');
ok('§6 0.5+ is not inactive; 1+ → 0.5+ is less than two steps; step count shown',(await out(p,'sun.inactive'))==='no'&&(await out(p,'sun.steps'))==='-1'&&/not inactive/.test(await res(p,'sun'))&&/Less than two steps/.test(await out(p,'sun.class')));
await ctx.close();

// §7 taper executor
[ctx,p]=await page();await openCalc(p,'taper');
const taper=async()=>[await out(p,'tp.days'),await out(p,'tp.cum')];
await set(p,'taper','tp.date','2026-12-14');
await set(p,'taper','tp.tpl','standard');await set(p,'taper','tp.start',60);let t=await taper();
vec('§7 standard from 60 mg, one week per dose: days','70',t[0]);vec('§7 standard from 60 mg: cumulative mg','1,890',t[1]);
const dates=await p.$eval('.tprow[data-i="0"] .tpo',e=>e.textContent);
await set(p,'taper','tp.start',40);t=await taper();
vec('§7 standard from 40 mg, one week per dose: days','56',t[0]);
vec('§7 standard from 40 mg: cumulative mg (pack says 1,190 — slip; 160 × 7 = 1,120)','1,120',t[1]);
await set(p,'taper','tp.tpl','rapid');await set(p,'taper','tp.start',60);t=await taper();
vec('§7 rapid from 60 mg, 2 days per dose: days','20',t[0]);vec('§7 rapid from 60 mg: cumulative mg','540',t[1]);
await set(p,'taper','tp.tpl','slow');t=await taper();ok('§7 slow template = every 2 weeks (60 mg start: 140 days, 3,780 mg)',t[0]==='140'&&t[1]==='3,780',t.join(' / '));
await set(p,'taper','tp.tpl','custom');while(await p.$('.tprow'))await p.click('.tprow .tpdel');
for(const [d,n] of [[40,14],[30,14],[20,14],[15,14],[10,14],[7.5,28]]){await p.click('[data-act="tpadd"]');const i=(await p.$$('.tprow')).length-1;
 await p.fill(`.tprow[data-i="${i}"] .tpin[data-f="d"]`,String(d));await p.fill(`.tprow[data-i="${i}"] .tpin[data-f="n"]`,String(n));}
await p.$eval('.tprow .tpin',e=>e.dispatchEvent(new Event('change',{bubbles:true})));t=await taper();
vec('§7 worked vector 40×14, 30×14, 20×14, 15×14, 10×14, 7.5×28: days','98',t[0]);vec('§7 worked vector: cumulative mg','1,820',t[1]);
const tab75=await out(p,'tp.tabs.5'),flag75=await p.$eval('.tprow[data-i="5"] .tpo',e=>e.textContent);
vec('§7 tablet test 7.5 mg/day → tablets a day','1 × 5 mg + 2.5 × 1 mg a day',tab75);
vec('§7 tablet test 7.5 mg/day → flagged as part-tablet, not rounded','flagged',/Part-tablet dose.*Not rounded/.test(flag75)?'flagged':'not flagged');
const r7=await res(p,'taper');
ok('§7 crossing 7.5 mg flagged (physiological range: slow down, adrenal counselling, steroid card / sick-day rules, senior check); dates shown; dispensing total excludes the part-tablet step',
 /At or below 7\.5 mg\/day \(physiological range\)/.test(flag75)&&/Mon, 14 Dec 2026 → Sun, 20 Dec 2026/.test(dates)&&(await out(p,'tp.t5'))==='322'&&(await out(p,'tp.t1'))==='0'&&(await out(p,'tp.part'))==='1'&&/needs part-tablets/.test(r7),
 [await out(p,'tp.t5'),await out(p,'tp.t1'),await out(p,'tp.part')].join('/'));
await p.fill('.tprow[data-i="5"] .tpin[data-f="d"]','5');await p.$eval('.tprow .tpin',e=>e.dispatchEvent(new Event('change',{bubbles:true})));
ok('§7 5 mg step flags both 7.5 and 5 mg crossings; whole tablets then count (1 × 5 mg × 28 = 28 more)',(await p.$$eval('.tprow[data-i="5"] .cflag',x=>x.length))===2&&(await out(p,'tp.t5'))==='350');
await p.fill('.tprow[data-i="0"] .tpin[data-f="d"]','150');ok('§10 taper step outside 0–100 mg/day stops',/Stopped — no result/.test(await res(p,'taper')));
await ctx.close();

// §8 GWC and IL-10/IL-6
[ctx,p]=await page();await openCalc(p,'ratio');
for(const [k,v] of [['gw.as',120],['gw.at',10],['gw.ss',8],['gw.st',2]])await set(p,'ratio',k,v);
vec('§8 GWC (120 ÷ 10) ÷ (8 ÷ 2)','3.0',await out(p,'gwc'));
await set(p,'ratio','il.10',400);await set(p,'ratio','il.6',100);const r8=await res(p,'il');
ok('§8 IL-10/IL-6 = 4.00, no hard-coded threshold until the lab cut-off is entered; then compared with it',(await out(p,'il'))==='4.00'&&/No universal threshold/.test(r8)&&!/above|below/.test(r8.split('Next step')[0]));
await set(p,'ratio','il.cut',1);ok('§8 lab cut-off 1 entered -> "above it"',/is above it/.test(await res(p,'il')));
await ctx.close();

// Clinic / Learn, pre-fill, Summary (original kept + latest), autosave, New patient, widths
[ctx,p]=await page();
await p.click('.tab[data-v="quick"]');await p.fill('#qtext','40 yo woman, bilateral');await p.evaluate(()=>quickAnalyse());
await p.click('.tab[data-v="labs"]');await p.fill('.fnum[data-id="creat"]','70');
await openCalc(p,'kid');
const pre=await p.evaluate(()=>['pt.age','pt.sex','pt.creat'].map(k=>document.querySelector(`details[data-card="kid"] [data-k="${k}"]`).value));
ok('pre-fill: age 40 + female from Quick DDx, creatinine 70 from Results; eGFR 96.6 shown and editable',pre.join(',')==='40,female,70'&&(await out(p,'egfr'))==='96.6'&&/from Results/.test(await p.textContent('details[data-card="kid"]')),pre.join(','));
const learnHidden=await p.$eval('.cout[data-c="egfr"] .clearn',e=>getComputedStyle(e).display==='none');
await p.click('.cmode button[data-m="learn"]');const learnShown=await p.$eval('.cout[data-c="egfr"] .clearn',e=>getComputedStyle(e).display!=='none'&&/How this number was worked out/.test(e.textContent));
await p.click('.cmode button[data-m="clinic"]');
ok('Clinic mode hides the reasoning; Learn shows it',learnHidden&&learnShown);
await set(p,'kid','pt.creat',88);
await p.click('.tab[data-v="summary"]');let sum=await p.textContent('#summaryout');
ok('Summary keeps the original eGFR (96.6) and shows the latest (73.4)',/CALCULATIONS[\s\S]*eGFR \(CKD-EPI 2021, creatinine\):\n\s+Original \([^)]*\): 96\.6 mL\/min\/1\.73 m²[^\n]*\n\s+Latest: 73\.4/.test(sum),sum.split('CALCULATIONS')[1]&&sum.split('CALCULATIONS')[1].slice(0,260));
await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);await openCalc(p,'kid');
const kept=await p.$eval('details[data-card="kid"] [data-k="pt.creat"]',e=>e.value);await p.click('.tab[data-v="summary"]');sum=await p.textContent('#summaryout');
ok('autosave: calculator inputs and the original result survive a reload',kept==='88'&&/Original \([^)]*\): 96\.6/.test(sum),kept);
await p.click('.controls button:text-is("New case")');await p.waitForTimeout(400);
const st=await p.evaluate(()=>({v:Object.keys(CALC.v).length,f:Object.keys(CALC.first).length,saved:snapEmpty(Object.assign(snapshot(),{vis:{label:'',seq:0,visits:[]}}))?null:1,sum:/CALCULATIONS/.test(document.getElementById('summaryout').textContent)}));
ok('New case starts with no calculator inputs and results',st.v===0&&st.f===0&&!st.saved&&!st.sum,JSON.stringify(st));
await ctx.close();
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,m);
 await p.click('.tab[data-v="tx"]');await p.click('#calcwrap>summary');for(const d of await p.$$('details.calc>summary'))await d.click();
 await p.click('.cmode button[data-m="learn"]');
 await set(p,'kid','pt.age',65);await set(p,'kid','pt.sex','male');await set(p,'kid','pt.creat',110);await set(p,'kid','cg.w','adjusted');await set(p,'kid','pt.wt',80);await set(p,'kid','pt.ht',175);
 await set(p,'taper','tp.start',60);await set(p,'ster','st.dose',40);await set(p,'va','va.den',12);
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w+' px: all calculators open in Learn mode, no horizontal scroll',sw===w,'scrollWidth '+sw);
 await p.click('.cmode button[data-m="clinic"]');await ctx.close();}

console.log('\nTEST VECTORS\n'+['Vector','Expected','Got','Result'].join(' | '));rows.forEach(r=>console.log(r.join(' | ')));
console.log('\nERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

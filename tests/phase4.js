// Phase 4 treatment and monitoring planner (docs/phase4-planner.md): acceptance tests 1–11 through the real UI, plus migration and widths.
// Test 12 = the other test files (see HANDOVER.md). Run with the site served on :8765: node tests/phase4.js
// "Today" is injected (window.UV_TODAY = 2026-12-17) so due / overdue dates are deterministic.
const {chromium}=require('playwright');const os=require('os'),path=require('path'),fs=require('fs');
const TODAY='2026-12-17';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 await ctx.addInitScript(t=>{window.UV_TODAY=t;},TODAY);const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const keys=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
const lastId=p=>p.evaluate(()=>PLAN.tx[PLAN.tx.length-1].id);
const add=async(p,k)=>{await tab(p,'tx');if(await p.$(`.txchip[data-t="${k}"]`))await p.click(`.txchip[data-t="${k}"]`);else await p.selectOption('#pladd',k);return lastId(p);};
const P=(id,f)=>`#pllist .pin[data-id="${id}"][data-f="${f}"]`;
const set=async(p,id,f,v)=>{const s=P(id,f),tag=await p.$eval(s,e=>e.tagName+':'+e.type);
 if(tag.startsWith('SELECT'))await p.selectOption(s,v);else if(tag.endsWith('checkbox')){if(await p.$eval(s,e=>e.checked)!==v)await p.click(s);}else await p.fill(s,String(v));};
const setAll=async(p,id,o)=>{for(const [f,v] of Object.entries(o))await set(p,id,f,v);};
const stat=(p,id)=>p.$eval(`.pl-stat[data-s="${id}"]`,e=>e.textContent);
const top=p=>p.$eval('#pltop',e=>e.textContent);
const yes=async(p,v,id)=>{await tab(p,v);await p.click(`#${id} .tbtn.yes`);};
let ctx,p;

// 1 methotrexate planned, syphilis / TB unknown -> baseline gaps and the infection-check alert
[ctx,p]=await page();
let id=await add(p,'mtx');await set(p,id,'st','planned');
const t1=await top(p),k1=await keys(p),base1=await p.$eval('#plbase summary',e=>e.textContent);
await tab(p,'labs');await p.selectOption('.fsel[data-id="trep"]','non-reactive');await tab(p,'tx');
const t1b=await top(p),auto1=await p.$eval('[data-ba="syph"]',e=>e.textContent);
ok('1 methotrexate planned + syphilis/TB unknown: baseline gaps (syphilis, TB, folic acid…) and SAF-01 infection check show; a Results entry fills that checklist item, with its source',
 /Baseline gaps \(\d+\)/.test(t1)&&/Syphilis treponemal test/.test(t1)&&/; TB\b/.test(t1)&&k1.includes('steroid-before-infection:main')&&/not recorded/.test(base1)
 &&!/Syphilis treponemal test/.test(t1b)&&/done \(Results: treponemal non-reactive\)/.test(auto1)&&/planned: baseline checklist first/.test(await stat(p,id)),[t1.slice(100,400),k1,base1,t1b.slice(100,400),auto1].join(' || '));
await ctx.close();

// 2 methotrexate start + last bloods -> default week-2 / monthly / 3-monthly next due date; editable
[ctx,p]=await page();
id=await add(p,'mtx');await setAll(p,id,{st:'current',chgT:'none',start:'2026-12-10',last:'2026-12-08'});const s2a=await stat(p,id);
await setAll(p,id,{start:'2026-11-20',last:'2026-12-05'});const s2b=await stat(p,id);
await setAll(p,id,{start:'2026-01-01',last:'2026-12-10'});const s2c=await stat(p,id);
await set(p,id,'ivl','28');const s2d=await stat(p,id);
await set(p,id,'due','2027-02-01');const s2e=await stat(p,id);
ok('2 methotrexate: week-2 check (24 Dec), then monthly (5 Jan 2027), then 3-monthly after 6 months (10 Mar 2027); a typed interval (28 days → 7 Jan 2027) or a team-set date (1 Feb 2027) overrides; labelled "check local / shared-care protocol"',
 /due in 7 days \(24 Dec 2026\)/.test(s2a)&&/next due 5 Jan 2027/.test(s2b)&&/next due 10 Mar 2027/.test(s2c)&&/next due 7 Jan 2027/.test(s2d)&&/next due 1 Feb 2027/.test(s2e)&&/check local \/ shared-care protocol/.test(s2c),[s2a,s2b,s2c,s2d,s2e].map(s=>s.slice(0,90)).join(' || '));
// 3 a dose increase resets to the early pattern
await setAll(p,id,{ivl:'',due:''});const s3a=await stat(p,id);
await setAll(p,id,{chgT:'increase',chg:'2026-12-12'});const s3b=await stat(p,id);
await set(p,id,'chgT','decrease');const s3c=await stat(p,id);
ok('3 dose increase on 12 Dec resets 3-monthly (10 Mar 2027) to the week-2 check after the increase (26 Dec 2026); a decrease does not',
 /next due 10 Mar 2027/.test(s3a)&&/due in 9 days \(26 Dec 2026\)/.test(s3b)&&/next due 10 Mar 2027/.test(s3c),s3b.slice(0,120));
await ctx.close();

// 4 ciclosporin: at least monthly unless a specialist interval is explicitly entered; BP / magnesium prompts
[ctx,p]=await page();
id=await add(p,'cni');await setAll(p,id,{st:'current',chgT:'none',start:'2026-12-01',last:'2026-12-10'});const s4a=await stat(p,id);
await set(p,id,'start','2026-06-01');const s4b=await stat(p,id);
await set(p,id,'ivl','91');const s4c=await stat(p,id);
await set(p,id,'spec',true);const s4d=await stat(p,id);
ok('4 ciclosporin: every 2 weeks until stable (24 Dec), then monthly (10 Jan 2027); 91 days typed stays monthly ("capped") until "specialist / local protocol" is ticked (11 Mar 2027); BP and magnesium prompted',
 /due in 7 days \(24 Dec 2026\)/.test(s4a)&&/next due 10 Jan 2027/.test(s4b)&&/next due 10 Jan 2027/.test(s4c)&&/capped/.test(s4c)&&/next due 11 Mar 2027/.test(s4d)&&/magnesium/.test(s4a)&&/\bBP\b/.test(s4a),s4c.slice(0,200));
await ctx.close();

// 5 biologic with no interval -> confirm specialist schedule, never overdue
[ctx,p]=await page();
id=await add(p,'ada');await setAll(p,id,{st:'current',chgT:'none',start:'2026-01-01',last:'2026-03-01'});
const s5=await stat(p,id),tx5=await p.$eval('#txpt',e=>e.innerText);
await tab(p,'summary');const sum5=await p.textContent('#summaryout');
ok('5 adalimumab, no interval entered: "confirm specialist monitoring schedule", "overdue" nowhere (planner, alerts or Summary)',
 /confirm specialist monitoring schedule/.test(s5)&&!/overdue/i.test(tx5)&&!/overdue/i.test(sum5)&&!/overdue/i.test(await p.evaluate(()=>document.body.innerText)),s5.slice(0,120));
await ctx.close();

// 6 prednisolone > 7.5 mg/day for > 3 months -> steroid-sparing discussion and steroid checks
[ctx,p]=await page();
id=await add(p,'syssteroid');await setAll(p,id,{st:'current',mgd:'7.5',start:'2026-08-01'});const s6a=await stat(p,id);
await set(p,id,'mgd','20');const s6b=await stat(p,id),t6=await top(p);
await set(p,id,'start','2026-11-01');const s6c=await stat(p,id);
ok('6 prednisolone 20 mg/day since 1 Aug (more than 3 months): steroid-sparing discussion prompted (also under "When to get help") with the steroid checks (BP, glucose, bone, IOP…); 7.5 mg/day, or under 3 months, does not prompt it',
 /discuss steroid-sparing treatment/.test(s6b)&&/steroid-sparing/.test(t6)&&/Steroid checks/.test(s6b)&&/bone protection/.test(s6b)&&/IOP/.test(s6b)&&!/discuss steroid-sparing/.test(s6a)&&!/discuss steroid-sparing/.test(s6c),s6b.slice(0,160));
await ctx.close();

// 7 pregnancy + methotrexate / mycophenolate -> existing teratogen alert (SAF-08)
for(const drug of ['mtx','mmf']){[ctx,p]=await page();
 await add(p,drug);await yes(p,'hx','h7_10');await p.selectOption('#h7_10 .clr[data-c="pregNow"]','yes');
 const k7=await keys(p);await tab(p,'tx');const t7=await top(p);
 ok('7 currently pregnant + '+(drug==='mtx'?'methotrexate':'mycophenolate')+' (added on the planner) fires the existing critical teratogen alert SAF-08; the planner lists it as urgent',k7.includes('pregnancy-teratogen:main')&&/SAF-08/.test(t7),k7.join(','));
 await ctx.close();}

// 8 overdue shows days overdue; due-soon within 14 days
[ctx,p]=await page();
id=await add(p,'mtx');await setAll(p,id,{st:'current',chgT:'none',start:'2026-01-01',last:'2026-08-01'});
const s8a=await stat(p,id),t8a=await top(p),k8=await keys(p);
await set(p,id,'last','2026-09-25');const s8b=await stat(p,id),t8b=await top(p),k8b=await keys(p);
ok('8 all known: last bloods 1 Aug (3-monthly) → "overdue by 46 days" at the top and SAF-10 "Monitoring overdue"; last bloods 25 Sep → "due in 8 days", no overdue alert',
 /overdue by 46 days \(due 1 Nov 2026\)/.test(s8a)&&/Due now \/ overdue/.test(t8a)&&/overdue by 46 days/.test(t8a)&&k8.includes('monitoring-not-recorded:overdue')
 &&/due in 8 days \(25 Dec 2026\)/.test(s8b)&&/due in 8 days/.test(t8b)&&!k8b.includes('monitoring-not-recorded:overdue'),k8.join(','));
// 9 pending result past its expected review date is flagged
await p.click('#plpend>summary');await p.click('[data-pact="padd"]');
const pid=await p.evaluate(()=>PLAN.pend[0].id);const Q=f=>`#plpend .ppd[data-id="${pid}"][data-f="${f}"]`;
await p.fill(Q('test'),'IGRA');await p.fill(Q('ord'),'2026-12-01');await p.fill(Q('rev'),'2026-12-10');await p.fill(Q('own'),'uveitis nurse');
const ps9=await p.textContent(`[data-ps="${pid}"]`),t9=await top(p),sum9=await p.textContent('#plpend summary');
await p.fill(Q('rev'),'2026-12-20');const ps9b=await p.textContent(`[data-ps="${pid}"]`);
await p.fill(Q('rev'),'2026-12-10');
ok('9 pending IGRA, expected review 10 Dec: flagged "past its expected review date by 7 days" in the list, at the top and in the section heading; a future review date is not flagged',
 /past its expected review date by 7 days/.test(ps9)&&/IGRA: past its expected review date/.test(t9)&&/1 past the review date/.test(sum9)&&/review by 20 Dec 2026/.test(ps9b),ps9);
// 11 Summary
await tab(p,'visits');await p.click('[data-act="vadd"]');await p.fill('#vedit .vin[data-f="date"]','2026-12-10');await p.$eval('#vedit .vin[data-f="date"]',el=>el.dispatchEvent(new Event('change',{bubbles:true})));
await p.selectOption('#vedit .vin[data-e="R"][data-f="rev"]','2 weeks');
await tab(p,'summary');const sum=await p.textContent('#summaryout');
ok('11 Summary has the plan: treatment, baseline gaps, due/overdue checks, pending results, next monitoring and next eye review dates, escalation plan',
 /TREATMENT AND MONITORING PLAN/.test(sum)&&/• Methotrexate — current/.test(sum)&&/Baseline gaps \(\d+\):/.test(sum)&&/Due now \/ overdue checks:[\s\S]*Methotrexate monitoring bloods/.test(sum)
 &&/Pending results:[\s\S]*IGRA — ordered 2026-12-01 — owner uveitis nurse — past its expected review date by 7 days/.test(sum)&&/Next monitoring date: 25 Dec 2026/.test(sum)&&/Next eye review date: 24 Dec 2026 \(from the 10 Dec 2026 visit: review in 2 weeks\)/.test(sum),
 (sum.match(/TREATMENT AND MONITORING PLAN[\s\S]*?Next eye review date[^\n]*/)||[''])[0].slice(0,400));
await ctx.close();

// 10 two saved cases: no mixing; export / import preserves the planner exactly
[ctx,p]=await page();
const name=async n=>{await tab(p,'cases');await p.fill('#cname',n);await p.$eval('#cname',el=>el.dispatchEvent(new Event('change',{bubbles:true})));};
const plan=()=>p.evaluate(()=>JSON.stringify(PLAN));
await name('Owl');id=await add(p,'mtx');await setAll(p,id,{st:'current',chgT:'none',start:'2026-01-01',last:'2026-08-01',dose:'15 mg weekly',own:'rheumatology'});
await p.click('#plpend>summary');await p.click('[data-pact="padd"]');await p.fill('#plpend .ppd[data-f="test"]','Hepatitis B');
await p.click('#plbase>summary');await p.selectOption('#plbase .pb4[data-k="hep"]','na');
const A=await plan(),Atop=await top(p);
await p.click('.controls button:text-is("New case")');await name('Lark');id=await add(p,'ada');await set(p,id,'st','planned');
const B=await plan(),Btop=await top(p);
const open=async n=>{await tab(p,'cases');const cid=await p.evaluate(n=>CIDX.list.find(c=>c.name===n).id,n);await p.click(`#clist [data-cact="open"][data-id="${cid}"]`);await p.waitForTimeout(100);};
await open('Owl');const A2=await plan(),A2top=await top(p),A2tx=await p.evaluate(()=>Object.keys(TXP.d).join(','));
await open('Lark');const B2=await plan(),B2tx=await p.evaluate(()=>Object.keys(TXP.d).join(','));
ok('10 switching cases: Owl keeps only methotrexate (+ its pending test and checklist), Lark only adalimumab; nothing mixed after switching back and forth',
 A2===A&&B2===B&&A2top===Atop&&A2tx==='mtx'&&B2tx==='bio'&&!/Adalimumab/.test(A2top)&&!/Methotrexate/.test(Btop),[A2===A,B2===B,A2top===Atop,A2top.slice(0,300),Atop.slice(0,300)].join(' || '));
const aid=await p.evaluate(()=>CIDX.list.find(c=>c.name==='Owl').id);await tab(p,'cases');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click(`#clist [data-cact="export"][data-id="${aid}"]`)]);
const file=path.join(os.tmpdir(),'uv-p4-test-'+Date.now()+'.json');await dl.saveAs(file);
const inFile=JSON.parse(fs.readFileSync(file,'utf8')).workup.plan;
await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp [data-imp="add"]');await p.click('#cimp [data-imp="add"]');await p.waitForTimeout(150);
const imp=await plan();fs.unlinkSync(file);
ok('10b export Owl → import as a new case: the planner (entries, dates, pending test, checklist answer) is identical',imp===A&&JSON.stringify(inFile)===A&&(await p.evaluate(()=>caseName()))==='Owl (2)');
await p.reload();await p.waitForTimeout(300);
ok('10c reload: the open case keeps its planner',(await plan())===A);
await ctx.close();

// migration: a case saved before Phase 4 (treatment ticks + dates) becomes planner entries, nothing lost
ctx=await b.newContext({viewport:{width:375,height:740}});await ctx.addInitScript(t=>{window.UV_TODAY=t;},TODAY);p=await ctx.newPage();p.on('pageerror',e=>errs.push('mig: '+e.message));
await p.goto('http://localhost:8765/sw.js');
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('uveitis-workup:cases:v1',JSON.stringify({v:1,cur:'c1',seq:1,list:[{id:'c1',name:'Old',created:1,opened:1}]}));
 localStorage.setItem('uveitis-workup:case:c1',JSON.stringify({t:Date.now(),tab:'tx',yes:[],no:[],chips:[],unit:{},num:{},sel:{},pb:{},sun:{},crit:[],
 txp:{d:['mtx','cni','topsteroid'],start:'2026-10-01',bloods:'2026-11-20'},ack:[],clr:{baselineDone:true,team:'uveitis clinic'},calc:{},pbf:[],q:'',vis:{label:'Old',seq:0,visits:[]}}));});
await p.goto('http://localhost:8765/');await p.waitForTimeout(300);
const m=await p.evaluate(()=>({tx:Object.keys(TXP.d).sort().join(','),e:PLAN.tx.map(t=>t.drug+':'+t.st+':'+t.start+':'+t.last).join(','),note:PLAN.tx[0].note,clr:CLR.baselineDone+'/'+CLR.team,al:[...document.querySelectorAll('#alertpanel .al')].map(e=>e.dataset.id).join(',')}));
ok('migration: old ticks (methotrexate, ciclosporin/tacrolimus, topical steroid) + dates become planner entries (status "to confirm", start and last bloods kept, a confirm note); baseline tick and team kept; alerts still fire',
 m.tx==='cni,mtx,topsteroid'&&m.e==='mtx::2026-10-01:2026-11-20,cni::2026-10-01:2026-11-20,topsteroid::2026-10-01:'&&/confirm the status, dose and dates/.test(m.note)&&m.clr==='true/uveitis clinic'&&/steroid-before-infection/.test(m.al),JSON.stringify(m));
await ctx.close();

// latest visit feeds the planner; widths: no sideways scroll on phone, tablet, desktop with the planner full
for(const [w,h,mb] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,mb);
 await tab(p,'visits');await p.click('[data-act="vadd"]');await p.fill('#vedit .vin[data-e="R"][data-f="iop"]','30');await p.selectOption('#vedit .vin[data-e="R"][data-f="act"]','worsening');
 for(const k of ['topsteroid','syssteroid','mtx','cni','ada','hcq','jak','amx']){const i=await add(p,k);await set(p,i,'st','current');}
 await p.click('#plbase>summary');await p.click('#plpend>summary');await p.click('[data-pact="padd"]');await p.click('#plmon>summary');await p.click('[data-pact="madd"]');
 const t=await top(p),sw=await p.evaluate(()=>document.documentElement.scrollWidth);
 ok(`${w} px: Treatment tab with 8 entries, checklist, pending and log open: no sideways scroll; latest visit IOP 30 on steroid and worsening activity prompt senior / urgent help`,
  sw===w&&/IOP 30 mmHg right eye on steroid/.test(t)&&/Urgent: Activity worsening right eye despite treatment/.test(t),'scrollWidth '+sw);
 await ctx.close();}

console.log('ERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

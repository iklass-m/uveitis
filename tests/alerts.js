// Safety-alert acceptance tests. Run with the site served on :8765 (see HANDOVER.md): node tests/alerts.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const ids=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.id));
const keys=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
const trig=(p,id)=>p.$eval(`#alertpanel .al[data-id="${id}"] .al-tr`,e=>e.textContent).catch(()=>'');
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const chip=async(p,v,t)=>{await tab(p,v);await p.click(`#v-${v} .echip:text-is("${t}")`);};
const yes=async(p,v,id)=>{await tab(p,v);await p.click(`#${id} .tbtn.yes`);};
const quick=async(p,t)=>{await tab(p,'quick');await p.fill('#qtext',t);await p.evaluate(()=>{quickAnalyse();buildSummary();});};
const sel=(p,id,v)=>p.selectOption(`.fsel[data-id="${id}"]`,v);
// checkboxes inside an alert are re-drawn when ticked, so click (not setChecked) and only when the state differs
const clr=async(p,scope,k,v)=>{const s=`${scope} .clr[data-c="${k}"]`;
 if(typeof v!=='boolean')return p.selectOption(s,v);
 if(await p.$eval(s,e=>e.checked)!==v)await p.click(s);};
const open=async(p,id)=>{if(!await p.$(`#alertpanel .al[data-id="${id}"].open`))await p.click(`#alertpanel .al[data-id="${id}"] .al-top`);};
const tx=async(p,k)=>{await tab(p,'tx');await p.click(`.txchip[data-t="${k}"]`);};
let ctx,p;

// 1 retinitis sign in Eye signs, Quick DDx empty; cover started -> sampling reminder; sampling recorded -> gone
[ctx,p]=await page();
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
ok('1 retinitis (SAF-02) from Eye signs, Quick DDx empty',(await keys(p)).includes('retinitis:main')&&(await p.inputValue('#qtext'))==='',await trig(p,'retinitis'));
let vis=true;for(const v of ['quick','hx','ros','img','invest','labs','tx','crit','summary']){await tab(p,v);if(!await p.isVisible('#alertpanel .al[data-id="retinitis"]'))vis=false;}
ok('1b alert panel visible on every tab',vis);
await open(p,'retinitis');await clr(p,'#alertpanel','abxStarted',true);const r1=await keys(p);
await open(p,'retinitis');await clr(p,'#alertpanel','sampling',true);
ok('1c cover started -> sampling reminder; sampling recorded -> cleared',r1.includes('retinitis:sampling')&&!(await ids(p)).includes('retinitis'));
await ctx.close();

// 2 recent surgery + pain + hypopyon -> SAF-03; timing unknown -> confirm-timing variant
[ctx,p]=await page();
await yes(p,'hx','h5_0');await clr(p,'#h5_0','procTiming','within 6 weeks');
const e0=(await ids(p)).includes('endophthalmitis');
await yes(p,'hx','h1_0');await chip(p,'exam','Hypopyon — mobile, painless');
ok('2 surgery within 6 weeks + pain + hypopyon fires SAF-03',!e0&&(await keys(p)).includes('endophthalmitis:main'),await trig(p,'endophthalmitis'));
await tab(p,'hx');await clr(p,'#h5_0','procTiming','unknown');const t2=await keys(p);
await clr(p,'#h5_0','procTiming','longer ago');const t3=await keys(p);
ok('2b timing unknown -> "Confirm procedure timing now"; longer than 6 weeks alone does NOT clear it',t2.includes('endophthalmitis:timing')&&t3.includes('endophthalmitis:timing'));
await open(p,'endophthalmitis');await clr(p,'#alertpanel','endoAssessed',true);const t4=await keys(p);
await yes(p,'hx','h1_4');const t5=await keys(p);const tick5=await p.evaluate(()=>CLR.endoAssessed);
ok('2d B4 "Senior assessed…" tick downgrades SAF-03 to a warning; a new finding re-expands it to critical and unticks',
 t4.includes('endophthalmitis:assessed')&&t5.includes('endophthalmitis:timing')&&!tick5,t4.join(','));
await ctx.close();
[ctx,p]=await page();
await yes(p,'hx','h5_0');await clr(p,'#h5_0','procTiming','within 6 weeks');
await chip(p,'exam','Heavy fibrin / plasmoid aqueous');const f1=await keys(p);
await chip(p,'exam','Heavy fibrin / plasmoid aqueous');await p.selectOption('.gsel[data-k="flare"]',{index:5});const f2=(await ids(p)).includes('endophthalmitis');
await p.selectOption('.gsel[data-k="haze"]',{index:4});const f3=await keys(p);
ok('2e B4 recent procedure + heavy fibrin -> fibrin/TASS variant; AC flare 4+ alone does not fire; flare 4+ with poor fundus view (haze 3+) does',
 f1.includes('endophthalmitis:fibrin')&&!f2&&f3.includes('endophthalmitis:main'),f3.join(','));
await ctx.close();
[ctx,p]=await page();
await quick(p,'post-op, painful, hypopyon');const q2=(await ids(p)).includes('endophthalmitis');
await quick(p,'post-op, acute anterior uveitis');
ok('2c Quick DDx post-op + painful + hypopyon fires; post-op + "acute" without explicit pain does not',q2&&!(await ids(p)).includes('endophthalmitis'));
await ctx.close();

// 3 age 50 or over + vitritis -> lymphoma
[ctx,p]=await page();
await quick(p,'68 yo');const l0=(await ids(p)).includes('lymphoma');
await chip(p,'exam',"Heavy vitritis 'out of proportion'");
ok('3 age 68 (Quick DDx) + heavy vitritis (Eye signs) fires SAF-04',!l0&&(await ids(p)).includes('lymphoma'),await trig(p,'lymphoma'));
await ctx.close();
[ctx,p]=await page();
await quick(p,'50 yo, vitritis');const l50=(await ids(p)).includes('lymphoma');
await quick(p,'49 yo, vitritis');
ok('3a age exactly 50 + vitritis fires SAF-04; 49 does not',l50&&!(await ids(p)).includes('lymphoma'));
await quick(p,'');await tab(p,'invest');await p.selectOption('.pbsel[data-k="age"]','older');
await tab(p,'exam');await p.selectOption('.gsel[data-k="haze"]',{index:3});
const l1=(await ids(p)).includes('lymphoma');
await p.selectOption('.gsel[data-k="haze"]',{index:1});
ok('3b age band >50 + vitreous haze 1+ fires; haze 0 does not',l1&&!(await ids(p)).includes('lymphoma'));
await quick(p,'no vitritis');
ok('3c negated "no vitritis" does not fire',!(await ids(p)).includes('lymphoma'));
await ctx.close();

// 4 SAF-01 infection check
[ctx,p]=await page();
await tx(p,'syssteroid');const s0=(await keys(p)).includes('steroid-before-infection:main');
await tab(p,'labs');await sel(p,'trep','non-reactive');const s1=(await ids(p)).includes('steroid-before-infection');
await sel(p,'igra','negative');const s2=(await ids(p)).includes('steroid-before-infection');
ok('4 systemic steroid + unknown syphilis/TB fires; negative treponemal alone keeps it; + negative IGRA clears it',s0&&s1&&!s2);
await sel(p,'igra','indeterminate');const s3=(await ids(p)).includes('steroid-before-infection');
ok('4a indeterminate IGRA: SAF-01 remains',s3,await trig(p,'steroid-before-infection'));
await sel(p,'igra','not done');await sel(p,'tst','1–4 mm');const s4=(await ids(p)).includes('steroid-before-infection');
await clr(p,'#v-labs','tstNeg',true);
ok('4b TST 1–4 mm alone does not clear; "TST interpreted as negative by clinician" does',s4&&!(await ids(p)).includes('steroid-before-infection'));
await clr(p,'#v-labs','tstNeg',false);await sel(p,'trep','not done');await sel(p,'rpr','non-reactive');await sel(p,'igra','negative');
ok('4c RPR non-reactive + IGRA negative does NOT clear (treponemal test needed)',(await ids(p)).includes('steroid-before-infection'));
await sel(p,'rpr','not done');await sel(p,'igra','not done');
await tx(p,'syssteroid');await tx(p,'topsteroid');
ok('4d topical steroid alone does not fire it',!(await ids(p)).includes('steroid-before-infection'));
await ctx.close();
[ctx,p]=await page();
await yes(p,'hx','h3_2');await tab(p,'labs');await sel(p,'trep','reactive');
const k5=await keys(p);await open(p,'steroid-before-infection');
const noAckBtn=!(await p.$('#alertpanel .al[data-id="steroid-before-infection"] .al-ack'));
await sel(p,'igra','negative');const k6=await keys(p);
ok('4e positive syphilis screen + already immunosuppressed -> critical positive-screen alert, no acknowledge; negative IGRA does not clear it',
 k5.includes('steroid-before-infection:positive')&&noAckBtn&&k6.includes('steroid-before-infection:positive'));
await open(p,'steroid-before-infection');await clr(p,'#alertpanel','posPlan',true);const k7=await keys(p);
await open(p,'steroid-before-infection');const noAck7=!(await p.$('#alertpanel .al[data-id="steroid-before-infection"] .al-ack'));
await tx(p,'mtx');const k8=await keys(p);const tick8=await p.evaluate(()=>CLR.posPlan);
ok('4f B1 "Senior/specialist plan agreed (documented)" -> visible warning (never cleared, no acknowledge); newly ticked drug -> back to critical, tick undone',
 k7.includes('steroid-before-infection:positiveAgreed')&&noAck7&&k8.includes('steroid-before-infection:positive')&&!tick8,k7.join(','));
await ctx.close();

// B5 typed drug names only prompt
[ctx,p]=await page();
await quick(p,'on methotrexate');const m1=await keys(p);
await quick(p,'stopped pred, previous methotrexate, no steroid');const m2=await ids(p);
await quick(p,'on methotrexate');await tx(p,'mtx');const m3=await ids(p);
ok('B5 typed "on methotrexate" -> only the "possible treatment mentioned" prompt (no SAF-01); stopped/previous/negated mentions -> nothing; ticking it on Treatment -> prompt gone, SAF-01 fires',
 m1.includes('treatment-mentioned:main')&&!m1.some(k=>/steroid-before|pregnancy|live-vaccine/.test(k))&&m2.length===0&&!m3.includes('treatment-mentioned')&&m3.includes('steroid-before-infection'),m1.join(','));
await ctx.close();

// 5 raised IOP fires; normal IOP does not
[ctx,p]=await page();
await chip(p,'exam','Raised IOP with the uveitis');
ok('5 raised IOP (Eye signs) fires SAF-07',(await ids(p)).includes('iop'));
await ctx.close();
[ctx,p]=await page();
await quick(p,'IOP 16, normal IOP');const i0=(await ids(p)).includes('iop');
await quick(p,'IOP 28');const i1=(await ids(p)).includes('iop');
await tx(p,'topsteroid');
ok('5b IOP 16 / "normal IOP" does not fire; IOP 28 does; steroid listed in the trigger',!i0&&i1&&/steroid/i.test(await trig(p,'iop')));
await ctx.close();

// 6 same trigger in two tabs -> one alert
[ctx,p]=await page();
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
await tab(p,'invest');await p.click('.pbchip[data-f="retinitis"]');
await chip(p,'exam','Raised IOP with the uveitis');await quick(p,'retinitis, raised IOP');
const a6=await ids(p),t6=await trig(p,'retinitis');
ok('6 retinitis from Eye signs + Quick DDx + panel flag, IOP from Eye signs + Quick DDx: one alert each',a6.filter(x=>x==='retinitis').length===1&&a6.filter(x=>x==='iop').length===1&&/Eye signs/.test(t6)&&/Quick DDx/.test(t6)&&/Investigations/.test(t6),t6);
await ctx.close();

// 7 acknowledge: stored with the case, dropped when the trigger goes, cleared by New patient
[ctx,p]=await page();
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
await open(p,'retinitis');
const parts=await p.$$eval('#alertpanel .al[data-id="retinitis"] .al-sec b',x=>x.map(e=>e.textContent));
await p.click('#alertpanel .al[data-id="retinitis"] .al-ack');
const acked=await p.$eval('#alertpanel .al[data-id="retinitis"]',e=>e.classList.contains('ack'));
await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);
const ackReload=await p.$eval('#alertpanel .al[data-id="retinitis"]',e=>e.classList.contains('ack')).catch(()=>false);
await tab(p,'summary');const sum=await p.textContent('#summaryout');
ok('7a expanded alert shows the five parts; acknowledge greys it; survives reload; Summary lists it',parts.length>=5&&acked&&ackReload&&/SAFETY ALERTS:[\s\S]*SAF-02[^\n]*— acknowledged/.test(sum),parts.join('/'));
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');const gone=(await ids(p)).length===0;
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
const reAck=await p.$eval('#alertpanel .al[data-id="retinitis"]',e=>e.classList.contains('ack'));
ok('7b trigger removed -> alert gone and its acknowledgement dropped',gone&&!reAck);
await open(p,'retinitis');await p.click('#alertpanel .al[data-id="retinitis"] .al-ack');
await tx(p,'mtx');await yes(p,'hx','h4_2');await clr(p,'#h4_2','vacType','unknown');
await p.click('.controls button:text-is("New case")');await p.waitForTimeout(400);
const st=await p.evaluate(()=>({n:document.querySelectorAll('#alertpanel .al').length,ack:alertAck.size,tx:Object.keys(TXP.d).length,clr:CLR.vacType,bar:document.getElementById('alertbar').classList.contains('on'),saved:snapEmpty(Object.assign(snapshot(),{vis:{label:'',seq:0,visits:[]}}))?null:1}));
await p.reload();await p.waitForTimeout(300);
ok('7 New case starts blank: alerts, acknowledgements, treatment and clarifiers',st.n===0&&st.ack===0&&st.tx===0&&st.clr===''&&!st.bar&&!st.saved&&(await ids(p)).length===0,JSON.stringify(st));
await ctx.close();

// 8 pregnancy (SAF-08)
[ctx,p]=await page();
await tx(p,'mtx');await yes(p,'hx','h7_10');const pc=await keys(p);
await clr(p,'#h7_10','pregNow','no');const pn=(await ids(p)).includes('pregnancy-teratogen');
await clr(p,'#h7_10','pregNow','yes');const py=await keys(p);
await open(p,'pregnancy-teratogen');await clr(p,'#alertpanel','pregPlan',true);const ps=await keys(p);
await tab(p,'summary');const sum8=await p.textContent('#summaryout');
await tx(p,'cyc');const pr=await keys(p);const tick=await p.evaluate(()=>CLR.pregPlan);
ok('8 contraception/recent pregnancy: unknown + methotrexate -> confirm; "not currently pregnant" -> no SAF-08; "yes" -> critical',
 pc.includes('pregnancy-teratogen:confirm')&&!pn&&py.includes('pregnancy-teratogen:main'));
ok('8b B3 "Senior/specialist plan agreed (documented)" -> warning, listed in Summary; changing the drug -> critical again, tick undone',
 ps.includes('pregnancy-teratogen:other')&&/SAF-08 Pregnancy: check this treatment's guidance/.test(sum8)&&pr.includes('pregnancy-teratogen:main')&&!tick);
await ctx.close();
[ctx,p]=await page();
await tx(p,'aza');await yes(p,'hx','h7_10');await clr(p,'#h7_10','pregNow','yes');const q0=await keys(p);
await open(p,'pregnancy-teratogen');await clr(p,'#alertpanel','pregPlan',true);const q1=await keys(p);
ok('8c current pregnancy + non-teratogen -> warning; plan agreed -> reminder',q0.includes('pregnancy-teratogen:other')&&q1.includes('pregnancy-teratogen:planned'));
await ctx.close();
[ctx,p]=await page();
await yes(p,'ros','r13_0');const p0=await keys(p);
await tx(p,'cyc');const p1=await keys(p);
await quick(p,'pregnant');const p2=await keys(p);
await yes(p,'hx','h7_10');await clr(p,'#h7_10','pregNow','no');const p3=await keys(p);
await quick(p,'breastfeeding');await tx(p,'cyc');await yes(p,'ros','r13_0');await tab(p,'hx');await clr(p,'#h7_10','pregNow','');const p4=await keys(p);
ok('8d B2 ROS pregnancy item alone -> confirm (no drug); + cyclophosphamide -> confirm, not critical; typed "pregnant" -> critical; "not currently pregnant" + another source -> confirm, not cleared; breastfeeding alone -> confirm',
 p0.includes('pregnancy-teratogen:confirmNoDrug')&&p1.includes('pregnancy-teratogen:confirm')&&p2.includes('pregnancy-teratogen:main')&&p3.includes('pregnancy-teratogen:confirm')&&p4.includes('pregnancy-teratogen:confirmNoDrug'),[p0,p1,p2,p3,p4].map(x=>x.filter(k=>/preg/.test(k))).join(' | '));
await ctx.close();

// 9 live vaccine (SAF-09)
[ctx,p]=await page();
await tx(p,'syssteroid');await yes(p,'hx','h4_2');const v0=await keys(p);
await clr(p,'#h4_2','vacType','live');const v1=await keys(p);
await clr(p,'#h4_2','vacType','not live');const v2=(await ids(p)).includes('live-vaccine');
await clr(p,'#h4_2','vacType','live');await open(p,'live-vaccine');await clr(p,'#alertpanel','vacSpecChecked',true);
ok('9 vaccination type unknown + immunosuppression -> "Confirm vaccine type", not SAF-09; live -> SAF-09; not live, or timing specialist-checked -> clear',
 v0.includes('live-vaccine:confirm')&&!v0.includes('live-vaccine:main')&&v1.includes('live-vaccine:main')&&!v2&&!(await ids(p)).includes('live-vaccine'));
await ctx.close();

// 10 monitoring (SAF-10): dates alone (start + last bloods, no dose-change date) never say "overdue" (Phase 4: "monitoring not recorded / confirm schedule");
//    once the dose-change date is recorded and the next check is not yet due, baseline + team clears it
[ctx,p]=await page();
await tx(p,'mtx');const d=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
await p.fill('#pllist .pin[data-f="start"]',d(60));await p.fill('#pllist .pin[data-f="last"]',d(200));
await open(p,'monitoring-not-recorded');
const txt10=await p.evaluate(()=>document.body.innerText);const tr10=await p.$eval('#alertpanel .al[data-id="monitoring-not-recorded"] .al-body',e=>e.textContent);
await clr(p,'#txptmon','baselineDone',true);await p.fill('#txptmon .clr[data-c="team"]','uveitis clinic');const still10=(await ids(p)).includes('monitoring-not-recorded');
await p.selectOption('#pllist .pin[data-f="chgT"]','none');await p.fill('#pllist .pin[data-f="last"]',d(3));
ok('10 monitoring dates alone: SAF-10 says "monitoring not recorded / confirm schedule", no "overdue" anywhere; baseline + team + dose-change recorded (next check not yet due) clears it',
 /monitoring not recorded \/ confirm schedule/.test(tr10)&&!/overdue/i.test(txt10)&&still10&&!(await ids(p)).includes('monitoring-not-recorded'),tr10.slice(0,200));
await ctx.close();

// 11 serous RD, immunosuppressed, order
[ctx,p]=await page();
await chip(p,'exam','Serous retinal detachment(s)');const r11=(await ids(p)).includes('serous-rd');
await tab(p,'invest');await p.selectOption('.pbsel[data-k="lat"]','bilateral');
ok('11 serous RD fires; recorded bilateral clears it',r11&&!(await ids(p)).includes('serous-rd'));
await yes(p,'hx','h3_2');ok('11a already immunosuppressed (History) fires SAF-05 and SAF-01',(await ids(p)).includes('immunosuppressed')&&(await ids(p)).includes('steroid-before-infection'));
await tx(p,'mtx');
const order=await p.$$eval('#alertpanel .al',x=>x.map(e=>e.className.match(/al-(critical|warning|reminder)/)[1]));
const rank={critical:0,warning:1,reminder:2};ok('11b ordered critical → warning → reminder; titles carry SAF numbers',order.every((l,i)=>!i||rank[order[i-1]]<=rank[l])&&(await p.$$eval('#alertpanel .al-t',x=>x.every(e=>/^SAF-\d\d /.test(e.textContent)))),order.join(','));
await ctx.close();

// 12 sticky alert bar at 375 px
[ctx,p]=await page(375,740,true);
await tx(p,'syssteroid');await chip(p,'exam','Raised IOP with the uveitis');
await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await p.waitForTimeout(300);
const bar=await p.evaluate(()=>{const b=document.getElementById('alertbar'),r=b.getBoundingClientRect(),f=document.getElementById('footer').getBoundingClientRect();
 return {vis:getComputedStyle(b).display!=='none'&&r.top>=0&&r.bottom<=innerHeight+1,text:b.textContent,clear:f.bottom<=r.top+1,sw:document.documentElement.scrollWidth};});
await p.click('#alertbar');await p.waitForTimeout(2000);   // smooth scroll from the bottom of a long tab
const after=await p.evaluate(()=>{const r=document.getElementById('alertpanel').getBoundingClientRect();return {inView:r.top>=0&&r.top<innerHeight,open:!!document.querySelector('#alertpanel .al.open')};});
ok('12 375 px scrolled to bottom: sticky bar visible with count + highest severity, not covering content; tap scrolls to the panel and expands',
 bar.vis&&/2 safety alerts/.test(bar.text)&&/Critical/.test(bar.text)&&bar.clear&&bar.sw===375&&after.inView&&after.open,JSON.stringify(bar));
await ctx.close();

// 14 sensitive defaults
[ctx,p]=await page();
await tab(p,'invest');await p.click('.pbchip[data-f="antitnf"]');const s14a=(await ids(p)).includes('steroid-before-infection');
await tab(p,'labs');await sel(p,'hiv','positive');await yes(p,'hx','h4_2');await clr(p,'#h4_2','vacType','live');
await tab(p,'invest');await p.click('.pbchip[data-f="antitnf"]');const s14b=await keys(p);
await yes(p,'hx','h7_10');const s14c=await keys(p);
const ctlN=await p.evaluate(()=>document.querySelectorAll('.clr').length);
ok('14 sensitive defaults: anti-TNF planned flag fires SAF-01; live vaccine + HIV positive (no drug) fires SAF-09 critical; contraception/pregnancy question unanswered asks to confirm even with no drug',
 s14a&&s14b.includes('live-vaccine:main')&&s14c.includes('pregnancy-teratogen:confirmNoDrug'),'controls on page '+ctlN);
await ctx.close();

// 13 sticky bar headline = highest UNACKNOWLEDGED severity
[ctx,p]=await page();
const barT=()=>p.$eval('#alertbar',e=>e.textContent.replace(/\s+/g,' ').trim());
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');const b1=await barT();
await open(p,'retinitis');await p.click('#alertpanel .al[data-id="retinitis"] .al-ack');const b2=await barT();
await chip(p,'exam','Raised IOP with the uveitis');const b3=await barT();
ok('13 sticky bar: "Critical · 1 safety alert · View ▲"; all acknowledged -> "1 safety alert acknowledged · View ▲"; acknowledged critical + new warning -> "Warning · 2 safety alerts", never "Critical"',
 b1==='Critical · 1 safety alert · View ▲'&&b2==='1 safety alert acknowledged · View ▲'&&b3==='Warning · 2 safety alerts · View ▲',[b1,b2,b3].join(' | '));
await ctx.close();

// widths: no sideways scroll with alerts open
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,m);
 await quick(p,'70 yo, post-op, hypopyon, painful, retinitis, vitritis, serous RD, IOP 34, immunosuppressed, pregnant, on methotrexate');
 for(const k of await keys(p))await p.click(`#alertpanel .al[data-k="${k}"] .al-top`);
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);
 const cover=await p.evaluate(()=>{const a=document.getElementById('alertpanel').getBoundingClientRect(),q=document.getElementById('v-quick').getBoundingClientRect();return q.top>=a.bottom-1;});
 await tx(p,'mtx');await p.fill('#pllist .pin[data-f="start"]','2020-01-01');await tab(p,'quick');
 for(const k of await keys(p))if(!await p.$(`#alertpanel .al[data-k="${k}"].open`))await p.click(`#alertpanel .al[data-k="${k}"] .al-top`);
 const noOver=!/overdue/i.test(await p.evaluate(()=>document.body.innerText+document.getElementById('summaryout').textContent));
 ok(w+' px: no horizontal scroll, panel above content (not covering), "overdue" never appears (B6)',sw===w&&cover&&noOver,'scrollWidth '+sw+', alerts '+(await ids(p)).length);
 await ctx.close();}

console.log('ERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

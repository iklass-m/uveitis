// Safety-alert acceptance tests. Run with the site served on :8765 (see HANDOVER.md): node tests/alerts.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const ids=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.id));
const trig=(p,id)=>p.$eval(`#alertpanel .al[data-id="${id}"] .al-tr`,e=>e.textContent).catch(()=>'');
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const chip=async(p,v,t)=>{await tab(p,v);await p.click(`#v-${v} .echip:text-is("${t}")`);};
const yes=async(p,v,id)=>{await tab(p,v);await p.click(`#${id} .tbtn.yes`);};
const quick=async(p,t)=>{await tab(p,'quick');await p.fill('#qtext',t);await p.evaluate(()=>{quickAnalyse();buildSummary();});};
const sel=(p,id,v)=>p.selectOption(`.fsel[data-id="${id}"]`,v);
let ctx,p;

// 1 retinitis sign in Eye signs, Quick DDx empty
[ctx,p]=await page();
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
ok('1 retinitis from Eye signs, Quick DDx empty',(await ids(p)).includes('retinitis')&&(await p.inputValue('#qtext'))==='',await trig(p,'retinitis'));
for(const v of ['quick','hx','ros','img','invest','labs','tx','crit','summary']){await tab(p,v);if(!await p.isVisible('#alertpanel .al[data-id="retinitis"]')){ok('1b panel visible on '+v,false);}}
ok('1b alert panel visible on every tab',true);
await ctx.close();

// 2 post-op + pain + hypopyon -> endophthalmitis (and not with surgery alone)
[ctx,p]=await page();
await yes(p,'hx','h5_0');
const e0=(await ids(p)).includes('endophthalmitis');
await yes(p,'hx','h1_0');await chip(p,'exam','Hypopyon — mobile, painless');
ok('2 recent surgery + pain + hypopyon fires endophthalmitis',!e0&&(await ids(p)).includes('endophthalmitis'),await trig(p,'endophthalmitis'));
await ctx.close();
[ctx,p]=await page();
await quick(p,'post-op, painful, hypopyon');
ok('2b endophthalmitis from Quick DDx words',(await ids(p)).includes('endophthalmitis'));
await ctx.close();

// 3 age over 50 + vitritis -> lymphoma (several sources)
[ctx,p]=await page();
await quick(p,'68 yo');const l0=(await ids(p)).includes('lymphoma');
await chip(p,'exam',"Heavy vitritis 'out of proportion'");
ok('3 age 68 (Quick DDx) + heavy vitritis (Eye signs) fires lymphoma',!l0&&(await ids(p)).includes('lymphoma'),await trig(p,'lymphoma'));
await ctx.close();
[ctx,p]=await page();
await tab(p,'invest');await p.selectOption('.pbsel[data-k="age"]','older');
await tab(p,'exam');await p.selectOption('.gsel[data-k="haze"]',{index:3});
const l1=(await ids(p)).includes('lymphoma');
await p.selectOption('.gsel[data-k="haze"]',{index:1});
ok('3b age band >50 + vitreous haze 1+ fires; haze 0 does not',l1&&!(await ids(p)).includes('lymphoma'));
await quick(p,'no vitritis');
ok('3c negated "no vitritis" does not fire',!(await ids(p)).includes('lymphoma'));
await ctx.close();

// 4 systemic steroid with syphilis/TB unknown -> steroid-before-infection; both excluded clears it
[ctx,p]=await page();
await tab(p,'tx');await p.click('.txchip[data-t="syssteroid"]');
const s0=(await ids(p)).includes('steroid-before-infection');
await tab(p,'labs');await sel(p,'trep','non-reactive');
const s1=(await ids(p)).includes('steroid-before-infection');
await sel(p,'igra','negative');
const s2=(await ids(p)).includes('steroid-before-infection');
ok('4 systemic steroid + unknown syphilis/TB fires; trep non-reactive alone keeps it; + IGRA negative clears it',s0&&s1&&!s2);
await sel(p,'igra','not done');await sel(p,'tst','1–4 mm');
ok('4b TST under 5 mm counts as TB excluded',!(await ids(p)).includes('steroid-before-infection'));
await tab(p,'tx');await p.click('.txchip[data-t="syssteroid"]');await p.click('.txchip[data-t="topsteroid"]');
await tab(p,'labs');await sel(p,'trep','not done');
ok('4c topical steroid alone does not fire it',!(await ids(p)).includes('steroid-before-infection'));
await ctx.close();

// 5 raised IOP fires; normal IOP does not
[ctx,p]=await page();
await chip(p,'exam','Raised IOP with the uveitis');
ok('5 raised IOP (Eye signs) fires iop',(await ids(p)).includes('iop'));
await ctx.close();
[ctx,p]=await page();
await quick(p,'IOP 16, normal IOP');const i0=(await ids(p)).includes('iop');
await quick(p,'IOP 28');const i1=(await ids(p)).includes('iop');
await tab(p,'tx');await p.click('.txchip[data-t="topsteroid"]');
ok('5b IOP 16 / "normal IOP" does not fire; IOP 28 does; steroid adds the steroid-response line',!i0&&i1&&/steroid/i.test(await trig(p,'iop')));
await ctx.close();

// 6 same trigger in two tabs -> one alert
[ctx,p]=await page();
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');await quick(p,'retinitis');
await tab(p,'invest');await p.click('.pbchip[data-f="retinitis"]');
await chip(p,'exam','Raised IOP with the uveitis');await quick(p,'retinitis, raised IOP');
const a6=await ids(p),t6=await trig(p,'retinitis');
ok('6 retinitis from Eye signs + Quick DDx + panel flag, IOP from Eye signs + Quick DDx: one alert each',a6.filter(x=>x==='retinitis').length===1&&a6.filter(x=>x==='iop').length===1&&/Eye signs/.test(t6)&&/Quick DDx/.test(t6)&&/Investigations/.test(t6),t6);
await ctx.close();

// 7 acknowledge: stored with the case, dropped when the trigger goes, cleared by New patient
[ctx,p]=await page();
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
await p.click('#alertpanel .al[data-id="retinitis"] .al-top');
const parts=await p.$$eval('#alertpanel .al[data-id="retinitis"] .al-sec b',x=>x.map(e=>e.textContent));
await p.click('#alertpanel .al[data-id="retinitis"] .al-ack');
const acked=await p.$eval('#alertpanel .al[data-id="retinitis"]',e=>e.classList.contains('ack'));
await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);
const ackReload=await p.$eval('#alertpanel .al[data-id="retinitis"]',e=>e.classList.contains('ack')).catch(()=>false);
await tab(p,'summary');const sum=await p.textContent('#summaryout');
ok('7a expanded alert shows the five parts; acknowledge greys it; survives reload; Summary lists it',parts.length>=4&&acked&&ackReload&&/SAFETY ALERTS:[\s\S]*Retinitis[^\n]*— acknowledged/.test(sum),parts.join('/'));
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');const gone=(await ids(p)).length===0;
await chip(p,'exam','Pizza-pie retinitis (haemorrhage + necrosis)');
const reAck=await p.$eval('#alertpanel .al[data-id="retinitis"]',e=>e.classList.contains('ack'));
ok('7b trigger removed -> alert gone and its acknowledgement dropped',gone&&!reAck);
await p.click('#alertpanel .al[data-id="retinitis"] .al-top');await p.click('#alertpanel .al[data-id="retinitis"] .al-ack');
await tab(p,'tx');await p.click('.txchip[data-t="mtx"]');
const clr=await p.$('.controls button:text("New patient")');await clr.click();await clr.click();await p.waitForTimeout(400);
const st=await p.evaluate(()=>({n:document.querySelectorAll('#alertpanel .al').length,ack:alertAck.size,tx:Object.keys(TXP.d).length,saved:localStorage.getItem(SAVE_KEY)}));
await p.reload();await p.waitForTimeout(300);
ok('7 New patient · clear all clears alerts, acknowledgements and treatment',st.n===0&&st.ack===0&&st.tx===0&&!st.saved&&(await ids(p)).length===0,JSON.stringify(st));
await ctx.close();

// extra: pregnancy, live vaccine, monitoring, serous RD, immunosuppressed
[ctx,p]=await page();
await yes(p,'ros','r13_0');const pr=await p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
await tab(p,'tx');await p.click('.txchip[data-t="mtx"]');const pc=await p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
ok('x1 pregnancy alone = reminder; + methotrexate = critical',pr.includes('pregnancy-teratogen:reminder')&&pc.includes('pregnancy-teratogen:critical'));
await yes(p,'hx','h4_2');ok('x2 vaccination (History) + methotrexate fires live-vaccine',(await ids(p)).includes('live-vaccine'));
await tab(p,'tx');const d=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10);
await p.fill('.txdate[data-k="start"]',d(60));const m1=(await ids(p)).includes('monitoring-overdue');
await p.fill('.txdate[data-k="bloods"]',d(20));const m2=(await ids(p)).includes('monitoring-overdue');
await p.fill('.txdate[data-k="bloods"]',d(120));const m3=(await ids(p)).includes('monitoring-overdue');
ok('x3 monitoring: started 60 d ago no bloods fires; bloods 20 d ago clears; bloods 120 d ago fires',m1&&!m2&&m3);
await chip(p,'exam','Serous retinal detachment(s)');const r1=(await ids(p)).includes('serous-rd');
await tab(p,'invest');await p.selectOption('.pbsel[data-k="lat"]','bilateral');
ok('x4 serous RD fires; recorded bilateral clears it',r1&&!(await ids(p)).includes('serous-rd'));
await yes(p,'hx','h3_2');ok('x5 already immunosuppressed (History) fires immunosuppressed',(await ids(p)).includes('immunosuppressed'));
const order=await p.$$eval('#alertpanel .al',x=>x.map(e=>e.className.match(/al-(critical|warning|reminder)/)[1]));
const rank={critical:0,warning:1,reminder:2};ok('x6 ordered critical → warning → reminder',order.every((l,i)=>!i||rank[order[i-1]]<=rank[l]),order.join(','));
await ctx.close();

// widths: no sideways scroll with alerts open
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,m);
 await quick(p,'70 yo, post-op, hypopyon, painful, retinitis, vitritis, serous RD, IOP 34, immunosuppressed, pregnant, on methotrexate');
 for(const k of await p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k)))await p.click(`#alertpanel .al[data-k="${k}"] .al-top`);
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);
 const cover=await p.evaluate(()=>{const a=document.getElementById('alertpanel').getBoundingClientRect(),q=document.getElementById('v-quick').getBoundingClientRect();return q.top>=a.bottom-1;});
 ok(w+' px: no horizontal scroll, panel above content (not covering)',sw===w&&cover,'scrollWidth '+sw+', alerts '+(await ids(p)).length);
 await ctx.close();}

console.log('ERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

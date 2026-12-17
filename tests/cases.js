// Multiple anonymised cases (docs/phase2-visits.md, amendment 17 Dec 2026): acceptance tests A1–A6, through the real UI.
// Run with the site served on :8765 (see HANDOVER.md): node tests/cases.js
const {chromium}=require('playwright');const os=require('os'),path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const keys=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
const F=(e,k)=>`#vedit .vin[data-e="${e}"][data-f="${k}"]`;
const setDate=async(p,d)=>{const s='#vedit .vin[data-f="date"]';await p.fill(s,d);await p.$eval(s,el=>el.dispatchEvent(new Event('change',{bubbles:true})));};
const visit=async(p,date,e,iop)=>{await tab(p,'visits');await p.click('[data-act="vadd"]');await setDate(p,date);await p.fill(F(e,'iop'),String(iop));};
const name=async(p,n)=>{await tab(p,'cases');await p.fill('#cname',n);await p.$eval('#cname',el=>el.dispatchEvent(new Event('change',{bubbles:true})));};
const newCase=async(p,n)=>{await p.click('.controls button:text-is("New case")');await name(p,n);};
const quick=async(p,t)=>{await tab(p,'quick');await p.fill('#qtext',t);await p.evaluate(()=>{quickAnalyse();buildSummary();});};
const idOf=(p,n)=>p.evaluate(n=>(CIDX.list.find(c=>c.name===n)||{}).id,n);
const openCase=async(p,n)=>{await tab(p,'cases');await p.fill('#csearch','');await p.$eval('#csearch',el=>el.dispatchEvent(new Event('input',{bubbles:true})));
 const id=await idOf(p,n);if(id!==await p.evaluate(()=>CIDX.cur))await p.click(`#clist [data-cact="open"][data-id="${id}"]`);await p.waitForTimeout(100);};
// everything per-case that must never leak, read from the live app
const state=p=>p.evaluate(()=>({name:document.getElementById('casename').textContent,visits:VIS.visits.map(v=>v.date+':'+(v.R.iop||'')+'/'+(v.L.iop||'')).join(','),
 alerts:[...document.querySelectorAll('#alertpanel .al')].map(e=>e.dataset.k+(e.classList.contains('ack')?'(ack)':'')).join(','),tx:Object.keys(TXP.d).join(','),
 q:document.getElementById('qtext').value,yes:[...flagged].join(','),chips:[...examSel].join(','),lab:lab.hiv,calc:CALC.v['pt.creat']||'',sun:sunVal.cells||'',
 summary:(buildSummary(),document.getElementById('summaryout').textContent)}));
let ctx,p;

// ---------- A1 two cases with different visits, IOP, alerts and treatment: switching shows only that case's data ----------
[ctx,p]=await page();
const first=await p.evaluate(()=>({n:CIDX.list.length,name:document.getElementById('casename').textContent}));
await name(p,'Blue Bird');
await visit(p,'2026-12-10','R',30);
await tab(p,'tx');await p.click('.txchip[data-t="mtx"]');
await quick(p,'68 yo, vitritis');
await tab(p,'hx');await p.click('#h1_0 .tbtn.yes');
await tab(p,'exam');await p.click('#v-exam .echip:text-is("Snowballs / snowbanking (inferior)")');await p.selectOption('.gsel[data-k="cells"]',{index:3});
await tab(p,'labs');await p.selectOption('.fsel[data-id="hiv"]','negative');
await p.click('#alertpanel .al[data-id="iop"] .al-top');await p.click('#alertpanel .al[data-id="iop"] .al-ack');
const A=await state(p);
await newCase(p,'Green Tree');
await visit(p,'2026-12-15','L',14);
await tab(p,'tx');await p.click('.txchip[data-t="topsteroid"]');
await quick(p,'erythema nodosum, cough, bilateral hilar lymphadenopathy');
await tab(p,'exam');await p.click('#v-exam .echip:text-is("Mutton-fat / granulomatous KP")');
const B=await state(p);
await openCase(p,'Blue Bird');const A2=await state(p);
await openCase(p,'Green Tree');const B2=await state(p);
const strip=s=>Object.assign({},s,{summary:s.summary.replace(/^Generated.*$/m,'')});
ok('A1 Case A and Case B: switching shows only that case\'s visits, IOP, alerts and acknowledgements, treatment, history, eye signs, SUN grade, results, Quick DDx and summary',
 first.n===1&&A.visits==='2026-12-10:30/'&&/iop:main\(ack\)/.test(A.alerts)&&A.tx==='mtx'&&B.visits==='2026-12-15:/14'&&!/iop/.test(B.alerts)&&B.tx==='topsteroid'&&!B.yes&&B.lab==='not done'&&!B.sun
 &&JSON.stringify(strip(A2))===JSON.stringify(strip(A))&&JSON.stringify(strip(B2))===JSON.stringify(strip(B))&&!/Green Tree|erythema/.test(A2.summary)&&!/Blue Bird|68 yo/.test(B2.summary),
 `A: ${A.alerts} | ${A.tx} | B: ${B.alerts||'no alerts'} | ${B.tx}`);
const chipEvery=[];for(const v of ['quick','visits','hx','ros','exam','img','invest','labs','tx','crit','summary']){await tab(p,v);
 chipEvery.push(await p.$eval('.tab.casechip',e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight?e.textContent.trim():'hidden';}));}
ok('A1b the open case\'s made-up name is shown on every tab (sticky, in view at 375 px)',chipEvery.every(t=>t==='▣ Green Tree'),[...new Set(chipEvery)].join(','));

// ---------- A2 a new case is blank; the previous cases stay intact ----------
const storeBefore=await p.evaluate(()=>CIDX.list.map(c=>c.id+'='+localStorage.getItem('uveitis-workup:case:'+c.id).replace(/"t":\d+,"tab":"\w+",/,'')));
await newCase(p,'Red Fox');const C=await state(p);
const storeAfter=await p.evaluate(ids=>ids.map(x=>{const id=x.split('=')[0];return id+'='+localStorage.getItem('uveitis-workup:case:'+id).replace(/"t":\d+,"tab":"\w+",/,'');}),storeBefore);
ok('A2 "New case" gives a blank case (no visits, alerts, treatment, typed text, signs); Blue Bird and Green Tree are kept unchanged',
 C.name==='Red Fox'&&!C.visits&&!C.alerts&&!C.tx&&!C.q&&!C.chips&&!C.yes&&JSON.stringify(storeAfter)===JSON.stringify(storeBefore)&&(await p.evaluate(()=>CIDX.list.length))===3,JSON.stringify(C).slice(0,200)+" || "+(JSON.stringify(storeAfter)===JSON.stringify(storeBefore)?"same":storeBefore[1].slice(0,300)+" VS "+storeAfter[1].slice(0,300)));
const warn=async n=>{await name(p,n);return p.$eval('#canon',e=>e.classList.contains('warn'));};
const w1=await warn('JS'),w2=await warn('NHS 943 476 5919'),w3=await warn('Red Fox');
ok('A2b made-up name prompt shown; initials or an NHS-style number in the name raise the identifier warning',w1&&w2&&!w3&&/Made-up name only/.test(await p.textContent('#canon')));

// ---------- A5 search by name or diagnosis keyword; sort ----------
await tab(p,'cases');
const find=async q=>{await p.fill('#csearch',q);await p.$eval('#csearch',el=>el.dispatchEvent(new Event('input',{bubbles:true})));return p.$$eval('#clist .crow-n b',x=>x.map(e=>e.textContent));};
const s1=await find('blue'),s2=await find('sarcoid'),s3=await find('lymphoma'),s4=await find('zzz');
const rowsMeta=await (async()=>{await find('');return p.$$eval('#clist .crow',x=>x.map(e=>e.innerText.replace(/\n/g,' ')));})();
await p.selectOption('#csort','visit');const byVisit=await p.$$eval('#clist .crow-n b',x=>x.map(e=>e.textContent));
await p.selectOption('#csort','opened');const byOpened=await p.$$eval('#clist .crow-n b',x=>x.map(e=>e.textContent));
ok('A5 search finds a case by made-up name ("blue") and by diagnosis keyword ("sarcoid" includes Green Tree, "lymphoma" → Blue Bird); no match says so',
 JSON.stringify(s1)==='["Blue Bird"]'&&s2.includes('Green Tree')&&JSON.stringify(s3)==='["Blue Bird"]'&&!s4.length&&/No case matches/.test(await (async()=>{await find('zzz');return p.textContent('#clist');})()),
 `${s1}|${s2}|${s3}`);
ok('A5b list shows latest visit and top of the differential; sort by latest visit date and by most recently opened',
 rowsMeta.some(r=>/Blue Bird.*Latest visit 10 Dec 2026.*Top of differential: \w/.test(r))&&rowsMeta.some(r=>/Green Tree.*Latest visit 15 Dec 2026.*Top of differential: Sarcoidosis/.test(r))&&JSON.stringify(byVisit)==='["Green Tree","Blue Bird","Red Fox"]'&&byOpened[0]==='Red Fox',byVisit.join(',')+' / '+byOpened.join(',')+' / '+rowsMeta.join(' ## '));
await find('');

// ---------- A3 export Case A, delete it, import it: Case B unchanged ----------
const bId=await idOf(p,'Green Tree'),aId=await idOf(p,'Blue Bird');
const bStore=await p.evaluate(id=>localStorage.getItem('uveitis-workup:case:'+id),bId);
const aVisits=await p.evaluate(id=>JSON.stringify(JSON.parse(localStorage.getItem('uveitis-workup:case:'+id)).vis.visits),aId);
const [dl]=await Promise.all([p.waitForEvent('download'),p.click(`#clist [data-cact="export"][data-id="${aId}"]`)]);
const file=path.join(os.tmpdir(),'uv-cases-test-'+Date.now()+'.json');await dl.saveAs(file);
await p.click(`#clist [data-cact="del"][data-id="${aId}"]`);const afterOne=await p.evaluate(()=>CIDX.list.length);
await p.click(`#clist [data-cact="del"][data-id="${aId}"]`);const afterTwo=await p.evaluate(id=>({n:CIDX.list.length,store:localStorage.getItem('uveitis-workup:case:'+id)}),aId);
await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp [data-imp="add"]');const ask=await p.textContent('#cimp');
await p.click('#cimp [data-imp="add"]');await p.waitForTimeout(150);
const imp=await p.evaluate(()=>({name:caseName(),visits:JSON.stringify(VIS.visits),n:CIDX.list.length,tx:Object.keys(TXP.d).join(','),q:document.getElementById('qtext').value,
 ack:[...alertAck].join(',')}));
const bStore2=await p.evaluate(id=>localStorage.getItem('uveitis-workup:case:'+id),bId);
ok('A3 export Blue Bird → delete it (two taps) → import as a new case: visits, treatment, text and acknowledgement restored; Green Tree byte-for-byte unchanged',
 afterOne===3&&afterTwo.n===2&&!afterTwo.store&&/Add it as a new case\?/.test(ask)&&/Replace the open case \(Red Fox\)/.test(ask)&&imp.name==='Blue Bird'&&imp.visits===aVisits&&imp.n===3&&imp.tx==='mtx'&&imp.q==='68 yo, vitritis'&&/iop:main/.test(imp.ack)&&bStore2===bStore,
 JSON.stringify({n:imp.n,name:imp.name,ack:imp.ack}));
// importing again adds a second copy under a new name; "replace" only ever replaces the OPEN case
await openCase(p,'Red Fox');await tab(p,'cases');
await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp [data-imp="add"]');await p.click('#cimp [data-imp="add"]');await p.waitForTimeout(150);
const dupName=await p.evaluate(()=>caseName());
await openCase(p,'Red Fox');await tab(p,'cases');await p.setInputFiles('#cfile',file);await p.waitForSelector('#cimp [data-imp="replace"]');await p.click('#cimp [data-imp="replace"]');await p.waitForTimeout(150);
const rep=await p.evaluate(()=>({n:CIDX.list.length,open:CIDX.cur,names:CIDX.list.map(c=>c.name).sort().join(','),v:VIS.visits.length}));
ok('A3b a second import of the same file is added as "Blue Bird (2)"; choosing "Replace the open case" replaces only the open case (renamed "Blue Bird (3)" so names stay unique); Green Tree still unchanged',
 dupName==='Blue Bird (2)'&&rep.n===4&&rep.v===1&&rep.names==='Blue Bird,Blue Bird (2),Blue Bird (3),Green Tree'&&(await p.evaluate(id=>localStorage.getItem('uveitis-workup:case:'+id),bId))===bStore,rep.names);
fs.unlinkSync(file);

// ---------- A4 delete Case A: Case B remains ----------
await tab(p,'cases');const ids4=await p.evaluate(()=>CIDX.list.filter(c=>/^Blue Bird/.test(c.name)).map(c=>c.id));
for(const id of ids4){await p.click(`#clist [data-cact="del"][data-id="${id}"]`);await p.click(`#clist [data-cact="del"][data-id="${id}"]`);}
const after4=await p.evaluate(()=>({names:CIDX.list.map(c=>c.name).join(','),open:caseName()}));
await openCase(p,'Green Tree');const B4=await state(p);
ok('A4 deleting the Blue Bird cases (including the open one) leaves Green Tree intact and opens another case; never zero cases',
 after4.names==='Green Tree'&&after4.open==='Green Tree'&&JSON.stringify(strip(B4))===JSON.stringify(strip(B2)),after4.names);
await p.click(`#v-visits [data-act="vclear"]`).catch(()=>{});   // hidden on this tab: must not act
await tab(p,'visits');if(!await p.$eval('#vcase',e=>e.open))await p.click('#vcase>summary');
await p.click('#v-visits [data-act="vclear"]');const one=await p.evaluate(()=>CIDX.list.length);await p.click('#v-visits [data-act="vclear"]');
const last=await p.evaluate(()=>({n:CIDX.list.length,name:caseName(),v:VIS.visits.length}));
ok('A4b "Delete this case" (Visits tab) needs two taps; deleting the last case leaves one new blank case',one===1&&last.n===1&&last.v===0&&last.name!=='Green Tree',JSON.stringify(last));

// ---------- A6 reload: case list and open case restore ----------
await name(p,'Night Owl');await visit(p,'2026-12-12','R',25);await quick(p,'bilateral, snowballs');
await newCase(p,'Day Lark');await visit(p,'2026-12-14','L',12);
await openCase(p,'Night Owl');await tab(p,'summary');await p.waitForTimeout(400);
const before6=await state(p);const list6=await p.evaluate(()=>JSON.stringify(CIDX.list.map(c=>[c.id,c.name,c.visit])));
await p.reload();await p.waitForTimeout(400);
const after6=await state(p);const list6b=await p.evaluate(()=>JSON.stringify(CIDX.list.map(c=>[c.id,c.name,c.visit])));
const bar6=await p.textContent('#resbar');const tab6=await p.$eval('.tab.on',e=>e.dataset.v);
ok('A6 reload: same case list, the last open case (Night Owl) reopens with its own data on its last tab; a short "Reopened" note, no 12-hour prompt',
 list6===list6b&&JSON.stringify(strip(after6))===JSON.stringify(strip(before6))&&after6.name==='Night Owl'&&/Reopened the last open case: “Night Owl”/.test(bar6)&&tab6==='summary',list6b);
await ctx.close();

// ---------- migration: the old single autosaved case becomes the first case, even when older than 12 hours ----------
// written from another page of the same site, so the app never runs before the old save is in place
ctx=await b.newContext({viewport:{width:375,height:740}});p=await ctx.newPage();p.on('pageerror',e=>errs.push('mig: '+e.message));
await p.goto('http://localhost:8765/sw.js');
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('uveitis-workup:v1',JSON.stringify({t:Date.now()-3*864e5,tab:'hx',yes:['h1_0'],no:[],chips:['2_2'],unit:{},num:{},sel:{},pb:{},sun:{},crit:[],
 txp:{d:['mtx'],start:'',bloods:''},ack:[],clr:{},calc:{},pbf:[],q:'old case text',vis:{label:'',seq:1,visits:[{id:'v1',n:1,date:'2026-12-01',R:{iop:'25'},L:{}}]}}));});
await p.goto('http://localhost:8765/');await p.waitForTimeout(400);
const m=await p.evaluate(()=>({n:CIDX.list.length,name:caseName(),q:document.getElementById('qtext').value,v:VIS.visits.length,tx:Object.keys(TXP.d).join(','),old:localStorage.getItem('uveitis-workup:v1'),
 al:[...document.querySelectorAll('#alertpanel .al')].map(e=>e.dataset.id).join(',')}));
ok('migration: the existing single saved case (3 days old) becomes "Case 1" with all its data; the old key is removed',
 m.n===1&&m.name==='Case 1'&&m.q==='old case text'&&m.v===1&&m.tx==='mtx'&&!m.old&&/iop/.test(m.al),JSON.stringify(m));
await ctx.close();

// ---------- widths: the Cases page and the name chip never cause sideways scroll ----------
for(const [w,h,mb] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,mb);
 await name(p,'A rather long made-up case name for wrapping');for(const n of ['Kite','Swan','Heron'])await newCase(p,n);await tab(p,'cases');
 const g=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,rows:document.querySelectorAll('#clist .crow').length}));
 ok(`${w} px: Cases page with 4 cases, no sideways scroll`,g.sw===w&&g.rows===4,JSON.stringify(g));await ctx.close();}

console.log('ERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

// Phase 2 visits acceptance tests (docs/phase2-visits.md, tests 1–11), through the real UI.
// Run with the site served on :8765 (see HANDOVER.md): node tests/visits.js
const {chromium}=require('playwright');const os=require('os'),path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const keys=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
const ids=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.id));
const trig=(p,id)=>p.$eval(`#alertpanel .al[data-id="${id}"] .al-tr`,e=>e.textContent).catch(()=>'');
const F=(e,k)=>`#vedit .vin[data-e="${e}"][data-f="${k}"]`;
const add=async p=>{await tab(p,'visits');await p.click('[data-act="vadd"]');};
const setDate=async(p,d)=>{const s='#vedit .vin[data-f="date"]';await p.fill(s,d);await p.$eval(s,el=>el.dispatchEvent(new Event('change',{bubbles:true})));};
// fill one eye of the visit open in the editor: selects take the grade prefix ("2+") or the exact option
const fill=async(p,e,o)=>{await tab(p,'visits');for(const [k,v] of Object.entries(o)){const s=F(e,k);
 await p.$eval(s,el=>{const d=el.closest('details');if(d)d.open=true;});
 if(k==='img'){await p.check(`${s}[value="${v}"]`);continue;}   // imaging done today: checkboxes
 if(await p.$eval(s,el=>el.tagName)==='SELECT'){const val=await p.$eval(s,(el,pre)=>{const o=[...el.options].find(o=>o.value===pre||o.value.startsWith(pre+' '));return o?o.value:null;},String(v));
  if(val===null)throw new Error('no option '+v+' for '+k);await p.selectOption(s,val);}
 else await p.fill(s,String(v));}};
const chg=(p,e)=>p.$eval(`#vchg .vchg-eye[data-eye="${e}"]`,x=>x.innerText).catch(()=>'');
const nVisits=p=>p.evaluate(()=>VIS.visits.length);
const open=async(p,date)=>{await tab(p,'visits');const id=await p.evaluate(d=>VIS.visits.find(v=>v.date===d).id,date);await p.click(`#vlist [data-act="vopen"][data-id="${id}"]`);};
const latest=async p=>{if(await p.$('[data-act="vlatest"]'))await p.click('[data-act="vlatest"]');};
const TODAY=await (async()=>{const t=new Date();return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');})();
let ctx,p;

// ---------- 1 today's visit, different right / left values: both eyes shown separately ----------
[ctx,p]=await page();
await tab(p,'visits');const oneTap=await p.isVisible('#v-visits .vanon');
await add(p);
await fill(p,'R',{va:'6/12',iop:28,cells:'0.5+',haze:'0.5+',cmt:310});
await fill(p,'L',{va:'6/36',iop:16,cells:'3+',haze:'1+',cmt:450});
const r1=await p.evaluate(()=>['R','L'].map(e=>['va','iop','cmt'].map(k=>document.querySelector(`#vedit .vin[data-e="${e}"][data-f="${k}"]`).value).concat(document.querySelector(`#vedit .vin[data-e="${e}"][data-f="cells"]`).value.split(' ')[0])));
const s1=await p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
ok('1 one tap to Visits with the anonymised reminder; today R/L VA, IOP, AC cells, CMT held and shown separately (cards + Summary)',
 oneTap&&JSON.stringify(r1)===JSON.stringify([['6/12','28','310','0.5+'],['6/36','16','450','3+']])
 &&/RIGHT EYE: VA 6\/12 · IOP 28 mmHg · AC cells 0\.5\+/.test(s1)&&/LEFT EYE: VA 6\/36 · IOP 16 mmHg · AC cells 3\+/.test(s1)
 &&/no previous visit recorded/.test(await chg(p,'R'))&&/no previous visit recorded/.test(await chg(p,'L')),JSON.stringify(r1));

// ---------- 2 add a previous visit: direction and numbers ----------
await add(p);await setDate(p,'2026-12-02');
await fill(p,'R',{va:'6/18',iop:14,cells:'2+',haze:'2+',cmt:420,drops:'2×/day'});
await fill(p,'L',{va:'6/9',cells:'0',haze:'0',cmt:300,drops:'4×/day'});
await latest(p);await fill(p,'R',{drops:'4×/day',plan:'Taper drops weekly once quiet',rev:'2 weeks'});await fill(p,'L',{drops:'2×/day'});
const cR=await chg(p,'R'),cL=await chg(p,'L');
const want2R=['VA 6/18 → 6/12 (better by 1.8 lines, ≈9 letters)','IOP 14 → 28 mmHg (up 14)','AC cells 2+ → 0.5+ (SUN: Improved (two-step decrease))','Vitreous haze 2+ → 0.5+ (SUN: Improved (two-step decrease))','CMT 420 → 310 µm (down 110)','⚠ IOP rise: 14 → 28 mmHg','⚠ Treatment escalated: steroid drops 2×/day → 4×/day'];
const want2L=['VA 6/9 → 6/36 (worse by 6.0 lines, ≈30 letters)','AC cells 0 → 3+ (SUN: Worsening (two-step increase))','Vitreous haze 0 → 1+ (SUN: Worsening (two-step increase))','CMT 300 → 450 µm (up 150)','⚠ VA worse: 6/9 → 6/36','⚠ AC cells increased: 0 → 3+ (SUN: worsening)'];
ok('2 change summary, right eye: VA, IOP, AC cells, vitreous haze, CMT with correct direction and numbers; IOP rise and escalation flagged',want2R.every(x=>cR.includes(x)),want2R.filter(x=>!cR.includes(x)).join(' / ')||cR.split('\n').slice(0,3).join(' / '));
ok('2 change summary, left eye: worsening VA (lines + letters), SUN worsening for cells and haze, CMT up, flags',want2L.every(x=>cL.includes(x)),want2L.filter(x=>!cL.includes(x)).join(' / '));
const g2=await p.$$eval('#vchg .vguide li',x=>x.map(e=>e.dataset.g+':'+e.textContent));
ok('2b guide prompts: IOP risen (right), worse on a taper (left: drops reduced, cells up), one eye much worse (left)',
 g2.some(x=>/^iop:.*right eye/.test(x))&&g2.some(x=>/^taper:.*left eye/.test(x))&&g2.some(x=>/^gap:.*left eye/.test(x))&&!g2.some(x=>/^quiet/.test(x)),g2.map(x=>x.split(':')[0]).join(','));

// ---------- 3 blank = "not recorded", never normal / absent / no change ----------
const nrR=cR.match(/Not recorded \(blank at one or both visits\): (.*)/),nrL=cL.match(/Not recorded \(blank at one or both visits\): (.*)/);
ok('3 blank fields (left IOP blank last visit; flare, vitreous cells, RAPD, CMO, activity never entered) show "not recorded", never no change/absent/normal',
 nrL&&/\bIOP\b/.test(nrL[1])&&!/IOP[^\n]*no change/.test(cL)&&nrR&&['AC flare','Vitreous cells','CMO','RAPD','Activity impression'].every(x=>nrR[1].includes(x))
 &&!/(CMO|RAPD|flare|Vitreous cells)[^\n]*(absent|normal|no change)/i.test(cR+cL),nrR&&nrR[1]);
const s3=await p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
ok('3b Summary says "not recorded" too',/Not recorded \(blank at one or both visits\): .*IOP/.test(s3)&&/Not recorded: /.test(s3));
await ctx.close();

// ---------- 4 copy previous forward, edit one field: original unchanged ----------
[ctx,p]=await page();
await add(p);await setDate(p,'2026-12-01');await fill(p,'R',{va:'6/9',iop:22,cells:'1+'});await fill(p,'L',{va:'6/6',iop:15,cells:'0'});
await p.click('[data-act="vcopy"]');
const banner=await p.$eval('#vedit .vcopied',e=>e.textContent).catch(()=>'');const warnUned=await p.$eval('#vchg',e=>e.innerText);
const copiedVal=await p.inputValue(F('R','iop'));
await fill(p,'R',{iop:18});
const warnAfter=await p.$eval('#vchg',e=>e.innerText);
await open(p,'2026-12-01');const origIop=await p.inputValue(F('R','iop'));const origVA=await p.inputValue(F('R','va'));
const st4=await p.evaluate(()=>VIS.visits.map(v=>v.date+':'+v.R.iop+(v.copied?':copied':'')).join(' '));
ok('4 copy forward: marked "Copied" and editable; editing the copy (IOP 22 → 18) leaves the original visit unchanged',
 /Copied from the visit of 1 Dec 2026/.test(banner)&&copiedVal==='22'&&/has not been edited yet/.test(warnUned)&&!/has not been edited yet/.test(warnAfter)&&origIop==='22'&&origVA==='6/9'&&/IOP 22 → 18 mmHg \(down 4\)/.test(warnAfter),st4);

// ---------- 5 edit and delete a visit; delete needs confirmation ----------
await fill(p,'R',{iop:24});   // editing the opened earlier visit
const e5=await chg(p,'R');
await latest(p);const n0=await nVisits(p);
await p.click('#vedit [data-act="vdel"]');const n1=await nVisits(p);const t1=await p.textContent('#vedit [data-act="vdel"]');
await p.click('#vedit [data-act="vdel"]');const n2=await nVisits(p);
ok('5 edit an earlier visit (IOP 22 → 24) updates the comparison; delete asks "Tap again", deletes only on the second tap',
 /IOP 24 → 18 mmHg/.test(e5)&&n0===2&&n1===2&&/Tap again to delete/.test(t1)&&n2===1,`${n0}→${n1}→${n2}`);
await tab(p,'visits');const lid=await p.evaluate(()=>VIS.visits[0].id);
await add(p);await p.click(`#vlist [data-act="vdel"][data-id="${lid}"]`);const n3=await nVisits(p);await p.waitForTimeout(4300);
await p.click(`#vlist [data-act="vdel"][data-id="${lid}"]`);const n4=await nVisits(p);
ok('5b delete from the list: one tap does nothing; the confirmation lapses after 4 s',n3===2&&n4===2);
await ctx.close();

// ---------- 6 raised IOP in Visits: the existing raised-IOP alert, once; older visits do not drive alerts ----------
[ctx,p]=await page();
await add(p);await setDate(p,'2026-11-01');await fill(p,'R',{iop:34,hyp:'present — with pain / fibrin',ret:'present'});
await add(p);await fill(p,'R',{iop:15});await fill(p,'L',{iop:17});
const a6a=await ids(p);
await fill(p,'L',{iop:26});const a6b=await keys(p);const t6=await trig(p,'iop');
await tab(p,'exam');await p.click('#v-exam .echip:text-is("Raised IOP with the uveitis")');
const a6c=await p.$$eval('#alertpanel .al[data-id="iop"]',x=>x.length);const t6c=await trig(p,'iop');
const note6=await p.textContent('#flagnote');
ok('6 latest IOP 26 (left) fires SAF-07 once; tapping Eye signs "Raised IOP" too still gives ONE alert listing both; an older visit (IOP 34, hypopyon, retinitis) drives nothing',
 !a6a.includes('iop')&&!a6a.includes('retinitis')&&!a6a.includes('endophthalmitis')&&a6b.filter(k=>k.startsWith('iop:')).length===1&&/IOP 26 mmHg left eye \(Visits, latest\)/.test(t6)&&a6c===1&&/Eye signs/.test(t6c)&&/Visits, latest/.test(t6c)&&/from the latest visit/.test(note6),t6c);

// ---------- 9 "New case" starts a blank case: no visits, alerts or acknowledgements; the previous case is kept (amendment 17 Dec 2026) ----------
await p.click('#alertpanel .al[data-id="iop"] .al-top');await p.click('#alertpanel .al[data-id="iop"] .al-ack');const ack9=await p.evaluate(()=>alertAck.size);
await p.click('.controls button:text-is("New case")');await p.waitForTimeout(400);
const after9=await p.evaluate(()=>({v:VIS.visits.length,al:document.querySelectorAll('#alertpanel .al').length,ack:alertAck.size,n:CIDX.list.length,
 kept:CIDX.list.filter(c=>c.id!==CIDX.cur).map(c=>{const s=JSON.parse(localStorage.getItem('uveitis-workup:case:'+c.id));return s.vis.visits.length+'/'+s.ack.length;}).join()}));
await tab(p,'visits');const empty9=await p.textContent('#vedit');const list9=await p.textContent('#vlist');
await p.reload();await p.waitForTimeout(300);const re9=await p.evaluate(()=>VIS.visits.length);
ok('9 "New case" opens a blank case (no visits, alerts or acknowledgements, also after reload); the previous case is kept with its visits and acknowledgement',ack9===1&&after9.v===0&&after9.al===0&&after9.ack===0&&after9.n===2&&/^[1-9]\d*\/1$/.test(after9.kept)&&/No visits yet/.test(empty9)&&list9===''&&re9===0,JSON.stringify(after9));
await ctx.close();

// ---------- 7 hypopyon / fibrin in Visits feed the existing safety and differential logic ----------
[ctx,p]=await page();
await tab(p,'hx');await p.click('#h5_0 .tbtn.yes');await p.selectOption('#h5_0 .clr[data-c="procTiming"]','within 6 weeks');
await add(p);await fill(p,'R',{hyp:'present — with pain / fibrin'});
const k7=await keys(p);const t7=await trig(p,'endophthalmitis');
await tab(p,'quick');const why7=await p.$$eval('#qout .qrow',x=>x.map(e=>e.innerText).join(' || '));const side7=await p.$$eval('#dxlist .dxname',x=>x.map(e=>e.textContent));
await fill(p,'R',{hyp:'',fib:'present'});const k7b=await keys(p);
await fill(p,'R',{fib:''});await add(p);await setDate(p,'2026-10-01');await fill(p,'L',{hyp:'present (type not noted)',fib:'present'});const k7c=await ids(p);
ok('7 hypopyon in the latest visit + surgery within 6 weeks fires SAF-03 (source "Visits, latest") and ranks HLA-B27 via the Eye-sign weights',
 k7.includes('endophthalmitis:main')&&/Hypopyon \(with pain \/ fibrin\) right eye \(Visits, latest\)/.test(t7)&&/Hypopyon — with pain \/ fibrin \(latest visit\)/.test(why7)&&side7.includes('HLA-B27 spondyloarthropathy / AAU'),t7);
ok('7b fibrin alone in the latest visit + recent procedure gives the fibrin/TASS variant; hypopyon/fibrin only in an OLDER visit fires nothing',k7b.includes('endophthalmitis:fibrin')&&!k7c.includes('endophthalmitis'),k7b.join(','));
await ctx.close();

// ---------- 8 Summary: latest visit, comparison, treatment, plan ----------
// ---------- 10 export then import restores visits exactly ----------
[ctx,p]=await page();
await tab(p,'quick');await p.fill('#qtext','68 yo, bilateral');await p.evaluate(()=>{quickAnalyse();});
await add(p);await setDate(p,'2026-11-20');
await fill(p,'R',{vaf:'logMAR',va:'0.48',iop:14,iopm:'Goldmann',cells:'2+',flare:'1+',cmo:'present',cmt:420,drops:'hourly',dropn:'pred forte'});
await fill(p,'L',{vaf:'CF',iop:12,cells:'1+',img:'OCT'});
await p.click('[data-act="vcopy"]');
await fill(p,'R',{vaf:'Snellen',va:'6/12',iop:31,iopm:'iCare',cells:'0.5+',cmo:'absent',cmt:330,drops:'4×/day',local:'periocular / sub-Tenon steroid',adv:'IOP up on steroid',plan:'Add IOP drops; taper steroid drops',rev:'1 week'});
await fill(p,'L',{vaf:'HM',kp:'fine',syn:'posterior',note:'Quiet fundus view limited'});
await p.click('#vcase>summary');await p.fill('#vlabel','Case A');
await tab(p,'summary');const s8=await p.textContent('#summaryout');
const want8=['VISITS (anonymised case: Case A):','Latest visit: '+(new Date(TODAY+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})),
 'CHANGE SINCE LAST VISIT:','Right eye (vs 20 Nov 2026):','IOP 14 → 31 mmHg (up 17)','VA logMAR 0.48 → 6/12 (better by 1.8 lines, ≈9 letters)','VA CF → HM (worse;','CURRENT TREATMENT AND PLAN:',
 'Steroid drops: 4×/day','Local steroid / injection today: periocular / sub-Tenon steroid','Plan: Add IOP drops; taper steroid drops','Review in: 1 week','NEXT STEPS TO CONSIDER:','IOP raised or risen'];
ok('8 Summary has the latest visit, the comparison, current treatment and plan, and the guide prompts, as plain text',want8.every(x=>s8.includes(x)),want8.filter(x=>!s8.includes(x)).join(' / '));
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const before10=await p.evaluate(()=>JSON.stringify(visPlain()));const ackBefore=await p.evaluate(()=>[...alertAck]);
await tab(p,'visits');if(!await p.$eval('#vcase',e=>e.open))await p.click('#vcase>summary');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act="vexport"]')]);
const file=path.join(os.tmpdir(),'uv-visits-test-'+Date.now()+'.json');await dl.saveAs(file);const fname=dl.suggestedFilename();
const exported=JSON.parse(fs.readFileSync(file,'utf8'));
await p.click('[data-act="vclear"]');await p.click('[data-act="vclear"]');await p.waitForTimeout(200);   // "Delete this case": the only case, so a blank one opens
const cleared=await p.evaluate(()=>VIS.visits.length+'/'+document.getElementById('qtext').value);
await tab(p,'visits');if(!await p.$eval('#vcase',e=>e.open))await p.click('#vcase>summary');
// a file from somewhere else, and a tampered one, are refused and change nothing
await p.setInputFiles('#vfile',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"hello":1}')});await p.waitForSelector('#vimp .vimpbox');const bad1=await p.textContent('#vimp');
const tam=JSON.parse(JSON.stringify(exported));tam.visits.visits[0].R.cells='9+';
await p.setInputFiles('#vfile',{name:'t.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(tam))});await p.waitForFunction(()=>/not one of the options/.test(document.getElementById('vimp').textContent));const bad2=await p.textContent('#vimp');
await p.setInputFiles('#vfile',{name:'n.json',mimeType:'application/json',buffer:Buffer.from('not json')});await p.waitForFunction(()=>/not JSON/.test(document.getElementById('vimp').textContent));
const stillEmpty=await nVisits(p);
await p.setInputFiles('#vfile',file);await p.waitForSelector('[data-imp="add"]');const ask=await p.textContent('#vimp');const beforeOk=await nVisits(p);
await p.click('[data-imp="cancel"]');const afterCancel=await nVisits(p);
await p.setInputFiles('#vfile',file);await p.waitForSelector('[data-imp="add"]');await p.click('[data-imp="add"]');
const after10=await p.evaluate(()=>JSON.stringify(visPlain()));const q10=await p.inputValue('#qtext');const lab10=await p.inputValue('#vlabel');
const ui10=[await p.inputValue(F('R','va')),await p.inputValue(F('R','iop')),await p.inputValue(F('R','plan')),await p.inputValue(F('L','vaf'))].join('|');
fs.unlinkSync(file);
ok('10 export → delete case → import as a new case restores the visits exactly (deep-equal, ids, copy marks, label) and the rest of the workup',
 canon(JSON.parse(before10))===canon(JSON.parse(after10))&&before10===after10&&exported.app==='uveitis-workup'&&/^uveitis-case-Case-A-\d{4}-\d{2}-\d{2}\.json$/.test(fname)&&cleared==='0/'&&q10==='68 yo, bilateral'&&lab10==='Case A'&&ui10==='6/12|31|Add IOP drops; taper steroid drops|HM',fname+' '+ui10);
ok('10b import validates and asks first: foreign, tampered and non-JSON files are refused with nothing changed; Cancel changes nothing; adding needs a tap',
 /not a case file exported from this app/.test(bad1)&&/Right eye AC cells: "9\+" is not one of the options/.test(bad2)&&stillEmpty===0&&/Add it as a new case\?/.test(ask)&&beforeOk===0&&afterCancel===0,bad2.slice(0,90));
await ctx.close();

// ---------- 11 phone / tablet / desktop: no sideways scroll; cards stack on a phone, side by side on tablet and desktop ----------
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,m);
 const tb=await p.$eval('.tab[data-v="visits"]',e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0;});
 await add(p);await setDate(p,'2026-12-01');await fill(p,'R',{va:'6/60',iop:35,cells:'4+',flare:'4+',haze:'3+',hyp:'present (type not noted)',plan:'A very long plan sentence that keeps going without any natural break to test wrapping on narrow screens, '.repeat(3)});
 await fill(p,'L',{vaf:'PL',iop:8,note:'Longwordwithoutspaces'.repeat(12)});
 await p.click('[data-act="vcopy"]');await fill(p,'R',{iop:40});
 for(const k of await keys(p))await p.click(`#alertpanel .al[data-k="${k}"] .al-top`);
 const g=await p.evaluate(()=>{const r=document.querySelector('#vedit .vcard[data-eye="R"]').getBoundingClientRect(),l=document.querySelector('#vedit .vcard[data-eye="L"]').getBoundingClientRect();
  return {sw:document.documentElement.scrollWidth,stack:l.top>=r.bottom-1&&Math.abs(l.left-r.left)<2,side:Math.abs(l.top-r.top)<2&&l.left>=r.right-1,anon:!!document.querySelector('#vanon').offsetParent};});
 ok(`11 ${w} px: no sideways scroll; eye cards ${w<700?'stacked':'side by side'}; Visits tab in view; reminder visible`,g.sw===w&&(w<700?g.stack:g.side)&&tb&&g.anon,JSON.stringify(g));
 await ctx.close();}

console.log('ERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

// Phase 3 acceptance tests (docs/phase3-vasculitis-scleritis.md, tests 1–11 + layout), through the real UI.
// Run with the site served on :8765 (see HANDOVER.md): node tests/phase3.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const keys=p=>p.$$eval('#alertpanel .al',x=>x.map(e=>e.dataset.k));
const add=async p=>{await tab(p,'visits');await p.click('[data-act="vadd"]');};
// fill one eye ('R', 'L') or the both-eyes block ('B') of the visit open in the editor.
// selects take the exact option or its grade prefix ("2+"); arrays tick checkboxes
const fill=async(p,e,o)=>{await tab(p,'visits');for(const [k,v] of Object.entries(o)){const s=`#vedit .vin[data-e="${e}"][data-f="${k}"]`;
 await p.$eval(s,el=>{const d=el.closest('details');if(d)d.open=true;});
 if(Array.isArray(v)){for(const x of v)await p.check(`${s}[value="${x}"]`);continue;}
 if(await p.$eval(s,el=>el.tagName)==='SELECT'){const val=await p.$eval(s,(el,pre)=>{const o=[...el.options].find(o=>o.value===pre||o.value.startsWith(pre+' '));return o?o.value:null;},String(v));
  if(val===null)throw new Error('no option '+v+' for '+k);await p.selectOption(s,val);}
 else await p.fill(s,String(v));}};
const guide=p=>p.$eval('#p3g',e=>{e.querySelectorAll('details').forEach(d=>d.open=true);return e.innerText;}).catch(()=>'');
const pattern=p=>p.$eval('#p3pattern',e=>e.textContent).catch(()=>'');
const dx=p=>p.$$eval('#dxlist .dxname',x=>x.map(e=>e.textContent));
const summary=p=>p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
const quick=async(p,t)=>{await tab(p,'quick');await p.fill('#qtext',t);await p.evaluate(()=>{quickAnalyse();buildSummary();});};
const RV2={vcells:'2+',rvVes:'vein',rvOcc:'yes',rvSig:['sheathing / cuffing'],rvDist:['mid-periphery','far periphery'],rvCon:['capillary non-perfusion / ischaemia']};
let ctx,p;

// ---------- 1 leakage only, no inflammation or damage: vascular leakage / vasculopathy, not definite retinal vasculitis ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',{cells:'0',vcells:'0',haze:'0',rvSig:['leakage (FFA)'],rvDist:['posterior pole']});
const g1=await guide(p),pt1=await pattern(p),s1=await summary(p),d1=await dx(p),k1=await keys(p);
ok('1 leakage only (AC/vitreous 0, no damage): "vascular leakage / vasculopathy: not definite retinal vasculitis"; no vasculitis causes, no ischaemia alert',
 /Vascular leakage \/ vasculopathy: not definite retinal vasculitis/.test(pt1)&&!/Bilateral|Right-eye .*retinal vasculitis\./.test(pt1)&&/Fluorescein leakage is a sign, not a diagnosis/.test(g1)
 &&/Look for the source of the leakage first/.test(g1)&&/Pattern: Right eye: Vascular leakage \/ vasculopathy: not definite/.test(s1)&&!d1.some(x=>/Behçet|Sarcoid|Eales/.test(x))&&!k1.some(k=>/ischaemic/.test(k)),pt1);
await fill(p,'R',{vcells:'1+',rvDist:['far periphery']});await p.uncheck('#vedit .vin[data-e="R"][data-f="rvDist"][value="posterior pole"]');
const pt1b=await pattern(p);
ok('1b isolated far-peripheral leakage with vitritis is still a sign, not retinal vasculitis',/Far-peripheral vascular leakage with intraocular inflammation: a sign .* not retinal vasculitis on its own/.test(pt1b),pt1b);
await ctx.close();

// ---------- 2 bilateral occlusive venular sheathing + vitritis + peripheral ischaemia ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',RV2);await fill(p,'L',RV2);
const pt2=await pattern(p),g2=await guide(p),d2=await dx(p),k2=await keys(p),s2=await summary(p);
const lv2=await p.$eval('#alertpanel .al[data-id="ischaemic-vasculitis"]',e=>e.className).catch(()=>'');
ok('2 pattern summary "Bilateral occlusive venular retinal vasculitis with peripheral ischaemia."; vasculitis differential (sarcoid, TB, Behçet, Eales) and must-not-miss / tests shown',
 pt2==='Bilateral occlusive venular retinal vasculitis with peripheral ischaemia.'&&['Sarcoidosis','Tuberculosis',"Behçet's disease"].every(x=>d2.includes(x))
 &&/Must not miss/.test(g2)&&/Ultra-widefield FFA of both eyes/.test(g2)&&/Most likely causes/.test(g2)&&/Pattern: Bilateral occlusive venular retinal vasculitis with peripheral ischaemia\./.test(s2),pt2+' | '+d2.slice(0,5).join(', '));
ok('2b urgent senior / ischaemia alert SAF-12 fires (critical), and the Summary lists it',k2.includes('ischaemic-vasculitis:main')&&/al-critical/.test(lv2)&&/SAF-12 Occlusive retinal vasculitis with ischaemia/.test(s2)&&/Senior review: PRP \/ anti-VEGF decision/.test(g2),k2.join(','));
// ---------- 10 steroid planned with syphilis / TB unknown: the existing infection-check alert fires once ----------
await tab(p,'tx');await p.click('.txchip[data-t="syssteroid"]');
const k10=await keys(p);
ok('10 vasculitis + systemic steroid ticked, syphilis/TB unknown: SAF-01 fires exactly once',k10.filter(k=>k.startsWith('steroid-before-infection')).length===1&&k10.includes('steroid-before-infection:main'),k10.join(','));
await ctx.close();

// ---------- 3 young, bilateral recurrent occlusions + vitritis: vasculitis not excluded by age / hypertension ----------
[ctx,p]=await page();
await quick(p,'28 yo');
await add(p);const Y={vcells:'1+',rvVes:'vein',rvOcc:'yes',rvSig:['occlusion'],rvQuad:['superotemporal','inferotemporal'],rvCon:['haemorrhages']};
await fill(p,'R',Y);await fill(p,'L',Y);await fill(p,'B',{bRisk:['hypertension'],bTempo:'relapsing'});
const pt3=await pattern(p),g3=await guide(p),d3=await dx(p);
ok('3 young + hypertension recorded: still "Bilateral occlusive venular retinal vasculitis" (not vasculopathy); vein-occlusion-versus-vasculitis discriminators shown',
 /^Bilateral occlusive venular retinal vasculitis/.test(pt3)&&!/not definite/.test(pt3)&&/Vein occlusion or occlusive vasculitis\?/.test(g3)&&/age 28; hypertension — these favour vein occlusion but never exclude vasculitis/.test(g3)
 &&/Both eyes: yes — favours vasculitis/.test(g3)&&/Intraocular inflammation \(AC \/ vitreous cells\): yes/.test(g3)&&/Recurrent or multifocal occlusions: yes/.test(g3)&&/Age or hypertension never excludes vasculitis\./.test(g3)
 &&/Retinal vein occlusion[^\n]*against: intraocular inflammation; both eyes/.test(g3),pt3);
await ctx.close();

// ---------- 4 branch retinal artery occlusions + hearing loss: Susac rises, audiology / MRI / neurology prompts, no encephalopathy needed ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',{cells:'0.5+',rvVes:'artery',rvOcc:'yes',rvSig:['occlusion']});
const k4a=await keys(p),d4a=await dx(p);
await fill(p,'B',{bSys:['hearing loss / tinnitus']});
const k4=await keys(p),d4=await dx(p),g4=await guide(p);
ok('4 arterial occlusion alone asks about hearing / brain symptoms (SAF-13 warning); adding hearing loss raises Susac to the top and fires the urgent Susac alert, without encephalopathy',
 k4a.includes('susac:ask')&&k4.includes('susac:main')&&!k4.includes('susac:ask')&&d4[0]==='Susac syndrome'&&d4.indexOf('Susac syndrome')<=Math.max(0,d4a.indexOf('Susac syndrome'))
 &&/Susac: audiogram, MRI brain \(look at the corpus callosum\), neurology \/ rheumatology/.test(g4)&&/do not wait for the full triad/.test(g4),d4.slice(0,3).join(', ')+' | '+k4.join(','));
await ctx.close();

// ---------- 5 macroaneurysms + vasculitis + neuroretinitis: IRVAN appears ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',{vcells:'1+',rvSig:['sheathing / cuffing','aneurysms / macroaneurysms'],rvCon:['neuroretinitis / macular star','hard exudates']});
const d5=await dx(p),g5=await guide(p);
ok('5 aneurysms + vasculitis + neuroretinitis: IRVAN in the differential (top 3) and in the guide causes',d5.slice(0,3).some(x=>/^IRVAN/.test(x))&&/IRVAN \(idiopathic retinal vasculitis, aneurysms, neuroretinitis\) — supports: retinal \(macro\)aneurysms; neuroretinitis/.test(g5),d5.slice(0,4).join(', '));
await ctx.close();

// ---------- 6 peripheral occlusive periphlebitis + neovascularisation: Eales, TB prompt, diagnosis of exclusion ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',{vcells:'1+',rvVes:'vein',rvOcc:'yes',rvSig:['sheathing / cuffing','neovascularisation'],rvDist:['far periphery'],rvCon:['capillary non-perfusion / ischaemia']});
const d6=await dx(p),g6=await guide(p),s6=await summary(p),k6=await keys(p);
ok('6 Eales considered (labelled "diagnosis of exclusion"), TB prompt in the tests, ischaemia alert fires',d6.slice(0,4).includes('Eales disease (diagnosis of exclusion)')
 &&/Eales disease is a diagnosis of exclusion: exclude TB \(IGRA, chest imaging\)/.test(g6)&&/Eales pattern: IGRA and chest imaging for TB/.test(g6)&&/Eales disease is a diagnosis of exclusion/.test(s6)&&k6.includes('ischaemic-vasculitis:main'),d6.slice(0,4).join(', '));
await ctx.close();

// ---------- 7 severe deep pain + tenderness + violaceous: anterior scleritis favoured over episcleritis ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',{scPain:'severe, deep / boring',scTend:'yes',scHue:'violaceous / bluish-red',scRed:'diffuse'});
const g7=await guide(p),d7=await dx(p);
ok('7 anterior scleritis favoured over episcleritis, with the discriminators shown',/Right eye: Anterior scleritis, diffuse \(favoured over episcleritis\)/.test(g7)&&/Favours scleritis: severe deep pain; tender globe; violaceous hue/.test(g7)
 &&d7.includes('Anterior scleritis')&&!d7.includes('Episcleritis')&&/Topical steroid alone does not control scleritis/.test(g7)&&/This app does not prescribe/.test(g7),d7.slice(0,3).join(', '));
// ---------- 10b scleritis + steroid planned: SAF-01 once ----------
await tab(p,'tx');await p.click('.txchip[data-t="syssteroid"]');const k10b=await keys(p);
ok('10b scleritis + systemic steroid ticked, syphilis/TB unknown: SAF-01 fires exactly once',k10b.filter(k=>k.startsWith('steroid-before-infection')).length===1,k10b.join(','));
await ctx.close();

// ---------- 8 mild sectoral redness, normal vision, no severe pain: episcleritis + return / escalation advice ----------
[ctx,p]=await page();
await add(p);await fill(p,'L',{scPain:'mild discomfort / irritation',scRed:'sectoral',scVis:'normal for this eye',scPhen:'redness blanched'});
const g8=await guide(p),d8=await dx(p),s8=await summary(p),k8=await keys(p);
ok('8 episcleritis favoured, with return / escalation advice, phenylephrine called supportive only, no urgent alert',/Left eye: Episcleritis, simple \/ sectoral \(favoured over scleritis\)/.test(g8)&&d8[0]==='Episcleritis'
 &&/Return \/ escalation advice Return the same day if the pain becomes severe or deep/.test(g8)&&/Return \/ escalation: Return the same day/.test(s8)&&/supportive only, not definitive/.test(g8)&&!k8.some(k=>/scleritis/.test(k)),d8.slice(0,2).join(', '));
await ctx.close();

// ---------- 9 necrotising scleritis, and posterior scleritis with serous RD: urgent alert + systemic / infection work-up ----------
[ctx,p]=await page();
await add(p);await fill(p,'R',{scPain:'severe, deep / boring',scThin:'necrosis with inflammation',scHue:'white avascular patch'});
const k9=await keys(p),g9=await guide(p),s9=await summary(p);
await tab(p,'invest');const pb9=await p.textContent('#pbout');
ok('9 necrotising scleritis: SAF-14 critical; ANCA / RF / syphilis / TB work-up in the guide, Investigations panel and Summary',k9.includes('scleritis-urgent:main')&&/Necrotising anterior scleritis with inflammation/.test(g9)
 &&/ANCA, RF \/ anti-CCP/.test(g9)&&/Syphilis \(treponemal\) serology and TB test \(IGRA\) before immunosuppression/.test(g9)&&/ANCA \(PR3 and MPO\), RF, anti-CCP/.test(pb9)&&/Treponemal syphilis serology/.test(pb9)&&/SAF-14 Necrotising scleritis/.test(s9)&&/pending \/ not yet recorded — .*ANCA/.test(s9),k9.join(','));
await ctx.close();
[ctx,p]=await page();
await add(p);await fill(p,'L',{scPain:'moderate',scVis:'reduced',srd:'present',scPost:['T-sign on B-scan']});
const k9b=await keys(p),g9b=await guide(p);
ok('9b posterior scleritis with serous RD: SAF-14 posterior (urgent), B-scan prompt; the CSC/serous-RD warning gives way to it',k9b.includes('scleritis-urgent:posterior')&&!k9b.some(k=>k.startsWith('serous-rd'))&&/Left eye: Posterior scleritis/.test(g9b)&&/B-scan \(T-sign, scleral thickening\)/.test(g9b),k9b.join(','));
await ctx.close();

// ---------- 11 switching saved cases does not mix vasculitis / scleritis fields ----------
[ctx,p]=await page();
const nm=async n=>{await tab(p,'cases');await p.fill('#cname',n);await p.$eval('#cname',el=>el.dispatchEvent(new Event('change',{bubbles:true})));};
const openCase=async n=>{await tab(p,'cases');const id=await p.evaluate(n=>CIDX.list.find(c=>c.name===n).id,n);if(id!==await p.evaluate(()=>CIDX.cur))await p.click(`#clist [data-cact="open"][data-id="${id}"]`);await p.waitForTimeout(100);};
const st=()=>p.evaluate(()=>{const v=visLatest()||{};return JSON.stringify({R:v.R,L:v.L,B:v.B||{}})+'|'+(document.getElementById('p3g').innerText.split('\n').slice(0,4).join(' / '))+'|'+[...document.querySelectorAll('#alertpanel .al')].map(e=>e.dataset.k).join(',');});
await nm('Vessel Case');await add(p);await fill(p,'R',RV2);await fill(p,'B',{bSys:['oral ulcers']});const A=await st();
await p.click('.controls button:text-is("New case")');await nm('Red Eye Case');await add(p);await fill(p,'L',{scPain:'severe, deep / boring',scTend:'yes'});const Bc=await st();
await openCase('Vessel Case');const A2=await st();await openCase('Red Eye Case');const B2=await st();
await p.reload();await p.waitForTimeout(300);const B3=await st();
ok('11 two cases: vasculitis fields, both-eyes clues, guide and alerts stay with their own case after switching and reload',A===A2&&Bc===B2&&B3===Bc&&/rvSig/.test(A)&&!/scPain/.test(A)&&/scPain/.test(Bc)&&!/rvSig|oral ulcers/.test(Bc)&&/ischaemic-vasculitis/.test(A)&&!/ischaemic-vasculitis/.test(Bc),A.slice(-80)+' || '+Bc.slice(-80));
// export file keeps the new fields valid on re-import (validation knows them)
const v11=await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(snapshot()));const r=visValidate({app:'uveitis-workup',kind:'case',version:1,visits:s.vis});return r.err||'valid';});
const bad11=await p.evaluate(()=>{const s=JSON.parse(JSON.stringify(snapshot()));s.vis.visits[0].L.scPain='agony';return visValidate({app:'uveitis-workup',kind:'case',version:1,visits:s.vis}).err||'';});
ok('11b the new fields pass the strict case-file check; a tampered value is refused',v11==='valid'&&/is not one of the options/.test(bad11),bad11);
await ctx.close();

// ---------- Quick DDx shorthand for the new terms ----------
[ctx,p]=await page();
const sh=[['RV, oral ulcers, hypopyon',"Behçet's disease"],['susac',"Susac syndrome"],['IRVAN','IRVAN'],['eales, neovascularisation','Eales'],['FBA','Frosted branch'],['episcleritis','Episcleritis'],['necrotising scleritis','Necrotising scleritis'],['posterior scleritis, T-sign','Posterior scleritis'],['scleritis','Anterior scleritis'],['BRAO, hearing loss','Susac']];
const shr=[];for(const [t,want] of sh){await quick(p,t);const top=await p.$$eval('#qout .qdx',x=>x.slice(0,1).map(e=>e.textContent)[0]||'');shr.push([t,top,top.startsWith(want)]);}
const kq=await (async()=>{await quick(p,'necrotising scleritis');return keys(p);})();
ok('Quick DDx shorthand: RV, Susac, IRVAN, Eales, FBA, episcleritis, necrotising / posterior scleritis, T-sign, scleritis, BRAO; "necrotising scleritis" is not read as retinitis',shr.every(x=>x[2])&&!kq.some(k=>k.startsWith('retinitis'))&&kq.includes('scleritis-urgent:main'),shr.filter(x=>!x[2]).map(x=>x[0]+'→'+x[1]).join(' / ')||'all top');
await ctx.close();

// ---------- 12 (layout part) phone / tablet / desktop: the new sections open add no sideways scroll ----------
for(const [w,h,m] of [[375,740,true],[800,1100,true],[1280,800,false]]){[ctx,p]=await page(w,h,m);
 await add(p);await fill(p,'R',Object.assign({},RV2,{scPain:'severe, deep / boring',scPost:['T-sign on B-scan']}));await fill(p,'B',{bSys:['hearing loss / tinnitus'],bDrug:['intravitreal anti-VEGF (esp. brolucizumab)']});
 await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
 const g=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,guide:!!document.querySelector('#p3guide')}));
 await tab(p,'summary');const sw2=await p.evaluate(()=>document.documentElement.scrollWidth);
 ok(`12 ${w} px: Visits with every vasculitis / scleritis section open, and the Summary, fit without sideways scroll`,g.sw===w&&sw2===w&&g.guide,JSON.stringify(g)+' '+sw2);
 await ctx.close();}

console.log('ERRS',errs);console.log(fails?fails+' FAILED':'ALL PASS');await b.close();})();

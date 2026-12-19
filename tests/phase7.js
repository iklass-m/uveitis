// Phase 7 history questionnaire (docs/phase7-history-questionnaire.md): the approved form item by item, answer states per case,
// follow-up list + re-ask checklist, the 10 cluster prompts (no score change), shared answers with History / ROS, export / import,
// Summary + letter line, widths 375 / 800 / 1280. Run with the site served on :8765: node tests/phase7.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
// ---- the approved form, parsed from the spec text ----
function parseSpec(){const t=fs.readFileSync(path.join(__dirname,'..','docs','phase7-history-questionnaire.md'),'utf8').replace(/\r\n/g,'\n');
 const body=t.slice(t.indexOf('## Approved form text'));const secs=[];let S=null,kind=null;
 const nrm=x=>x.trim().replace(/[:.]\s*$/,'').trim();
 const list=(s,g)=>s.split(';').map(nrm).filter(Boolean).map((q,i)=>({q,k:kind,g:i?undefined:g}));
 for(const raw of body.split('\n')){const line=raw.trim();if(!line)continue;
  let m=/^### (\d)\. (.+)$/.exec(line);
  if(m){let title=m[2];kind=null;const km=/\s*\((Yes \/ No(?: \/ Maybe)?)\)\s*$/.exec(title);if(km){kind=/Maybe/.test(km[1])?'ynm':'yn';title=title.slice(0,km.index);}
   S={n:+m[1],t:title.trim(),items:[],note:null};secs.push(S);continue;}
  if(!S||/^Thank you/.test(line))continue;
  if(line.startsWith('- ')){const b=line.slice(2);
   if(b.includes('☐')){const [q,...o]=b.split('☐');S.items.push({q:nrm(q),k:'c',o:o.map(x=>x.trim())});}
   else if(S.n===6){const i=b.indexOf(': ');S.items.push(...list(b.slice(i+2),b.slice(0,i)));}
   else S.items.push({q:nrm(b),k:'t'});continue;}
  m=/\((Yes \/ No(?: \/ Maybe)?)\)/.exec(line);
  if(m){kind=/Maybe/.test(m[1])?'ynm':'yn';const before=line.slice(0,m.index).trim(),after=line.slice(m.index+m[0].length).trim();
   if(before)S.note=before;if(after)S.items.push(...list(after));continue;}
  if(kind&&line.includes(';')){const c=line.indexOf(': ');if(S.n===2&&c>0&&!line.slice(0,c).includes(';'))S.items.push(...list(line.slice(c+2),line.slice(0,c)+':'));else S.items.push(...list(line));continue;}
 }
 return secs;}
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');return [ctx,p];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info&&!c?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const open=async(p,id)=>{await tab(p,'hx');await p.$eval('#hq-'+id,e=>{e.closest('details').open=true;});};
const ans=async(p,id,v)=>{await open(p,id);await p.click(`#hq-${id} .hqb[data-v="${v}"]`);};   // v = y | n | m | '' (Not assessed)
const txt=async(p,id,v)=>{await open(p,id);await p.fill(`#hq-${id} .hqt`,v);};
const hx=async(p,id,a)=>{await tab(p,id[0]==='h'?'hx':'ros');await p.click(`#${id} .tbtn.${a}`);};
const qst=(p,id)=>p.evaluate(id=>flagged.has(id)?'y':denied.has(id)?'n':'',id);
const hq=(p,id)=>p.evaluate(id=>HQ.a[id]||'',id);
const scores=p=>p.evaluate(()=>JSON.stringify(computeScores().map(([d,v])=>[d,Math.round(v*1e6)/1e6])));
const top=p=>p.$eval('#hqtop',e=>e.innerText);
let ctx,p;

// ---------- 1 the approved form: every section and item, same wording and options, nothing extra; no identifiers ----------
const spec=parseSpec();
[ctx,p]=await page(1280,900,false);
const app=await p.evaluate(()=>HQS.map(S=>({n:S.n,t:S.t,note:S.note||null,items:S.items.map(([id])=>{const it=HQI[id];return {id,q:it.q.trim().replace(/[:.]\s*$/,'').trim(),k:it.k==='t3'?'t':it.k,o:it.k==='c'?it.o:undefined,g:it.g,s:it.s};})})));
const counts=spec.map(S=>{const A=app.find(x=>x.n===S.n)||{items:[]};return S.n+': form '+S.items.length+' / app '+A.items.length;});
console.log('     item counts per section — '+counts.join(' · ')+' · total form '+spec.reduce((a,S)=>a+S.items.length,0)+' / app '+app.reduce((a,S)=>a+S.items.length,0));
let diff=[];
ok('1a seven sections, in order, with the form headings',spec.length===7&&app.length===7&&spec.every((S,i)=>app[i].n===S.n&&app[i].t===S.t),JSON.stringify(app.map(a=>a.t)));
spec.forEach((S,i)=>{const A=app[i];if(A.items.length!==S.items.length)diff.push('section '+S.n+' count '+S.items.length+' vs '+A.items.length);
 S.items.forEach((it,j)=>{const x=A.items[j];if(!x){diff.push(S.n+': missing '+it.q);return;}
  if(x.q!==it.q)diff.push(S.n+': "'+it.q+'" vs "'+x.q+'"');if(x.k!==it.k)diff.push(S.n+': kind of '+it.q+' '+it.k+' vs '+x.k);
  if(it.o&&JSON.stringify(it.o)!==JSON.stringify(x.o))diff.push(S.n+': options of '+it.q);
  if((it.g||null)!==(x.g||null))diff.push(S.n+': sub-heading before '+it.q+' "'+it.g+'" vs "'+x.g+'"');});
 if((S.note||null)!==(A.note||null))diff.push(S.n+': note "'+S.note+'" vs "'+A.note+'"');});
ok('1b every item of the approved form present with the same wording, answer type, options and sub-headings; no extra and none missing',diff.length===0,diff.slice(0,8).join(' | '));
const ui=await p.evaluate(()=>({n:document.querySelectorAll('#hq .hqi').length,ynm:[...document.querySelectorAll('#hq .hqi')].filter(d=>d.querySelector('.hqb[data-v="m"]')).length,
 yn:[...document.querySelectorAll('#hq .hqi')].filter(d=>d.querySelector('.hqb')&&!d.querySelector('.hqb[data-v="m"]')).length,
 na:document.querySelectorAll('#hq .hqb.hqna.on').length,text:document.getElementById('hq').innerText,
 tagsOk:HQL.every(it=>!!document.querySelector('#hq-'+it.id+' .hqsrc')===(it.s!=='W')),srcs:[...new Set(HQL.map(i=>i.s))].sort().join(','),
 rel:HQL.filter(i=>i.sec===2).every(i=>document.querySelector('#hq-'+i.id+' .hqrel'))&&!HQL.filter(i=>i.sec!==2).some(i=>document.querySelector('#hq-'+i.id+' .hqrel'))}));
const ynmSpec=spec.reduce((a,S)=>a+S.items.filter(i=>i.k==='ynm').length,0),ynSpec=spec.reduce((a,S)=>a+S.items.filter(i=>i.k==='yn').length,0);
ok('1c Yes/No/Maybe/Not assessed on every Yes/No/Maybe item ('+ynmSpec+'), Yes/No/Not assessed on every Yes/No item ('+ynSpec+'), all start Not assessed; family items have the optional relative box',
 ui.ynm===ynmSpec&&ui.yn===ynSpec&&ui.na===ynmSpec+ynSpec&&ui.rel,JSON.stringify(ui).slice(0,200));
ok('1d no Name / Date of birth / Date today fields; Age kept; the anonymised note at the top',!/Date of birth|Date today|\bName\b/.test(ui.text.replace('Anonymised: do not type names, dates of birth or hospital numbers.',''))
 &&/Anonymised: do not type names, dates of birth or hospital numbers\./.test(ui.text)&&app[2].items[0].q==='Age');
ok('1e [added] and merged-source items carry a source tag (code field + subtle UI tag); Whitcup items none',ui.tagsOk&&ui.srcs==='A,CEENTA,Pautler,VISTA,W,Wheaton',ui.srcs);
ok('1f groups collapsed by default, each header shows answered / Yes / Maybe counts',await p.evaluate(()=>[...document.querySelectorAll('#hq .hqg')].every(d=>!d.open&&/^0\/\d+ answered$/.test(d.querySelector('.hqcnt').textContent))));
await ctx.close();

// ---------- 2 four states stored distinctly per case; no mixing on case switch ----------
[ctx,p]=await page();
await ans(p,'p_hep','y');await ans(p,'p_anaem','n');await ans(p,'p_pneum','m');await ans(p,'t_hf','m');await ans(p,'t_hf','');   // Not assessed again
await txt(p,'e_prob','left red eye');await p.click('#hq-e_eye .hqc[data-o="Left eye"]');
const a2=await p.evaluate(()=>JSON.stringify(HQ));
const c1=await p.evaluate(()=>CIDX.cur);
await p.evaluate(()=>caseNew());const empty2=await p.evaluate(()=>JSON.stringify(HQ)+document.querySelectorAll('#hq .hqb.on:not(.hqna)').length);
await ans(p,'p_hep','n');await ans(p,'p_anaem','m');
const c2=await p.evaluate(()=>CIDX.cur),b2=await p.evaluate(()=>JSON.stringify(HQ.a));
await p.evaluate(c=>caseOpen(c),c1);const back1=await p.evaluate(()=>JSON.stringify(HQ));
const ui2=await p.evaluate(()=>['p_hep','p_anaem','p_pneum','t_hf','p_measles'].map(id=>document.querySelector('#hq-'+id+' .hqb.on').dataset.v||'na').join(','));
await p.evaluate(c=>caseOpen(c),c2);const back2=await p.evaluate(()=>JSON.stringify(HQ.a));
ok('2a Yes / No / Maybe / Not assessed stored as four distinct states (y, n, m, absent key)',/"p_hep":"y"/.test(a2)&&/"p_anaem":"n"/.test(a2)&&/"p_pneum":"m"/.test(a2)&&!/t_hf/.test(a2)&&/"e_prob":"left red eye"/.test(a2)&&/"e_eye":\["Left eye"\]/.test(a2),a2);
ok('2b a new case starts with everything Not assessed',empty2==='{"a":{},"t":{},"c":{},"r":{}}0',empty2);
ok('2c switching cases keeps each case\'s own answers (no mixing), and the buttons show them',back1===a2&&ui2==='y,n,m,na,na'&&b2==='{"p_hep":"n","p_anaem":"m"}'&&back2===b2,[back1,ui2,back2].join(' | '));
await ctx.close();

// ---------- 3 follow-up list and the re-ask checklist ----------
[ctx,p]=await page();
const v0=await p.evaluate(()=>hqVerify().filter(v=>v.flag).length);
await ans(p,'f_tb','y');await p.fill('#hq-f_tb .hqrel','father');await ans(p,'p_toxo','m');await ans(p,'r_hear','y');await ans(p,'t_live','m');
await ans(p,'t_tb','n');await ans(p,'s_ivdu','y');await txt(p,'e_inj','none');await txt(p,'e_past','iritis 2019');await ans(p,'r_preg','n');await ans(p,'r_planpreg','n');
const t3=await top(p);const V3=await p.evaluate(()=>hqVerify().map(v=>v.l+'='+v.st+(v.flag?'!':'')).join(' ; '));
const order=['Follow up verbally','2. Family history','Family: Tuberculosis — Yes (father)','5. Past illnesses','Toxoplasmosis — Maybe','6. Review of systems','Hearing loss — Yes','7. Before immune-suppressing treatment','Recent live vaccines — Maybe'];
ok('3a "Follow up verbally": every Yes and Maybe, grouped by section in form order, relative shown',order.every((s,i)=>t3.indexOf(s)>=0&&(i===0||t3.indexOf(s)>t3.indexOf(order[i-1]))),t3.slice(0,400));
ok('3b re-ask checklist: all 6 critical items flagged when blank; TB No and pregnancy No flagged, eye injury "none" = No flagged; injected drugs Yes and past eye inflammation written are not',
 v0===6&&V3==='TB (contact, treated or past)=np! ; STI / syphilis=! ; Injected drugs=y ; Eye injury / trauma=n! ; Prior episodes / past eye inflammation=y ; Pregnancy or pregnancy plans=np!',V3);
const vt=await p.$eval('#hqtop .hqver',e=>{e.open=true;return e.innerText;});
ok('3c each re-ask row shows its current answers ("Contact with tuberculosis… — No", "Eye injuries… — “none”", "not assessed") and the ⚑ re-ask mark',/Re-ask: questionnaires contain errors \(4 to re-ask\)/.test(vt)&&/Contact with tuberculosis, or treated for TB — No/.test(vt)&&/Eye injuries, especially penetrating injuries — “none”/.test(vt)&&/Sexually transmitted infection, or tested for one — not assessed/.test(vt)&&(vt.match(/⚑ re-ask/g)||[]).length===4,vt.slice(0,500));
await p.click('#hqtop .hqf[data-go="p_toxo"]');
ok('3d tapping a follow-up line opens its group and jumps to the item',await p.evaluate(()=>{const e=document.getElementById('hq-p_toxo'),r=e.getBoundingClientRect();return e.closest('details').open&&r.top>=0&&r.bottom<=innerHeight;}));
await ctx.close();

// ---------- 4 the 10 cluster prompts: each fires on its combination, only as text; no score change beyond the shared answers ----------
const CL=[['behcet',['r_mouth','r_genital','r_rash','r_joints']],['sarc',['r_cough','p_en','r_joints']],['b27',['r_backbed']],['vkh',['r_hear','r_white']],
 ['rp',['r_lobes','r_sinus'],[['e_past','scleritis 2022']]],['gpa',['r_nosebleed','r_haemop','r_haemat']],['tbly',['r_sweats']],['ibd',['r_diarr','r_joints']],
 ['sle',['r_photo','r_rash','r_hair']],['tattoo',['r_tattoo'],[['e_prob','red painful right eye']]]];
[ctx,p]=await page(1280,900,false);
for(const [k,its,texts] of CL){await p.evaluate(()=>{resetAll();});
 for(const id of its.slice(0,-1))await ans(p,id,'y');for(const [id,v] of texts||[])await txt(p,id,v);
 const before=await p.evaluate(()=>hqClusters().map(c=>c.k));
 await ans(p,its[its.length-1],'y');
 const C=await p.evaluate(()=>hqClusters().map(c=>c.k+(c.weak?'?':''))),S1=await scores(p),Y=await p.evaluate(()=>JSON.stringify([[...flagged].sort(),[...denied].sort()]));
 // the questionnaire contributes nothing beyond the shared History / ROS answers: clear it without touching those, scores identical
 const S2=await p.evaluate(()=>{const keep=HQ;HQ=HQ0();recompute();const s=JSON.stringify(computeScores().map(([d,v])=>[d,Math.round(v*1e6)/1e6]));HQ=keep;hqRefresh();return s;});
 const Y2=await p.evaluate(()=>JSON.stringify([[...flagged].sort(),[...denied].sort()]));
 const btn=await p.$(`#hqtop .hqcl .hqgo[data-go]:not(.weak)`);const txtC=btn?await btn.innerText():'';
 if(btn)await btn.click();const jumped=await p.evaluate(id=>{const e=document.getElementById('hq-'+id);return e.closest('details').open&&e.getBoundingClientRect().top>=0;},its[0]);
 ok('4 '+k+': prompt fires only when the whole combination is Yes, shows at the top, jumps to the item, and changes no score ('+txtC.slice(0,70)+'…)',
  !before.includes(k)&&C.includes(k)&&S1===S2&&Y===Y2&&/^Consider /.test(txtC)&&jumped,[before,C,S1===S2,txtC.slice(0,60),jumped].join(' | '));}
// tattoo without any uveitis recorded does not fire; an unmapped item never changes a score
await p.evaluate(()=>{resetAll();});const s0=await scores(p);await ans(p,'r_tattoo','y');const tNo=await p.evaluate(()=>hqClusters().length);
await p.evaluate(()=>{resetAll();});const s4=await scores(p);for(const id of ['p_zika','r_wheeze','s_soil','f_glauc','t_hf','p_toxo','r_lobes'])await ans(p,id,'y');
await txt(p,'s_travel','Brazil 2024');const s5=await scores(p),f5=await p.evaluate(()=>flagged.size+denied.size);
ok('4k tattoo swelling with no uveitis recorded: no prompt; items with no History / ROS link change no score at all',tNo===0&&s4===s5&&f5===0,[tNo,s4===s5,f5].join(' | '));
// ---------- 5 Maybe-only weaker line ----------
await p.evaluate(()=>{resetAll();});await ans(p,'r_mouth','y');await ans(p,'r_genital','y');await ans(p,'r_rash','y');await ans(p,'p_arth','m');   // ROS is Yes/No only: the Maybe comes from Past illnesses
const w5=await p.evaluate(()=>hqClusters().map(c=>c.k+(c.weak?'?':'')).join(','));const t5=await top(p);
await ans(p,'p_arth','');const w5b=await p.evaluate(()=>hqClusters().length);
ok('5 a combination completed only by a Maybe gives the weaker line (not the full prompt); a part not assessed gives nothing',
 w5==='behcet?'&&/Possible pattern, Maybes to confirm: Behçet disease — Arthritis/.test(t5)&&!/Consider Behçet/.test(t5)&&w5b===0,[w5,t5.slice(0,200),w5b].join(' | '));
await ctx.close();

// ---------- 6 shared answers with History / ROS, both ways ----------
[ctx,p]=await page();
await ans(p,'r_hear','y');const s6a=[await qst(p,'r8_0'),await p.$eval('#r8_0 .tbtn.yes',e=>e.classList.contains('on'))];
await hx(p,'r8_0','no');const s6b=[await hq(p,'r_hear'),await hq(p,'r_ring'),await p.evaluate(()=>computeEvidence().p6.hear.st)];
await hx(p,'r8_0','na');const s6c=[await hq(p,'r_hear'),await hq(p,'r_ring')];
await ans(p,'r_hear','n');const s6d=await qst(p,'r8_0');await ans(p,'r_ring','n');const s6e=[await qst(p,'r8_0'),await p.evaluate(()=>computeEvidence().p6.hear.st)];
await ans(p,'p_en','m');const s6f=await qst(p,'r2_0');await hx(p,'r2_0','yes');const s6g=await hq(p,'p_en');
await ans(p,'s_pill','n');const s6h=await qst(p,'h7_10');await hx(p,'h7_10','no');const s6i=await hq(p,'s_pill');
await ans(p,'r_fever','y');const s6j=await qst(p,'r0_0');await ans(p,'r_fever','');const s6k=await qst(p,'r0_0');
await hx(p,'h7_7','yes');const s6l=await hq(p,'s_ivdu');
ok('6a questionnaire Yes → linked question Yes (button lit); question No → every linked item No (and the finding absent); question Not asked → items Not assessed',
 s6a.join()==='y,true'&&s6b.join()==='n,n,a'&&s6c.join()===',',JSON.stringify([s6a,s6b,s6c]));
ok('6b all items of a fully covering link No → question No (Phase 6 absent); one No alone does not',s6d===''&&s6e.join()==='n,a',JSON.stringify([s6d,s6e]));
ok('6c Maybe never sets the question (zero weight); the question answered Yes updates the 1-to-1 item',s6f===''&&s6g==='y',JSON.stringify([s6f,s6g]));
ok('6d partial link: item No leaves the broader question unanswered; question No sets the item No; removing the only Yes clears the question; History Yes → item Yes',
 s6h===''&&s6i==='n'&&s6j==='y'&&s6k===''&&s6l==='y',JSON.stringify([s6h,s6i,s6j,s6k,s6l]));
// every link, both ways, and the same score as answering the History / ROS question directly
const all6=await p.evaluate(()=>{const bad=[];HQMAP.forEach(m=>{resetAll();hqSet(m.it[0],'y');if(!flagged.has(m.q))bad.push(m.q+' not Yes');
  resetAll();const card=document.getElementById(m.q);card.querySelector('.tbtn.no').click();if(m.it.some(i=>HQ.a[i]!=='n'))bad.push(m.q+' No not copied');});resetAll();return bad;});
const sq=await (async()=>{await p.evaluate(()=>resetAll());await ans(p,'r_backbed','y');await ans(p,'s_dog','y');const a=await scores(p);
 await p.evaluate(()=>resetAll());await hx(p,'r1_0','yes');await hx(p,'h7_1','yes');const c=await scores(p);return [a,c];})();
ok('6e all '+(await p.evaluate(()=>HQMAP.length))+' links work both ways; answering in the questionnaire scores exactly as answering the History / ROS question',all6.length===0&&sq[0]===sq[1],all6.join(', ')+' | '+sq.join(' vs '));
await ctx.close();

// ---------- 7 export / import round trip, old export, strict validation ----------
[ctx,p]=await page();
await ans(p,'f_tb','y');await p.fill('#hq-f_tb .hqrel','mother');await ans(p,'p_toxo','m');await ans(p,'r_wheeze','n');await txt(p,'e_first','March 2024');
await p.click('#hq-e_sym .hqc[data-o="Floating dots"]');await open(p,'m_hw');await p.fill('#hq-m_hw input[data-id="m_hw_0"]','170 cm');
await p.evaluate(()=>{VIS.label='Round Trip';});const want=await p.evaluate(()=>JSON.stringify(HQ));
const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>visExport())]);const file=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
const imp=async o=>{await tab(p,'cases');await p.setInputFiles('#cfile',{name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(o))});await p.waitForTimeout(150);return p.$eval('#cimp',e=>e.innerText);};
await p.evaluate(()=>caseNew());const i0=await imp(file);await p.click('#cimp button[data-imp="add"]');
const got=await p.evaluate(()=>JSON.stringify(HQ)),gotUi=await p.evaluate(()=>[document.querySelector('#hq-f_tb .hqrel').value,document.querySelector('#hq-e_first .hqt').value,document.querySelector('#hq-m_hw input[data-id="m_hw_0"]').value,document.querySelector('#hq-e_sym .hqc.on').dataset.o].join('|'));
ok('7a export → import as a new case: every answer comes back (states, relative, text, ticks, height)',/Add it as a new case\?/.test(i0)&&got===want&&gotUi==='mother|March 2024|170 cm|Floating dots'&&!!file.workup.hq,got+' vs '+want);
const old=JSON.parse(JSON.stringify(file));delete old.workup.hq;old.workup.yes=['r8_0'];old.workup.no=['h7_7'];old.visits.label='Old Export';
const iOld=await imp(old);await p.click('#cimp button[data-imp="add"]');const oldHQ=await p.evaluate(()=>JSON.stringify(HQ));
ok('7b an old export (no questionnaire) imports: everything Not assessed except links that follow its own History / ROS answers (ROS hearing Yes stays a question-level Yes, injected drugs No → item No)',
 /Add it as a new case\?/.test(iOld)&&oldHQ==='{"a":{"s_ivdu":"n"},"t":{},"c":{},"r":{}}',oldHQ);
const bads=[['a',{p_toxo:'x'}],['a',{nope:'y'}],['a',{r_wheeze:'m'}],['c',{e_sym:['Purple']}],['r',{p_toxo:'aunt'}],['t',{e_first:'x'.repeat(301)}]].map(([k,v])=>{const o=JSON.parse(JSON.stringify(file));o.workup.hq=Object.assign({a:{},t:{},c:{},r:{}},{[k]:v});return o;});
const conflict=JSON.parse(JSON.stringify(file));conflict.workup.hq={a:{s_ivdu:'y'},t:{},c:{},r:{}};conflict.workup.no=['h7_7'];
const msgs=[];for(const o of bads.concat([conflict]))msgs.push(await imp(o));
ok('7c strict import: a wrong state, unknown item, Maybe on a Yes/No item, unknown tick, relative outside family history, overlong text, or a Yes contradicting its linked question No is refused',
 msgs.every(m=>/^Not imported/.test(m)&&/History questionnaire/.test(m)),msgs.map(m=>m.slice(0,70)).join(' | '));
await ctx.close();

// ---------- 8 Summary section and the clinic-letter line ----------
[ctx,p]=await page();
const sum0=await p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
await ans(p,'p_toxo','y');await ans(p,'r_backbed','y');await ans(p,'f_tb','m');await open(p,'e_sym');await p.click('#hq-e_sym .hqc[data-o="Pain"]');
const sum8=await p.evaluate(()=>{buildSummary();return document.getElementById('summaryout').textContent;});
const let8=await p.evaluate(()=>outLetter().text);
ok('8a Summary "HISTORY QUESTIONNAIRE": positives, ticks, Maybes, critical items to re-ask, patterns; absent when the questionnaire is unused',
 !/HISTORY QUESTIONNAIRE/.test(sum0)&&/HISTORY QUESTIONNAIRE:\n  Follow up verbally — positives \(Yes\):\n    5\. Past illnesses — have you ever had any of these\?: Toxoplasmosis\n    6\. Review of systems — in the past 6 to 12 months: Back pain in bed or on waking\n  Ticked:\n    Symptoms: Pain\n  Follow up verbally — Maybes:\n    2\. Family history: Family: Tuberculosis\n  Critical items to re-ask \(No or not assessed\):\n    TB \(contact, treated or past\): not assessed/.test(sum8)
 &&/Patterns to consider \(prompts only; scores unchanged\):\n    • Consider HLA-B27/.test(sum8),sum8.slice(sum8.indexOf('HISTORY QUESTIONNAIRE'),sum8.indexOf('HISTORY QUESTIONNAIRE')+700));
ok('8b clinic letter: one short questionnaire positives line under history (linked items already listed as History / ROS are not repeated)',/RELEVANT HISTORY AND SYSTEMIC FEATURES[\s\S]*• Questionnaire positives: Toxoplasmosis\n/.test(let8),let8.slice(let8.indexOf('RELEVANT HISTORY'),let8.indexOf('RELEVANT HISTORY')+400));
await ctx.close();

// ---------- 9 layouts ----------
for(const [w,h,m] of [[375,740,true],[800,1000,true],[1280,900,false]]){[ctx,p]=await page(w,h,m);
 await p.evaluate(()=>document.querySelectorAll('#hq details').forEach(d=>{d.open=true;}));await ans(p,'f_tb','y');await ans(p,'r_backbed','y');await ans(p,'p_toxo','m');
 const L=await p.evaluate(()=>{const q=document.querySelector('#hq-f_cancer .hqq').getBoundingClientRect(),s=document.querySelector('#hq-f_cancer .hqseg').getBoundingClientRect();
  return {sw:document.documentElement.scrollWidth,vw:innerWidth,stacked:s.top>=q.bottom-1,over:[...document.querySelectorAll('#hq *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).length};});
 ok('9 width '+w+': no sideways scroll, nothing past the edge, buttons '+(w<=600?'stacked under':'beside')+' the question',L.sw===L.vw&&L.over===0&&L.stacked===(w<=600),JSON.stringify(L));await ctx.close();}

console.log('ERRS',errs);console.log(fails||errs.length?'FAILURES: '+fails:'ALL PASS');await b.close();})();

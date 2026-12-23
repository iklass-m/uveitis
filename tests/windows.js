// The "open in another window" warning: real second window = warned; reload / reopen of a single window = never warned and nothing lost.
// Run with the site served on :8765: node tests/windows.js   (expect "ALL PASS")
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0;const errs=[];const U='http://localhost:8765/';
const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(i!==undefined?'  ['+i+']':''));};
const warned=p=>p.evaluate(()=>{const r=document.getElementById('resbar');return r.classList.contains('on')&&/another window/.test(r.textContent);});
const open=async c=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);return p;};
const type=async(p,t)=>{await p.click('.tab[data-v="quick"]');await p.click('#qtext');await p.keyboard.type(t);};
const q=p=>p.evaluate(()=>document.getElementById('qtext').value);
let n=0,lost=0;
for(let i=0;i<12;i++){const c=await b.newContext(),p=await open(c);await type(p,'hypopyon '+i);
 if(i%2)await p.reload();else await p.goto(U);await p.waitForTimeout(1500);
 if(await warned(p))n++;if(await q(p)!=='hypopyon '+i)lost++;await c.close();}
ok('one window, reload/reopen straight after typing, 12 times: no warning',n===0,n);
ok('… and the last words typed are kept every time',lost===0,lost);
{const c=await b.newContext(),p=await open(c);await type(p,'snowballs');await p.click('.tab[data-v="cases"]');await p.click('.controls button:text-is("New case")');await p.reload();await p.waitForTimeout(1500);
 ok('new case then reload: both cases kept, no warning',await p.evaluate(()=>CIDX.list.length)===2&&!await warned(p));await c.close();}
{const c=await b.newContext(),a=await open(c),d=await open(c);await a.waitForTimeout(1200);await type(d,'scleritis');await a.waitForTimeout(1500);
 ok('two real windows: the other one is warned',await warned(a));
 await d.close();await a.evaluate(()=>hideResBar());await a.reload();await a.waitForTimeout(1200);
 ok('second window closed, first reloaded: no warning',!await warned(a));await c.close();}
{const c=await b.newContext(),a=await open(c);await type(a,'iritis');const d=await open(c);await d.waitForTimeout(300);await d.close();await a.waitForTimeout(1200);
 ok('second window opened and closed again: typed words in the first are untouched',await q(a)==='iritis');await c.close();}
ok('no page errors',!errs.length,errs.join(' / '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0);})();

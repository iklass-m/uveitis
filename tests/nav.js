// Navigation: go-down / back-to-top button and swipe left/right between tabs. Widths 375 / 800 (touch) and 1280 (mouse).
// Touch is real touch input through CDP Input.dispatchTouchEvent. Run with the site served on :8765: node tests/nav.js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
async function page(w=375,h=740,mobile=true){const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const p=await ctx.newPage();
 p.on('pageerror',e=>errs.push(w+': '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(w+': '+m.text())});await p.goto('http://localhost:8765/');
 const cdp=await ctx.newCDPSession(p);return [ctx,p,cdp];}
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?'PASS':'FAIL')+' | '+n+(info&&!c?'  ['+info+']':''));};
const tab=(p,v)=>p.click(`.tab[data-v="${v}"]`);
const cur=p=>p.$eval('.tabs .tab.on',e=>e.dataset.v);
const vis=p=>p.$$eval('.tabs .tab',x=>x.filter(e=>getComputedStyle(e).display!=='none').map(e=>e.dataset.v));
const gd=p=>p.evaluate(()=>{const e=document.getElementById('godown'),r=e.getBoundingClientRect();
 return {on:getComputedStyle(e).display!=='none',t:e.textContent,l:e.getAttribute('aria-label'),r:{top:r.top,bottom:r.bottom,left:r.left,right:r.right},y:scrollY,max:document.documentElement.scrollHeight-innerHeight};});
// a touch swipe from (x0,y0) to (x1,y1) over ms milliseconds
async function swipe(p,cdp,x0,y0,x1,y1,ms=200,during){const n=6;
 if(y0==='free')y0=y1=await freeY(p,x0,x1);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});if(during)await p.evaluate(during);
 for(let i=1;i<=n;i++){await p.waitForTimeout(ms/n);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/n,y:y0+(y1-y0)*i/n}]});}
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(250);}
// a height where a swipe from x0 to x1 starts on plain content (not a field or a sideways-scrolling box)
const freeY=(p,x0,x1)=>p.evaluate(([x0,x1])=>{const bad=el=>{for(;el&&el!==document.body;el=el.parentElement){if(el.matches('input,textarea,select,.tabs'))return true;if(el.scrollWidth>el.clientWidth+1&&/auto|scroll/.test(getComputedStyle(el).overflowX))return true;}return false;};
 for(let y=Math.round(innerHeight*0.35);y<innerHeight-120;y+=12)if(!bad(document.elementFromPoint(x0,y)))return y;return Math.round(innerHeight*0.6);},[x0,x1]);
// a swipe starting at the centre of an element
async function swipeFrom(p,cdp,sel,dx,dy=0,ms=200){const r=await p.$eval(sel,e=>{e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+Math.min(r.width/2,40),y:r.top+r.height/2};});
 await swipe(p,cdp,r.x,r.y,r.x+dx,r.y+dy,ms);}
const mid=async(p)=>{const w=await p.evaluate(()=>innerWidth),h=await p.evaluate(()=>innerHeight);return {w,h};};

for(const [w,h,touch] of [[375,740,true],[800,1100,true],[1280,800,false]]){
 let [ctx,p,cdp]=await page(w,h,touch);
 // ---- go-down button ----
 await tab(p,'hx');await p.waitForTimeout(150);
 let g=await gd(p);
 ok(`${w} history tab: button shows ↓ "Go to bottom" at the top`,g.on&&g.t==='↓'&&g.l==='Go to bottom'&&g.y===0,JSON.stringify(g));
 ok(`${w} button is bottom-left, ~44 px, inside the viewport`,g.r.left<w/2&&g.r.bottom<=h&&Math.abs(g.r.bottom-g.r.top-44)<2,JSON.stringify(g.r));
 await p.click('#godown');await p.waitForTimeout(1500);
 g=await gd(p);
 const endMain=await p.evaluate(()=>{const m=document.querySelector('.layout .main').getBoundingClientRect();return m.bottom;});
 ok(`${w} tap ↓ scrolls down to the end of the tab and turns into ↑ "Back to top"`,g.y>300&&g.t==='↑'&&g.l==='Back to top'&&endMain<=h,JSON.stringify({g,endMain}));
 // the last control of the tab is not under the button
 const last=await p.evaluate(()=>{const v=document.querySelector('.view.on');const c=[...v.querySelectorAll('button,input,select,textarea,summary,a')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
  const r=c[c.length-1].getBoundingClientRect(),b=document.getElementById('godown').getBoundingClientRect();
  return {hit:!(r.right<=b.left||r.left>=b.right||r.bottom<=b.top||r.top>=b.bottom),r:[r.left,r.top,r.right,r.bottom],b:[b.left,b.top,b.right,b.bottom]};});
 ok(`${w} the last control of the tab is not covered by the button`,!last.hit,JSON.stringify(last));
 await p.click('#godown');await p.waitForTimeout(1500);g=await gd(p);
 ok(`${w} tap ↑ goes back to the top and turns into ↓`,g.y===0&&g.t==='↓',JSON.stringify(g));
 // focus is not taken from a field (desktop) / button hides while typing (touch)
 await tab(p,'quick');await p.focus('#qtext');await p.waitForTimeout(150);g=await gd(p);
 if(touch)ok(`${w} touch: hidden while a text field is focused`,!g.on,JSON.stringify(g));
 else{const pre=g.on;if(pre){await p.click('#godown');await p.waitForTimeout(200);}
  const f=await p.evaluate(()=>document.activeElement&&document.activeElement.id);ok(`${w} desktop: clicking the button does not take focus from the field`,f==='qtext',f);}
 await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(150);
 // with the sticky alert bar on, the button sits above it
 await tab(p,'tx');await p.click('.txchip[data-t="syssteroid"]');await tab(p,'exam');await p.click('#v-exam .echip:text-is("Raised IOP with the uveitis")');
 await tab(p,'hx');await p.waitForTimeout(200);
 const ab=await p.evaluate(()=>{const a=document.getElementById('alertbar'),b=document.getElementById('godown'),ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
  return {bar:a.classList.contains('on'),gd:getComputedStyle(b).display!=='none',gap:ra.top-rb.bottom};});
 ok(`${w} sticky alert bar on: button sits clear above it`,ab.bar&&ab.gd&&ab.gap>=8,JSON.stringify(ab));
 await p.click('#godown');await p.waitForTimeout(1500);
 const last2=await p.evaluate(()=>{const v=document.querySelector('.view.on');const c=[...v.querySelectorAll('button,input,select,textarea,summary,a')].filter(e=>e.getClientRects().length);
  const r=c[c.length-1].getBoundingClientRect(),b=document.getElementById('godown').getBoundingClientRect(),a=document.getElementById('alertbar').getBoundingClientRect();
  const hit=(x,y)=>!(x.right<=y.left||x.left>=y.right||x.bottom<=y.top||x.top>=y.bottom);return {hb:hit(r,b),ha:hit(r,a),bottom:r.bottom,h:innerHeight};});
 ok(`${w} at the bottom with alerts: last control not under the button or the alert bar`,!last2.hb&&!last2.ha&&last2.bottom<=last2.h,JSON.stringify(last2));
 // print: never shown
 await p.emulateMedia({media:'print'});const pr=await p.$eval('#godown',e=>getComputedStyle(e).display);await p.emulateMedia({media:'screen'});
 ok(`${w} not shown in print`,pr==='none',pr);
 // a page that does not scroll: no button
 await tab(p,'cases');await p.evaluate(()=>window.scrollTo(0,0));
 const H=await p.evaluate(()=>document.documentElement.scrollHeight);await p.setViewportSize({width:w,height:H+400});await p.waitForTimeout(300);
 g=await gd(p);ok(`${w} hidden when the page does not scroll`,!g.on&&g.max<=0,JSON.stringify(g));
 await p.setViewportSize({width:w,height:h});await p.waitForTimeout(200);
 ok(`${w} no sideways overflow`,await p.evaluate(()=>document.documentElement.scrollWidth)===w);

 if(touch){
  // ---- swipe between tabs ----
  const order=await vis(p);const {w:W}=await mid(p);
  ok(`${w} visible tab order excludes the hidden Outputs tab`,!order.includes('outputs')&&order[0]==='cases'&&order[order.length-1]==='summary',order.join(','));
  await tab(p,'cases');const seen=['cases'];
  for(let i=1;i<order.length;i++){await swipe(p,cdp,W*0.8,'free',W*0.8-170);seen.push(await cur(p));}
  ok(`${w} swipe left steps through every tab in tab-bar order`,seen.join()===order.join(),seen.join());
  ok(`${w} the active tab button is visible in the tab bar`,await p.evaluate(()=>{const t=document.querySelector('.tabs .tab.on').getBoundingClientRect();return t.left>=-1&&t.right<=innerWidth+1;}));
  await swipe(p,cdp,W*0.8,'free',W*0.8-170);ok(`${w} no wrap-around at the last tab`,await cur(p)==='summary');
  await swipe(p,cdp,W*0.2,'free',W*0.2+170);ok(`${w} swipe right goes to the previous tab`,await cur(p)===order[order.length-2]);
  ok(`${w} swiping scrolls the new tab to the top`,await p.evaluate(()=>scrollY)===0);
  await tab(p,'cases');await swipe(p,cdp,W*0.2,'free',W*0.2+170);ok(`${w} no wrap-around at the first tab`,await cur(p)==='cases');
  await p.evaluate(()=>goTab('outputs'));await swipe(p,cdp,W*0.8,'free',W*0.8-170);const o1=await cur(p);await swipe(p,cdp,W*0.2,'free',W*0.2+170);
  ok(`${w} on Clinic outputs (hidden tab) a swipe does nothing`,o1==='outputs'&&await cur(p)==='outputs');
  // gestures that must do nothing
  await tab(p,'hx');
  const fy=await freeY(p,W*0.8,W*0.8-170);
  await swipe(p,cdp,W*0.8,fy,W*0.8-130,fy+90);ok(`${w} a diagonal (more vertical) swipe does nothing`,await cur(p)==='hx');
  await swipe(p,cdp,W*0.8,fy,W*0.8-40,fy);ok(`${w} a short swipe does nothing`,await cur(p)==='hx');
  await swipe(p,cdp,W*0.8,fy,W*0.8-170,fy,900);ok(`${w} a slow drag (>600 ms) does nothing`,await cur(p)==='hx');
  await tab(p,'quick');await p.fill('#qtext','anterior uveitis HLA-B27');await swipeFrom(p,cdp,'#qtext',-170);ok(`${w} a swipe starting in a textarea does nothing`,await cur(p)==='quick');
  await tab(p,'labs');const inp=await p.$eval('#v-labs input:not([type=checkbox]):not([type=radio])',e=>{e.id=e.id||'navtestinput';return '#'+e.id;});
  await swipeFrom(p,cdp,inp,-170);ok(`${w} a swipe starting in an input does nothing`,await cur(p)==='labs');
  await tab(p,'hx');
  await p.evaluate(()=>{const v=document.querySelector('.view.on');const d=document.createElement('div');d.id='navtest';
   d.innerHTML='<div id="navwide" style="overflow-x:auto;width:100%"><table style="width:2000px"><tr><td style="height:60px">wide table</td></tr></table></div><input id="navrange" type="range" min="0" max="10" style="width:90%;height:40px">';v.prepend(d);});
  await swipeFrom(p,cdp,'#navwide td',-170);ok(`${w} a swipe starting in a horizontally scrolling table does nothing`,await cur(p)==='hx');
  await swipeFrom(p,cdp,'#navrange',-170);ok(`${w} a swipe starting on a range slider does nothing`,await cur(p)==='hx');
  await p.evaluate(()=>document.getElementById('navtest').remove());
  if(await p.evaluate(()=>{const t=document.querySelector('.tabs');return t.scrollWidth>t.clientWidth;})){
   await swipeFrom(p,cdp,'.tabs .tab[data-v="exam"]',-170);ok(`${w} a swipe on the scrolling tab bar scrolls it, not the tab`,await cur(p)==='hx');}
  // selected text: no swipe
  await swipe(p,cdp,W*0.8,'free',W*0.8-170,0,200,()=>{const q=document.querySelector('h1');const r=document.createRange();r.selectNodeContents(q);getSelection().removeAllRanges();getSelection().addRange(r);});
  ok(`${w} no swipe when the gesture selects text (long-press)`,await cur(p)==='hx');
  await p.evaluate(()=>getSelection().removeAllRanges());
  await swipe(p,cdp,W*0.8,'free',W*0.8-170);ok(`${w} the same swipe works once nothing is selected`,await cur(p)==='ros');
  // vertical scrolling still works with touch
  await tab(p,'hx');await swipe(p,cdp,W*0.5,h*0.8,W*0.5,h*0.2,300);await p.waitForTimeout(400);
  ok(`${w} vertical touch scrolling still works (not prevented)`,await p.evaluate(()=>scrollY)>100&&await cur(p)==='hx');
 }else{
  // desktop mouse drag: nothing
  await tab(p,'hx');await p.mouse.move(900,500);await p.mouse.down();await p.mouse.move(700,505,{steps:6});await p.mouse.move(500,505,{steps:6});await p.mouse.up();await p.waitForTimeout(250);
  ok(`${w} a mouse drag does not change tab`,await cur(p)==='hx');
  await p.mouse.move(300,500);await p.mouse.down();await p.mouse.move(700,505,{steps:10});await p.mouse.up();await p.waitForTimeout(250);
  ok(`${w} a mouse drag the other way does not change tab`,await cur(p)==='hx');
 }
 await ctx.close();
}
ok('no page errors',errs.length===0,errs.join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS');await b.close();process.exit(fails?1:0);})();

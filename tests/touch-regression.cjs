const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.QA_URL||'http://127.0.0.1:8765/';
const style=loc=>loc.evaluate(e=>{const s=getComputedStyle(e);return [s.backgroundColor,s.borderWidth,s.boxShadow,s.opacity,s.transform,s.color]});
(async()=>{
 const browser=await chromium.launch();
 try{
 for(const [name,opts] of [['Android',{viewport:{width:360,height:649},isMobile:true,hasTouch:true}],['iPhone-size',{viewport:{width:393,height:695},isMobile:true,hasTouch:true}],['hybrid',{viewport:{width:1440,height:900},hasTouch:true}]]){
  const c=await browser.newContext(opts);
  await c.route(/https?:\/\/([^/]+\.)?(clarity\.ms|wa\.me|whatsapp\.com|sentry\.io)(\/|$)/i,r=>r.abort());
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.goto(base+'?clarity=off',{waitUntil:'domcontentloaded'});
  const l=s=>p.locator(s).first(),lang=()=>p.locator('html').getAttribute('lang');
  async function tap(s){await l(s).tap();await p.waitForTimeout(280);assert.equal(await p.locator('[data-touch-pressed]').count(),0,s+' stuck press');assert.equal(await p.locator('html').getAttribute('data-input-mode'),'touch',s+' wrong modality')}
  assert(await p.locator('a[data-brand-home]').evaluateAll(es=>es.every(e=>e.getBoundingClientRect().height>=44)));
  const before=await style(l('#lang'));await tap('#lang');await p.waitForTimeout(320);assert.equal(await lang(),'en');assert.deepEqual(await style(l('#lang')),before);
  await tap('#lang');await p.waitForTimeout(320);assert.equal(await lang(),'ar');
  if(name!=='hybrid'){const b=await style(l('#menu'));await tap('#menu');assert.equal(await l('#menu').getAttribute('aria-expanded'),'true');await tap('#menu');assert.equal(await l('#menu').getAttribute('aria-expanded'),'false');await p.waitForTimeout(100);assert.equal(await l('#nav').isVisible(),false);assert.deepEqual(await style(l('#menu')),b);assert.equal(await l('#menu').innerText(),'');}
  await l('#guideCards').scrollIntoViewIfNeeded();
  await p.waitForFunction(()=>{const b=document.querySelector('#guideCards article>b');const x=getComputedStyle(b,'::before').transform;return x!=='none'&&new DOMMatrix(x).a>1.06});
  assert.deepEqual(await p.locator('#guideCards article>b svg').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().width)),[29,29,29]);
  assert.equal(await l('#guideCards article>b').evaluate(e=>getComputedStyle(e).boxShadow),'none');
  assert.equal(await l('#guideCards article>b').evaluate(e=>getComputedStyle(e).transform),'none');
  // Seek both synchronized animations through their travel and stop frames.
  const lineErrors=await p.evaluate(()=>{const g=document.querySelector('#guideCards'),a=g.firstElementChild,all=g.getAnimations({subtree:true}),fill=all.find(x=>x.animationName==='takweenJourneyFill'),dot=all.find(x=>x.animationName==='takweenJourneyStops');if(!fill||!dot)throw Error('missing journey animation');const y1=parseFloat(g.style.getPropertyValue('--journey-y1'));fill.pause();dot.pause();const errors=[];for(const t of [150,1000,1550,2100,3000,3550,4100,5150]){fill.currentTime=t;dot.currentTime=t;errors.push(Math.abs(parseFloat(getComputedStyle(a,'::before').height)-(new DOMMatrix(getComputedStyle(g,'::after').transform).f+5-y1)))}fill.play();dot.play();return errors});
  assert(Math.max(...lineErrors)<1,'illuminated trail must follow dot');
  assert.equal(await l('#guideCards .step-copy h3').evaluate(e=>getComputedStyle(e).fontWeight),'800');
  assert.equal(await l('#guideCards .step-copy p').evaluate(e=>getComputedStyle(e).fontWeight),'600');
  if(name!=='hybrid'){
    const grid=await l('#catalog').evaluate(e=>{const cards=[...e.querySelectorAll('.stone-card:not([hidden])')],r=cards.map(c=>c.getBoundingClientRect());return {columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,scroll:e.scrollWidth-e.clientWidth,rows:r.map(x=>x.y),width:r[0].width,clipped:cards.some(c=>c.scrollWidth>c.clientWidth+1),targets:cards.every(c=>c.querySelector('.btn').getBoundingClientRect().height>=44&&c.querySelector('.compare-check').getBoundingClientRect().height>=44)}});
    assert.equal(grid.columns,2);assert.equal(grid.scroll,0);assert.equal(grid.rows[0],grid.rows[1]);assert(grid.rows[2]>grid.rows[1]);assert(!grid.clipped&&grid.targets);
    assert.equal(await p.locator('#catalogHint').count(),0);assert.equal(await l('#projectsGrid').evaluate(e=>getComputedStyle(e).display),'flex');
    await l('#search').fill('رخام طبيعي 1');assert.equal(await p.locator('.stone-card:not([hidden])').count(),1);assert(Math.abs((await l('.stone-card:not([hidden])').boundingBox()).width-grid.width)<1);
    await l('#search').fill('no-matching-material-qa');assert(await l('#catalogEmpty').isVisible());await l('#search').fill('');
  }
  await tap('[data-cat=granite]');assert.equal(await l('[data-cat=granite]').getAttribute('aria-pressed'),'true');await tap('[data-cat=all]');
  await tap('[data-compare=m1]');assert(await l('[data-compare=m1]').isChecked());await tap('[data-compare=m2]');if(name!=='hybrid'){const bar=await l('#compareBar').evaluate(e=>({height:e.getBoundingClientRect().height,targets:[...e.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)}));assert(bar.height<145&&bar.targets);}
  await tap('#compareOpen');assert(await l('#dialog').isVisible());await tap('#closeDialog');await tap('#compareClear');
  await tap('.project-image-button');assert(await l('#dialog').isVisible());await tap('#closeDialog');
  await tap('[data-image-detail=m1]');await tap('#dialog [data-quote]');await p.waitForTimeout(400);assert.equal(await l('#materialSelect').inputValue(),'m1');assert.equal(await l('#materialPrefillSlot').getAttribute('aria-hidden'),'false');assert(await p.evaluate(()=>{const a=document.querySelector('#materialSelectTrigger').getBoundingClientRect(),b=document.querySelector('#materialPrefillNotice').getBoundingClientRect();return b.top>=a.bottom&&b.top-a.bottom<20&&getComputedStyle(document.querySelector('#materialPrefillNotice')).position==='static'}));
  await tap('#projectTypeTrigger');const positions=()=>p.evaluate(()=>{const f=document.querySelector('#quoteForm').getBoundingClientRect(),t=document.querySelector('#projectTypeTrigger').getBoundingClientRect(),m=document.querySelector('#projectTypeOptions').getBoundingClientRect();return [t.top-f.top,m.top-f.top]});const beforeExpiry=await positions();await p.waitForTimeout(5200);assert.deepEqual(await positions(),beforeExpiry);assert(await l('#projectTypeOptions').isVisible());await tap('#projectTypeOptions [data-value=floor]');await tap('#areaTrigger');await tap('#areaOptions [data-value=a10]');assert.equal(await p.locator('#city').count(),0);
  await tap('#lang');await p.waitForTimeout(320);assert.equal(await lang(),'en');assert.equal(await l('#materialSelect').inputValue(),'m1');assert.equal(await l('#area').inputValue(),'a10');
  await tap('#quoteForm button[type=submit]');assert((await l('.review-note').innerText()).includes('will not be sent'));assert((await l('#reviewMessage').inputValue()).includes('Natural marble 1'));assert((await l('#reviewMessage').inputValue()).includes('10–25 m²'));assert(!(await l('#reviewMessage').inputValue()).includes('Governorate'));assert.equal(await p.locator('#backToQuote').count(),0);assert.equal(await p.locator('.review-actions button').count(),1);await l('#reviewMessage').fill('');assert(await l('#openWhatsApp').isDisabled());await l('#reviewMessage').fill('QA message اختبار');await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.__copied=text}}});window.__qaWa=null;window.open=(url,target,features)=>{window.__qaWa={url,target,features};return null}});await tap('#openWhatsApp');const wa=await p.evaluate(()=>window.__qaWa);assert.equal(wa,null);assert.equal(await p.evaluate(()=>window.__copied),'QA message اختبار');await tap('#closeReview');await p.waitForTimeout(400);assert.equal(await p.locator('#reviewDialog').count(),0);
  await l('#lang').dispatchEvent('pointerdown',{pointerType:'touch',pointerId:42,clientX:10,clientY:10});assert.equal(await p.locator('[data-touch-pressed]').count(),1);
  await l('#lang').dispatchEvent('pointercancel',{pointerType:'touch',pointerId:42});assert.equal(await p.locator('[data-touch-pressed]').count(),0);
  if(name==='hybrid'){await p.waitForTimeout(450);await p.mouse.move(1,1);await l('#lang').hover();await p.waitForTimeout(300);assert.equal(await p.locator('html').getAttribute('data-input-mode'),'mouse');assert.equal(await l('#lang').evaluate(e=>getComputedStyle(e).color),'rgb(96, 118, 95)');await p.keyboard.press('Tab');assert(await p.evaluate(()=>document.activeElement.matches(':focus-visible')));}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);assert((await l('.footer-privacy').innerText()).includes('Session recording is off'));assert.equal(await p.locator('script[src*="clarity.ms"]').count(),0);assert.deepEqual(errors,[]);console.log('PASS Takween '+name+' touch, navigation, language and quote');await c.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

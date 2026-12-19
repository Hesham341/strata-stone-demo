const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.QA_URL||'http://127.0.0.1:8765/';
(async()=>{
 for(const [engine,width,height] of [[chromium,360,649],[webkit,390,844],[chromium,1440,900]]){
  const b=await engine.launch();
  try{
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:width<700,reducedMotion:'reduce'});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}}));
   await p.route('**/*',r=>{
    if(r.request().method()==='GET'&&new URL(r.request().url()).origin===new URL(url).origin)return r.continue();
    errors.push('unexpected outbound request');
    return r.abort();
   });
   await p.goto(url,{waitUntil:'domcontentloaded'});
   for(const [app,count] of [['all',7],['bath',7],['facade',1],['floor',5],['wall',4],['kitchen',5]]){
    await p.selectOption('#application',app);
    const controls=p.locator('#slabs button');
    assert.equal(await controls.count(),count,app);
    const target=controls.last();
    await target.tap();
    assert.equal(await target.getAttribute('aria-pressed'),'true');
    assert.equal(await p.textContent('#sample-code'),(await target.getAttribute('data-sample')).toUpperCase());
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   }
   await p.focus('[data-sample=q1]');
   await p.keyboard.press('Enter');
   await p.tap('#lang');
   await p.waitForSelector('html[lang=en]');
   assert.equal(await p.textContent('#sample-name'),'Engineered quartz 1');
   await p.tap('#startQuote');
   assert.equal(await p.inputValue('#materialSelect'),'q1');
   assert.equal(await p.inputValue('#projectType'),'kitchen');
   await p.tap('.measure summary');
   await p.fill('#measureW','٤');
   await p.fill('#measureL','-2');
   assert.equal(await p.isDisabled('#useArea'),true);
   for(const [value,range] of [['2','small'],['2.5','a10'],['6.25','a10'],['6.26','a25'],['25','a50'],['25.1','a100'],['50.9','large'],['٣٫٥','a10']]){
    await p.fill('#measureL',value);
    await p.tap('#useArea');
    assert.equal(await p.inputValue('#area'),range,value);
   }
   await p.locator('.measure').scrollIntoViewIfNeeded();
   if(process.env.CAPTURE_DIR)await p.screenshot({path:process.env.CAPTURE_DIR+'/area-'+width+'.jpg'});
   await p.tap('#quoteForm button[type=submit]');
   await p.waitForSelector('#reviewMessage');
   assert.match(await p.inputValue('#reviewMessage'),/Engineered quartz 1/);
   assert.match(await p.inputValue('#reviewMessage'),/10–25 m²/);
   await p.tap('#openWhatsApp');
   assert.equal(await p.evaluate(()=>window.copied),await p.inputValue('#reviewMessage'));
   await p.goBack();
   await p.waitForSelector('#reviewDialog',{state:'hidden'});
   assert.deepEqual(errors,[]);
   console.log('PASS',engine.name(),width,height,'all applications, samples, language, keyboard, range boundaries, Arabic decimal, quote, clipboard stub, Back, no outbound request');
  }finally{await b.close()}
 }
})().catch(err=>{console.error(err);process.exitCode=1});

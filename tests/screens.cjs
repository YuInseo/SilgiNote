const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out='.work/screens/';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.SILGI_BROWSER||undefined});
 try {
 const page=await browser.newPage({viewport:{width:390,height:844},locale:'ko-KR',reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 page.setDefaultTimeout(3500);
 const tap=async(key)=>page.locator((await page.locator('dialog[open]').count()?'dialog ':'')+'[data-do="'+key+'"]').first().click();
 const snap=async name=>{assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1),name);
   await page.screenshot({path:out+name+'.png'});};
 await page.goto(pathToFileURL('app/src/main/assets/index.html').href);
 assert.equal(await page.locator('.language').count(),3);
 assert.equal(await page.locator('main').textContent().then(t=>t.includes('출제 영역')),false);
 await snap('dark');
 for(const key of ['math','written','theory']){
   await tap('mix');await tap('config:'+key);await tap('count:20');await tap('start');
   if(await page.locator('dialog[open]').count())await tap('replace');
   if(key==='written')assert.equal(await page.locator('textarea#answer').count(),1);
   await tap('exit');
 }
 await tap('config:10');await tap('language:Java');await tap('track:Java-1');await tap('count:5');await tap('start');
 await tap('replace');
 await snap('java');
 await tap('flag');await page.locator('[data-do^="save:"]').first().click();
 await page.locator('#answer').fill('test');
 await page.locator('summary').first().click();await page.locator('#memo').fill('step 1');
 await page.reload();await tap('resume');
 assert.equal(await page.locator('#answer').inputValue(),'test');
 assert.equal(await page.locator('#memo').inputValue(),'step 1');
 await tap('check');await tap('next');await tap('grid');await tap('jump:3');
 await tap('submit');await tap('finish');await snap('results');
 await page.locator('#r0 summary').click();await tap('adjust:0');
 assert.match(await page.locator('.score').textContent(),/20점/);
 await tap('tab:notes');await tap('config:wrong');await tap('start');
 await tap('submit');await tap('finish');await tap('tab:home');
 await tap('exam');await tap('start');await snap('exam');
 assert.equal(await page.locator('[data-do="check"]').count(),0);
 await tap('exit');await page.reload();await tap('resume');
 await page.evaluate(()=>{const clock=Date.now; Date.now=()=>clock()+9010000;});
 await page.waitForSelector('.score');
 assert.match(await page.locator('main').textContent(),/시간 종료/);
 await tap('tab:home');await tap('tab:stats');await snap('stats');
 await tap('tab:settings');await tap('light');await tap('big');
 await tap('tab:home');
 for(const width of [320,360,390,768,1024]){
   await page.setViewportSize({width,height:720});
   await snap('light'+width);
   await tap('config:Python');await snap('config'+width);await tap('close');
 }
 await tap('config:8');await tap('count:20');await tap('start');await snap('sql');
 assert.deepEqual(errors,[]);
 console.log('Practice, resume, flag, bookmark, review, self-grade, timer, history and responsive layout checked.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

import {chromium} from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('artifacts/coastal/performance',{recursive:true});

// Samples real keyboard driving in the production preview without test fixtures.
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try{
 for(const [width,height,quality] of [[1920,1080,'auto'],[844,390,'low']]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,isMobile:width<900});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(process.argv[2]??'http://127.0.0.1:4374');await page.waitForFunction(()=>window.outrun);
  await page.locator('summary').first().click();await page.locator('#quality').selectOption(quality);
  await page.locator('summary').first().click();await page.screenshot({path:'artifacts/coastal/'+process.argv[3]+'/garage'+width+'.jpg'});await page.locator('#start').click();await page.keyboard.down('w');
  const timing=await page.evaluate(async()=>{
   const times=[];let start=0,last=0;
   await new Promise(resolve=>{function tick(t){
    if(!start){start=t;last=t;}else{times.push(t-last);last=t;}
    if(t-start<12000)requestAnimationFrame(tick);else resolve();
   }requestAnimationFrame(tick);});
   const sorted=[...times].sort((a,b)=>a-b);
   return {frames:times.length,elapsedMs:last-start,fps:times.length*1000/(last-start),
    median:sorted[Math.floor(sorted.length*.5)],p99:sorted[Math.floor(sorted.length*.99)],over33:times.filter(t=>t>33).length,over50:times.filter(t=>t>50).length,p95Ms:sorted[Math.floor((sorted.length-1)*.95)],maxMs:sorted.at(-1),
    heapBytes:performance.memory?.usedJSHeapSize??null};
  });
  await page.screenshot({path:'artifacts/coastal/'+process.argv[3]+'/drive'+width+'.jpg'});await page.keyboard.up('w');const snapshot=await page.evaluate(()=>window.outrun.snapshot());
  results.push({width,height,quality,timing,snapshot,errors});await context.close();
 }
 fs.writeFileSync('artifacts/coastal/'+process.argv[3]+'/timing.json',JSON.stringify(results,null,2));
}finally{await browser.close();}



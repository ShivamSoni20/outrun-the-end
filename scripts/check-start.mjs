import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();const issues=[];
page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url());});
page.on('console',m=>{if(m.type()==='error')issues.push(m.text());});
page.on('pageerror',e=>issues.push(e.message));
try{
 await page.goto(process.argv[2]??'http://127.0.0.1:4174');await page.waitForFunction(()=>window.outrun);
 await page.waitForTimeout(1000);console.log(JSON.stringify({issues,model:await page.evaluate(()=>window.outrun.snapshot().model)}));
 if(issues.length)process.exitCode=1;
}finally{await browser.close();}

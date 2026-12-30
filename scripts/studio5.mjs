import {chromium} from '@playwright/test';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4499,strictPort:true}});
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.on('pageerror',console.error);
 await page.goto('http://127.0.0.1:4499');await page.waitForFunction(()=>window.outrun);
 const shot=async(name)=>{await page.waitForTimeout(1300);await page.screenshot({path:'artifacts/phase5/'+name+process.argv[2]+'.jpg'})};
 await shot('garage/vx');
 await page.setViewportSize({width:390,height:844});await shot('garage/portrait');
 await page.setViewportSize({width:960,height:540});
 await page.click('[aria-label="Next vehicle"]');await shot('vehicles/ranger');
 await page.click('#start');await page.keyboard.down('w');await page.waitForTimeout(4900);await shot('screenshots/road');
}finally{await browser.close();server.httpServer.close()}

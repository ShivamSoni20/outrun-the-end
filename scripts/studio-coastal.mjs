import fs from 'node:fs';
for(const d of ['garage','vehicles','screenshots'])fs.mkdirSync('artifacts/coastal/'+d,{recursive:true});
import {chromium} from '@playwright/test';
import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4499,strictPort:true}});
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.on('pageerror',console.error);
 await page.goto('http://127.0.0.1:4499');await page.waitForFunction(()=>window.outrun);
 const shot=async(name)=>{await page.waitForTimeout(1300);await page.screenshot({path:'artifacts/coastal/'+name+process.argv[2]+'.jpg'})};
 await shot('garage/vx');
 await page.setViewportSize({width:390,height:844});await shot('garage/portrait');
 await page.setViewportSize({width:960,height:540});
 await page.click('[aria-label="Next vehicle"]');await shot('vehicles/italia');
 await page.getByLabel('Body',{exact:true}).fill('#136cdd');await shot('vehicles/blue');
 await page.click('#start');await page.keyboard.down('w');await page.waitForTimeout(2700);await shot('screenshots/taxi');await page.waitForTimeout(900);await shot('screenshots/road');
}finally{await browser.close();server.httpServer.close()}

import {test,expect} from '@playwright/test';
import fs from 'node:fs';
test('garage material persistence and 25 switch cycles with bounded resources',async({page})=>{
 test.setTimeout(180000);
 await page.goto('/');
 const snap=()=>page.evaluate(()=>(window as any).outrun.snapshot());
 const next=page.getByRole('button',{name:'Next vehicle'});
 const body=page.getByLabel('Body',{exact:true});
 await expect(next).toBeVisible({timeout:40000});
 const original=await body.inputValue();
 expect((await snap()).model).toContain('supplied');
 await next.click();await body.fill('#20ade7');
 await page.reload();await expect(body).toHaveValue('#20ade7',{timeout:40000});
 expect((await snap()).model).toContain('Ferrari 458 Italia');
 await next.click();await expect(body).toHaveValue(original);
 const sample=async()=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const {geometries,textures,objects,bodies,colliders}=await snap();
  return {geometries,textures,objects,bodies,colliders};
 };
 await next.click();await sample();await next.click();
 const start=await sample(),series=[];
 for(let i=0;i<25;i++){
  await next.click();await expect(body).toHaveValue('#20ade7');
  await next.click();await expect(body).toHaveValue(original);
  series.push(await sample());
 }
 fs.mkdirSync('artifacts/phase5/performance',{recursive:true});
 fs.writeFileSync('artifacts/phase5/performance/switches.json',JSON.stringify({start,series}));
 expect(series.at(-1)).toEqual(start);
 await next.click();await page.getByText('Factory',{exact:true}).click();
 await expect(body).toHaveValue('#d51c11');
 await page.click('#start');await expect(next).toBeHidden();
 await page.keyboard.down('w');await expect.poll(async()=> (await snap()).speed,{timeout:12000}).toBeGreaterThan(4);
});

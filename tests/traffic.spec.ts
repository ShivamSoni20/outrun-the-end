import {test,expect} from '@playwright/test';
test('moving taxis enter the road and reset with the run',async({page})=>{
 await page.goto('/');
 await page.waitForFunction(()=> (window as any).outrun);
 const snap=()=>page.evaluate(()=>(window as any).outrun.snapshot());
 const initial=await snap();
 expect(initial.traffic.every((c:any)=>!c.enabled)).toBe(true);
 await page.click('#start');await page.keyboard.down('w');
 await expect.poll(async()=> (await snap()).traffic.some((c:any)=>c.enabled),{timeout:15000}).toBe(true);
 const first=(await snap()).traffic[0].station;
 await expect.poll(async()=> (await snap()).traffic[0].station).toBeLessThan(first);
 await page.keyboard.up('w');await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Restart opening'}).click();
 expect((await snap()).traffic).toEqual(initial.traffic);
});

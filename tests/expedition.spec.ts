import {test,expect,Page} from '@playwright/test';
const snap=(page:Page)=>page.evaluate(()=> (window as any).outrun.snapshot());
test.beforeEach(async({page})=>{await page.goto('/');await expect(page.locator('#loading')).toBeHidden({timeout:45000});});
test('contextual gate and turbo choices spend once and survive recovery',async({page})=>{
 await page.evaluate(()=> (window as any).outrun.fullFixture(2361));
 await expect.poll(async()=> (await snap(page)).zone,{timeout:10000}).toBe('gate');await expect(page.locator('#choice')).toHaveCount(0);
 await page.keyboard.press('q');await expect.poll(async()=> (await snap(page)).parts.battery).toBe(false);
 await page.evaluate(()=> (window as any).outrun.move(2861));
 await expect.poll(async()=> (await snap(page)).zone,{timeout:10000}).toBe('turbo');await expect(page.locator('#choice')).toHaveCount(0);
 await page.keyboard.press('q');await expect.poll(async()=> (await snap(page)).parts.turbo).toBe(false);
 // Turbo keeps accelerating during the one-second recovery hold.
 const epoch=(await snap(page)).poseEpoch;
 await page.keyboard.down('r');
 await expect.poll(async()=> (await snap(page)).poseEpoch).toBeGreaterThan(epoch);
 await page.keyboard.up('r');
 const recovered=await snap(page);
 expect(recovered.turboTime).toBe(0);
 expect(recovered.progress+recovered.position.z).toBeGreaterThan(10);
 expect((await snap(page)).parts.battery).toBe(false);expect((await snap(page)).parts.turbo).toBe(false);
});
test('boarding, capacity and both supply lanes work through input',async({page})=>{
 await page.evaluate(()=> (window as any).outrun.fullFixture(720));
 for(const [s,name] of [[720,'Maya'],[1510,'Sofia'],[2320,'Elias'],[2760,'Noah']] as const){
  await page.evaluate(s=> (window as any).outrun.move(s,-3),s);
  await page.keyboard.down('f');
  if(name!=='Noah')await expect.poll(async()=> (await snap(page)).passengers.includes(name),{timeout:30000}).toBe(true);
  else await page.waitForTimeout(2000);
  await page.keyboard.up('f');
 }
 expect((await snap(page)).passengers).toEqual(['Maya','Sofia','Elias']);
 await page.evaluate(()=>{(window as any).outrun.set({hp:65});(window as any).outrun.move(790,-3);});
 await expect.poll(async()=> (await snap(page)).resources.used).toContain(0);expect((await snap(page)).hp).toBe(85);
 await page.evaluate(()=> (window as any).outrun.move(2380,3));
 await expect.poll(async()=> (await snap(page)).resources.used).toContain(1);expect((await snap(page)).resources.wetGrip).toBeCloseTo(0.88);
});
test('finish, records, retry and new route',async({page})=>{
 await page.evaluate(()=> (window as any).outrun.fullFixture(3399,1));
 await page.keyboard.down('w');await expect(page.locator('#result-title')).toHaveText('Solo crossing',{timeout:15000});await page.keyboard.up('w');
 await expect(page.locator('#result-score')).toContainText('Score');
 await page.locator('#skip').click();
 await page.getByRole('button',{name:'NEW ROUTE'}).click();expect((await snap(page)).seed).toBe(2);
 await expect(page.locator('#garage')).toBeVisible();
});

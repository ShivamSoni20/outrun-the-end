import {test,expect,Page} from '@playwright/test';
const snapshot=(page:Page)=>page.evaluate(()=> (window as any).outrun.snapshot());
test('result comparison can switch between the final and clean vehicle',async({page})=>{
 await page.goto('/');await expect(page.locator('#loading')).toBeHidden({timeout:45000});
 await page.evaluate(()=>{
  const game=(window as any).outrun;game.fullFixture(3400);
  game.set({phase:'results',result:'Full cabin',hp:40,
   record:{score:33000,people:3,intact:3,seconds:20,seed:0,route:'expressway / tunnel'}});
 });
 await page.locator('#skip').click();
 await expect(page.locator('#results')).toBeVisible();
 await page.getByRole('button',{name:'COMPARE CLEAN VX-8'}).click();
 await expect(page.getByRole('button',{name:'SHOW FINAL VX-8'})).toBeVisible();
 await page.getByRole('button',{name:'SHOW FINAL VX-8'}).click();
 await expect(page.getByRole('button',{name:'COMPARE CLEAN VX-8'})).toBeVisible();
});
test('low graphics keeps the garage vehicle visible',async({page})=>{
 await page.setViewportSize({width:800,height:450});
 await page.goto('/');await expect(page.locator('#loading')).toBeHidden({timeout:45000});
 await page.getByText('CONTROLS & SETTINGS').click();
 await page.locator('#quality').selectOption('low');
 await page.getByText('CONTROLS & SETTINGS').click();
 await page.waitForTimeout(600);
 const image=(await page.screenshot({type:'png'})).toString('base64');
 const goldPixels=await page.evaluate(async(data)=>{
  const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
  const canvas=document.createElement('canvas');canvas.width=800;canvas.height=450;
  const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(400,180,310,160).data;let count=0;
  for(let i=0;i<pixels.length;i+=4){
   const [r,g,b]=pixels.subarray(i,i+3);
   if(r>110&&r>g*1.06&&g>b*1.18)count++;
  }
  return count;
 },image);
 expect(goldPixels).toBeGreaterThan(1000);
});
test('presentation settings and camera persist or reset as appropriate',async({page})=>{
 await page.goto('/');await expect(page.locator('#loading')).toBeHidden({timeout:45000});
 await page.getByText('CONTROLS & SETTINGS').click();
 await page.locator('#quality').selectOption('low');
 await page.locator('#reduced').check();
 await page.locator('#volume').fill('30');
 await page.locator('#mute').click();
 await page.reload();await expect(page.locator('#loading')).toBeHidden({timeout:45000});
 await page.getByText('CONTROLS & SETTINGS').click();
 await expect(page.locator('#quality')).toHaveValue('low');
 await expect(page.locator('#reduced')).toBeChecked();
 await expect(page.locator('#volume')).toHaveValue('30');
 await expect(page.locator('#mute')).toHaveText('SOUND OFF');
 await page.getByRole('button',{name:'START ENGINE'}).click();
 await page.locator('#camera').click();await expect.poll(async()=> (await snapshot(page)).camera).toBe('hood');
 await page.keyboard.press('c');await expect.poll(async()=> (await snapshot(page)).camera).toBe('rear');
 await page.evaluate(()=> (window as any).outrun.restart());
 expect((await snapshot(page)).camera).toBe('chase');
});
test('25 restarts restore weather, parts and world resources',async({page})=>{
 test.setTimeout(240000);
 await page.goto('/');await expect(page.locator('#loading')).toBeHidden({timeout:45000});
 await page.getByText('CONTROLS & SETTINGS').click();await page.locator('#quality').selectOption('low');
 await page.evaluate(()=> (window as any).outrun.restart());
 // WebGL uploads previously unseen sectors lazily. Warm the same sector before
 // comparing GPU counts across repeated restarts.
 await page.evaluate(()=> (window as any).outrun.fullFixture(2950));
 await expect.poll(async()=> (await snapshot(page)).storm).toBeGreaterThan(.5);
 await page.evaluate(()=> (window as any).outrun.restart());
 await expect.poll(async()=> (await snapshot(page)).storm).toBe(0);
 const before=await snapshot(page);
 const gpuCounts:{geometries:number;textures:number}[]=[];
 for(let i=0;i<25;i++){
  await page.evaluate(()=>{const game=(window as any).outrun;game.fullFixture(2950);game.set({hp:25,doors:false,struts:false});});
  await expect.poll(async()=> (await snapshot(page)).storm).toBeGreaterThan(.5);
  await page.evaluate(()=> (window as any).outrun.restart());
  await expect.poll(async()=> (await snapshot(page)).storm).toBe(0);
  const after=await snapshot(page);
  gpuCounts.push({geometries:after.geometries,textures:after.textures});
  expect(after.phase).toBe('garage');expect(after.hp).toBe(100);
  expect(after.parts).toEqual(before.parts);
  expect(after.bodies).toBe(before.bodies);expect(after.colliders).toBe(before.colliders);
  expect(after.objects).toBe(before.objects);
 }
 // Camera transitions expose additional static meshes to the renderer.
 // Compare the latter half with the warmed first half.
 const warm=gpuCounts.slice(0,5),late=gpuCounts.slice(5);
 await test.info().attach('restart-gpu-counts',{body:JSON.stringify(gpuCounts),contentType:'application/json'});
 expect(Math.max(...late.map(x=>x.geometries))).toBeLessThanOrEqual(Math.max(...warm.map(x=>x.geometries))+3);
 expect(Math.max(...late.map(x=>x.textures))).toBeLessThanOrEqual(Math.max(...warm.map(x=>x.textures))+3);
});

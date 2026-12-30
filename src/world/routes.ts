export const FINISH=3400;
export type ForkChoice='expressway'|'flooded'|'tunnel'|'coast';
export type Choices={first:'expressway'|'flooded'|null;second:'tunnel'|'coast'|null;service?:boolean};
export const forks=[
 {id:'first',start:850,end:1450,main:'expressway',other:'flooded',offset:38},
 {id:'second',start:1650,end:2250,main:'tunnel',other:'coast',offset:42}
] as const;
export const districts=[
 [0,'Underground garage'],[20,'Downtown boulevard'],[650,'Central intersection'],
 [850,'Expressway / flooded downtown'],[1450,'Dock approach'],[1650,'Tunnel / coastal highway'],
 [2250,'Industrial waterfront'],[2850,'Final bridge'],[3220,'Evacuation harbour']
] as const;
export const baseX=(s:number)=>22*(1-Math.cos(Math.max(0,s-50)/180))-branchOffset(s,3090,3300,22);
export const serviceOffset=(s:number)=>branchOffset(s,3090,3300,22);
export function baseY(s:number){
 const t=Math.max(0,Math.min(1,s<350?(s-250)/100:1-(s-450)/139));
 return 2.5*t*t*(3-2*t);
}
export function branchOffset(s:number,start:number,end:number,height:number){
 if(s<=start||s>=end)return 0;
 return height*Math.sin(Math.PI*(s-start)/(end-start))**2;
}
export function branchSurfaceBounds(s:number,center:number,half:number){
 const edge=baseX(s)+6,right=Math.max(edge,center+half);
 return {left:Math.min(right,Math.max(edge,center-half)),right};
}
export function branchX(s:number,index:number){const f=forks[index];return baseX(s)+branchOffset(s,f.start,f.end,f.offset);}
export function pathX(s:number,c:Choices){
 return baseX(s)+(c.first==='flooded'?branchOffset(s,850,1450,38):0)+(c.second==='coast'?branchOffset(s,1650,2250,42):0)+(c.service?serviceOffset(s):0);
}
export function pathHeading(s:number,c:Choices){return -Math.atan2(pathX(s+0.2,c)-pathX(s-0.2,c),0.4);}
export function navigationX(s:number,c:Choices,gate:'pending'|'open'|'bypass'){
 return pathX(s,c)+(gate==='bypass'?branchOffset(s,2390,2570,13):0);
}
export function routeName(c:Choices){return [c.first??'expressway',c.second??'tunnel',...(c.service?['service lane']:[])].join(' / ');}
export function distanceTable(c:Choices,openingBypass=false,gateBypass=false){
 const x=(s:number)=>pathX(s,c)+(openingBypass?branchOffset(s,320,450,22):0)+(gateBypass?branchOffset(s,2390,2570,13):0);
 const a=new Float64Array(FINISH+1);for(let s=FINISH-1;s>=0;s--)a[s]=a[s+1]+Math.hypot(1,x(s+1)-x(s),baseY(s+1)-baseY(s));return a;
}
export function remainingDistance(s:number,c:Choices,openingBypass=false,gateBypass=false){
 const key=(c.first??'expressway')+':'+(c.second??'tunnel')+':'+!!c.service+':'+openingBypass+':'+gateBypass;
 let table=distanceCache.get(key);if(!table){table=distanceTable(c,openingBypass,gateBypass);distanceCache.set(key,table);}
 return Math.max(0,table[Math.max(0,Math.min(FINISH,Math.floor(s)))]);
}
const distanceCache=new Map<string,Float64Array>();
export const checkpoints=[5,200,470,680,1480,2280,2600,2830,3150,3400];
export function safePosition(s:number){return checkpoints.filter(p=>p<=s).at(-1)??5;}

import {preview} from 'vite';
import {spawn} from 'node:child_process';
const port=Number(process.env.PREVIEW_PORT??4433);
const server=await preview({preview:{port,host:'127.0.0.1',strictPort:true}});
const url='http://127.0.0.1:'+port;
function task(...args){return new Promise(resolve=>{const child=spawn(process.execPath,args,{stdio:'inherit'});child.on('exit',resolve)})}
try{
 const jobs=[];
 for(const first of ['expressway','flooded'])for(const second of ['coast','tunnel'])for(let i=0;i<3;i++){
  const name=first+'-'+second+'-'+i;
  if(process.argv[2]&&!process.argv.slice(2).some(filter=>name.includes(filter)))continue;
  jobs.push(['scripts/expedition-drive.mjs','--url='+url,'--first='+first,'--second='+second,'--name='+name,'--out=artifacts/'+(process.env.DRIVE_DIR??(process.env.ITALIA==='1'?'italia':'phase5'))+'/gameplay'+(process.env.RETRY?'/retry':''),'--video='+(name==='expressway-coast-1'&&process.env.NO_VIDEO!=='1'?'yes':'no'),'--people='+['','Maya,Sofia,Noah','Maya,Sofia,Elias'][i],'--quality='+['low','high','auto'][i],'--spend='+['none','all','jump'][i]]);
 }
 async function worker(){while(jobs.length){const job=jobs.shift();if(await task(...job)){console.error('FAILED',job[4]);process.exitCode=1}}}
 await Promise.all(Array.from({length:Number(process.env.DRIVERS??4)},worker));
}finally{server.httpServer.close()}

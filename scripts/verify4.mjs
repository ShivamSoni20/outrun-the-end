import {preview} from 'vite';
import {spawn} from 'node:child_process';
const server=await preview({preview:{port:4397,host:'127.0.0.1',strictPort:true}});
const url='http://127.0.0.1:4397';
function task(...args){return new Promise(resolve=>{const child=spawn(process.execPath,args,{stdio:'inherit'});child.on('exit',resolve)})}
try{
 if(!process.argv[2])await task('scripts/measure-driving.mjs',url);
 const jobs=[];
 for(const first of ['expressway','flooded'])for(const second of ['coast','tunnel'])for(let i=0;i<3;i++){
  const name=first+'-'+second+'-'+i;
  if(process.argv[2]&&!name.includes(process.argv[2]))continue;
  jobs.push(['scripts/expedition-drive.mjs','--url='+url,'--first='+first,'--second='+second,'--name='+name,'--out=artifacts/phase4-production-drives','--people='+['','Maya,Sofia,Noah','Maya,Sofia,Elias'][i],'--quality='+['low','medium','auto'][i],'--spend='+['none','all','jump'][i]]);
 }
 async function worker(){while(jobs.length){const job=jobs.shift();if(await task(...job))console.error('FAILED',job[4])}}
 await Promise.all(Array.from({length:3},worker));
}finally{server.httpServer.close()}

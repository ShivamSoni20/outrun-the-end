import {preview} from 'vite';
const server=await preview({preview:{port:4433,host:'127.0.0.1',strictPort:true}});
process.env.OUTRUN_GPU='performance';
process.env.FULL_HD='1';
process.env.PROFILE_DRIVE='1';
process.argv=['node','drive','--url=http://127.0.0.1:4433','--first=flooded','--second=tunnel','--name=ultra-warm','--out=artifacts/layers/gameplay','--people=Maya,Sofia,Noah','--quality=ultra','--spend=all'];
try{await import('./expedition-drive.mjs')}finally{server.httpServer.close()}

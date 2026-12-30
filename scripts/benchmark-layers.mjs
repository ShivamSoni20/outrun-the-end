import {preview} from 'vite';
import fs from 'node:fs';
fs.mkdirSync('artifacts/layers/performance',{recursive:true});
const server=await preview({preview:{host:'127.0.0.1',port:4498,strictPort:true}});
process.argv[2]='http://127.0.0.1:4498';
process.argv[3]='../layers/performance';
try{await import('./measure-coastal.mjs')}finally{server.httpServer.close()}

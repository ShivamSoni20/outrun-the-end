import {preview} from 'vite';
const server=await preview({preview:{host:'127.0.0.1',port:4498,strictPort:true}});
process.argv[2]='http://127.0.0.1:4498';
try{await import('./measure41.mjs')}finally{server.httpServer.close()}

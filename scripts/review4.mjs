import {createServer} from 'vite';
const server=await createServer({mode:'test',server:{host:'127.0.0.1',port:5214,strictPort:true}});
await server.listen();
process.argv[3]='http://127.0.0.1:5214';
try{await import('./capture-visuals.mjs')}finally{await server.close()}

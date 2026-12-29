import {createServer} from 'vite';
const server=await createServer({mode:'test',server:{host:'127.0.0.1',port:5174,strictPort:true}});
await server.listen();
try{await import('./capture-visuals.mjs')}finally{await server.close()}

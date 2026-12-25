import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const types = {html:'text/html', js:'text/javascript', mjs:'text/javascript', glb:'model/gltf-binary', bin:'application/octet-stream', json:'application/json', png:'image/png'};

export function serve(port=0){
  return createServer(async(req,res)=>{
    const p = new URL(req.url,'http://localhost').pathname;
    const file = p==='/' ? '/index.html' : p;
    if (!/^\/(index\.html|src\/[\w-]+\.m?js|assets\/[\w-]+\.(bin|glb|json|png)|node_modules\/three\/(build|examples\/jsm)\/[\w./-]+\.js)$/.test(file)){
      res.writeHead(404).end();return;
    }
    try {
      const data = await readFile(new URL('..'+file,import.meta.url));
      res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]}).end(data);
    } catch {res.writeHead(404).end()}
  }).listen(port,'127.0.0.1');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const server=serve(Number(process.argv[2]||4173));
  server.on('listening',()=>console.log(`http://127.0.0.1:${server.address().port}/`));
}

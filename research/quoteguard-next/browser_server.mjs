import http from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
 try{let p=new URL(req.url,'http://127.0.0.1').pathname;
 if(p==='/demo/mail.html')p='/browser/index.html';
 if(!['GET','HEAD'].includes(req.method)||!/^\/(extension|browser)\//.test(p)){res.writeHead(404);return res.end();}
 const file=path.resolve(base,'.'+decodeURIComponent(p));
 if(!['extension','browser'].some(d=>file.startsWith(path.join(base,d)+path.sep))){res.writeHead(403);return res.end();}
 const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'text/plain','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);
 }catch{res.writeHead(404);res.end();}
});server.listen(8779,'127.0.0.1',()=>console.log('QuoteGuard final browser check: http://127.0.0.1:8779/demo/mail.html'));

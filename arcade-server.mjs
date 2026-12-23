import {gamesPage,readDirectory} from './scripts/collections.mjs';
import {readFile,realpath} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./arcade/',import.meta.url));
const types={'.webmanifest':'application/manifest+json','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.xml':'application/xml','.swf':'application/x-shockwave-flash','.wasm':'application/wasm','.data':'application/octet-stream','.flv':'video/x-flv','.gif':'image/gif','.dat':'application/octet-stream','.zip':'application/zip','.nes':'application/octet-stream','.md':'text/plain; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.bin':'application/octet-stream','.z64':'application/octet-stream','.chd':'application/octet-stream','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
export async function handleArcade(req,res){
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{return false;}
 const directory=['/as','/as/','/as/index.html'].includes(pathname);
 const swim=['/as/games','/as/games/','/as/games/index.html'].includes(pathname);
 if(!directory&&!swim&&pathname!=='/arcade'&&!pathname.startsWith('/arcade/'))return false;
 if(!/^127\.0\.0\.1:\d+$/.test(req.headers.host||'')){res.writeHead(403).end('Local arcade only');return true;}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return true;}
 if(pathname==='/arcade'){res.writeHead(302,{Location:'/arcade/'}).end();return true;}
 try{
 let rel=directory||swim?'index.html':pathname.slice('/arcade/'.length)||'index.html';
 if(rel.split('/').some(part=>part.startsWith('.'))||rel.includes('\0'))throw Error();
 if(rel.startsWith('assets/'))rel='.local-assets/'+rel.slice(7);
 if(rel.endsWith('/'))rel+='index.html';
 const shared=new Map(['catalog-feeds.mjs','arcade-catalog.mjs'].map(name=>['shared/'+name,fileURLToPath(new URL('./src/'+name,import.meta.url))]));
 const sharedFile=shared.get(rel);
 const target=sharedFile||await realpath(path.join(root,rel));
 const mime=types[path.extname(target)]||(/^LICENSE(?:_|$)/.test(path.basename(target))?'text/plain; charset=utf-8':null);
 if((!sharedFile&&!target.startsWith(root))||!mime)throw Error();
 let body=directory?await readDirectory():await readFile(target);
 if(swim)body=await gamesPage(body.toString());
 const headers={'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; media-src 'self' blob: data:; frame-src 'self' blob:; frame-ancestors 'self'; object-src 'none'; base-uri 'self'"};
 if(!directory&&rel==='index.html')headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace("script-src 'self'", "script-src 'self' https://challenges.cloudflare.com").replace("connect-src 'self' blob: data:", "connect-src 'self' blob: data: https://skippyts.doctorew.com https://challenges.cloudflare.com").replace("frame-src 'self'", "frame-src 'self' https://challenges.cloudflare.com");
 res.writeHead(200,headers).end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found');}return true;
}

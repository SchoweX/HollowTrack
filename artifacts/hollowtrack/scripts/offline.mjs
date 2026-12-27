import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root='dist/public';
const files=[];

function collect(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,entry.name);
    if(entry.isDirectory()){
      collect(full);
      continue;
    }
    const name=path.relative(root,full).replaceAll('\\','/');
    if(name==='service-worker.js'||name.endsWith('.map'))continue;
    files.push(name);
  }
}

collect(root);
files.sort();

if(!files.includes('index.html')){
  throw Error('INDEX FEHLT');
}

const hash=crypto.createHash('sha256');
let size=0;

for(const file of files){
  const data=fs.readFileSync(path.join(root,file));
  hash.update(file);
  hash.update(data);
  size+=data.length;
}

const version=hash.digest('hex').slice(0,16);

const worker=`
const CACHE='hollowtrack-tester-${version}';
const FILES=${JSON.stringify(files)};

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(FILES.map(file=>
      new Request(new URL(file,self.registration.scope),{
        cache:'reload'
      })
    ));
  })());
});

self.addEventListener('message',event=>{
  if(event.data==='ACTIVATE_UPDATE'){
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys
      .filter(key=>key.startsWith('hollowtrack-tester-')
        &&key!==CACHE)
      .map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  if(!req.url.startsWith(self.registration.scope))return;

  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const target=req.mode==='navigate'
      ?new URL('index.html',self.registration.scope).href
      :req;
    const saved=await cache.match(target,{ignoreSearch:true});
    return saved||fetch(req);
  })());
});
`;

fs.writeFileSync(path.join(root,'service-worker.js'),worker);

console.log('OFFLINE OK');
console.log(files.length+' Dateien');
console.log((size/1048576).toFixed(2)+' MB');

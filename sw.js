// 우리 파일은 늘 새것을 먼저 받고, 못 받을 때만(막힘·끊김) 저장해 둔 것을 쓴다. 3D 도구와 글꼴은 바뀌지 않으므로 저장한 것을 먼저 쓴다
const BOX='songak-1',CDN=/^https:\/\/(cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//;
const T3='https://cdn.jsdelivr.net/npm/three@0.170.0/';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(BOX).then(b=>Promise.allSettled(['./','school.js','rooms.json','qr.js','emblem.png',T3+'build/three.module.min.js',T3+'examples/jsm/controls/OrbitControls.js'].map(u=>b.add(u)))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request,own=q.url.startsWith(self.registration.scope),cdn=CDN.test(q.url);if(q.method!='GET'||!own&&!cdn)return;
 e.respondWith((async()=>{const box=await caches.open(BOX),old=()=>box.match(q,{ignoreSearch:own,ignoreVary:true});
  if(cdn){const o=await old();if(o)return o}
  try{const r=await fetch(q);if(r.ok||r.type=='opaque'){e.waitUntil(box.put(own?q.url.split('?')[0]:q,r.clone()).catch(()=>{}));return r}return await old()||r}
  catch(x){const o=await old();if(o)return o;throw x}})())});

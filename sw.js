/* ABD 360 Management - reseau d'abord pour le code, cache d'abord pour les images */
const C='abd360-v5-pdf-edge-261217';
const ASSETS=['icon.png','ic-agents.png','ic-contrats.png','ic-docs.png','ic-equip.png','ic-formation.png','ic-main.png','ic-rdv.png','ic-sec.png','ic-veille.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.pathname==='/invitation.html'||u.pathname.includes('/abd360-pdf/')) return;
  if(u.hostname.includes('supabase.co')) return; // API: toujours reseau
  if(u.origin!==location.origin) return;
  if(/\.(png|jpg|jpeg|webp|ico)$/.test(u.pathname)){
    e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;})));
    return;
  }
  // code et pages : reseau d'abord, cache en secours (hors ligne)
  const request=e.request.mode==='navigate'?new Request(e.request,{cache:'no-cache'}):e.request;
  e.respondWith(fetch(request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request)));
});

/* ABD 360 Management - cache statique, reseau d'abord pour l'API */
const C='abd360-v3';
const ASSETS=['./','index.html','app.css','app.js','views1.js','views2.js','views3.js','views4.js','views5.js','manifest.json','icon.png','ic-agents.png','ic-contrats.png','ic-docs.png','ic-equip.png','ic-formation.png','ic-main.png','ic-rdv.png','ic-sec.png','ic-veille.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET') return;
  if(u.hostname.includes('supabase.co')) return; // API: toujours reseau
  if(u.origin===location.origin){
    e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;})));
  }
});

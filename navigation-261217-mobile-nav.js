/* Navigation seulement. Les rubriques terrain conservent leur contrôle société côté serveur. */
(()=>{'use strict';
 const terrain=[['#/terrain-sites','ic-equip.png','Sites et ordres de mission'],['#/terrain-invitations','ic-agents.png','Invitations Agent'],['#/terrain-exceptions','ic-sec.png','Signalements']];
 const context=()=>S.role==='dirigeant'&&S.user?.id&&S.societe?.id?[contextVersion,S.user.id,S.societe.id].join('|'):null;
 const seen=new WeakMap(),enhanced=new WeakSet(),pilots=new WeakSet();
 function homeAnchor(grid){
  if(enhanced.has(grid))return;enhanced.add(grid);
  for(const d of grid.querySelectorAll(':scope > div.tile[onclick]')){
   const h=d.getAttribute('onclick').match(/^location\.hash='(#\/[a-z-]+)'$/)?.[1];if(!h)continue;
   const a=document.createElement('a');a.href=h;a.className='tile home-link';a.append(...d.childNodes);const img=a.querySelector('img');if(img)img.alt='';d.replaceWith(a);
  }
 }
 function tiles(host,type){
  if(!host)return;if(type==='home')homeAnchor(host);
  const identity=context();if(seen.get(host)===identity)return;seen.set(host,identity);
  host.querySelectorAll('[data-terrain-tile]').forEach(n=>n.remove());if(!identity)return;
  const company=S.societe.id;
  Promise.resolve(sb.rpc('abd_terrain_actif',{p_societe:company})).then(({data,error})=>{
   if(data!==true||error||!host.isConnected||seen.get(host)!==identity||context()!==identity)return;
   for(const [h,ic,l] of type==='secondary'?terrain.slice(1):terrain.slice(0,1)){
    const a=appMenuTile(h,ic,l);a.dataset.terrainTile='';
    if(type==='home'){const t=document.createElement('p'),s=document.createElement('p');t.className='t1';s.className='t2';t.textContent='Sites et ODM';s.textContent='Pointage et consignes';a.lastElementChild.replaceWith(t,s);}
    host.append(a);
   }
  }).catch(()=>{});
 }
 function addMenuToAgent(){
  if((location.hash||'').startsWith('#/agent/')&&S.role==='dirigeant'){
   const header=$app.querySelector(':scope > .hdr');
   if(header&&!header.querySelector('.menu-btn')){const b=document.createElement('button');b.type='button';b.className='menu-btn';b.textContent='Menu';b.setAttribute('aria-label','Ouvrir le menu');b.onclick=openAppMenu;header.append(b);}
  }
 }
 function prepareControls(){
  if(!['#/planning','#/planning-classique','#/agents','#/courante'].includes(location.hash))return;
  for(const e of $app.querySelectorAll('.seg span[onclick],.evbtn[onclick]')){
   if(enhanced.has(e))continue;enhanced.add(e);e.tabIndex=0;e.setAttribute('role','button');
   if((e.textContent||'').trim()==='‹')e.setAttribute('aria-label','Période précédente');
   if((e.textContent||'').trim()==='›')e.setAttribute('aria-label','Période suivante');
   e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.click();}});
  }
 }
 function pilot(host){
  const key=context();if(!host||!key||pilots.has(host))return;pilots.add(host);
  sosPilotCall('status').then(result=>{if(!result||!host.isConnected||context()!==key)return;host.append(appMenuTile('#/sos-essai','ic-sec.png','Essai SOS'));}).catch(()=>{});
 }
 function scan(){
  prepareControls();addMenuToAgent();
  if((location.hash||'#/')==='#/')tiles($app.querySelector(':scope > .grid2'),'home');
  const menu=document.getElementById('app-menu');if(menu){tiles(menu.querySelector('.app-menu-main'),'main');tiles(menu.querySelector('.app-menu-secondary'),'secondary');pilot(menu.querySelector('.app-menu-secondary'));}
 }
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});window.addEventListener('hashchange',scan);scan();
})();

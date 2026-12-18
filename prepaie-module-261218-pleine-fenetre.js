/* Prépaie : accès fermé sauf autorisation du serveur pour l'identité et la société de la session. */
(()=>{'use strict';
 const c=()=>S.user&&S.role==='dirigeant'&&S.membre?.blocked===false&&S.societe?S.user.id+':'+S.societe.id:null;
 const hash=()=>location.hash||'#/';
 const path='#/prepaie', asset='prepaie-ecran-261218-pleine-fenetre.html';
 const operations={prepaie_calendrier:['p_mois'],prepaie_confirmer_calendrier:['p_mois','p_feries','p_nuit_debut','p_nuit_fin','p_atteste','p_source','p_version'],prepaie_contrats:['p_mois'],prepaie_confirmer_terme:['p_agent','p_debut','p_fin_exclusive','p_type','p_coefficient','p_source','p_atteste','p_reference','p_id','p_version','p_contrat_id'],prepaie_sources:['p_mois'],prepaie_archives:['p_mois'],prepaie_valider:['p_mois','p_empreinte','p_selection'],prepaie_export_original:['p_id']};
 const allowed=async()=>{const contextId=S.societe?.id;const {data,error}=await sb.rpc('prepaie_contexte',{p_societe:contextId});return !!contextId&&!error&&data===contextId&&S.societe?.id===contextId;};
 const expire=()=>{$app.querySelector('[data-prepaie-frame]')?.remove();};
 sb.auth.onAuthStateChange((state)=>{if(state==='SIGNED_OUT')expire();});
 const hide=()=>{$app.innerHTML=hdr('Prépaie','Accès indisponible',{showMenu:false})+'<p><a class="btn" href="#/">Retour à l’accueil</a></p>';};
 route(path,async()=>{
  const identity=c(), current=$app.firstChild;
  if(!identity||!await allowed().catch(()=>false)){if(hash()===path&&$app.firstChild===current)hide();return;}
  if(hash()!==path||c()!==identity||$app.firstChild!==current)return;
  const f=document.createElement('iframe');f.src=asset;f.title='Prépaie';f.setAttribute('data-prepaie-frame','');f.referrerPolicy='no-referrer';
  Object.defineProperty(f,'prepaieCall',{value:async (caller, name, data={})=>{
   if(caller!==f.contentWindow||hash()!==path||!f.isConnected||identity!==c()||!Object.hasOwn(operations,name)||Object.keys(data).some(k=>!operations[name].includes(k)))throw Error('Périmètre Prépaie non autorisé');
   const response=await sb.rpc(name,{...data,p_societe:identity.split(':')[1]});
   if(hash()!==path||!f.isConnected||identity!==c())throw Error('Périmètre Prépaie non autorisé');
   if(response.error)throw Error(response.error.message||'Prépaie indisponible');return response.data;
  }});
  const layout=document.createElement('main');layout.className='abd-prepaie-shell';layout.innerHTML=hdr('Prépaie','Contrôle mensuel');layout.append(f);$app.replaceChildren(layout);
 });
 const visited=new WeakMap();
 function tile(host,home){
  const identity=c();if(!host||visited.get(host)===identity)return;visited.set(host,identity);
  host.querySelector('[data-prepaie]')?.remove();if(!identity)return;
  allowed().then(ok=>{if(!ok||!host.isConnected||c()!==identity||(home&&(location.hash||'#/')!=='#/'))return;
   const a=appMenuTile(path,'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA5NiA5NiIgZmlsbD0ibm9uZSI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJuIiB4Mj0iMSIgeTI9IjEiPjxzdG9wIHN0b3AtY29sb3I9IiMyQzQ0NkMiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwQTE3MkYiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB4PSIzIiB5PSIzIiB3aWR0aD0iOTAiIGhlaWdodD0iOTAiIHJ4PSIyMSIgZmlsbD0idXJsKCNuKSIgc3Ryb2tlPSIjQUI4RjU1IiBzdHJva2Utd2lkdGg9IjIiLz48cGF0aCBmaWxsPSIjMTAyMTNFIiBzdHJva2U9IiNGM0QzOEMiIHN0cm9rZS13aWR0aD0iNCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgZD0iTTMwIDIxaDI0bDE1IDE0djM5SDMweiBNNTQgMjF2MTVoMTUiLz48cGF0aCBzdHJva2U9IiNGM0QzOEMiIHN0cm9rZS13aWR0aD0iNCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBkPSJNMzkgNDhoMTNNMzkgNTdoOCIvPjxwYXRoIGZpbGw9IiNEQUI2NkUiIGQ9Ik01OCA1NGgyMHYxOUg1OHoiLz48cGF0aCBzdHJva2U9IiMyNTMyNEMiIHN0cm9rZS13aWR0aD0iMi42IiBzdHJva2UtbGluZWNhcD0icm91bmQiIGQ9Ik02MiA2MWgxMk02MiA2Nmg3Ii8+PC9zdmc+Cg==','Prépaie');a.dataset.prepaie='';
   if(home){const t=document.createElement('p'),s=document.createElement('p');t.className='t1';s.className='t2';t.textContent='Prépaie';s.textContent='Contrôler les heures du mois';a.lastElementChild.replaceWith(t,s);}
   host.append(a);
  }).catch(()=>{});
 }
 function scan(){tile(document.querySelector('#app-menu .app-menu-main'),false);if((location.hash||'#/')==='#/')tile($app.querySelector(':scope > .grid2'),true);}
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
 window.addEventListener('hashchange',scan);scan();
})();

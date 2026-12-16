/* Tuiles des écrans pilotes Société : aucune donnée, droit ni identifiant dans cet asset. L'accès reste contrôlé côté serveur. */
(()=>{
 'use strict';
 let memo=null;
 const pilotOk=()=>{
  memo??=sb.rpc('factures_calcul_pilote_v1').then(({data,error})=>{
   const ok=!error&&Array.isArray(data)&&data.length>0;
   try{ok?sessionStorage.setItem('abd-pilote-ok','1'):sessionStorage.removeItem('abd-pilote-ok');}catch{}
   return ok;
  }).catch(()=>false);
  return memo;
 };
 const cached=()=>{try{return sessionStorage.getItem('abd-pilote-ok')==='1';}catch{return false;}};
 const boundary=()=>S.user&&S.role==='dirigeant'&&S.membre&&!S.membre.blocked&&S.societe;
 const e=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const TILES=[
  ['#/factures-simulation','ic-contrats.png','Simulation Factures','Heures planifiées · pilote interne'],
  ['#/devis-brouillons','ic-docs.png','Brouillons Devis','Registre interne · aucune émission'],
 ];
 const place=(host,home,menu)=>{
  if(!host||host.dataset.pilotesChecked||!boundary())return;host.dataset.pilotesChecked='1';
  const known=cached();
  const tiles=TILES.map(([href,icon,label,sub])=>{
   const a=e('a');a.className='tile home-link';a.href=href;const ic=e('img');ic.src=icon;ic.alt='';
   if(home){const t1=e('p',label);t1.className='t1';const t2=e('p',sub);t2.className='t2';a.append(ic,t1,t2);}
   else{a.append(ic,e('span',label));if(menu)a.addEventListener('click',()=>menu.close());}
   if(!known){a.style.opacity='0';a.style.pointerEvents='none';a.setAttribute('aria-hidden','true');}
   host.append(a);return a;
  });
  void pilotOk().then(ok=>{
   if(!ok){tiles.forEach(a=>a.remove());return;}
   tiles.forEach(a=>{if(!a.isConnected)return;a.style.opacity='';a.style.pointerEvents='';a.removeAttribute('aria-hidden');});
  });
 };
 const observe=new MutationObserver(()=>{
  const menu=document.getElementById('app-menu');if(menu)place(menu.querySelector('nav'),false,menu);
  const grid=document.querySelector('.grid2');if(grid)place(grid,true,null);
 });
 observe.observe(document.documentElement,{childList:true,subtree:true});
})();

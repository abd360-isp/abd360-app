/* Société : simulation privée de CDD. Aucun modèle ni donnée d'entreprise dans ce script. */
(()=>{
 const key='#/contrats-cdd';
 const boundary=()=>S.role==='dirigeant'&&S.user?.id&&S.societe?.id?{uid:S.user.id,cid:S.societe.id,version:contextVersion}:null;
 const same=(a,b)=>!!(a&&b&&a.uid===b.uid&&a.cid===b.cid&&a.version===b.version);
 const e=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
 async function request(before,action,scenario){
  if(!same(before,boundary()))return null;
  try{
   const {data:{session}}=await sb.auth.getSession();
   if(!same(before,boundary())||!session?.access_token||session.user?.id!==before.uid)return null;
   const r=await fetch(SBU+'/functions/v1/contrats-cdd',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+session.access_token,apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify({action,company:before.cid,...(scenario?{scenario}:{})})});
   if(!r.ok||!same(before,boundary()))return null;
   const j=await r.json();return same(before,boundary())?j:null;
  }catch{return null;}
 }
 async function available(before){const j=await request(before,'disponibilite');return j?.access==='eligible'&&j.generation===true;}
 const seen=new WeakMap();
 const home=()=>{
  const grid=$app.querySelector('.grid2'),before=boundary();
  if(location.hash!=='#/'&&location.hash!==''||!grid||!before)return;
  if(same(seen.get(grid),before))return;
  seen.set(grid,before);
  void available(before).then(ok=>{
   if(!ok||!grid.isConnected||!same(before,boundary())||(location.hash!=='#/'&&location.hash!=='')||grid.querySelector('[data-cdd-pilot]'))return;
   const tile=e('a');tile.href=key;tile.dataset.cddPilot='1';tile.className='tile home-link';
   const icon=e('img');icon.src='ic-contrats.png';icon.alt='';
   const title=e('p','Contrats');title.className='t1';const subtitle=e('p','CDD Mode A (simulation)');subtitle.className='t2';
   tile.append(icon,title,subtitle);grid.append(tile);
  });
 };
 const observer=new MutationObserver(home);observer.observe($app,{childList:true,subtree:true});window.addEventListener('hashchange',home);home();
 route(key,async()=>{
  const before=boundary();
  if(!before){if(location.hash===key)location.hash='#/';return;}
  const current=()=>location.hash===key&&same(before,boundary());
  const open=await available(before);
  if(!current())return;
  $app.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Contrats','CDD Mode A · simulation privée');
  const section=e('section');section.className='card';section.id='cdd-modea';$app.append(section);
  if(!open){section.textContent='CDD Mode A indisponible.';return;}
  section.append(e('h2','Générer un CDD fictif'),e('p','Choisissez un exemple. Le PDF est non signable, non émis et n’est pas enregistré dans le coffre. N’utilisez aucune donnée réelle.'));
  const label=e('label','Scénario de simulation');label.className='lbl';const scenario=e('select');scenario.className='input';
  for(const [id,name] of [['court','Remplacement · 2 jours'],['long4','Remplacement · 4 semaines'],['acc2','Accroissement · 2 semaines'],['acc4','Accroissement · 4 jours']]){const op=e('option',name);op.value=id;scenario.append(op);}
  label.append(scenario);
  const btn=e('button','Générer le PDF fictif');btn.type='button';btn.className='btn';const basis=e('p');basis.className='small';basis.textContent='Article 7 : base hebdomadaire.';const status=e('p');status.setAttribute('role','status');const result=e('div');
  let href=null,version=0;
  const clear=()=>{++version;result.replaceChildren();if(href){URL.revokeObjectURL(href);href=null;}};
  scenario.addEventListener('change',()=>{clear();basis.textContent='Article 7 : base '+(['long4','acc2'].includes(scenario.value)?'mensuelle.':'hebdomadaire.');status.textContent='';btn.disabled=false;});
  window.addEventListener('hashchange',clear,{once:true});
  const removal=new MutationObserver(()=>{if(!section.isConnected||!current()){clear();removal.disconnect();}});removal.observe($app,{childList:true});
  btn.onclick=async()=>{
   if(!current()||!section.isConnected)return;
   clear();const n=version;btn.disabled=true;status.textContent='Génération du PDF fictif…';
   try{
    const j=await request(before,'genere',scenario.value);
    if(n!==version||!current()||!section.isConnected)return;
    if(j?.genere!==true||j.signe!==false||j.emis!==false||j.pages!==7||typeof j.pdf_b64!=='string'||j.pdf_b64.length>1500000)throw Error();
    const decoded=atob(j.pdf_b64);if(!decoded.startsWith('%PDF-'))throw Error();
    href=URL.createObjectURL(new Blob([Uint8Array.from(decoded,x=>x.charCodeAt(0))],{type:'application/pdf'}));
    const a=e('a','Télécharger le PDF fictif');a.href=href;a.className='btn2';a.download='CDD-Mode-A-SIMULATION.pdf';
    a.addEventListener('click',ev=>{if(!current()||!section.isConnected)ev.preventDefault();});
    status.textContent='PDF prêt : 7 pages, simulation non signable.';result.append(a);
   }catch{if(n===version&&current())status.textContent='Impossible de générer le PDF. Aucun document n’a été enregistré.';}
   finally{if(n===version&&current())btn.disabled=false;}
  };
  section.append(label,basis,btn,status,result);
 });
})();

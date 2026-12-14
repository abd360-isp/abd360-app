/* Espace Société : aperçu HT privé. Aucune conservation ni émission. */
(()=>{
 const key='#/devis', boundary=()=>S.role==='dirigeant'&&S.user?.id&&S.societe?.id?{uid:S.user.id,cid:S.societe.id,version:contextVersion}:null;
 const same=(a,b)=>a&&b&&a.uid===b.uid&&a.cid===b.cid&&a.version===b.version;
 async function request(action,quote){
  const before=boundary();if(!before)return null;
  try{
   const {data:{session}}=await sb.auth.getSession();if(!same(before,boundary())||!session?.access_token||session.user?.id!==before.uid)return null;
   const r=await fetch(SBU+'/functions/v1/devis-apercu',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000),headers:{Authorization:'Bearer '+session.access_token,apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify({action,company:before.cid,...(quote===undefined?{}:{quote})})});
   if(!r.ok||!same(before,boundary()))return null;const result=await r.json();return same(before,boundary())?result:null;
  }catch{return null;}
 }
 const available=async()=>((await request('disponibilite'))?.access==='eligible');
 const e=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const observe=new MutationObserver(()=>{
  const menu=document.getElementById('app-menu');if(!menu||menu.dataset.devisChecked||!boundary())return;
  menu.dataset.devisChecked='1';void available().then(ok=>{if(!ok||!menu.isConnected||!boundary())return;const list=menu.querySelector('nav');if(!list)return;const a=e('a','Devis');a.className='tile home-link';a.href=key;a.addEventListener('click',()=>menu.close());list.append(a);});
 });
 observe.observe(document.documentElement,{childList:true,subtree:true});
 route(key,async()=>{
  const before=boundary();if(!before||!await available()){if(location.hash===key&&same(before,boundary()))$app.textContent='Aperçu Devis indisponible.';else if(location.hash===key&&!before)location.hash='#/';return;}
  if(location.hash!==key||!same(before,boundary()))return;
  $app.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Devis','Aperçu privé · aucun envoi')+'<section class="card"><form id="devis-form" autocomplete="off"></form></section>';
  const f=document.getElementById('devis-form');
  const field=(label,options={})=>{const wrapper=e('label',label),input=e(options.choices?'select':'input');wrapper.className='lbl';input.className='input';if(options.choices)for(const [value,name] of options.choices){const o=e('option',name);o.value=value;input.append(o);}else{input.type='text';input.maxLength=options.max||160;if(options.numeric)input.inputMode='decimal';}wrapper.append(input);return [wrapper,input];};
  const [pl,prospect]=field('Client ou prospect',{max:120}),[rl,reference]=field('Lieu ou référence (facultatif)',{max:140});f.append(pl,rl);
  const lines=[];const list=e('div');f.append(list);
  function add(){if(lines.length>=30)return;const wrap=e('fieldset');wrap.className='card';wrap.append(e('legend','Prestation '+(lines.length+1)));const inputs={};for(const [key,label,options] of [['label','Description',{}],['unit','Unité',{choices:[['hour','Heure'],['package','Forfait']]}],['quantity','Quantité',{numeric:true,max:12}],['unitPrice','Prix unitaire HT (€)',{numeric:true,max:12}]]){const [l,i]=field(label,options);inputs[key]=i;wrap.append(l);}list.append(wrap);lines.push(inputs);}
  const plus=e('button','Ajouter une ligne');plus.type='button';plus.className='btn2';plus.addEventListener('click',add);const calc=e('button','Calculer l’aperçu HT');calc.type='submit';calc.className='btn';const out=e('p');out.setAttribute('role','status');f.append(plus,calc,out);add();
  let generation=0;f.addEventListener('input',()=>{++generation;out.textContent='';});
  f.addEventListener('submit',async event=>{
   event.preventDefault();const marker=++generation;calc.disabled=true;out.textContent='Calcul…';
   const result=await request('brouillon',{prospect:prospect.value,reference:reference.value,lines:lines.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v.value])))});
   if(!f.isConnected||location.hash!==key||!same(before,boundary()))return;
   calc.disabled=false;if(marker!==generation)return;
   if(!result||result.issued!==false||result.shared!==false||!Number.isSafeInteger(result.totalHtCents)){out.textContent='Calcul indisponible. Vérifie les lignes ou réessaie plus tard.';return;}
   out.textContent='Estimation HT : '+new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(result.totalHtCents/100);
  });
 });
})();

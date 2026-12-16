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
 // Aperçu imprimable de simulation, attaché à la route Devis existante.
 function printOption(form, before){
  const section=e('details'), summary=e('summary','Aperçu imprimable (simulation)'); section.className='card';section.append(summary);form.after(section);
  const details=e('div');section.append(details);
  const field=(title,opt={})=>{const l=e('label',title),i=e('input');l.className='lbl';i.className='input';i.type='text';i.maxLength=opt.max||120;i.autocomplete='off';if(opt.mode)i.inputMode=opt.mode;l.append(i);return [l,i];};
  const pairs={prospect:field('Client ou prospect'), address:field('Adresse de facturation',{max:180}),siret:field('SIRET du client (facultatif)',{mode:'numeric',max:20}),vatId:field('Numéro de TVA client (facultatif)',{max:35}),services:field('Nombre de vacations (facultatif)',{mode:'numeric',max:4}),vat:field('Taux de TVA de simulation (%)',{mode:'decimal',max:6}),validity:field('Durée de validité du devis en jours (30 par défaut)',{mode:'numeric',max:4})};
  const inputs=Object.fromEntries(Object.entries(pairs).map(([k,[l,i]])=>{details.append(l);return[k,i];}));
  const categories=['APS','Cynophile','SSIAP 1','SSIAP 2','SSIAP 3'], bands=['Jour','Nuit','Dimanche jour','Dimanche nuit','Férié seul','Férié combiné'];
  function group(title,labels){const f=e('fieldset'),l=e('legend',title);f.append(l);const checks=labels.map(label=>{const l=e('label',label),i=e('input');i.type='checkbox';l.className='chk';l.prepend(i);f.append(l);return i;}); details.append(f);return checks;}
  const cats=group('Prestations à inclure',categories), hours=group('Types d’heure à inclure',bands), list=e('div');details.append(list);const cache=new Map();let rows=[];
  function build(){for(const x of rows)cache.set(x.label,[x.qty.value,x.rate.value]);rows=[];list.replaceChildren();for(let a=0;a<cats.length;a++)for(let b=0;b<hours.length;b++){if(!cats[a].checked||!hours[b].checked)continue;const label=categories[a]+' / '+bands[b],block=e('fieldset'),[ql,qty]=field('Heures',{mode:'decimal',max:10}),[rl,rate]=field('Prix horaire HT',{mode:'decimal',max:10}); const saved=cache.get(label)||['',''];qty.value=saved[0];rate.value=saved[1];block.className='card';block.append(e('legend',label),ql,rl);list.append(block);rows.push({label,qty,rate});}}
  for(const x of [...cats,...hours])x.addEventListener('change',build);
  const prepare=e('button','Préparer l’aperçu imprimable'), status=e('p');prepare.type='button';prepare.className='btn';status.setAttribute('role','status');details.append(prepare,status);
  const clean=k=>inputs[k].value.trim();const euro=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n/100);
  const current=()=>section.isConnected&&location.hash===key&&same(before,boundary());let revision=0;
  const number=(v,n,max=1000000)=>{if(!/^\d{1,6}(?:[,.]\d{1,2})?$/.test(v))throw Error(n+' : valeur invalide.');const [a,b='']=v.replace(',','.').split('.'),c=+a*100+ +b.padEnd(2,'0');if(c>max)throw Error(n+' : valeur hors limite.');return c;};
  const mark='DÉMONSTRATION · NON ÉMIS · NON SIGNABLE';
  let overlay;
  const close=()=>{if(!overlay)return;overlay.remove();overlay=null;$app.inert=false;document.body.classList.remove('abd-devis-print-open');if(current())prepare.focus();};
  const printCss=e('style',`#abd-devis-print-overlay{position:fixed;inset:0;z-index:9999;overflow:auto;background:white;color:#14243c;padding:16px;white-space:normal;font:16px system-ui}#abd-devis-print-overlay table{width:100%;border-collapse:collapse;table-layout:fixed}#abd-devis-print-overlay :is(th,td){overflow-wrap:anywhere;border-bottom:1px solid #ccd5df;padding:6px 3px;text-align:right;font-size:0.82em}#abd-devis-print-overlay :is(th,td):first-child{text-align:left;width:42%}#abd-devis-print-overlay h1{margin:8px 0 12px;font-size:28px}#abd-devis-print-overlay>p:first-child{font-size:12px;color:#76511d;font-weight:700}#abd-devis-print-overlay .pdf-meta{overflow-wrap:anywhere;background:#f0f4f8;border-radius:8px;padding:10px;margin:0 0 12px;font-size:14px}#abd-devis-print-overlay .pdf-meta p{margin:3px 0}#abd-devis-print-overlay .pdf-total{break-inside:avoid;background:#f0f4f8;border-radius:8px;margin:12px 0 0 auto;padding:10px;width:max-content;max-width:100%;font-variant-numeric:tabular-nums}#abd-devis-print-overlay .pdf-total p{margin:3px 0}#abd-devis-print-overlay .pdf-total p:last-child{font-weight:750}#abd-devis-print-overlay .pdf-legal{margin-top:18px;padding-top:10px;border-top:1px solid #ccd5df;break-inside:avoid;overflow-wrap:anywhere;font-size:13px;line-height:1.44}#abd-devis-print-overlay .pdf-legal h2{font-size:15px;margin:0 0 5px}#abd-devis-print-overlay .pdf-legal p{margin:3px 0}#abd-devis-print-overlay .pdf-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}#abd-devis-print-overlay button{min-height:44px;border:1px solid #8a9bb0;border-radius:7px;padding:8px 10px;background:white;color:#14243c;font-weight:700}#abd-devis-print-overlay button:last-child{background:#f0d4a4;border-color:#a57e45}#abd-devis-print-overlay thead{display:table-header-group}#abd-devis-print-overlay tr{break-inside:avoid}@page{size:A4;margin:14mm}@media print{body.abd-devis-print-open> :not(#abd-devis-print-overlay){display:none!important}body.abd-devis-print-open{background:white!important}#abd-devis-print-overlay{position:static!important;overflow:visible!important;padding:0!important;color:#14243c!important}#abd-devis-print-overlay .pdf-actions{display:none!important}}`);section.append(printCss);
  const version=()=>JSON.stringify(Object.keys(inputs).map(clean).concat(rows.flatMap(x=>[x.label,x.qty.value,x.rate.value])));
  function presentation(meta,quote){close();overlay=e('article');overlay.id='abd-devis-print-overlay';overlay.setAttribute('aria-label','Aperçu de devis fictif');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.addEventListener('keydown',ev=>{if(ev.key==='Escape')close();});const p=e('section');p.className='pdf-meta';
   overlay.append(e('p',mark),e('h1','Aperçu de devis'),p);
   const legalFields=['companyName','address','siret','authorization','phone','email','notice'];const legal=quote.legal&&legalFields.every(k=>typeof quote.legal[k]==='string'&&quote.legal[k].length>0&&quote.legal[k].length<=350)?quote.legal:null;if(!legal)p.append(e('p','Émetteur fictif : Société de démonstration A'),e('p','Adresse, SIRET, TVA et autorisation d’exercice : références de démonstration, non utilisables'));p.append(e('p','Client fictif : '+meta.prospect),e('p','Adresse fictive : '+meta.address));const jour=new Date(),fin=new Date(jour.getTime()+ +meta.validity*864e5),dateFR=x=>new Intl.DateTimeFormat('fr-FR',{dateStyle:'short'}).format(x);p.append(e('p','Devis n° SIM-'+jour.getFullYear()+'-001 (numéro fictif de simulation)'),e('p','Validité : '+meta.validity+' jours, jusqu’au '+dateFR(fin)+' (fictif)'));
   for(const [title,value] of [['SIRET client',meta.siret],['Numéro de TVA client',meta.vatId],['Nombre de vacations',meta.services]])if(value)p.append(e('p',title+' : '+value));
   const table=e('table'),thead=e('thead'),line=e('tr'),body=e('tbody');for(const v of ['Prestation / horaire','Heures','Prix horaire HT','Total HT'])line.append(e('th',v));thead.append(line);table.append(thead,body);
   const fmt=n=>new Intl.NumberFormat('fr-FR').format(n/100);
   for(const r of quote.lines){const tr=e('tr');for(const v of [r.label,fmt(r.quantityHundredths)+' h',euro(r.unitPriceCents),euro(r.lineHtCents)])tr.append(e('td',v));body.append(tr);}overlay.append(table);
   const totals=e('div'),tax=Number((BigInt(quote.totalHtCents)*BigInt(meta.vat)+5000n)/10000n);totals.className='pdf-total';totals.append(e('p','Total HT : '+euro(quote.totalHtCents)),e('p','Montant TVA ('+fmt(meta.vat)+' % fictif) : '+euro(tax)),e('p','Total TTC : '+euro(quote.totalHtCents+tax)));overlay.append(totals);
   if(legal){const footer=e('footer');footer.className='pdf-legal';footer.append(e('h2',legal.companyName),e('p','Siège social : '+legal.address+' • SIRET : '+legal.siret),e('p','Téléphone : '+legal.phone+' • Courriel : '+legal.email),e('p','Autorisation d’exercer CNAPS : '+legal.authorization),e('p','Art. L. 612-14 du Code de la sécurité intérieure : '+legal.notice));overlay.append(footer);}
   const actions=e('div'),back=e('button','Modifier la saisie'),out=e('button','Imprimer la simulation');actions.className='pdf-actions';back.type=out.type='button';back.onclick=close;out.onclick=async()=>{out.disabled=true;if(!current()||meta.version!==version()||!await available()||!current()){close();return;}try{window.print();}finally{out.disabled=false;}};actions.append(back,out);overlay.append(actions);document.body.append(overlay);$app.inert=true;document.body.classList.add('abd-devis-print-open');back.focus();
  }
  details.addEventListener('input',()=>{revision++;status.textContent='';close();});window.addEventListener('hashchange',close,{once:true});const observer=new MutationObserver(()=>{if(!current()){close();observer.disconnect();}});observer.observe($app,{childList:true});
  prepare.onclick=async()=>{const n=++revision;status.textContent='';prepare.disabled=true;
   try{if(!current())return;const meta=Object.fromEntries(Object.keys(inputs).map(k=>[k,clean(k)]));meta.version=version();if(!meta.prospect||!meta.address)throw Error('Indique un client fictif et son adresse fictive.');if(meta.services!==''&&!/^\d{1,4}$/.test(meta.services))throw Error('Indique un nombre entier de vacations.');meta.vat=number(meta.vat,'TVA',10000);if(meta.validity==='')meta.validity='30';if(!/^\d{1,3}$/.test(meta.validity)||+meta.validity<1||+meta.validity>365)throw Error('Indique une validité entière entre 1 et 365 jours.');
    const lines=rows.filter(x=>x.qty.value.trim()||x.rate.value.trim()).map(x=>{const quantity=x.qty.value.trim(),unitPrice=x.rate.value.trim();if(!number(quantity,'Heures'))throw Error('Les heures doivent être positives.');number(unitPrice,'Prix horaire HT',10000000);return {label:x.label,unit:'hour',quantity,unitPrice};});if(!lines.length)throw Error('Renseigne au moins une ligne.');
    const quote=await request('brouillon',{prospect:'Simulation imprimable',reference:'',lines});if(!current()||n!==revision||meta.version!==version())return;
    if(!quote||quote.issued!==false||quote.shared!==false||!Array.isArray(quote.lines)||quote.lines.length!==lines.length||!Number.isSafeInteger(quote.totalHtCents))throw Error('Aperçu indisponible.');presentation(meta,quote);
   }catch(err){if(current()&&n===revision)status.textContent=err.message;}finally{prepare.disabled=false;}
  };
 }
 const available=async()=>((await request('disponibilite'))?.access==='eligible');
 const e=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 let dispoPromise=null;
 const dispo=()=>{dispoPromise??=available().then(ok=>{try{ok?sessionStorage.setItem('abd-devis-dispo','1'):sessionStorage.removeItem('abd-devis-dispo');}catch{}return ok;}).catch(()=>false);return dispoPromise;};
 const dispoCached=()=>{try{return sessionStorage.getItem('abd-devis-dispo')==='1';}catch{return false;}};
 const tuileDevis=(home,menu)=>{
  const a=e('a');a.className='tile home-link';a.href=key;const ic=e('img');ic.src='ic-devis.png';ic.alt='';
  if(home){const t1=e('p','Devis');t1.className='t1';const t2=e('p','Aperçu imprimable (simulation)');t2.className='t2';a.append(ic,t1,t2);}
  else{a.append(ic,e('span','Devis'));if(menu)a.addEventListener('click',()=>menu.close());}
  return a;
 };
 const placeDevis=(host,home,menu)=>{
  if(!host||host.dataset.devisChecked||!boundary())return;host.dataset.devisChecked='1';
  const a=tuileDevis(home,menu);
  if(!dispoCached()){a.style.opacity='0';a.style.pointerEvents='none';a.setAttribute('aria-hidden','true');}
  host.append(a);
  void dispo().then(ok=>{if(!a.isConnected)return;if(ok){a.style.opacity='';a.style.pointerEvents='';a.removeAttribute('aria-hidden');}else a.remove();});
 };
 const observe=new MutationObserver(()=>{
  const menu=document.getElementById('app-menu');if(menu)placeDevis(menu.querySelector('nav'),false,menu);
  const grid=document.querySelector('.grid2');if(grid)placeDevis(grid,true,null);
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
  const plus=e('button','Ajouter une ligne');plus.type='button';plus.className='btn2';plus.addEventListener('click',add);const calc=e('button','Calculer l’aperçu HT');calc.type='submit';calc.className='btn';const out=e('p');out.setAttribute('role','status');f.append(plus,calc,out);add();printOption(f,before);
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

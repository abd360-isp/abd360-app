/* Écran pilote de simulation, sans données, droits ou identifiants de société dans cet asset. */
(()=>{
 'use strict';
 const style=document.createElement('style');style.textContent=`
 .fp-screen{max-width:660px;margin:0 auto;padding:0 12px 32px}.fp-screen .band{margin:0 -12px 12px}.fp-screen .card{margin:10px 2px}.fp-screen h1{font-size:1.55rem;margin:0 0 9px}.fp-screen p{line-height:1.42;margin:8px 0 12px}.fp-screen .fp-top .btn2{margin:12px 0 0}.fp-screen .fp-grid{display:grid;gap:8px;margin:8px 0}.fp-screen .fp-row{display:grid;grid-template-columns:minmax(0,1fr) 115px;align-items:center;gap:12px;min-height:44px;border-bottom:1px solid #ffffff22;padding:5px 0}.fp-screen .fp-row input{border:1px solid #617499;background:#101f3a;color:#fff;border-radius:8px;font:inherit;width:100%;padding:8px;min-height:40px;box-sizing:border-box}.fp-screen .fp-row input:disabled{color:#9ba9c0;background:#17263e}.fp-screen .fp-row input::placeholder{color:#afbbce}.fp-screen .fp-actions{margin:12px 0 0}.fp-screen .fp-actions .btn{width:100%;margin:0}.fp-screen .fp-result{font-weight:650;color:#ffdf9a;border-left:3px solid #cfaa60;padding-left:10px;min-height:40px}
 `;document.head.append(style);
 const hash='#/factures-simulation', categories=[['heures_jour_secondes','Jour'],['heures_nuit_secondes','Nuit'],['dimanche_jour_secondes','Dimanche jour'],['dimanche_nuit_secondes','Dimanche nuit'],['ferie_secondes','Férié']];
 const ints=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:4}), money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
 const make=(type,text)=>{const x=document.createElement(type);if(text!=null)x.textContent=text;return x};
 const isDirector=()=>S.role==='dirigeant'&&!!S.user?.id&&S.membre?.blocked===false&&!!S.societe?.id;
 let version=0;
 const context=()=>[contextVersion,S.user?.id,S.societe?.id];
 const same=(p,g)=>isDirector()&&location.hash===hash&&g===version&&p.every((x,i)=>x===context()[i]);
 const value=(x)=>Number.isSafeInteger(x)&&x>=0;
 const view=(title,body)=>{const wrap=make('section');wrap.className='fp-screen';wrap.setAttribute('aria-label',title);const band=make('div','ABD 360 Management'),top=make('div'),h=make('h1',title),note=make('p',body),back=make('a','Revenir à l’espace Société');band.className='band';top.className='card fp-top';note.dataset.fpMessage='';back.className='btn2';back.href='#/';top.append(h,note,back);wrap.append(band,top);$app.replaceChildren(wrap);return wrap;};
 function unavailable(){view('Simulation Factures','Ce calcul ne peut pas être affiché pour cette session.');}
 async function hours(){const r=await sb.rpc('factures_calcul_pilote_v1');if(r.error||!Array.isArray(r.data)||r.data.length!==1)return null;const row=r.data[0];if(![...categories.map(([k])=>k),'vacations','horaires_incomplets'].every(k=>value(row[k])))return null;return row;}
 const price=(raw)=>{const t=raw.trim().replace(',','.');if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(t))return null;const [euros,dec='']=t.split('.');return BigInt(euros)*100n+BigInt(dec.padEnd(2,'0'));};
 route(hash,async()=>{
  const g=++version,p=context();if(!isDirector()){unavailable();return;}
  const wrap=view('Simulation Factures','Lecture des heures planifiées…');
  try{
   let row=await hours();if(!same(p,g))return;if(!row){unavailable();return;}
   wrap.querySelector('[data-fp-message]').textContent='Décembre 2026 · Heures planifiées, pas le service fait. Simulation interne : aucune facture créée, aucun envoi.';
   const details=make('p',`${row.vacations} vacation(s) planifiée(s)`), form=make('form'), list=make('div'), summary=make('p');summary.className='fp-result';list.className='fp-grid';form.className='fp-actions';summary.setAttribute('role','status');summary.setAttribute('aria-live','polite');
   const refs=categories.map(([key,title])=>{const item=make('div'),label=make('label',`${title} · ${ints.format(row[key]/3600)} h`),input=make('input');input.name=key;input.setAttribute('inputmode','decimal');input.setAttribute('placeholder','Tarif €/h');input.setAttribute('aria-label',`Tarif ${title} en euros par heure`);input.maxLength=8;label.className='fp-row';label.append(' ',input);item.append(label);list.append(item);return [key,input,label,title];});
   const refresh=(current)=>{details.textContent=`${current.vacations} vacation(s) planifiée(s)`;for(const [key,inp,label,title] of refs){label.firstChild.textContent=`${title} · ${ints.format(current[key]/3600)} h`;inp.disabled=current[key]===0||current.horaires_incomplets>0;inp.placeholder=current[key]===0?'Non concerné':'Tarif €/h';}};
   const go=make('button','Calculer la simulation');go.type='submit';go.className='btn';form.append(list,go);const box=make('div');box.className='card';box.append(details,form,summary);wrap.append(box);refresh(row);
   const message=()=>row.horaires_incomplets?'Horaires incomplets ou ambigus : aucun montant calculé.':!row.vacations?'Aucune vacation exploitable.':'Saisissez les tarifs nécessaires. Aucun tarif par défaut.';summary.textContent=message();
   form.addEventListener('input',()=>{summary.textContent=message();});
   form.addEventListener('submit',async event=>{event.preventDefault();if(!same(p,g))return;go.disabled=true;summary.textContent='Vérification des heures…';
    try{const next=await hours();if(!same(p,g))return;if(!next){unavailable();return;}
     const changed=categories.some(([key])=>row[key]!==next[key])||row.horaires_incomplets!==next.horaires_incomplets||row.vacations!==next.vacations;row=next;refresh(row);
     if(changed){summary.textContent='Les heures planifiées ont changé. Vérifiez les nouvelles heures puis relancez le calcul.';return;}
     if(row.horaires_incomplets||!row.vacations){summary.textContent=message();return;}
     let cents=0n;for(const [key,el] of refs){if(row[key]===0)continue;const unit=price(el.value);if(unit===null){summary.textContent='Renseignez un tarif horaire valide pour chaque catégorie concernée.';return;}cents+=(BigInt(row[key])*unit+1800n)/3600n;}
     if(cents>BigInt(Number.MAX_SAFE_INTEGER)){summary.textContent='Montant trop élevé pour la simulation.';return;}
     summary.textContent=`Montant de simulation : ${money.format(Number(cents)/100)}. Ni TVA ni qualification HT/TTC.`;
    }catch{if(same(p,g))unavailable();}finally{go.disabled=false;}
   });
  }catch{if(same(p,g))unavailable();}
 });
})();

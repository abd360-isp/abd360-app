/* Module Devis et factures : création, historique et profil de facturation. Aucune donnée d'un modèle n'est copiée ; valeurs de la société et du client connectés uniquement. */
(()=>{
 'use strict';
 const key='#/devis-factures', e=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const boundary=()=>S.role==='dirigeant'&&!S.membre?.blocked&&S.user?.id&&S.societe?.id?{uid:S.user.id,cid:S.societe.id,version:contextVersion}:null;
 const same=(a,b)=>a&&b&&a.uid===b.uid&&a.cid===b.cid&&a.version===b.version;
 const euro=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n);
 const frDate=x=>x?String(x).slice(0,10).split('-').reverse().join('/'):'à confirmer';
 const CATS=[['jour','Heures de jour',0],['nuit','Heures de nuit',10],['dimanche_jour','Heures de dimanche',10],['dimanche_nuit','Heures de dimanche nuit',20],['ferie','Heures de férié',100],['ferie_comb','Heures de férié combiné',110]];
 const style=document.createElement('style');style.textContent=`
 .doc-screen{max-width:660px;margin:0 auto;padding:0 12px 32px}.doc-screen .card{margin:10px 2px}
 .doc-choice{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
 .doc-choice button{padding:18px 8px;border-radius:14px;border:1px solid #d8b46a;background:#162b50;color:#f3dca0;font-size:16px;font-weight:700;cursor:pointer}
 .doc-links{display:flex;gap:10px;margin-top:6px}.doc-links button{flex:1;padding:12px 8px;border-radius:12px;border:1px solid #22406f;background:#0a1c3a;color:#eef2f8;font-size:14px;cursor:pointer}
 .doc-row{display:grid;grid-template-columns:minmax(0,1fr) 66px 66px minmax(0,1fr);gap:6px;align-items:center;padding:6px 0;border-bottom:1px solid #22406f;font-size:14px}
 .doc-row input{width:100%;background:#0a1c3a;border:1px solid #22406f;border-radius:8px;padding:8px;color:#eef2f8;font-size:14px}
 .doc-totals{margin-top:10px;text-align:right;font-size:15px}.doc-totals b{color:#f3dca0}
 .doc-warn{background:#0b1d3b;border-left:3px solid #d8b46a;border-radius:8px;padding:10px 12px;font-size:13px;margin:8px 0}
 .doc-hrow{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;width:100%;text-align:left;background:#0b1d3b;border:1px solid #22406f;border-radius:12px;padding:10px 12px;margin:6px 0;color:#eef2f8;cursor:pointer}
 .doc-hrow .sub{grid-column:1/-1;font-size:12px;color:#9db3d4}
 .doc-badge{font-size:12px;font-weight:700;border-radius:999px;padding:2px 10px}
 .doc-badge-preparation{background:#4a3a12;color:#f3dca0}
 .doc-badge-valide{background:#12402a;color:#7be2a8}
 .doc-badge-annule{background:#3a3f4a;color:#c7cedb}
 #doc-print-overlay{position:fixed;inset:0;background:#fff;color:#111;z-index:60;overflow:auto;padding:28px 34px;font-family:Arial,Helvetica,sans-serif;font-size:13px}
 #doc-print-overlay .d-banner{display:none;border:2px solid #a00;color:#a00;font-weight:700;font-size:15px;text-align:center;padding:10px;margin-bottom:16px;letter-spacing:.5px}
 #doc-print-overlay.d-brouillon .d-banner,#doc-print-overlay.d-annule .d-banner{display:block}
 #doc-print-overlay .d-head{display:flex;justify-content:space-between;gap:18px;align-items:flex-start}
 #doc-print-overlay .d-id{font-size:13px;line-height:1.5}#doc-print-overlay .d-id b{font-size:14px}
 #doc-print-overlay .d-client{text-align:left;line-height:1.5;font-weight:600;white-space:pre-line;overflow-wrap:anywhere}
 #doc-print-overlay h1{font-size:15px;margin:26px 0 4px;font-weight:600}
 #doc-print-overlay .d-num{font-size:14px;font-weight:700;margin:4px 0 14px}
 #doc-print-overlay .d-dates{display:flex;justify-content:space-between;max-width:560px;margin-bottom:12px}
 #doc-print-overlay table{width:100%;border-collapse:collapse;margin-top:6px;table-layout:fixed}
 #doc-print-overlay th{background:#5a5a5a;color:#fff;text-align:left;padding:7px 9px;font-size:12.5px}
 #doc-print-overlay th:first-child{width:46%}
 #doc-print-overlay td{padding:7px 9px;border-bottom:1px solid #ddd;vertical-align:top;overflow-wrap:anywhere}
 #doc-print-overlay td.n,#doc-print-overlay th.n{text-align:right}
 #doc-print-overlay .d-presta{font-weight:600;background:#f4f4f4;white-space:pre-wrap;overflow-wrap:anywhere}
 #doc-print-overlay .d-sum td{border:none;padding:4px 9px;font-weight:600}
 #doc-print-overlay .d-totals{margin:14px 0 0 auto;width:280px}
 #doc-print-overlay .d-totals div{display:flex;justify-content:space-between;padding:4px 9px;font-weight:700}
 #doc-print-overlay .d-pay{margin-top:26px;line-height:1.55}
 #doc-print-overlay .d-pen{margin-top:14px;font-size:12.5px}
 #doc-print-overlay .d-sign{margin-top:22px;font-size:12.5px}
 #doc-print-overlay .d-foot{margin-top:34px;text-align:center;font-size:11.5px;line-height:1.6}
 #doc-print-overlay .d-foot .l612{font-size:10.5px}
 #doc-print-overlay .d-pageno{display:flex;justify-content:space-between;margin-top:16px;font-size:12px}
 #doc-print-overlay .pdf-actions{margin:0 0 14px;display:flex;gap:8px;flex-wrap:wrap}
 #doc-print-overlay .pdf-actions button{padding:10px 16px;border-radius:10px;border:1px solid #888;background:#eee;cursor:pointer}
 #doc-print-overlay .pdf-actions button.danger{border-color:#a00;color:#a00}
 @media screen and (max-width:460px){#doc-print-overlay{padding:16px}#doc-print-overlay th:first-child{width:40%}#doc-print-overlay table :is(td,th){padding:5px;font-size:11px}#doc-print-overlay .d-totals{max-width:100%}}
 @page{size:A4;margin:16mm 14mm 18mm;@bottom-right{content:counter(page) '/' counter(pages);font:10pt Arial}}
 @media print{html,body{background:#fff!important}body>:not(#doc-print-overlay){display:none!important}
 #doc-print-overlay{position:static;padding:0;overflow:visible;print-color-adjust:exact}
 #doc-print-overlay:not(.d-final):not(.d-saved):not(.d-annule){display:none!important}
 #doc-print-overlay .pdf-actions,#doc-print-overlay .d-warn{display:none!important}
 #doc-print-overlay .d-totals,#doc-print-overlay .d-sign,#doc-print-overlay .d-foot{break-inside:avoid}
 #doc-print-overlay thead{display:table-header-group}}`;
 route(key,async()=>{if(location.hash!==key)return;
  const before=boundary();if(!before){$app.textContent='Documents indisponibles.';return;}
  const {data:emetteur,error}=await sb.from('document_emetteurs').select('*').eq('societe_id',before.cid).maybeSingle();
  if(location.hash!==key||!same(before,boundary()))return;
  if(error||!emetteur){$app.textContent='Documents indisponibles.';return;}
  document.head.append(style);
  const nouveau=()=>({view:'home',type:null,site:null,sites:[],periode:{debut:'',fin:'',},manuel:false,heures:null,tarif:'',majs:{},client:'',clientAdresse:'',clientSiret:'',numero:null,next:undefined,validite:'',echeance:'',docId:null,confirmed:false,final:false,date:null,presta:'Prestation Gardiennage & Surveillance en Agent de sécurité confirmé',emetteur});
  const st=nouveau();
  const reset=()=>{const keep=st.emetteur;Object.assign(st,nouveau(),{emetteur:keep});};
  const render=()=>{if(location.hash!==key||!same(before,boundary()))return;$app.innerHTML='';const w=e('main');w.className='doc-screen';w.append(e('h1','Devis et factures'));VIEWS[st.view](w);$app.append(w);};
  const card=(t)=>{const c=e('section');c.className='card';if(t)c.append(e('h2',t));return c;};
  const inp=(label,val,mode)=>{const l=e('label',label);l.className='lbl';const i=e('input');i.className='input';i.value=val??'';if(mode)i.inputMode=mode;l.append(i);return [l,i];};
  const blocked=()=>{const m=[];
   if(!st.emetteur)m.push('profil de facturation vérifié');
   else{if(!st.emetteur.capital)m.push('capital social');
    if(st.emetteur.regime_tva==='taxable'&&!st.emetteur.tva_id)m.push('n° TVA intracommunautaire');
    if(st.type==='facture'&&(!st.emetteur.iban||!st.emetteur.bic))m.push('coordonnées bancaires');}
   if(!st.clientAdresse.trim())m.push('adresse du client');
   if(!st.next)m.push('série de numérotation vérifiée');
   else if(st.numero.trim()!==st.next)m.push('numéro à rapprocher de la suite vérifiée');
   const jours=st.type==='devis'?st.validite:st.echeance;
   if(!/^\d{1,3}$/.test(jours)||!+jours||(st.type==='facture'&&+jours>60))m.push('durée en jours');
   if(!st.confirmed)m.push('validation des prestations facturables');
   return m;};
  const tvaCalc=ht=>st.emetteur?Math.round(ht*(st.emetteur.tva_taux||0))/100:null;
  const tvaLabel=em=>{const x=em===undefined?st.emetteur:em;return !x?'TVA à confirmer':x.regime_tva==='franchise'?'TVA non applicable, art. 293 B du CGI':'TVA '+Number(x.tva_taux).toLocaleString('fr-FR')+' %';};
  const price=()=>{const base=+String(st.tarif).replace(',','.')||0;return CATS.flatMap(([k,label,def])=>{
   const h=+st.heures[k]||0;if(h<=0)return [];const maj=+String(st.majs[k]??def).replace(',','.')||0;
   const pu=Math.round(base*(1+maj/100)*100)/100;return [{k,label,h,maj,pu,total:Math.round(h*pu*100)/100}];});};
  /* Aperçu/relecture d'un document, création ou historique. doc = {type,numero,statut,dateISO,client,clientAdresse,clientSiret,prestation,site_nom,periode,lignes,ht,tva,emetteur,validite_jours,reglement_jours,vacations,manuel} */
  const overlay=(doc,actions)=>{const ov=e('div');ov.id='doc-print-overlay';
   ov.className=doc.statut==='valide'?'d-final':doc.statut==='annule'?'d-annule':'d-brouillon';
   window.addEventListener('hashchange',()=>ov.remove(),{once:true});
   const banner=e('div');banner.className='d-banner';
   banner.textContent=doc.statut==='annule'?'DEVIS ANNULÉ — conserver pour la trace, ne pas envoyer':'PRÉVISUALISATION — DOCUMENT NON ÉMIS';
   const head=e('div');head.className='d-head';
   const idc=e('div');idc.className='d-id';
   idc.append(e('b',doc.emetteur?.nom||S.societe.nom),e('br'),document.createTextNode(doc.emetteur?.adresse||'Adresse société à confirmer'));
   const cl=e('div');cl.className='d-client';
   cl.textContent=doc.client+(doc.clientAdresse?'\n'+doc.clientAdresse:'')+(doc.clientSiret?'\n'+doc.clientSiret:'');
   head.append(idc,cl);
   const titre=e('h1',(doc.type==='facture'?'Facture':'Devis')+(doc.dateISO?' du '+frDate(doc.dateISO):' — prévisualisation')+' - '+doc.client.toUpperCase());
   const num=e('p',(doc.type==='facture'?'Facture N° ':'Devis N° ')+(doc.numero||'(non attribué)'));num.className='d-num';
   const dates=e('div');dates.className='d-dates';
   const jours=doc.type==='devis'?doc.validite_jours:doc.reglement_jours;
   let terme='à préciser';
   if(doc.dateISO&&jours){const d=new Date(doc.dateISO+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+jours);terme=frDate(d.toISOString().slice(0,10));}
   dates.append(e('span',(doc.statut==='valide'?'Date d’émission : ':'Date proposée : ')+frDate(doc.dateISO)),
    e('span',doc.type==='devis'?'Validité : '+(jours?jours+' jours, jusqu’au '+terme:'à préciser'):'Règlement : '+(jours?jours+' jours, échéance le '+terme:'à préciser')));
   const table=e('table');const thead=e('thead');const trh=e('tr');
   ['Désignation','Quantité','PU HT','Montant HT'].forEach((h,i)=>{const th=e('th',h);if(i)th.className='n';trh.append(th);});thead.append(trh);table.append(thead);
   const tp=e('tr');const td=e('td');td.colSpan=4;td.className='d-presta';
   td.textContent=doc.prestation+(doc.site_nom?', sur le site '+doc.site_nom:'')+(doc.periode?.debut?'. Du '+frDate(doc.periode.debut)+' au '+frDate(doc.periode.fin)+'.':'')+(doc.vacations==null?'':' Nombre de services planifiés : '+doc.vacations);
   tp.append(td);table.append(tp);
   doc.lignes.forEach(l=>{const tr=e('tr');const a=e('td',l.label),b=e('td',l.h.toLocaleString('fr-FR',{minimumFractionDigits:2})),c=e('td',euro(l.pu)),d=e('td',euro(l.total));b.className=c.className=d.className='n';tr.append(a,b,c,d);table.append(tr);});
   const ts=e('tr');ts.className='d-sum';const tsd=e('td','Total d’heures : '+doc.lignes.reduce((n,l)=>n+l.h,0).toLocaleString('fr-FR',{minimumFractionDigits:2})+' h');tsd.colSpan=4;ts.append(tsd);table.append(ts);
   const totals=e('div');totals.className='d-totals';const t1=e('div'),t2=e('div'),t3=e('div');
   t1.append(e('span','TOTAL HT'),e('span',euro(doc.ht)));
   t2.append(e('span',tvaLabel(doc.emetteur)),e('span',doc.tva===null?'':euro(doc.tva)));
   t3.append(e('span','TOTAL TTC'),e('span',doc.tva===null?'à confirmer':euro(doc.ht+doc.tva)));totals.append(t1,t2,t3);
   const pay=e('div');pay.className='d-pay';
   if(doc.type==='facture'){pay.append(Object.assign(e('b'),{textContent:'Paiement par virement bancaire'}),e('br'),document.createTextNode(doc.emetteur?.iban&&doc.emetteur?.bic?'IBAN : '+doc.emetteur.iban+' | BIC : '+doc.emetteur.bic:'Coordonnées bancaires à confirmer.'));}
   else pay.textContent='Paiement par chèque ou par virement bancaire';
   const pen=e('p','En cas de retard de paiement, une pénalité de 3 fois le taux d’intérêt légal sera appliquée, à laquelle s’ajoutera une indemnité forfaitaire pour frais de recouvrement de 40 €. Escompte pour paiement anticipé : néant.');pen.className='d-pen';
   const foot=e('div');foot.className='d-foot';
   foot.append(e('p',doc.emetteur?doc.emetteur.nom+' | '+(doc.emetteur.capital?doc.emetteur.forme+' au capital de '+doc.emetteur.capital:doc.emetteur.forme+' — capital social à compléter'):S.societe.nom+' | profil émetteur à confirmer'));
   if(doc.emetteur?.tva_id)foot.append(e('p','N° TVA intracommunautaire : '+doc.emetteur.tva_id));
   foot.append(e('p',doc.emetteur?'Autorisation CNAPS : '+doc.emetteur.cnaps+' | SIRET : '+doc.emetteur.siret:'Autorisation CNAPS et SIRET à confirmer'),
    Object.assign(e('p','Art. L612-14 du CSI (Code de Sécurité Intérieure) : L’autorisation d’exercice ne confère aucune prérogative de puissance publique à l’entreprise ou aux personnes qui en bénéficient.'),{className:'l612'}));
   const pageno=e('div');pageno.className='d-pageno';pageno.append(e('span',doc.numero||''));
   const act=e('div');act.className='pdf-actions';actions.forEach(a=>{const b=e('button',a.label);b.type='button';if(a.danger)b.className='danger';if(a.disabled)b.disabled=true;b.onclick=a.onClick;act.append(b);});
   const warn=e('p');warn.className='d-warn';warn.setAttribute('role','status');
   ov.append(act,warn,banner,head,titre,num,dates,table,totals,pay,pen);
   if(doc.type==='devis'){const sg=e('div');sg.className='d-sign';sg.append(e('b','Signature'),e('br'),document.createTextNode('Précédée de la mention "Bon pour accord"'),e('br'),e('br'),e('br'),document.createTextNode('Bon pour accord, le ……/……/……'));ov.append(sg);}
   ov.append(foot,pageno);
   document.body.append(ov);
   return {ov,warn};};
  const docFromState=(statut)=>({type:st.type,numero:statut==='valide'?st.numero:null,statut,dateISO:st.date||null,
   client:st.client.trim(),clientAdresse:st.clientAdresse.trim(),clientSiret:st.clientSiret.trim(),
   prestation:st.presta.trim(),site_nom:st.site?.nom||null,periode:st.periode,lignes:price(),
   ht:Math.round(price().reduce((n,l)=>n+l.total,0)*100)/100,tva:tvaCalc(Math.round(price().reduce((n,l)=>n+l.total,0)*100)/100),
   emetteur:st.emetteur,validite_jours:st.type==='devis'?+st.validite||null:null,reglement_jours:st.type==='facture'?+st.echeance||null:null,
   vacations:st.heures?.vacations??null,manuel:st.manuel});
  const VIEWS={};
  VIEWS.home=w=>{const c=card('Type de document');const g=e('div');g.className='doc-choice';
   const f=e('button','Facture'),d=e('button','Devis');f.type=d.type='button';
   f.onclick=()=>{reset();st.type='facture';st.view='step2';render();};d.onclick=()=>{reset();st.type='devis';st.view='step2';render();};
   g.append(f,d);
   const links=e('div');links.className='doc-links';
   const h=e('button','Historique');h.type='button';h.onclick=()=>{st.view='histoire';render();};
   const p=e('button','Profil facturation');p.type='button';p.onclick=()=>{st.view='profil';render();};
   links.append(h,p);c.append(g,links);w.append(c);};
  VIEWS.step2=async w=>{const c=card('Site et période');
   if(!st.sites.length){const{data}=await sb.from('sites').select('id,nom,client').eq('societe_id',before.cid).order('nom');if(!same(before,boundary()))return;st.sites=data||[];}
   const l=e('label','Site');l.className='lbl';const sel=e('select');sel.className='input';sel.setAttribute('aria-label','Site');
   sel.append(Object.assign(e('option','Choisir…'),{value:''}));
   if(st.site)sel.value=st.site.id;st.sites.forEach(x=>sel.append(Object.assign(e('option',x.nom),{value:x.id})));if(st.site)sel.value=st.site.id;l.append(sel);
   const[l2,d1]=inp('Début de période',st.periode.debut,'');d1.type='date';const[l3,d2]=inp('Fin de période',st.periode.fin,'');d2.type='date';
   const msg=e('p');msg.setAttribute('role','status');
   const b=e('button','Reprendre les heures planifiées');b.type='button';b.className='btn';
   const bm=e('button','Saisie manuelle des heures');bm.type='button';bm.className='btn2';
   b.onclick=async()=>{msg.textContent='';
    if(!sel.value||!d1.value||!d2.value||d2.value<d1.value){msg.textContent='Choisis un site et une période valide.';return;}
    b.disabled=true;const{data,error}=await sb.rpc('heures_planifiees',{p_site:sel.value,p_debut:d1.value,p_fin:d2.value});b.disabled=false;
    if(!same(before,boundary()))return;
    if(error||!data?.length){msg.textContent='Heures planifiées indisponibles pour cette sélection.';return;}
    st.site=st.sites.find(x=>x.id===sel.value);st.periode={debut:d1.value,fin:d2.value};st.manuel=false;
    const r=data[0];st.heures={jour:r.jour_secondes/3600,nuit:r.nuit_secondes/3600,dimanche_jour:r.dimanche_jour_secondes/3600,dimanche_nuit:r.dimanche_nuit_secondes/3600,ferie:r.ferie_secondes/3600,ferie_comb:r.ferie_comb_secondes/3600,vacations:r.vacations,incomplets:r.horaires_incomplets};
    st.client=st.site.client||'';st.view='step3';render();};
   bm.onclick=()=>{msg.textContent='';
    if(!d1.value||!d2.value||d2.value<d1.value){msg.textContent='Indique une période valide pour la saisie manuelle.';return;}
    st.site=st.sites.find(x=>x.id===sel.value)||null;st.periode={debut:d1.value,fin:d2.value};st.manuel=true;
    st.heures={jour:0,nuit:0,dimanche_jour:0,dimanche_nuit:0,ferie:0,ferie_comb:0,vacations:null,incomplets:0};
    st.client=st.site?.client||st.client;st.view='step3';render();};
   c.append(l,l2,l3,b,bm,msg);w.append(c);};
  VIEWS.step3=async w=>{
   const c=card((st.type==='facture'?'Facture':'Devis')+' — préparation');
   if(!st.manuel)c.append(Object.assign(e('p'),{className:'doc-warn',textContent:'Heures planifiées du '+st.periode.debut+' au '+st.periode.fin+' sur '+st.site.nom+' ('+st.heures.vacations+' vacation(s)). '+(st.heures.incomplets?st.heures.incomplets+' vacation(s) sans horaire exploitable. ':'')+'À confirmer ou corriger avant validation.'}));
   else c.append(Object.assign(e('p'),{className:'doc-warn',textContent:'Saisie manuelle des heures. À confirmer avant validation.'}));
   const[lc,ic]=inp('Client',st.client);ic.oninput=()=>st.client=ic.value;
   const choices=e('datalist');choices.id='doc-clients';for(const n of new Set(st.sites.map(x=>x.client).filter(Boolean)))choices.append(Object.assign(e('option'),{value:n}));ic.setAttribute('list',choices.id);lc.append(choices);
   const[la,ia]=inp('Adresse du client',st.clientAdresse);ia.oninput=()=>st.clientAdresse=ia.value;
   const[ls,isr]=inp('SIRET du client',st.clientSiret);isr.oninput=()=>st.clientSiret=isr.value;
   c.append(lc,la,ls);
   if(st.next===undefined){const{data}=await sb.rpc('document_prochain_numero',{p_societe:before.cid,p_type:st.type});if(!same(before,boundary()))return;st.next=data||'';st.numero=st.next;}
   const[ln,inn]=inp('Numéro proposé (corrigible)',st.numero??st.next);inn.oninput=()=>st.numero=inn.value;c.append(ln);
   if(st.type==='devis'){const[lv,iv]=inp('Validité du devis (jours)',st.validite,'numeric');iv.oninput=()=>st.validite=iv.value;c.append(lv);}
   else{const[le,ie]=inp('Règlement (jours)',st.echeance,'numeric');ie.oninput=()=>st.echeance=ie.value;c.append(le);}
   const lp=e('label','Prestation'),ipr=e('textarea');lp.className='lbl';ipr.className='input';ipr.value=st.presta;ipr.maxLength=14000;ipr.oninput=()=>st.presta=ipr.value;lp.append(ipr);c.append(lp);
   const[lt,it]=inp('Prix horaire de base HT (€)',st.tarif,'decimal');c.append(lt);
   const grid=e('div');
   const rows=CATS.map(([k,label,def])=>{const r=e('div');r.className='doc-row';r.append(e('span',label));
    const[lm,im]=inp('',st.majs[k]??def,'numeric');const[lx,ih]=inp('',st.heures[k]??0,'decimal');
    im.setAttribute('aria-label','Majoration '+label+' (%)');ih.setAttribute('aria-label',label+' (heures)');
    im.oninput=()=>{st.majs[k]=im.value;recalc();};ih.oninput=()=>{st.heures[k]=+String(ih.value).replace(',','.')||0;recalc();};
    const priceCell=e('span');priceCell.dataset.k=k;r.append(im,ih,priceCell);grid.append(r);return {k,price:priceCell};});
   const tot=e('div');tot.className='doc-totals';
   const recalc=()=>{st.tarif=it.value;const lignes=price();const ht=Math.round(lignes.reduce((n,l)=>n+l.total,0)*100)/100;
    rows.forEach(({k,price:cell})=>{const l=lignes.find(x=>x.k===k);cell.textContent=l?l.h.toLocaleString('fr-FR')+' h × '+euro(l.pu):'·';});
    const tva=tvaCalc(ht);tot.replaceChildren(e('p','Total HT : '+euro(ht)),e('p',tvaLabel()+(tva===null?'':' : '+euro(tva))),e('b',tva===null?'Total TTC à confirmer':'Total TTC : '+euro(ht+tva)));};
   it.oninput=recalc;recalc();
   const msg=e('p');msg.setAttribute('role','status');
   const check=e('label',' Je confirme que ces prestations et ces heures sont à retenir.');const box=e('input');box.type='checkbox';box.checked=!!st.confirmed;box.onchange=()=>st.confirmed=box.checked;check.prepend(box);
   const b=e('button','Relire le document');b.type='button';b.className='btn';
   b.onclick=async()=>{msg.textContent='';
    if(!st.client.trim()){msg.textContent='Indique le client.';return;}
    if(!((+String(it.value).replace(',','.'))>0)){msg.textContent='Indique un prix horaire.';return;}
    if(!CATS.some(([k])=>(+st.heures[k]||0)>0)){msg.textContent='Aucune heure à documenter.';return;}
    if(!st.presta.trim()){msg.textContent='Indique la prestation.';return;}
    st.view='step4';render();};
   c.append(grid,tot,check,b,msg);w.append(c);};
  const sauverBrouillon=async()=>{
   if(location.hash!==key||!same(before,boundary()))throw Error('Session ou société modifiée.');
   const payload={lignes:price().map(({label,h,maj})=>({label,h,maj})),prestation:st.presta.trim(),tarif_base:+String(st.tarif).replace(',','.'),validite_jours:st.type==='devis'?+st.validite||null:null,reglement_jours:st.type==='facture'?+st.echeance||null:null,client_adresse:st.clientAdresse.trim(),client_siret:st.clientSiret,manuel:st.manuel,prestations_confirmees:st.confirmed,vacations:st.heures?.vacations??null,site_nom:st.site?.nom||null};
   const edited={site_id:st.site?.id||null,periode_debut:st.periode.debut,periode_fin:st.periode.fin,client_nom:st.client.trim(),payload};
   const store=sb.from('facturation_documents');
   const result=st.docId?await store.update(edited).eq('id',st.docId).eq('societe_id',before.cid).eq('statut','preparation').select('id'):
    await store.insert([{type:st.type,societe_id:before.cid,...edited}]).select('id');
   if(!same(before,boundary()))throw Error('Session ou société modifiée.');
   if(result.error||result.data?.length!==1)throw Error('Le brouillon n’a pas pu être enregistré.');
   st.docId=result.data[0].id;
  };
  VIEWS.step4=w=>{
   const c=card('Relecture');
   const doc=docFromState('preparation');
   const back={label:'Modifier la saisie',onClick:()=>{ov.ov.remove();st.view='step3';render();}};
   const val={label:'Valider le document',disabled:blocked().length>0,onClick:async()=>{
    if(blocked().length||!same(before,boundary()))return;
    act.querySelectorAll('button').forEach(x=>x.disabled=true);
    try{
     await sauverBrouillon();
     if(location.hash!==key||!same(before,boundary()))return;
     const {data,error}=await sb.rpc('document_valider',{p_id:st.docId,p_numero:st.numero.trim()});
     if(!same(before,boundary()))return;
     if(error||data!==true)throw Error('Validation refusée : vérifie les mentions, le numéro et les lignes.');
     const {data:final}=await sb.from('facturation_documents').select('numero,payload').eq('id',st.docId).eq('statut','valide').maybeSingle();
     if(!same(before,boundary()))return;
     if(!final?.payload?.emetteur){ov.warn.textContent='Validation enregistrée, mais la pièce validée n’a pas pu être relue. Ne relance pas la validation.';return;}
     st.numero=final.numero;st.emetteur=final.payload.emetteur;st.date=final.payload.date_emission;st.final=true;
     ov.ov.remove();render();
    }catch(err){ov.warn.textContent=err.message;act.querySelectorAll('button').forEach(x=>x.disabled=false);act.lastChild.disabled=blocked().length>0;}}};
   const prt={label:'Imprimer',onClick:()=>{if(st.final&&same(before,boundary()))window.print();}};
   const imprimBrouillon={label:'Enregistrer et imprimer le brouillon',onClick:async()=>{
    act.querySelectorAll('button').forEach(x=>x.disabled=true);
    try{await sauverBrouillon();if(location.hash!==key||!same(before,boundary()))return;
     ov.ov.classList.add('d-saved');ov.warn.textContent='Brouillon enregistré dans l’historique, sans numéro.';window.print();}
    catch(err){ov.warn.textContent=err.message;}
    finally{act.querySelectorAll('button').forEach(x=>x.disabled=false);act.lastChild.disabled=blocked().length>0;}
   }};
   const acts=st.final?[{label:'Fermer le document',onClick:()=>{ov.ov.remove();st.view='home';st.final=false;render();}},prt]:[back,imprimBrouillon,val];
   const ov=overlay(st.final?docFromState('valide'):doc,acts);
   const act=ov.ov.querySelector('.pdf-actions');
   const manques=blocked();
   if(!st.final)ov.warn.textContent='Prévisualisation, document non émis.'+(manques.length?' À vérifier : '+manques.join(', ')+'.':'');
   c.append(e('p','Relis le document ci-dessous. Pour imprimer la prévisualisation, enregistre-la comme brouillon.'));w.append(c);(st.final?act.lastChild:act.firstChild).focus();};
  VIEWS.histoire=async w=>{
   const c=card('Historique');
   const b=e('button','Nouveau document');b.type='button';b.className='btn2';b.onclick=()=>{st.view='home';render();};
   const msg=e('p');msg.setAttribute('role','status');msg.textContent='Chargement…';c.append(b,msg);w.append(c);
   const{data:docs,error}=await sb.from('facturation_documents').select('id,type,numero,statut,client_nom,site_id,periode_debut,periode_fin,payload,created_at,validated_at').order('created_at',{ascending:false});
   if(!same(before,boundary()))return;
   msg.textContent=error?'Historique indisponible pour le moment.':docs?.length?'':'Aucun document pour le moment.';
   const filtres=e('div');filtres.className='doc-links';const liste=e('div');
   c.append(filtres,liste);
   const affiche=(type)=>{liste.replaceChildren();const visibles=(docs||[]).filter(d=>!type||d.type===type);
   if(!visibles.length&&docs?.length)liste.append(e('p','Aucun document de ce type.'));
   visibles.forEach(d=>{
    const row=e('button');row.className='doc-hrow';row.type='button';
    const badge=e('span',d.statut==='valide'?'Émis':d.statut==='annule'?'Annulé':'Brouillon');badge.className='doc-badge doc-badge-'+d.statut;
    const titre=(d.type==='facture'?'Facture':'Devis')+(d.numero?' N° '+d.numero:'');
    const base=+d.payload?.tarif_base||0;
    const lignes=(d.payload?.lignes||[]).map(l=>{const pu=Math.round(base*(1+(+l.maj||0)/100)*100)/100;return{label:l.label,h:+l.h,maj:+l.maj||0,pu,total:Math.round(+l.h*pu*100)/100};});
    const ht=Math.round(lignes.reduce((n,l)=>n+l.total,0)*100)/100;
    const em=d.payload?.emetteur||st.emetteur;
    const tva=em?Math.round(ht*(em.tva_taux||0))/100:null;
    const dateISO=d.payload?.date_emission||String(d.created_at).slice(0,10);
    const montant=tva===null?'Total TTC à confirmer':euro(ht+tva)+' TTC';
    row.append(badge,Object.assign(e('b'),{textContent:titre}),e('span',montant),
     Object.assign(e('span'),{className:'sub',textContent:(d.client_nom||'')+' — '+(d.statut==='valide'?'émis le ':'préparé le ')+frDate(dateISO)}));
    row.onclick=()=>ouvrir(d,lignes,ht,tva,em,dateISO);
    liste.append(row);});};
   for(const [label,type] of [['Tous',''],['Devis','devis'],['Factures','facture']]){const tab=e('button',label);tab.type='button';tab.setAttribute('aria-pressed',String(!type));tab.onclick=()=>{for(const x of filtres.children)x.setAttribute('aria-pressed',String(x===tab));affiche(type);};filtres.append(tab);}
   affiche('');};
  const ouvrir=(d,lignes,ht,tva,em,dateISO)=>{
   const doc={type:d.type,numero:d.numero,statut:d.statut,dateISO,client:d.client_nom||'',
    clientAdresse:d.payload?.client_adresse||'',clientSiret:d.payload?.client_siret||'',
    prestation:d.payload?.prestation||'',site_nom:d.payload?.site_nom||null,
    periode:{debut:d.periode_debut,fin:d.periode_fin},lignes,ht,tva,emetteur:em,
    validite_jours:d.payload?.validite_jours??null,reglement_jours:d.payload?.reglement_jours??null,
    vacations:d.payload?.vacations??null,manuel:!!d.payload?.manuel};
   const acts=[{label:'Fermer',onClick:()=>ov.ov.remove()}];
   if(d.statut==='preparation'){
    acts.push({label:'Reprendre la saisie',onClick:async()=>{
     ov.ov.remove();
     st.type=d.type;st.docId=d.id;st.client=d.client_nom||'';st.clientAdresse=doc.clientAdresse;st.clientSiret=doc.clientSiret;
     st.presta=doc.prestation;st.periode={debut:d.periode_debut||'',fin:d.periode_fin||''};st.manuel=doc.manuel;
     st.tarif=String(d.payload.tarif_base??'');st.confirmed=!!d.payload?.prestations_confirmees;
     st.validite=d.payload?.validite_jours?String(d.payload.validite_jours):'';st.echeance=d.payload?.reglement_jours?String(d.payload.reglement_jours):'';
     st.heures={jour:0,nuit:0,dimanche_jour:0,dimanche_nuit:0,ferie:0,ferie_comb:0,vacations:d.payload?.vacations??null,incomplets:0};
     st.majs={};(d.payload?.lignes||[]).forEach(l=>{const cat=CATS.find(([,label])=>label===l.label);if(cat){st.heures[cat[0]]=+l.h;st.majs[cat[0]]=String(l.maj);}});
     if(!st.sites.length){const{data}=await sb.from('sites').select('id,nom,client').eq('societe_id',before.cid).order('nom');if(!same(before,boundary()))return;st.sites=data||[];}
     st.site=st.sites.find(x=>x.id===d.site_id)||null;st.next=undefined;st.numero=null;st.final=false;st.date=null;
     st.view='step3';render();}});
    acts.push({label:'Supprimer ce brouillon',danger:true,onClick:async()=>{
     if(!confirm('Supprimer définitivement ce brouillon ? Cette action est irréversible.'))return;
     const{error}=await sb.from('facturation_documents').delete().eq('id',d.id);
     if(!same(before,boundary()))return;
     if(error){ov.warn.textContent='Suppression impossible pour le moment.';return;}
     ov.ov.remove();st.view='histoire';render();}});
   }else{
    if(d.type==='devis'&&d.statut==='valide')acts.push({label:'Annuler ce devis',danger:true,onClick:async()=>{
     if(!confirm('Annuler ce devis émis ? Il restera conservé avec la mention ANNULÉ et son numéro ne sera pas réutilisé.'))return;
     const{data,error}=await sb.rpc('document_annuler',{p_id:d.id});
     if(!same(before,boundary()))return;
     if(error||data!==true){ov.warn.textContent='Annulation impossible pour le moment.';return;}
     ov.ov.remove();st.view='histoire';render();}});
    acts.push({label:'Imprimer',onClick:()=>window.print()});
    if(d.type==='facture'&&d.statut==='valide')acts.push({label:'Pourquoi pas de suppression ?',onClick:()=>{ov.warn.textContent='Une facture émise ne se supprime jamais : elle est numérotée et conservée. La correction se fait par un avoir qui garde la trace (prochain lot).';}});
   }
   if(d.statut==='preparation')acts.push({label:'Imprimer la prévisualisation',onClick:()=>window.print()});
   const ov=overlay(doc,acts);
   if(d.statut==='preparation')ov.ov.classList.add('d-saved');
   if(d.statut!=='preparation'&&d.statut!=='annule'&&!d.numero)ov.warn.textContent='Pièce émise sans numéro : à signaler.';
  };
  VIEWS.profil=async w=>{
   const c=card('Profil de facturation');
   const b=e('button','Retour');b.type='button';b.className='btn2';b.onclick=()=>{st.view='home';render();};c.append(b);
   c.append(Object.assign(e('p'),{className:'doc-warn',textContent:'Ces mentions apparaîtront sur tes devis et factures. Elles ne sont visibles que par ton compte dirigeant.'}));
   const em=st.emetteur||{};
   const[lnom,inom]=inp('Dénomination',em.nom||S.societe.nom);
   const[lad,iad]=inp('Adresse du siège',em.adresse||'');
   const[lfo,ifo]=inp('Forme juridique',em.forme||'SASU');
   const[lca,ica]=inp('Capital social',em.capital||'');
   const[lsi,isi]=inp('SIRET',em.siret||'');
   const[lcn,icn]=inp('Autorisation CNAPS',em.cnaps||'');
   const lreg=e('label','Régime de TVA');lreg.className='lbl';const ireg=e('select');ireg.className='input';ireg.setAttribute('aria-label','Régime de TVA');
   ireg.append(Object.assign(e('option','Taxable (TVA)'),{value:'taxable'}),Object.assign(e('option','Franchise en base (art. 293 B)'),{value:'franchise'}));
   if(em.regime_tva)ireg.value=em.regime_tva;lreg.append(ireg);
   const[ltx,itx]=inp('Taux de TVA (%)',em.tva_taux??'','decimal');
   const[ltv,itv]=inp('N° TVA intracommunautaire',em.tva_id||'');
   const[lib,iib]=inp('IBAN (factures)',em.iban||'');
   const[lbi,ibi]=inp('BIC (factures)',em.bic||'');
   const msg=e('p');msg.setAttribute('role','status');
   const bs=e('button','Enregistrer le profil');bs.type='button';bs.className='btn';
   bs.onclick=async()=>{msg.textContent='';bs.disabled=true;
    const row={societe_id:before.cid,nom:inom.value.trim(),adresse:iad.value.trim(),forme:ifo.value.trim(),capital:ica.value.trim(),siret:isi.value.replace(/\s/g,''),cnaps:icn.value.trim(),regime_tva:ireg.value,tva_taux:ireg.value==='taxable'?+String(itx.value).replace(',','.')||null:null,tva_id:ireg.value==='taxable'?itv.value.trim().toUpperCase():null,iban:iib.value.replace(/\s/g,'').toUpperCase()||null,bic:ibi.value.replace(/\s/g,'').toUpperCase()||null};
    const{error}=await sb.from('document_emetteurs').upsert([row],{onConflict:'societe_id'});
    bs.disabled=false;if(!same(before,boundary()))return;
    if(error){msg.textContent='Enregistrement refusé : vérifie le format des champs (SIRET 14 chiffres, IBAN/BIC, n° TVA).';return;}
    st.emetteur=row;msg.textContent='Profil enregistré.';};
   c.append(lnom,lad,lfo,lca,lsi,lcn,lreg,ltx,ltv,lib,lbi,bs,msg);w.append(c);
   const c2=card('Numérotation');
   c2.append(Object.assign(e('p'),{className:'doc-warn',textContent:'Format et dernier numéro émis par type. Le prochain numéro est calculé à chaque préparation et contrôlé à la validation. Ces réglages sont figés dès la première pièce émise du type concerné.'}));
   const msg2=e('p');msg2.setAttribute('role','status');
   const{data:series}=await sb.from('document_series').select('type,prefixe,largeur,dernier_externe').eq('societe_id',before.cid);
   if(!same(before,boundary()))return;
   for(const t of['facture','devis']){
    const cur=(series||[]).find(x=>x.type===t)||{};
    const h=e('h3',t==='facture'?'Factures':'Devis');
    const[lpx,ipx]=inp('Préfixe (vide si aucun)',cur.prefixe??'');
    const[llg,ilg]=inp('Nombre de chiffres',cur.largeur??'','numeric');
    const[ldr,idr]=inp('Dernier numéro émis',cur.dernier_externe??'','numeric');
    const b2=e('button','Enregistrer la série');b2.type='button';b2.className='btn2';
    b2.onclick=async()=>{msg2.textContent='';b2.disabled=true;
     const row={societe_id:before.cid,type:t,prefixe:ipx.value.trim().toUpperCase(),largeur:+ilg.value,dernier_externe:+idr.value};
     const{error}=await sb.from('document_series').upsert([row],{onConflict:'societe_id,type'});
     b2.disabled=false;if(!same(before,boundary()))return;
     msg2.textContent=error?'Enregistrement refusé : série déjà utilisée par une pièce émise, ou format invalide.':'Série '+(t==='facture'?'factures':'devis')+' enregistrée.';};
    c2.append(h,lpx,llg,ldr,b2);}
   c2.append(msg2);w.append(c2);};
  render();
 });
 // Le menu consulte la même visibilité serveur que la route, sans cache persistant ni identifiant public.
 const inspectHost=(host,home,menu)=>{
  if(!host)return;
  const active=boundary(), previous=host.querySelector('[data-doc-tile]');
  const marker=active?`${active.uid}:${active.cid}:${active.version}`:'none';
  if(host.dataset.docChecked===marker)return;
  host.dataset.docChecked=marker;previous?.remove();
  if(!active)return;
  void (async()=>{
   const {data,error}=await sb.from('document_emetteurs').select('societe_id').eq('societe_id',active.cid).maybeSingle();
   if(error||!data||!host.isConnected||host.dataset.docChecked!==marker||!same(active,boundary()))return;
   const a=e('a');a.dataset.docTile='';a.className='tile home-link';a.href=key;const ic=e('img');ic.src='ic-contrats.png';ic.alt='';
   if(home){const title=e('p','Devis et factures');title.className='t1';const subtitle=e('p','Créer, historique, profil');subtitle.className='t2';a.append(ic,title,subtitle);}
   else{a.append(ic,e('span','Devis et factures'));if(menu)a.addEventListener('click',()=>menu.close());}
   host.append(a);
  })().catch(()=>{});
 };
 const scan=()=>{
  const menu=document.getElementById('app-menu');if(menu)inspectHost(menu.querySelector('nav'),false,menu);
  const grid=location.hash==='#/'?document.querySelector('.grid2'):null;if(grid)inspectHost(grid,true,null);
 };
 new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
 window.addEventListener('hashchange',scan);scan();
})();

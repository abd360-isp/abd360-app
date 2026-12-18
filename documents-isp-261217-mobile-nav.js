/* Module Devis et factures : création, historique et profil de facturation. Aucune donnée d'un modèle n'est copiée ; valeurs de la société et du client connectés uniquement. */
(()=>{
 'use strict';
 const key='#/devis-factures', e=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const boundary=()=>S.role==='dirigeant'&&!S.membre?.blocked&&S.user?.id&&S.societe?.id?{uid:S.user.id,cid:S.societe.id,version:contextVersion}:null;
 const same=(a,b)=>a&&b&&a.uid===b.uid&&a.cid===b.cid&&a.version===b.version;
 const endpointPdf=SBU.replace(/\/$/,'')+'/functions/v1/abd360-pdf';
 const nomsErreur={SESSION:'Session expirée. Reconnecte-toi.',PAUSE:'Validation temporairement suspendue. Le brouillon reste enregistré.',ATTENDRE:'Le précédent rendu vient de démarrer. Attends quelques secondes avant de réessayer.',RENDU_LIMITÉ:'Le service de PDF est momentanément limité. Le brouillon est conservé.',BROUILLON_A_REVOIR:'Vérifie le brouillon et le nouveau numéro proposé.',LOGO_INDISPONIBLE:'Le logo émetteur est indisponible. Le brouillon est conservé.',FORMAT_LOGO_INDISPONIBLE:'Le logo doit être un PNG, un JPEG ou un WebP lisible (1 Mio maximum).',ETAT_A_VERIFIER:'Résultat non confirmé. Vérifie la pièce dans l’historique avant de relancer.'};
 const envoyerPdf=async(action,data,b)=>{
  const sr=await sb.auth.getSession(),token=sr?.data?.session?.access_token;
  if(!token||!same(b,boundary())||location.hash!==key)throw Error(nomsErreur.SESSION);
  let r;try{r=await fetch(endpointPdf+'/'+action,{method:'POST',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer '+token,apikey:SBK,'Content-Type':'application/json'},body:JSON.stringify(data)});}catch{throw Error(action==='validation'?nomsErreur.ETAT_A_VERIFIER:'Original inaccessible. Réessaie sans le regénérer.');}
  if(!same(b,boundary())||location.hash!==key)throw Error(nomsErreur.SESSION);
  if(!r.ok){const j=await r.json().catch(()=>null);throw Error(nomsErreur[j?.code]||(action==='validation'?'Validation indisponible. Le brouillon est conservé.':'Original inaccessible. Ne pas le regénérer.'));}
  return r;
 };
 const ouvrirOriginal=async(id,n,b)=>{
  const r=await envoyerPdf('original',{id},b);if(r.headers.get('Content-Type')?.split(';')[0]!=='application/pdf')throw Error('Original illisible.');
  const blob=await r.blob();if(!same(b,boundary())||location.hash!==key)return;
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=/^[A-Z0-9-]{1,20}$/.test(n||'')?n+'.pdf':'original.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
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
#doc-print-overlay:where(:has(.d-sheet)){padding:clamp(10px,3vw,34px);background:#edf0f4;box-sizing:border-box}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet{box-sizing:border-box;width:100%;max-width:900px;min-height:min(1000px,100%);margin:0 auto;background:#fff;padding:clamp(14px,4vw,32px);display:flex;flex-direction:column;box-shadow:0 2px 14px #1a26321c;color:#182638}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-banner{background:#f8f0db;border:1px solid #b49355;color:#574222;padding:7px;font-size:12px}
#doc-print-overlay:where(:has(.d-sheet)) .d-brand{display:flex;gap:13px;align-items:center;border-bottom:2px solid #c8a55a;padding-bottom:14px;margin-bottom:16px}
#doc-print-overlay:where(:has(.d-sheet)) .d-brand-id{display:grid;gap:4px}
#doc-print-overlay:where(:has(.d-sheet)) .d-brand img{width:min(112px,28vw);height:54px;object-fit:contain;object-position:left center;flex:0 0 auto}
#doc-print-overlay:where(:has(.d-sheet)) .d-kicker{font-size:11px;letter-spacing:.1em;color:#58697c;text-transform:uppercase}
#doc-print-overlay:where(:has(.d-sheet)) .d-head{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#doc-print-overlay:where(:has(.d-sheet)) .d-party{padding:11px 12px;background:#f2f5f8;border:1px solid #dbe1e8;border-radius:6px;line-height:1.45;min-width:0;white-space:pre-line;overflow-wrap:anywhere}
#doc-print-overlay:where(:has(.d-sheet)) .d-party p{margin:4px 0 0}
#doc-print-overlay:where(:has(.d-sheet)) .d-party h2{font-size:11px;letter-spacing:.1em;text-transform:uppercase;margin:0 0 5px;color:#546783}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet h1{font-size:22px;margin:16px 0 6px;color:#182638}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-dates{gap:6px 18px;flex-wrap:wrap;margin:0 0 10px;max-width:none}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet table{width:100%;border-collapse:collapse}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet th{background:#233953;color:#fff}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(td,th){overflow-wrap:anywhere}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-totals{background:#f3f6fa;border-left:3px solid #c8a55a;max-width:100%}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-pay{background:#f3f6fa;border-radius:6px;padding:9px 12px;overflow-wrap:anywhere}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-foot{text-align:left;border-top:1px solid #c9d2dd;padding-top:9px;margin-top:auto;line-height:1.4;overflow-wrap:anywhere;break-inside:avoid}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-foot p{margin:2px 0}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-main{padding-bottom:22px}
@media screen and (max-width:380px){#doc-print-overlay:where(:has(.d-sheet)) .d-head{grid-template-columns:1fr}#doc-print-overlay:where(:has(.d-sheet)) .d-dates{display:grid}}
@media print{#doc-print-overlay:where(:has(.d-sheet)){background:#fff}#doc-print-overlay:where(:has(.d-sheet)) .d-sheet{box-shadow:none;padding:0;margin:0;max-width:none;min-height:258mm}#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-foot{break-inside:avoid}#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-main{padding-bottom:16px}#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand img{width:90px}}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-titre{font-size:34px;font-weight:700;font-style:italic;text-align:center;margin:4px 0 12px;color:#182638}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet{font-size:13px}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(.d-presta,.d-pen,.d-party p,.d-foot,.d-sign){text-align:justify;hyphens:auto}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(.d-pen,.d-foot,.d-foot .l612){font-size:inherit}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-sign{border:1px solid #a5b3c4;border-radius:5px;min-height:46mm;padding:8px 12px}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-devis-end{position:sticky;bottom:0;background:#fff;padding-bottom:26mm}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-presta{white-space:normal}
@media print{
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet{font-size:13pt;line-height:1.22;min-height:0;display:block}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(.d-foot,.d-foot .l612,.d-pen,table,.d-party h2,.d-kicker){font-size:inherit}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-titre{font-size:29pt}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-main{padding-bottom:8px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-foot{margin-top:0;line-height:1.22}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(.d-head,.d-brand,.d-pay,.d-sign,tr){break-inside:avoid}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-head{grid-template-columns:repeat(2,minmax(0,1fr))}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-pen{margin-top:6px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-pay p{margin-block:3px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet thead{display:table-header-group}
}
@media print{
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet{line-height:1.15}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand{margin-bottom:6px;padding-bottom:6px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand img{height:33px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-party{padding:5px 8px;line-height:1.17;align-self:stretch}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-party p{margin-top:2px;text-align:left}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-num{margin-block:4px 5px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(th,td){padding:4px 6px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet :is(.d-totals,.d-pay,.d-sign){margin-top:8px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-pay{line-height:1.15;padding:6px 8px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-sign{font-size:inherit;min-height:46mm;padding:5px 8px}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-sign p{margin:3px 0}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-foot{padding-top:5px}
}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-settlement .d-foot{margin-top:5.5mm}
@media print{#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-settlement{break-inside:avoid}#doc-print-overlay:where(:has(.d-sheet)) .d-sheet th{font-size:13pt}#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-num{font-size:13pt}}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-party p{text-align:left}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-devis-end{margin-top:auto}
@media print{#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-devis-end{break-inside:avoid}}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand{min-width:0;overflow:hidden}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand .d-logo-frame{display:grid;place-items:center;width:clamp(72px,34vw,150px);height:64px;max-width:35%;overflow:hidden;flex:0 0 auto}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand .d-logo-frame img{display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand .d-brand-id{min-width:0;overflow-wrap:anywhere}
@media print{#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand .d-logo-frame{width:124px;height:58px}}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand .d-logo-frame{position:relative;display:block}
#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-brand .d-logo-frame img{position:absolute;inset:0}
@media print{#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-devis-end{padding-bottom:0;position:static}}
@media print{
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-devis-end .d-sign{min-height:50mm}
 #doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-devis-end .d-foot{margin-top:1.5mm}
}
@media print{#doc-print-overlay:where(:has(.d-sheet)) .d-sheet .d-titre{margin-block:2pt 8pt}}

 @page{size:A4;margin:16mm 14mm 12mm;@bottom-right{content:counter(page) '/' counter(pages);font:10pt Arial}}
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
  const nouveau=()=>({view:'home',type:null,site:null,sites:[],periode:{debut:'',fin:'',},manuel:false,heures:null,tarif:'',majs:{},client:'',clientAdresse:'',clientSiret:'',clientTelephone:'',clientReferent:'',reglementMode:'',reglementConfirme:false,dateExecution:'',commande:'',emetteurEmission:null,echeanceISO:null,logoEmission:null,numero:null,next:undefined,validite:'',echeance:'',docId:null,confirmed:false,final:false,logoIndisponible:false,date:null,presta:'Prestation Gardiennage & Surveillance en Agent de sécurité confirmé',emetteur});
  const st=nouveau();
  const reset=()=>{const keep=st.emetteur;Object.assign(st,nouveau(),{emetteur:keep});};
  const render=()=>{if(location.hash!==key||!same(before,boundary()))return;$app.innerHTML='';const w=e('main');w.className='doc-screen';w.insertAdjacentHTML('afterbegin',hdr('Devis et factures',''));VIEWS[st.view](w);$app.append(w);};
  const card=(t)=>{const c=e('section');c.className='card';if(t)c.append(e('h2',t));return c;};
  const inp=(label,val,mode)=>{const l=e('label',label);l.className='lbl';const i=e('input');i.className='input';i.value=val??'';if(mode)i.inputMode=mode;l.append(i);return [l,i];};
  const modesReglement={legal_30:'Délai légal supplétif : 30 jours après exécution',net:'Accord : délai à compter de l’émission',periodique:'Facture périodique : délai à compter de l’émission (45 jours maximum)',fM_puis_45:'Accord : fin du mois d’émission, puis 45 jours',_45_puis_fM:'Accord : 45 jours, puis fin du mois atteint'};
  const modeKey=x=>x==='_45_puis_fM'?'45_puis_fM':x;
  const delaiOK=()=>{const n=+st.echeance,m=st.reglementMode;
   if(!/^\d{1,2}$/.test(st.echeance)||n<1||!m)return false;
   if(m==='legal_30')return n===30&&!!st.dateExecution;
   if(!st.reglementConfirme)return false;
   return m==='net'?n<=60:m==='periodique'?n<=45:(m==='fM_puis_45'||m==='_45_puis_fM')&&n===45;
  };
  const valOptional=(label,value,len,change,mode)=>{const[l,i]=inp(label,value,mode);i.maxLength=len;if(mode==='tel')i.type='tel';i.oninput=()=>change(i.value);return [l,i];};
  const logoHistorique=async path=>{
   if(!path||!path.startsWith(before.cid+'/Societe/Logo/'))return null;
   const {data}=await sb.storage.from('coffre').download(path);
   return data&&same(before,boundary())&&/^image\/(png|jpeg|webp)$/.test(data.type)?URL.createObjectURL(data):null;
  };
  const blocked=()=>{const m=[];
   if(!st.emetteur)m.push('profil de facturation vérifié');
   else{if(!st.emetteur.capital)m.push('capital social');
    if(st.emetteur.regime_tva==='taxable'&&!st.emetteur.tva_id)m.push('n° TVA intracommunautaire');
    if(st.type==='facture'&&(!st.emetteur.iban||!st.emetteur.bic||!st.emetteur.banque_nom))m.push('nom de la banque et coordonnées bancaires');}
   if(!st.clientAdresse.trim())m.push('adresse du client');
   if(!st.next)m.push('série de numérotation vérifiée');
   else if(st.numero.trim()!==st.next)m.push('numéro à rapprocher de la suite vérifiée');
   const jours=st.type==='devis'?st.validite:st.echeance;
   if(st.type==='devis'&&(!/^\d{1,3}$/.test(jours)||!+jours))m.push('durée de validité');
   if(st.type==='facture'&&!st.dateExecution)m.push('date effective de fin de prestation');
   if(st.type==='facture'&&(!st.emetteur?.retard_mode||!st.emetteur?.escompte_mode||(st.emetteur.escompte_mode==='conditions'&&!st.emetteur.escompte_conditions)))m.push('conditions de recouvrement du profil');
   if(st.type==='facture'&&!delaiOK())m.push('nature et délai de règlement à confirmer');
   if(!st.confirmed)m.push('validation des prestations facturables');
   return m;};
  const tvaCalc=ht=>st.emetteur?Math.round(ht*(st.emetteur.tva_taux||0))/100:null;
  const tvaLabel=em=>{const x=em===undefined?st.emetteur:em;return !x?'TVA à confirmer':x.regime_tva==='franchise'?'TVA non applicable, art. 293 B du CGI':'TVA '+Number(x.tva_taux).toLocaleString('fr-FR')+' %';};
  const price=()=>{const base=+String(st.tarif).replace(',','.')||0;return CATS.flatMap(([k,label,def])=>{
   const h=+st.heures[k]||0;if(h<=0)return [];const maj=+String(st.majs[k]??def).replace(',','.')||0;
   const pu=Math.round(base*(1+maj/100)*100)/100;return [{k,label,h,maj,pu,total:Math.round(h*pu*100)/100}];});};
  /* Aperçu/relecture d'un document, création ou historique. doc = {type,numero,statut,dateISO,client,clientAdresse,clientSiret,prestation,site_nom,periode,lignes,ht,tva,emetteur,validite_jours,reglement_jours,vacations,manuel} */
  const afficherRegles=(doc)=>{
   const jours=doc.type==='devis'?doc.validite_jours:doc.reglement_jours;
   const positive=Number.isInteger(Number(jours))&&Number(jours)>0;
   const emis=doc.statut==='valide'||doc.statut==='annule';
   const fr=doc.dateISO&&/^\d{4}-\d{2}-\d{2}$/.test(doc.dateISO)?frDate(doc.dateISO):null;
   const l=[];
   if(emis&&fr)l.push('Date d’émission : '+fr);
   if(positive&&doc.type==='devis')l.push('Validité : '+jours+' '+(Number(jours)===1?'jour':'jours'));
   if(positive&&doc.type==='facture'){
    if(emis&&fr&&doc.echeanceISO)l.push('À régler au plus tard le '+frDate(doc.echeanceISO)+' ('+jours+' '+(Number(jours)===1?'jour':'jours')+')');
    else if(!emis)l.push('Règlement : '+jours+' '+(Number(jours)===1?'jour':'jours')+(['fM_puis_45','45_puis_fM'].includes(doc.reglement_mode)?' fin de mois':''));
   }
   return l;
  };
  const overlay=(doc,actions)=>{const ov=e('div');ov.id='doc-print-overlay';
   ov.className=doc.statut==='valide'?'d-final':doc.statut==='annule'?'d-annule':'d-brouillon';
   window.addEventListener('hashchange',()=>ov.remove(),{once:true});
   const nouveauRendu=doc.statut==='preparation'||doc.presentationRevision===2;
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
   if(nouveauRendu){
    idc.className='d-party';idc.replaceChildren(e('h2','Émetteur'),e('strong',doc.emetteur?.nom||S.societe.nom));
    if(doc.emetteur?.adresse)idc.append(e('p',doc.emetteur.adresse));if(doc.emetteur?.siret)idc.append(e('p','SIRET : '+doc.emetteur.siret));if(doc.emetteur?.telephone)idc.append(e('p','Tél. : '+doc.emetteur.telephone));if(doc.emetteur?.referent)idc.append(e('p','Référent : '+doc.emetteur.referent));
    cl.className='d-party';cl.replaceChildren(e('h2','Client'),e('strong',doc.client));if(doc.clientAdresse)cl.append(e('p',doc.clientAdresse));if(doc.clientSiret)cl.append(e('p','SIRET : '+doc.clientSiret));if(doc.clientTelephone)cl.append(e('p','Tél. : '+doc.clientTelephone));if(doc.clientReferent)cl.append(e('p','Référent : '+doc.clientReferent));
    num.textContent=doc.numero?'N° '+doc.numero:'';num.hidden=!doc.numero;
    dates.replaceChildren(...afficherRegles(doc).map(t=>e('span',t)));dates.hidden=!dates.children.length;
   }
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
   const sg=e('div');sg.className='d-sign';if(doc.type==='devis')sg.append(e('b','Signature du client'),e('p','Mention à recopier par le client : « Lu et approuvé, bon pour accord »'),e('p','Date : ……/……/…… · Signature et cachet'));
   if(nouveauRendu){
    const sheet=e('article');sheet.className='d-sheet';const content=e('div');content.className='d-main';
    const logo=e('div');logo.className='d-brand';const lil=e('div');lil.className='d-brand-id';
    if(doc.logoUrl&&doc.logoUrl.startsWith('blob:')){const img=e('img');img.alt='Logo de l’émetteur';img.src=doc.logoUrl;const cadre=e('span');cadre.className='d-logo-frame';cadre.append(img);logo.append(cadre);}
    lil.append(e('span','DOCUMENT COMMERCIAL'),e('strong',doc.emetteur?.nom||S.societe.nom));lil.firstChild.className='d-kicker';logo.append(lil);
    titre.className='d-titre';titre.textContent=doc.type==='devis'?'Devis':'Facture';
    // Aucune ligne à zéro ne figure sur le document.
    const lignesVisibles=doc.lignes.filter(l=>+l.h>0);
    const tbody=e('tbody');table.replaceChildren(thead,tbody);const tp2=e('tr');const td2=e('td');td2.colSpan=4;td2.className='d-presta';
    td2.textContent=doc.prestation+(doc.site_nom?' Site : '+doc.site_nom+'.':'')+(doc.periode?.debut?' Du '+frDate(doc.periode.debut)+' au '+frDate(doc.periode.fin)+'.':'')+(doc.vacations==null?'':' Nombre de services planifiés : '+doc.vacations);
    tp2.append(td2);tbody.append(tp2);
    lignesVisibles.forEach(l=>{const tr=e('tr');const qa=e('td',l.label),qb=e('td',(+l.h).toLocaleString('fr-FR',{minimumFractionDigits:2})),qc=e('td',euro(+l.pu)),qd=e('td',euro(+l.total));qb.className=qc.className=qd.className='n';tr.append(qa,qb,qc,qd);tbody.append(tr);});
    const ts2=e('tr');ts2.className='d-sum';const tsd2=e('td','Total d’heures : '+lignesVisibles.reduce((n,l)=>n+(+l.h),0).toLocaleString('fr-FR',{minimumFractionDigits:2})+' h');tsd2.colSpan=4;ts2.append(tsd2);tbody.append(ts2);
    pay.replaceChildren();
    if(doc.type==='facture'&&doc.emetteur?.iban&&doc.emetteur?.bic){pay.append(e('b','Paiement par virement'));if(doc.emetteur.banque_nom)pay.append(e('p','Banque : '+doc.emetteur.banque_nom));pay.append(e('p','IBAN : '+doc.emetteur.iban),e('p','BIC : '+doc.emetteur.bic));}else pay.hidden=true;
    const em=doc.emetteur||{};foot.replaceChildren();
    const profil=[em.nom,[em.forme,em.capital?'au capital de '+em.capital:null].filter(Boolean).join(' '),em.siret?'SIRET : '+em.siret:null].filter(Boolean);
    if(profil.length)foot.append(e('p',profil.join(' | ')));if(em.tva_id)foot.append(e('p','N° TVA intracommunautaire : '+em.tva_id));
    if(em.cnaps)foot.append(e('p','Autorisation CNAPS : '+em.cnaps),Object.assign(e('p','Art. L612-14 du CSI : L’autorisation d’exercice ne confère aucune prérogative de puissance publique à l’entreprise ou aux personnes qui en bénéficient.'),{className:'l612'}));
    if(doc.type==='facture'&&doc.dateExecution){const d=e('span','Fin de prestation : '+frDate(doc.dateExecution));dates.append(d);dates.hidden=false;}
    if(doc.commande){dates.append(e('span','Bon de commande : '+doc.commande));dates.hidden=false;}
    if(doc.emetteur?.retard_mode&&doc.emetteur?.escompte_mode){
     const taux=doc.emetteur.retard_mode==='interet_legal_x3'?'trois fois le taux d’intérêt légal':'le taux de refinancement de la BCE applicable majoré de 10 points';
     const escompte=doc.emetteur.escompte_mode==='neant'?'néant':doc.emetteur.escompte_conditions;
     pen.textContent='En cas de retard, les pénalités sont exigibles sans rappel au taux de '+taux+'. Indemnité forfaitaire pour frais de recouvrement : 40 €. Escompte pour paiement anticipé : '+escompte+'.';
    }else pen.hidden=true;
    content.append(banner,titre,logo,head,num,dates,table,totals);
    if(doc.type==='facture'){content.append(pen);const block=e('div');block.className='d-settlement';block.append(pay,foot);sheet.append(content,block);}else{const block=e('div');block.className='d-devis-end';block.append(sg,foot);sheet.append(content,block);}ov.append(act,warn,sheet);
   }else{ov.append(act,warn,banner,head,titre,num,dates,table,totals,pay,pen);if(doc.type==='devis')ov.append(sg);ov.append(foot,pageno);}
   document.body.append(ov);
   return {ov,warn,act};};
  const docFromState=(statut)=>({type:st.type,numero:statut==='valide'?st.numero:null,statut,dateISO:st.date||null,
   client:st.client.trim(),clientAdresse:st.clientAdresse.trim(),clientSiret:st.clientSiret.trim(),clientTelephone:st.clientTelephone.trim(),clientReferent:st.clientReferent.trim(),echeanceISO:st.echeanceISO,dateExecution:st.dateExecution,commande:st.commande,presentationRevision:2,reglement_mode:modeKey(st.reglementMode),
   prestation:st.presta.trim(),site_nom:st.site?.nom||null,periode:st.periode,lignes:price(),
   ht:Math.round(price().reduce((n,l)=>n+l.total,0)*100)/100,tva:tvaCalc(Math.round(price().reduce((n,l)=>n+l.total,0)*100)/100),
   emetteur:statut==='valide'?st.emetteurEmission:{...st.emetteur,telephone:st.emetteur?.telephone||S.societe?.telephone||null},logoUrl:statut==='valide'?st.logoEmission:(S.societe?.id===st.emetteur?.societe_id?S.logoUrl:null),validite_jours:st.type==='devis'?+st.validite||null:null,reglement_jours:st.type==='facture'?+st.echeance||null:null,
   vacations:st.heures?.vacations??null,manuel:st.manuel});
  const VIEWS={};
  VIEWS.home=w=>{const c=card('Type de document');const g=e('div');g.className='doc-choice';
   const f=e('button','Facture'),d=e('button','Devis');f.type=d.type='button';
   f.onclick=()=>{reset();st.type='facture';st.view='step2';render();};d.onclick=()=>{reset();st.type='devis';st.view='step2';render();};
   for(const [button,icon] of [[f,'icone-facture-mobile.svg'],[d,'ic-devis.png']]){const i=e('img');i.src=icon;i.alt='';button.prepend(i);}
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
   ic.addEventListener('change',()=>{if(ic.value.trim()!==ic.defaultValue.trim()){st.clientAdresse=st.clientSiret=st.clientTelephone=st.clientReferent='';for(const x of [ia,isr,itc,irc])x.value='';ic.defaultValue=ic.value;}});ic.defaultValue=ic.value;
   const[ltc,itc]=valOptional('Téléphone du client (facultatif)',st.clientTelephone,30,v=>st.clientTelephone=v,'tel');
   const[lrc,irc]=valOptional('Référent client (facultatif)',st.clientReferent,120,v=>st.clientReferent=v);
   const[lbc,ibc]=valOptional('Bon de commande (si fourni)',st.commande,100,v=>st.commande=v);
   c.append(lc,la,ls,ltc,lrc,lbc);
   if(st.next===undefined){const{data}=await sb.rpc('document_prochain_numero',{p_societe:before.cid,p_type:st.type});if(!same(before,boundary()))return;st.next=data||'';st.numero=st.next;}
   const[ln,inn]=inp('Numéro proposé (corrigible)',st.numero??st.next);inn.oninput=()=>st.numero=inn.value;c.append(ln);
   if(st.type==='devis'){const[lv,iv]=inp('Validité du devis (jours)',st.validite,'numeric');iv.oninput=()=>st.validite=iv.value;c.append(lv);}
   else{
    const group=e('fieldset');group.append(e('legend','Règlement de la facture'));
    const lab=e('label','Nature du règlement');lab.className='lbl';const sel=e('select');sel.className='input';sel.append(Object.assign(e('option','Choisir le régime applicable'),{value:''}));
    for(const [v,label] of Object.entries(modesReglement))sel.append(Object.assign(e('option',label),{value:v}));sel.value=st.reglementMode;lab.append(sel);
    const[le,ie]=inp('Règlement (jours)',st.echeance,'numeric');ie.oninput=()=>st.echeance=ie.value;
    const[ld,idate]=inp('Date effective de fin de prestation',st.dateExecution);idate.type='date';idate.oninput=()=>st.dateExecution=idate.value;
    const conf=e('label',' Je confirme le délai convenu et la nature de la facture. Une facture envoyée chaque mois n’est pas forcément une facture périodique.');const ck=e('input');ck.type='checkbox';ck.checked=st.reglementConfirme;ck.onchange=()=>st.reglementConfirme=ck.checked;conf.prepend(ck);
    const update=()=>{ld.hidden=false;conf.hidden=!sel.value||sel.value==='legal_30';ie.readOnly=['legal_30','_45_puis_fM','fM_puis_45'].includes(sel.value);};
    sel.onchange=()=>{st.reglementMode=sel.value;st.reglementConfirme=ck.checked=false;st.echeance=ie.value=sel.value==='legal_30'?'30':(['_45_puis_fM','fM_puis_45'].includes(sel.value)?'45':'');update();};
    update();group.append(lab,le,ld,conf);c.append(group);
   }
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
   const payload={lignes:price().map(({label,h,maj})=>({label,h,maj})),prestation:st.presta.trim(),tarif_base:+String(st.tarif).replace(',','.'),validite_jours:st.type==='devis'?+st.validite||null:null,reglement_jours:st.type==='facture'?+st.echeance||null:null,client_adresse:st.clientAdresse.trim(),client_siret:st.clientSiret,client_telephone:st.clientTelephone.trim()||null,client_referent:st.clientReferent.trim()||null,presentation_revision:2,reglement_mode:st.type==='facture'?modeKey(st.reglementMode)||null:null,reglement_confirme:st.type==='facture'&&st.reglementConfirme,date_execution:st.type==='facture'?st.dateExecution||null:null,bon_commande:st.commande.trim()||null,manuel:st.manuel,prestations_confirmees:st.confirmed,vacations:st.heures?.vacations??null,site_nom:st.site?.nom||null};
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
     const numero=st.numero.trim(),k='abd360-pdf:'+before.uid+':'+before.cid+':'+st.docId+':'+numero;
     let requete;try{requete=sessionStorage.getItem(k)||crypto.randomUUID();sessionStorage.setItem(k,requete);}catch{throw Error('Session indisponible : impossible de garantir une seule validation.');}
     const phase=await sb.rpc('abd_pdf_mode',{p_societe:before.cid});
     if(!same(before,boundary()))return;
     if(phase.error||!['ancien','nouveau','pause'].includes(phase.data))throw Error('Validation indisponible. Réessaie sans modifier le brouillon.');
     if(phase.data==='pause')throw Error(nomsErreur.PAUSE);
     if(phase.data==='ancien'){
      const histor=await sb.rpc('document_valider',{p_id:st.docId,p_numero:numero});
      if(histor.error||histor.data!==true)throw Error('Validation refusée. Actualise la page et vérifie le brouillon avant de relancer.');
     }else{
      const reponse=await envoyerPdf('validation',{id:st.docId,numero,requete},before);
      const resultat=await reponse.json();if(resultat?.id!==st.docId||resultat?.numero!==numero||resultat?.ok!==true)throw Error(nomsErreur.ETAT_A_VERIFIER);
     }
     if(!same(before,boundary()))return;
     sessionStorage.removeItem(k);
     const {data:final}=await sb.from('facturation_documents').select('numero,payload').eq('id',st.docId).eq('statut','valide').maybeSingle();
     if(!same(before,boundary()))return;
     if(!final?.payload?.emetteur){ov.warn.textContent='Validation enregistrée, mais la pièce validée n’a pas pu être relue. Ne relance pas la validation.';return;}
     st.numero=final.numero;st.emetteurEmission=final.payload.emetteur;st.date=final.payload.date_emission;st.echeanceISO=final.payload.date_echeance;st.final=true;
     st.logoIndisponible=false;st.logoEmission=null;
     ov.ov.remove();st.view='histoire';render();
    }catch(err){ov.warn.textContent=err.message;act.querySelectorAll('button').forEach(x=>x.disabled=false);act.lastChild.disabled=blocked().length>0;}}};
   const prt={label:'Imprimer',disabled:st.logoIndisponible,onClick:()=>{if(st.final&&same(before,boundary()))window.print();}};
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
   if(st.final&&st.logoIndisponible)ov.warn.textContent='Le logo archivé est indisponible. Ne réimprime pas cette pièce.';
   if(!st.final)ov.warn.textContent='Prévisualisation, document non émis.'+(manques.length?' À vérifier : '+manques.join(', ')+'.':'');
   c.append(e('p','Relis le document ci-dessous. Pour imprimer la prévisualisation, enregistre-la comme brouillon.'));w.append(c);(st.final?act.lastChild:act.firstChild).focus();};
  VIEWS.histoire=async w=>{
   const c=card('Historique');
   const b=e('button','Nouveau document');b.type='button';b.className='btn2';b.onclick=()=>{st.view='home';render();};
   const audit=e('button','Journal des rééditions');audit.type='button';audit.className='btn2';audit.onclick=()=>{st.view='audit';render();};
   const msg=e('p');msg.setAttribute('role','status');msg.textContent='Chargement…';c.append(b,audit,msg);w.append(c);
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
  const ouvrir=async(d,lignes,ht,tva,em,dateISO)=>{
   const v2=d.payload?.presentation_revision===2&&d.statut!=='preparation';
   const archive=d.statut!=='preparation'&&d.payload?.archive_pdf_revision===1;
   const logo=v2&&!archive?await logoHistorique(d.payload?.logo_path_emission):d.statut==='preparation'?S.logoUrl:null;
   if(location.hash!==key||!same(before,boundary())){if(v2&&logo)URL.revokeObjectURL(logo);return;}
   const indispo=v2&&!archive&&!!d.payload?.logo_path_emission&&!logo;
   const doc={type:d.type,numero:d.numero,statut:d.statut,dateISO,client:d.client_nom||'',
    clientAdresse:d.payload?.client_adresse||'',clientSiret:d.payload?.client_siret||'',clientTelephone:d.payload?.client_telephone||'',clientReferent:d.payload?.client_referent||'',echeanceISO:d.payload?.date_echeance||null,dateExecution:d.payload?.date_execution||null,commande:d.payload?.bon_commande||null,presentationRevision:v2?2:null,logoUrl:logo,reglement_mode:d.payload?.reglement_mode||null,
    prestation:d.payload?.prestation||'',site_nom:d.payload?.site_nom||null,
    periode:{debut:d.periode_debut,fin:d.periode_fin},lignes,ht,tva,emetteur:em,
    validite_jours:d.payload?.validite_jours??null,reglement_jours:d.payload?.reglement_jours??null,
    vacations:d.payload?.vacations??null,manuel:!!d.payload?.manuel};
   const acts=[{label:'Fermer',onClick:()=>{if(v2&&logo)URL.revokeObjectURL(logo);ov.ov.remove();}}];
   if(d.statut==='preparation'){
    acts.push({label:'Reprendre la saisie',onClick:async()=>{
     ov.ov.remove();
     reset();st.type=d.type;st.docId=d.id;st.clientTelephone=doc.clientTelephone;st.clientReferent=doc.clientReferent;st.reglementMode=d.payload?.reglement_mode==='45_puis_fM'?'_45_puis_fM':d.payload?.reglement_mode||'';st.reglementConfirme=d.payload?.reglement_confirme===true;st.dateExecution=d.payload?.date_execution||'';st.commande=d.payload?.bon_commande||'';st.client=d.client_nom||'';st.clientAdresse=doc.clientAdresse;st.clientSiret=doc.clientSiret;
     st.presta=doc.prestation;st.periode={debut:d.periode_debut||'',fin:d.periode_fin||''};st.manuel=doc.manuel;
     st.tarif=String(d.payload.tarif_base??'');st.confirmed=!!d.payload?.prestations_confirmees;
     st.validite=d.payload?.validite_jours?String(d.payload.validite_jours):'';st.echeance=d.payload?.reglement_jours?String(d.payload.reglement_jours):'';
     st.heures={jour:0,nuit:0,dimanche_jour:0,dimanche_nuit:0,ferie:0,ferie_comb:0,vacations:d.payload?.vacations??null,incomplets:0};
     st.majs={};(d.payload?.lignes||[]).forEach(l=>{const cat=CATS.find(([,label])=>label===l.label);if(cat){st.heures[cat[0]]=+l.h;st.majs[cat[0]]=String(l.maj);}});
     if(!st.sites.length){const{data}=await sb.from('sites').select('id,nom,client').eq('societe_id',before.cid).order('nom');if(!same(before,boundary()))return;st.sites=data||[];}
     st.site=st.sites.find(x=>x.id===d.site_id)||null;st.next=undefined;st.numero=null;st.final=false;st.date=null;
     st.view=st.periode.debut&&st.periode.fin?'step3':'step2';render();}});
   }else{
    if(d.type==='devis'&&d.statut==='valide')acts.push({label:'Annuler ce devis',danger:true,onClick:async()=>{
     if(!confirm('Annuler ce devis émis ? Il restera conservé avec la mention ANNULÉ et son numéro ne sera pas réutilisé.'))return;
     const{data,error}=await sb.rpc('document_annuler',{p_id:d.id});
     if(!same(before,boundary()))return;
     if(error||data!==true){ov.warn.textContent='Annulation impossible pour le moment.';return;}
     ov.ov.remove();st.view='histoire';render();}});
    if(archive)acts.push({label:'Télécharger le PDF original',onClick:async()=>{try{await ouvrirOriginal(d.id,d.numero,before);}catch(err){ov.warn.textContent=err.message;}}});
    else acts.push({label:'Imprimer',disabled:indispo,onClick:()=>window.print()});
    if(d.statut==='valide')acts.push({label:'Rééditer en brouillon',onClick:async()=>{
     if(!same(before,boundary())||location.hash!==key)return;
     if(!confirm('Créer un brouillon séparé pour un autre client ? La pièce d’origine restera inchangée.'))return;
     const k='abd360-reedition:'+before.uid+':'+before.cid+':'+d.id;let req;
     try{req=sessionStorage.getItem(k)||crypto.randomUUID();sessionStorage.setItem(k,req);}catch{ov.warn.textContent='Réédition impossible dans cette session.';return;}
     ov.act.querySelectorAll('button').forEach(b=>b.disabled=true);
     let res;try{res=await sb.rpc('document_reediter_brouillon',{p_societe:before.cid,p_id:d.id,p_requete:req});}catch{}
     if(!same(before,boundary())||location.hash!==key)return;
     if(!res?.data||res.error){ov.warn.textContent='Réédition non confirmée. Réessaie depuis cet écran.';ov.act.querySelectorAll('button').forEach(b=>b.disabled=false);return;}
     sessionStorage.removeItem(k);if(v2&&logo)URL.revokeObjectURL(logo);ov.ov.remove();
     reset();st.type=d.type;st.docId=res.data;st.tarif=String(d.payload?.tarif_base??'');st.presta='';st.view='step2';render();
    }});
    if(d.type==='facture'&&d.statut==='valide')acts.push({label:'Pourquoi pas de suppression ?',onClick:()=>{ov.warn.textContent='Une facture émise ne se supprime jamais : elle est numérotée et conservée. La correction se fait par un avoir qui garde la trace (prochain lot).';}});
   }
   if(d.statut==='preparation'&&d.client_nom)acts.push({label:'Imprimer la prévisualisation',onClick:()=>window.print()});
   const ov=overlay(doc,acts);
   if(d.statut==='preparation'&&d.client_nom)ov.ov.classList.add('d-saved');
   if(archive)ov.warn.textContent=d.statut==='annule'?'Devis annulé. Le téléchargement est le PDF original émis, inchangé.':'Le PDF original de cette pièce est celui du téléchargement, pas cet aperçu.';
   if(indispo)ov.warn.textContent='Le logo archivé est indisponible. Ne réimprime pas cette pièce.';
   if(d.statut!=='preparation'&&d.statut!=='annule'&&!d.numero)ov.warn.textContent='Pièce émise sans numéro : à signaler.';
  };
  VIEWS.audit=async w=>{
   const c=card('Journal des rééditions');const back=e('button','Retour à l’historique');back.type='button';back.className='btn2';back.onclick=()=>{st.view='histoire';render();};c.append(back);w.append(c);
   const {data,error}=await sb.rpc('document_journal_reeditions',{p_societe:before.cid});if(location.hash!==key||!same(before,boundary())||st.view!=='audit')return;
   if(error||!data?.length){c.append(e('p',error?'Journal indisponible.':'Aucune réédition.'));return;}
   const list=e('ul');for(const r of data){const li=e('li','Réédition le '+new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'}).format(new Date(r.cree_le)));
    li.append(e('p','Original : '+r.origine),e('p','Brouillon : '+r.brouillon));list.append(li);}c.append(list);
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
   const[lbn,ibn]=valOptional('Nom de la banque (factures)',em.banque_nom||'',120,()=>{});
   const[lte,ite]=valOptional('Téléphone de facturation (facultatif)',em.telephone||'',30,()=>{},'tel');
   const[lre,ire]=valOptional('Référent de facturation (facultatif)',em.referent||'',120,()=>{});
   const choix=(titre,items,val)=>{const l=e('label',titre);l.className='lbl';const i=e('select');i.className='input';i.append(Object.assign(e('option','À confirmer dans les conditions de vente'),{value:''}));for(const [v,t] of items)i.append(Object.assign(e('option',t),{value:v}));i.value=val||'';l.append(i);return [l,i];};
   const[lrt,irt]=choix('Pénalités de retard (factures B2B)',[['interet_legal_x3','Trois fois le taux d’intérêt légal'],['bce_plus_10','Taux BCE majoré de 10 points']],em.retard_mode);
   const[les,ies]=choix('Escompte pour paiement anticipé', [['neant','Néant'],['conditions','Conditions prévues']],em.escompte_mode);
   const[lex,iex]=valOptional('Conditions d’escompte applicables',em.escompte_conditions||'',360,()=>{});lex.hidden=ies.value!=='conditions';ies.onchange=()=>lex.hidden=ies.value!=='conditions';
   if(S.societe?.telephone)ite.placeholder='Téléphone du profil société si laissé vide';
   const[lib,iib]=inp('IBAN (factures)',em.iban||'');
   const[lbi,ibi]=inp('BIC (factures)',em.bic||'');
   const msg=e('p');msg.setAttribute('role','status');
   const bs=e('button','Enregistrer le profil');bs.type='button';bs.className='btn';
   bs.onclick=async()=>{msg.textContent='';bs.disabled=true;
    const row={societe_id:before.cid,nom:inom.value.trim(),adresse:iad.value.trim(),forme:ifo.value.trim(),capital:ica.value.trim(),siret:isi.value.replace(/\s/g,''),cnaps:icn.value.trim(),regime_tva:ireg.value,tva_taux:ireg.value==='taxable'?+String(itx.value).replace(',','.')||null:null,tva_id:ireg.value==='taxable'?itv.value.trim().toUpperCase():null,banque_nom:ibn.value.trim()||null,telephone:ite.value.trim()||null,referent:ire.value.trim()||null,retard_mode:irt.value||null,escompte_mode:ies.value||null,escompte_conditions:ies.value==='conditions'?iex.value.trim()||null:null,iban:iib.value.replace(/\s/g,'').toUpperCase()||null,bic:ibi.value.replace(/\s/g,'').toUpperCase()||null};
    const{error}=await sb.from('document_emetteurs').upsert([row],{onConflict:'societe_id'});
    bs.disabled=false;if(!same(before,boundary()))return;
    if(error){msg.textContent='Enregistrement refusé : vérifie le format des champs (SIRET 14 chiffres, IBAN/BIC, n° TVA).';return;}
    st.emetteur=row;msg.textContent='Profil enregistré.';};
   c.append(lnom,lad,lfo,lca,lsi,lcn,lreg,ltx,ltv,lte,lre,lbn,lib,lbi,lrt,les,lex,bs,msg);w.append(c);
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
   const a=e('a');a.dataset.docTile='';a.className='tile home-link';a.href=key;const ic=e('img');ic.src='ic-devis.png';ic.alt='';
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

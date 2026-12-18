window.ABD_TERRAIN_CANDIDATE={enabled:true,pointage:'https://vmcxasmlrihrvmxzybsc.supabase.co/functions/v1/abd360-terrain/pointage',invitations:'https://vmcxasmlrihrvmxzybsc.supabase.co/functions/v1/abd360-terrain/invitations'};window.ABD_PLANNING_PREMIUM_CANDIDATE={enabled:true,terrain:true};
// Catalogue de départ : options jamais imposées, phrases personnalisables par site.
const ODM_OPTIONS=[
 ['accueil','Accueil et filtrage','consignes',[
  ['welcome','Accueillir et orienter les visiteurs.'],['badge','Vérifier le badge ou l’autorisation d’accès.'],['appointments','Vérifier le rendez-vous et prévenir le contact.'],['register','Inscrire les arrivées et les départs au registre.'],['deliveries','Contrôler les livraisons et orienter les livreurs.'],['keys','Noter chaque remise et retour de clé ou de badge.']]],
 ['rondes','Rondes et vérifications','consignes',[
  ['round','Faire les rondes selon les horaires définis.'],['doors','Vérifier les portes, portails et clôtures pendant la ronde.'],['exits','Vérifier que les issues de secours restent dégagées.'],['locks','Vérifier la fermeture des locaux après leur utilisation.'],['lights','Vérifier l’éclairage des accès et des zones de passage.'],['alarms','Vérifier les alertes affichées et signaler toute anomalie.'],['roundlog','Noter l’heure et les anomalies de la ronde dans la main courante.']]],
 ['releve','Poste, relève et signalement','consignes',[
  ['handover','Prendre connaissance des consignes à la relève.'],['radio','Vérifier le bon fonctionnement du matériel du poste.'],['notify','Prévenir le référent en cas d’anomalie.'],['emergency','Appliquer les consignes d’urgence affichées.'],['report','Transmettre les événements en cours à la relève.']]],
 ['interdits','Interdictions','interdictions',[
  ['leave','Ne pas quitter le poste sans relève.'],['smoke','Ne pas fumer ni vapoter dans les zones interdites.'],['lend','Ne pas prêter de clé, badge ou code d’accès.'],['photo','Ne pas prendre de photos hors des consignes du site.'],['restricted','Ne pas entrer dans les locaux réservés sans autorisation.'],['obstruct','Ne pas bloquer une issue de secours ou une porte coupe-feu.'],['disable','Ne pas désactiver un équipement de sécurité sans autorisation.'],['disclose','Ne pas communiquer les codes, accès ou informations du site.']]]
];
function odmChecklist(draft={}){
 const h=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
 const src=draft?.choix?.v===1?draft.choix:null, picked=new Set(src?.selected||[]), fields=new Map(), groupNodes=[];
 const root=h('section','abd-odm-editor');root.id='abd-odm-editor';root.append(h('p','abd-odm-kicker','ORDRE DE MISSION · PAR SITE'),h('h2',null,'Consignes et interdictions'),h('p','abd-odm-intro','Cochez ce qui s’applique au site. Vous pouvez modifier chaque phrase avant l’enregistrement. Aucune option n’est imposée.'));
 const output=h('span','abd-odm-count');output.setAttribute('aria-live','polite');const outputText=()=>{const n=[...fields.values()].filter(x=>x.box.checked).length;output.textContent=n?n+(n===1?' choix coché':' choix cochés'):'Aucun choix coché'};root.append(output);
 const timeBox=h('div','abd-odm-times');
 for(const [key,label,kind,opts] of ODM_OPTIONS){
  const s=h('details','abd-odm-group');s.dataset.category=key;s.open=key==='accueil'||key==='rondes';
  const cap=h('summary',null);const title=h('strong',null,label),count=h('span','abd-odm-badge');cap.append(title,count);s.append(cap);const inside=h('div','abd-odm-options');groupNodes.push([opts,count]);
  for(const [id,normal] of opts){
   const row=h('div','abd-odm-option');const l=h('label','abd-odm-check');const box=h('input');box.type='checkbox';box.checked=picked.has(id);box.value=id;l.append(box,h('span',null,normal));
   const detail=h('details','abd-odm-edit');detail.hidden=!box.checked;detail.append(h('summary',null,'Modifier la phrase'));const edit=h('textarea');edit.setAttribute('aria-label','Phrase modifiable : '+normal);edit.maxLength=260;edit.rows=2;edit.value=src?.edits?.[id]??normal;detail.append(edit);
   box.addEventListener('change',()=>{detail.hidden=!box.checked;if(id==='round')setRound();update()});row.append(l,detail);inside.append(row);if(id==='round')inside.append(timeBox);
   fields.set(id,{box,edit,kind,normal});
  }
  s.append(inside);root.append(s);
 }
 const modeLabel=h('label','abd-odm-detail-label','Horaire des rondes');const mode=h('select');mode.setAttribute('aria-label','Horaire des rondes');
 for(const [v,t] of [['libre','Sans fréquence imposée'],['intervalle','À intervalle régulier'],['fixe','À des heures fixes'],['mixte','Intervalle et heures fixes']]){const o=h('option',null,t);o.value=v;mode.append(o)}mode.value=src?.round?.mode||'libre';modeLabel.append(mode);
 const everyLabel=h('label','abd-odm-detail-label','Intervalle en minutes');const every=h('input');every.type='number';every.min='5';every.max='1440';every.step='1';every.value=src?.round?.minutes??'60';everyLabel.append(every);
 const timesLabel=h('label','abd-odm-detail-label','Heures fixes, séparées par des virgules');const times=h('input');times.type='text';times.placeholder='Ex. 08:00, 12:30, 20:00';times.maxLength=190;times.value=(src?.round?.times??[]).join(', ');timesLabel.append(times);timeBox.append(modeLabel,everyLabel,timesLabel);
 const setRound=()=>{const on=fields.get('round').box.checked;timeBox.hidden=!on;everyLabel.hidden=!(on&&['intervalle','mixte'].includes(mode.value));timesLabel.hidden=!(on&&['fixe','mixte'].includes(mode.value));every.required=!everyLabel.hidden;times.required=!timesLabel.hidden};mode.addEventListener('change',setRound);setRound();
 const extra=h('div','abd-odm-extra'), notes={}, legacy={};extra.append(h('h3',null,'Compléter en une phrase'));
 for(const [k,label] of [['consignes','Consigne complémentaire'],['interdictions','Interdiction complémentaire']]){const l=h('label','abd-odm-detail-label',label+' (facultatif)');const t=h('textarea');t.maxLength=280;t.rows=2;t.value=src?.notes?.[k]||'';t.placeholder='280 caractères maximum';notes[k]=t;l.append(t);extra.append(l);}
 root.append(extra);
 const old=src?.legacy??{consignes:draft?.consignes||'',interdictions:draft?.interdictions||''};
 if(old.consignes||old.interdictions){const s=h('details','abd-odm-group abd-odm-legacy');s.append(h('summary',null,'Texte existant conservé'));for(const [k,label] of [['consignes','Consignes précédentes'],['interdictions','Interdictions précédentes']]){const l=h('label','abd-odm-detail-label',label);const t=h('textarea');t.maxLength=8000;t.rows=5;t.value=old[k]||'';legacy[k]=t;l.append(t);s.append(l)}root.append(s);}
 function update(){outputText();for(const [opts,count] of groupNodes){const n=opts.filter(([key])=>fields.get(key).box.checked).length;count.textContent=n?String(n):'';count.hidden=!n;}}
 update();
 function read(){
  const selected=[],edits={},parts={consignes:[],interdictions:[]}, round={mode:'libre',minutes:null,times:[]},na={},la={};
  for(const [k,x] of fields){const value=x.edit.value.trim();if(value&&value!==x.normal)edits[k]=value;if(!x.box.checked)continue;if(!value)throw Error('Une phrase cochée est vide. Complétez-la ou décochez-la.');selected.push(k);if(k!=='round'){parts[x.kind].push(value);continue;}
   round.mode=mode.value;const more=[];
   if(['intervalle','mixte'].includes(round.mode)){const n=Number(every.value);if(!Number.isInteger(n)||n<5||n>1440)throw Error('Indiquez un intervalle de ronde entre 5 et 1 440 minutes.');round.minutes=n;more.push(n%60===0?`toutes les ${n/60>1?n/60+' heures':'heures'}`:`toutes les ${n} minutes`);}
   if(['fixe','mixte'].includes(round.mode)){const ts=times.value.split(/[;,\s]+/).filter(Boolean);if(!ts.length||ts.length>24||ts.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))throw Error('Saisissez les heures fixes au format HH:MM (24 maximum).');round.times=[...new Set(ts)].sort();more.push('à '+round.times.join(', '));}
   parts[x.kind].push(more.length?value.replace(/[.!?]$/,'')+' : '+more.join(round.mode==='mixte'?' et ':' ')+'.':value);
  }
  for(const k of Object.keys(parts)){na[k]=notes[k].value.trim();la[k]=legacy[k]?.value||'';if(na[k])parts[k].push(na[k]);if(la[k].trim())parts[k].push(la[k]);}
  return {consignes:parts.consignes.join('\n'),interdictions:parts.interdictions.join('\n'),choix:{v:1,selected,edits,round,notes:na,legacy:la}};
 }
 return {root,read};
}

// Candidate module for the current Management shell, loaded after views and before first render.
// No endpoint is live in this package. Public settings are supplied only to the isolated candidate.
function terrain(app,cfg){
 const {sb,S,route,view,oldRoutes,render,context,page,printOrder}=app;
 if(!cfg?.enabled)return;
 const node=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=String(text);return x};
 const add=(p,...children)=>{p.append(...children);return p};
 const btn=(label,fn)=>{const b=node('button',label);b.className='btn2';b.type='button';b.onclick=fn;return b};
 const link=(label,url)=>{const a=node('a',label);a.className='btn2';a.href=url;return a};
 const iso=d=>d.toISOString().slice(0,10),moved=(d,n)=>new Date(+d+n*864e5),hx=d=>d?.slice(0,5)||'—';
 const id=/^[0-9a-f-]{36}$/i;let activeCam=null,period='jour';
 const stop=()=>{activeCam?.getTracks().forEach(track=>track.stop());activeCam=null};window.addEventListener('hashchange',stop);window.addEventListener('pagehide',stop);
 const snap=()=>[context(),S.user?.id,S.societe?.id,location.hash];const same=s=>s.every((v,i)=>v===snap()[i]);
 const need=async(n,args)=>{const {data,error}=await sb.rpc(n,args);if(error)throw Error('Le serveur a refusé ce contrôle.');return data};
 async function open(s){if(!s[2])return false;return await need('abd_terrain_actif',{p_societe:s[2]})===true;}
 const place=body=>view().replaceChildren(body);
 const queryDate=()=>{const parts=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/Paris'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day,12));};
 const card=label=>{const c=node('section');c.className='card';return add(c,node('h2',label))};
 async function endpoint(url,payload){const {data}=await sb.auth.getSession();const access=data?.session?.access_token;if(!access)throw Error('Votre session a expiré.');const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'error'});const o=await r.json();if(!r.ok)throw Error('Non confirmé. Vérifiez le résultat avant de recommencer.');return o}
 const track=()=>new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(v=>ok({p_lat:v.coords.latitude,p_lon:v.coords.longitude,p_precision:v.coords.accuracy}),()=>no(Error('Position indisponible ou permission refusée.')),{enableHighAccuracy:true,maximumAge:0,timeout:11000}));
 const alerts={gps_imprecis:'Présence non vérifiée. Le signal est trop imprécis.',hors_zone:'Présence non vérifiée. Vous êtes hors de la zone.',site_non_configure:'Ce site n’a pas encore de zone vérifiée.',hors_date:'Cette vacation ne commence pas à la date du site.',position_invalide:'Position indisponible.'};
 route('#/planning',async()=>{
  const s=snap(),on=S.role==='agent'&&await open(s);if(!same(s))return;
  if(!on){await oldRoutes.planning();if(S.role==='dirigeant'&&same(s)&&await open(s)&&same(s))add(view(),link('Sites · Pointage et ordre de mission','#/terrain-sites'),link('Invitations Agent','#/terrain-invitations'),link('Signalements de pointage','#/terrain-exceptions'));return;}
  const d=queryDate(),month=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)),last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)),mon=moved(d,-(d.getUTCDay()+6)%7);
  const [a,z]=period==='mois'?[month,last]:period==='semaine'?[mon,moved(mon,6)]:[d,d];
  const shell=page('Mon planning'),tabs=node('div');tabs.className='seg';tabs.setAttribute('aria-label','Période');
  for(const [key,name] of [['jour','Aujourd’hui'],['semaine','Ma semaine'],['mois','Mon mois']]){const b=btn(name,()=>{period=key;render()});b.setAttribute('aria-pressed',String(period===key));tabs.append(b)}add(shell,tabs);
  const list=await sb.from('mission_agents').select('heure_debut,heure_fin,missions!inner(id,date,heure_debut,heure_fin,site_id,sites(nom))').eq('agent_id',S.agent?.id).gte('missions.date',iso(a)).lte('missions.date',iso(z));if(!same(s))return;
  if(list.error)add(shell,node('p','Le planning n’a pas pu être chargé.'));else if(!list.data?.length)add(shell,node('p','Aucune vacation dans cette période.'));else for(const x of [...list.data].sort((a,b)=>(a.missions.date+(a.heure_debut||a.missions.heure_debut||'')).localeCompare(b.missions.date+(b.heure_debut||b.missions.heure_debut||'')))){const v=x.missions;if(!v||!id.test(v.id))continue;const c=card(v.sites?.nom||'Site non renseigné');add(c,node('p',`${v.date.split('-').reverse().join('/')} · ${hx(x.heure_debut||v.heure_debut)} → ${hx(x.heure_fin||v.heure_fin)}`),link('Ouvrir la vacation et ses consignes','#/terrain/'+v.id));add(shell,c)}place(shell);
 });
 route('#/pointage',async()=>{const s=snap(),on=S.role==='agent'&&await open(s);if(!same(s))return;if(!on)return oldRoutes.pointage();location.hash='#/planning'});
 route('#/pointage-ancien',async mission=>{const s=snap();if(S.role!=='agent'||!id.test(mission||'')||!await open(s))return;if(await need('abd_terrain_mission_mode',{p_mission:mission})!=='ancien'||!same(s))return;return oldRoutes.pointage(mission)});
 route('#/terrain',async mission=>{
  const s=snap();if(!id.test(mission||'')||!await open(s)||S.role!=='agent')throw Error('Accès réservé à l’agent affecté.');
  const [o,state,ex,mode]=await Promise.all([need('abd_terrain_lire_odm',{p_mission:mission}),sb.from('pointages').select('type,ts').eq('societe_id',s[2]).eq('mission_id',mission).eq('agent_id',S.agent?.id),need('abd_terrain_exception_etat',{p_mission:mission}),need('abd_terrain_mission_mode',{p_mission:mission})]);if(!same(s))return;if(mode==='interdit')throw Error('Accès réservé à l’agent affecté.');
  const shell=page('Détail de la vacation'),odm=card('Ordre de mission');if(o){add(odm,node('h3',o.site),node('p',o.adresse),node('p',o.referent?'Référent : '+o.referent:'Référent non renseigné'));for(const [k,v] of [['Consignes à suivre',o.consignes],['Interdictions',o.interdictions]]){const p=node('p',v);p.className='abd-odm-wrap';add(odm,node('h3',k),p)}add(odm,btn('Imprimer / enregistrer en PDF',()=>printOrder(o,S.logoUrl||null)))}else add(odm,node('p','Aucun ordre de mission attaché à cette vacation.'));add(shell,odm);
  const actions=card('Pointage'),out=node('p');out.setAttribute('role','status');add(actions,out); add(shell,link('Voir la main courante','#/courante'));
  if(mode==='ancien'){add(actions,node('p','Ce site conserve son pointage habituel tant que le nouveau mode n’est pas configuré.'),link('Ouvrir le pointage de cette vacation','#/pointage-ancien/'+mission));add(shell,actions,link('Retour au planning','#/planning'));return place(shell)}if(state.error){out.textContent='Impossible de lire le pointage. Réessayez.';add(shell,actions);return place(shell)}const prise=state.data?.some(x=>x.type==='prise'),fin=state.data?.some(x=>x.type==='fin');
  const confirm=async(body)=>{const r=await endpoint(cfg.pointage,body);if(!same(s))return;if(!r.pointage)throw Error('Pointage non confirmé.');render()};
  if(fin)out.textContent='Prise et fin de service inscrites dans la main courante.';else if(prise){out.textContent='Prise de service inscrite dans la main courante.';const end=btn('Confirmer la fin de service',async()=>{end.disabled=true;try{await confirm({mission,type:'fin'})}catch(e){out.textContent=e.message}finally{end.disabled=false}});add(actions,end)}else{
   const start=btn('Vérifier la présence et pointer',async()=>{start.disabled=true;try{const fix=await track();if(!same(s))return;const g=await need('abd_terrain_verifier',{p_mission:mission,...fix});if(!same(s))return;if(g.etat!=='compatible_zone')throw Error(alerts[g.etat]||'Présence non vérifiée.');const base={mission,type:'prise',defi:g.defi};
    if(!g.photo){out.textContent='Zone compatible. Confirmez cette vacation.';add(actions,btn('Confirmer la prise de service',()=>confirm(base).catch(e=>{out.textContent=e.message;render()})));return}
    const vid=node('video');vid.autoplay=true;vid.muted=true;vid.playsInline=true;const feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(!same(s)){feed.getTracks().forEach(t=>t.stop());return}activeCam=feed;vid.srcObject=feed;
    const take=btn('Prendre la photo et confirmer',async()=>{if(!vid.videoWidth){out.textContent='Attendez le démarrage de la caméra.';return}take.disabled=true;try{const can=node('canvas');can.width=Math.min(1280,vid.videoWidth);can.height=Math.round(can.width*vid.videoHeight/vid.videoWidth);can.getContext('2d').drawImage(vid,0,0,can.width,can.height);stop();await confirm({...base,photo:can.toDataURL('image/jpeg',.83).split(',')[1]})}catch(e){out.textContent=e.message;vid.remove();take.remove();cancel.remove();start.disabled=false}});const cancel=btn('Annuler',()=>{stop();vid.remove();take.remove();cancel.remove();start.disabled=false;out.textContent='Pointage annulé.'});actions.insertBefore(add(node('div'),vid,take,cancel),actions.querySelector('section'));out.textContent='Zone compatible. Prenez la photo directement dans ABD360.';
   }catch(e){out.textContent=e.message;start.disabled=false}});add(actions,start,node('p','Vérification ponctuelle. Aucun suivi en arrière-plan.'));}
  const report=card('Signalement de pointage');
  const notice=node('p','Un signalement ne confirme pas la présence et ne modifie ni les heures, ni la prépaie.');add(report,notice);
  if(ex){const label=ex.etat==='justificatif_accepte'?'Justificatif accepté · présence GPS non vérifiée':ex.etat==='refuse'?'Justificatif refusé':'En attente de revue';add(report,node('strong',label));if(ex.heure_declaree)add(report,node('p','Heure déclarée, non vérifiée : '+hx(ex.heure_declaree)));if(ex.decision)add(report,node('p',ex.decision));}
  else if(!prise){const f=node('form'),l=node('label','Motif du signalement'),reason=node('textarea'),t=node('label','Heure déclarée (facultatif, heure locale du site)'),time=node('input'),submit=node('button','Envoyer le signalement');l.className=t.className='abd-terrain-field';time.type='time';reason.required=true;reason.minLength=3;reason.maxLength=250;submit.className='btn2';add(f,add(l,reason),add(t,time),submit);f.onsubmit=async ev=>{ev.preventDefault();submit.disabled=true;try{await need('abd_terrain_exception_demander',{p_mission:mission,p_motif:reason.value,p_heure_declaree:time.value||null});if(same(s))render();}catch(e){notice.textContent=e.message;submit.disabled=false}};add(report,f);}
  if(ex||!prise)add(actions,report);
  add(shell,actions,link('Retour au planning','#/planning'));place(shell);
 });
 route('#/terrain-exceptions',async()=>{
  const s=snap();if(S.role!=='dirigeant'||!await open(s)||!same(s))return;
  const shell=page('Signalements de pointage'), rows=await need('abd_terrain_exception_liste',{p_societe:s[2]});if(!same(s))return;
  add(shell,node('p','Relire et tracer un justificatif ne crée pas de pointage et ne change ni les heures ni la prépaie. Toute correction d’heures suit le contrôle habituel séparé.'));
  for(const r of rows){const info=card((r.site||'Site non renseigné')+' · '+r.date_mission.split('-').reverse().join('/'));add(info,node('p',[r.prenom,r.nom].filter(Boolean).join(' ')),node('p',r.motif));if(r.heure_declaree)add(info,node('p','Heure déclarée, non vérifiée : '+hx(r.heure_declaree)));if(r.decision){add(info,node('strong',r.decision==='justificatif_accepte'?'Justificatif accepté · présence GPS non vérifiée':'Justificatif refusé'),node('p',r.commentaire));add(shell,info);continue;}
   const form=node('form'),ll=node('label','Décision'),select=node('select');for(const [value,label] of [['','Choisir'],['justificatif_accepte','Accepter le justificatif (pas les heures)'],['refuse','Refuser le justificatif']]){const option=node('option',label);option.value=value;add(select,option)}select.required=true;
   const ml=node('label','Commentaire obligatoire'),reason=node('textarea'),submit=node('button','Enregistrer la décision'),out=node('p');ml.className='abd-terrain-field';reason.required=true;reason.minLength=3;reason.maxLength=250;submit.className='btn2';out.setAttribute('role','status');add(form,add(ll,select),add(ml,reason),submit,out);form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{await need('abd_terrain_exception_relire',{p_exception:r.id,p_decision:select.value,p_commentaire:reason.value});if(same(s))render()}catch(e){out.textContent=e.message;submit.disabled=false}};add(info,form);add(shell,info);
  }if(!rows.length)add(shell,node('p','Aucun signalement de cette société.'));add(shell,link('Retour au planning','#/planning'));place(shell);
 });
 route('#/terrain-sites',async arg=>{
  const s=snap();if(S.role!=='dirigeant'||!await open(s)||!same(s))return;const shell=page('Sites · Pointage et ordre de mission');
  if(!arg){const rows=await sb.from('sites').select('id,nom').eq('societe_id',s[2]).order('nom');if(!same(s))return;if(rows.error)throw Error('Sites indisponibles.');add(shell,link('Créer un site','#/terrain-sites/nouveau'));for(const x of rows.data||[])add(shell,link(x.nom,'#/terrain-sites/'+x.id));place(shell);return;}
  if(arg!=='nouveau'&&!id.test(arg))throw Error('Site introuvable.');const d=arg==='nouveau'?{}:await need('abd_terrain_site_fiche',{p_site:arg}),f=node('form');if(!same(s))return;
  function input(label,key,value,type='text',required=false){const row=node('label',label);row.className='abd-terrain-field';const e=node(type==='textarea'?'textarea':'input');if(type!=='textarea')e.type=type;if(type==='number')e.step='any';e.name=key;if(type==='checkbox')e.checked=!!value;else e.value=value??'';e.required=required;add(f,add(row,e));return e}
  input('Nom du site','p_nom',d.nom,'text',true);input('Adresse obligatoire','p_adresse',d.adresse,'text',true);input('Code postal','p_code_postal',d.code_postal);input('Ville','p_ville',d.ville);input('Latitude du point d’arrivée','p_lat',d.zone?.lat,'number',true);input('Longitude du point d’arrivée','p_lon',d.zone?.lon,'number',true);input('Zone autour de l’entrée (mètres)','p_rayon',d.zone?.rayon,'number',true);input('Fuseau horaire du site','p_tz',d.zone?.tz,'text',true);
  const l=node('label','Mode de pointage'),select=node('select');select.name='mode';for(const [v,t] of [['normal','Pointage normal'],['photo','Photo obligatoire en direct']]){const o=node('option',t);o.value=v;add(select,o)}select.value=d.zone?.photo?'photo':'normal';add(f,add(l,select),node('p','GPS à la prise seulement, dans les deux modes.'));
  const reference=input('Référent du site','p_referent',d.ordre?.referent);const checklist=odmChecklist(d.ordre||{});const jump=btn('Aller à l’ordre de mission',()=>reference.closest('label').scrollIntoView({block:'start',behavior:'smooth'}));f.prepend(jump);add(f,checklist.root);const save=node('button','Enregistrer le site');save.className='btn';const status=node('p');status.setAttribute('role','status');add(f,save,status);f.onsubmit=async ev=>{ev.preventDefault();save.disabled=true;try{const v=Object.fromEntries(new FormData(f));delete v.mode;const order=checklist.read();if(order.consignes.length>8000||order.interdictions.length>8000)throw Error('Le texte d’une rubrique dépasse 8 000 caractères.');const site=await need('abd_terrain_site_enregistrer',{...v,p_consignes:order.consignes,p_interdictions:order.interdictions,p_choix:order.choix,p_societe:s[2],p_site:arg==='nouveau'?null:arg,p_lat:+v.p_lat,p_lon:+v.p_lon,p_rayon:+v.p_rayon,p_photo:select.value==='photo'});if(!same(s))return;if(arg==='nouveau')location.hash='#/terrain-sites/'+site;else{Object.assign(d,{nom:v.p_nom,adresse:v.p_adresse,code_postal:v.p_code_postal,ville:v.p_ville,ordre:{referent:v.p_referent,...order}});if(printSite)printSite.hidden=false;status.textContent='Site enregistré.';}}catch(e){status.textContent=e.message}finally{save.disabled=false}};
  const printSite=arg==='nouveau'?null:btn('Imprimer l’ordre du site',()=>{if(d.ordre)return printOrder({societe:S.societe.nom,site:d.nom,adresse:[d.adresse,d.code_postal,d.ville].filter(Boolean).join(' '),societe_adresse:S.societe.adresse,siret:S.societe.siret,autorisation:S.societe.cnaps_autorisation,...d.ordre},S.logoUrl||null)});if(printSite){
   printSite.hidden=!d.ordre;
   const odStatus=node('p');odStatus.setAttribute('role','status');
   const saveOrder=btn('Enregistrer seulement l’ordre de mission',async()=>{saveOrder.disabled=true;try{
    const order=checklist.read();await need('abd_terrain_site_enregistrer_ordre',{p_site:arg,p_referent:reference.value,p_consignes:order.consignes,p_interdictions:order.interdictions,p_choix:order.choix});
    if(!same(s))return;d.ordre={referent:reference.value,...order};printSite.hidden=false;odStatus.textContent='Ordre de mission enregistré.';
   }catch(e){odStatus.textContent=e.message}finally{saveOrder.disabled=false}});
   add(checklist.root,saveOrder,odStatus,printSite);
  }
  add(shell,f,link('Retour aux sites','#/terrain-sites'));place(shell);
 });
 if(oldRoutes.agent)route('#/agent',async agent=>{
  const s=snap();await oldRoutes.agent(agent);if(!same(s)||S.role!=='dirigeant'||!await open(s)||!same(s))return;const old=view().querySelector('#ag-access');if(old){old.onclick=async()=>{const email=view().querySelector('#ag-mail')?.value?.trim(),a=String(agent||'').split('?')[0];if(!id.test(a)||!email)return;old.disabled=true;try{await endpoint(cfg.invitations,{op:'envoyer',agent:a,email});location.hash='#/terrain-invitations'}catch(e){const status=node('p',e.message);status.setAttribute('role','status');old.after(status);old.disabled=false}};}add(view(),link('Suivre les invitations Agent','#/terrain-invitations'));
 });
 route('#/terrain-invitations',async()=>{const s=snap(),allowed=S.role==='dirigeant'&&await open(s);if(!allowed||!same(s))return;const shell=page('Suivi des invitations Agent');const rows=await need('abd_terrain_agent_suivi',{p_societe:s[2]});if(!same(s))return;for(const r of rows){const c=card(r.email);const etat={en_cours:'Envoi en cours',accepte:'Envoi accepté (réception non confirmée)',echec:'Échec d’envoi',incertain:'Envoi à vérifier, ne pas relancer',compte_lie:'Compte lié, première connexion attendue',active:'Première connexion confirmée'}[r.etat];add(c,node('p',etat||'À vérifier'));add(shell,c)}if(!rows.length)add(shell,node('p','Aucune invitation Agent pour cette société.'));place(shell)});
 async function markFirst(){try{if(S.role==='agent'&&await open(snap()))await need('abd_terrain_agent_premiere',{})}catch{}}
 return {markFirst,sendInvite:(agent,email)=>endpoint(cfg.invitations,{op:'envoyer',agent,email})};
}

// Append to current classic Management shell via build-copy.py. No live endpoints or credentials in this candidate.
;(() => {
 const cfg=window.ABD_TERRAIN_CANDIDATE;
 if(!cfg?.enabled)return;
 const node=(tag,txt)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=String(txt);return el;};
 const page=(title)=>{const e=node('main');e.innerHTML='<div class="band">ABD 360 Management</div>'+hdr(title,'');return e;};
 // The logo has already been fetched from this company's private file by the app shell.
 function inkFrom(img){
  const fallback='#17304a';
  if(!img?.naturalWidth)return fallback;
  try{
   const c=node('canvas');c.width=c.height=36;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,36,36);const d=g.getImageData(0,0,36,36).data,bins=new Map();
   for(let i=0;i<d.length;i+=4){const [r,g,b,a]=d.subarray(i,i+4),hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(a<160||hi-lo<40||hi<65)continue;const k=[r,g,b].map(v=>v>>5).join('|');const x=bins.get(k)||[0,0,0,0];x[0]++;x[1]+=r;x[2]+=g;x[3]+=b;bins.set(k,x);}
   const x=[...bins.values()].sort((a,b)=>b[0]-a[0])[0];if(!x||x[0]<24)return fallback;
   const rgb=x.slice(1).map(v=>v/x[0]);const dark=Math.min(1,118/Math.max(...rgb));return 'rgb('+rgb.map(v=>Math.round(v*dark)).join(',')+')';
  }catch{return fallback}
 }
 let printing=false;
 async function printOrder(o,logo){
  if(printing)return;printing=true;const ctx=contextVersion,hash=location.hash;
  let cleanup=()=>{printing=false};
  try{
   const old=document.querySelector('.abd-ordre-impression');old?.remove();
   const mk=(tag,cls,txt)=>{const e=node(tag,txt);e.className=cls;return e};
   const el=mk('article','abd-ordre-impression');
   cleanup=()=>{el.remove();printing=false};
   const total=[o.consignes,o.interdictions].reduce((n,s)=>n+String(s||'').length,0);
   const lines=[o.consignes,o.interdictions].reduce((n,s)=>n+String(s||'').split('\n').length,0);
   if(total>3200||lines>30||String(o.consignes||'').length>2050||String(o.interdictions||'').length>1470)el.classList.add('odm-flow');
   const head=mk('header','odm-head'), brand=mk('div','odm-company'),title=mk('div','odm-title');
   let img=null;
   if(logo?.startsWith('blob:')){
    img=node('img');img.src=logo;img.alt='';
    try{await Promise.race([img.decode(),new Promise((_,no)=>setTimeout(no,1200))]);if(img.naturalWidth)brand.append(img)}catch{img=null}
   }
   if(ctx!==contextVersion||hash!==location.hash){cleanup();return}
   el.style.setProperty('--odm-accent',inkFrom(img));
   brand.append(mk('div','odm-company-name',o.societe||'Société non renseignée'));
   title.append(mk('div','odm-kicker','DOCUMENT DE SITE'),mk('h1','odm-h1','Ordre de mission'));
   head.append(brand,title);el.append(head);
   const meta=mk('section','odm-meta');
   for(const [name,value] of [['Site',o.site],['Adresse du site',o.adresse],['Référent du site',o.referent]]){const d=mk('div','odm-meta-item');d.append(mk('p','odm-meta-label',name),mk('p','odm-meta-value',value||'Non renseigné'));meta.append(d)}
   el.append(meta);
   const body=mk('div','odm-panels');
   for(const [i,heading,sub,value] of [[1,'Consignes à suivre','Ce qui est attendu sur le site',o.consignes],[2,'Interdictions','Ce qui n’est pas autorisé sur ce site',o.interdictions]]){
    const sec=mk('section',`odm-panel odm-panel-${i}`),bar=mk('header','odm-panel-head'),caption=mk('div','odm-panel-titles');
    caption.append(mk('h2','odm-h2',heading),mk('p','odm-subtitle',sub));bar.append(mk('span','odm-num','0'+i),caption);sec.append(bar);
    const content=mk('div','odm-content');
    const saved=String(value||'');
    if(saved.trim())for(const row of saved.replace(/\r\n?/g,'\n').split('\n'))content.append(mk('p',row?'odm-line':'odm-line odm-blank',row||' '));
    else content.append(mk('p','odm-line odm-empty','Aucun texte renseigné pour ce site.'));
    sec.append(content);body.append(sec);
   }
   el.append(body);
   const foot=mk('footer','odm-footer'),ident=mk('div','odm-footer-identity');
   ident.append(mk('strong','odm-entity',o.societe||'Société non renseignée'));
   if(o.societe_adresse)ident.append(mk('span','odm-legal-item',o.societe_adresse));
   if(o.siret)ident.append(mk('span','odm-legal-item','SIRET : '+o.siret));
   foot.append(ident,mk('p','odm-foot-authority',o.autorisation?'Autorisation administrative d’exercice : '+o.autorisation:'Autorisation administrative d’exercice non renseignée. À compléter avant diffusion.'),mk('p','odm-foot-law','Art. L. 612-14 du Code de la sécurité intérieure : L’autorisation d’exercice ne confère aucune prérogative de puissance publique à l’entreprise ou aux personnes qui en bénéficient.'));
   el.append(foot);document.body.append(el);window.addEventListener('afterprint',cleanup,{once:true});window.print();
  }catch(err){cleanup();toast('Impossible de préparer le PDF. Réessayez.');}
 }
 const app={sb,S,route,view:()=>$app,oldRoutes:{planning:routes['#/planning'],pointage:routes['#/pointage'],agent:routes['#/agent']},render,context:()=>contextVersion,page,printOrder};
 const bridge=terrain(app,cfg);if(!bridge)return;
 if(S.user)render();
 sb.auth.onAuthStateChange(evt=>{if(evt==='SIGNED_IN'||evt==='INITIAL_SESSION')setTimeout(()=>bridge.markFirst(),250)});
})();

(()=>{
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const dataDay=s=>new Date(`${s}T12:00:00Z`);
const dayStr=d=>d.toISOString().slice(0,10);
const plus=(d,n)=>new Date(+d+n*864e5);
function siteDay(d=new Date(),tz='Europe/Paris'){const vals=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:tz}).formatToParts(d).map(p=>[p.type,p.value]));return `${vals.year}-${vals.month}-${vals.day}`;}
const human=(s,opts)=>new Intl.DateTimeFormat('fr-FR',{...opts,timeZone:'UTC'}).format(dataDay(s));
const dayLong=s=>human(s,{weekday:'long',day:'numeric',month:'long'});
const short=s=>human(s,{day:'numeric',month:'short'});
const weekShort=s=>human(s,{weekday:'short'}).replace('.','');
const stamp=t=>t?.slice(0,5)||null;
const time=(a,b)=>a&&b?`${stamp(a)} → ${stamp(b)}`:'Horaires à vérifier';
const byTime=(a,b)=>(a.date+(a.start||'')).localeCompare(b.date+(b.start||''))||(a.siteName||'').localeCompare(b.siteName||'','fr');
const periodNames={jour:'Jour',semaine:'Semaine',mois:'Mois'};
const codes=['jour','semaine','mois'];
const months=(d,inc)=>{const m=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+inc,1,12)),limit=new Date(Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,0,12)).getUTCDate();m.setUTCDate(Math.min(d.getUTCDate(),limit));return m};
function bounds(s){const d=dataDay(s.date);if(s.mode==='mois')return [dayStr(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,12))),dayStr(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0,12)))];if(s.mode==='semaine'){const m=plus(d,-(d.getUTCDay()+6)%7);return [dayStr(m),dayStr(plus(m,6))]}return [s.date,s.date];}
function clean(raw,role,current){const d=raw?.date;const p=DATE.test(d||'')&&Number.isFinite(+dataDay(d))&&dayStr(dataDay(d))===d?d:current;return {date:p,mode:codes.includes(raw?.mode)?raw.mode:'jour',site:role==='dirigeant'?String(raw?.site||''):'',agent:role==='dirigeant'?String(raw?.agent||''):'',focus:raw?.focus===true};}
function scoped(data,actor,b){const {role,company,agentId}=actor;return (data||[]).filter(r=>r.company===company&&Boolean(r.id)&&DATE.test(r.date)&&r.date>=b[0]&&r.date<=b[1]&&(role==='dirigeant'||(r.people||[]).some(p=>p.id===agentId))).map(r=>role==='dirigeant'?r:{...r,people:(r.people||[]).filter(p=>p.id===agentId)}).sort(byTime);}
function createPlanner(root,adapter){
 const actor=()=>adapter.actor();const now=()=>adapter.today();let serial=0,shownTip=null;
 function clearTip(){shownTip?.remove();shownTip=null;}
 function tip(anchor,r,a,mode){
  clearTip();const box=el('section',null,'plx-preview '+(mode==='touch'?'plx-preview-touch':''));box.setAttribute('role','dialog');box.setAttribute('aria-label','Aperçu de la mission');
  const top=el('div',null,'plx-preview-head'),close=button('×',()=>{clearTip();if(mode==='keyboard')anchor.focus()},'plx-preview-close');close.setAttribute('aria-label','Fermer l’aperçu');add(top,el('span','APERÇU DE LA MISSION','plx-kicker'),close);add(box,top,el('h2',r.siteName||'Mission sans site'),el('p',dayLong(r.date)+' · '+time(r.start,r.end),'plx-preview-meta'));
  if(r.qual)add(box,el('p',r.qual,'plx-preview-meta'));
  if(a.role==='dirigeant'){
   const l=el('ul',null,'plx-preview-team');for(const x of r.people||[])add(l,el('li',(x.name||'Agent affecté')+((x.start||x.end)?' · '+time(x.start||r.start,x.end||r.end):'')));add(box,el('h3','Agents affectés'),l.children.length?l:el('p','Sans agent affecté','plx-unassigned'));
  }else add(box,el('p','Votre vacation. Aucun planning d’un autre agent.','plx-preview-meta'));
  const open=link('Ouvrir la fiche complète',`#/planning-premium-detail/${encodeURIComponent(r.id)}`,'plx-card-open');open.onclick=()=>remember(a,r.id);add(box,open);
  const parent=root().querySelector('.plx');if(!parent)return;parent.append(box);shownTip=box;
  if(mode!=='touch'&&innerWidth>=750){requestAnimationFrame(()=>{if(shownTip!==box)return;const z=anchor.getBoundingClientRect();const left=Math.max(12,Math.min(innerWidth-box.offsetWidth-12,z.right+8));const top=Math.max(12,Math.min(innerHeight-box.offsetHeight-12,z.top));box.style.left=`${left}px`;box.style.top=`${top}px`;});}
  if(mode==='keyboard')close.focus();
  return box;
 }
 function remember(a,id){try{sessionStorage.setItem(key(a)+':retour',JSON.stringify({id,y:window.scrollY}))}catch{}}
 function previewGestures(elm,r,a){
  let timer,hide,anchorPos,held=false;const cancel=()=>{clearTimeout(timer);anchorPos=null;};
  {elm.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse'&&e.pointerType!=='pen')return;clearTimeout(hide);timer=setTimeout(()=>{const p=tip(elm,r,a,'hover');p?.addEventListener('pointerenter',()=>clearTimeout(hide));p?.addEventListener('pointerleave',()=>{hide=setTimeout(()=>{if(shownTip===p)clearTip()},240)});},240);});elm.addEventListener('pointerleave',e=>{if(e.pointerType==='touch')return;clearTimeout(timer);const p=shownTip;hide=setTimeout(()=>{if(shownTip===p)clearTip()},360);});}
  elm.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||e.target.closest('.plx-peek'))return;held=false;anchorPos=[e.clientX,e.clientY];clearTimeout(timer);timer=setTimeout(()=>{held=true;tip(elm,r,a,'touch')},480);});
  elm.addEventListener('pointermove',e=>{if(anchorPos&&Math.hypot(e.clientX-anchorPos[0],e.clientY-anchorPos[1])>10)cancel()});
  elm.addEventListener('pointercancel',cancel);elm.addEventListener('pointerup',cancel);
  elm.addEventListener('contextmenu',e=>{if(held||anchorPos)e.preventDefault()});
  elm.addEventListener('click',e=>{if(held){e.preventDefault();e.stopImmediatePropagation();held=false;}},true);
 }
 window.addEventListener('keydown',e=>{if(e.key==='Escape')clearTip()});window.addEventListener('hashchange',clearTip);
 const el=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt!==null&&txt!==undefined)a.textContent=txt;if(cls)a.className=cls;return a};
 const add=(p,...children)=>{p.append(...children);return p};
 const button=(label,fn,cls='plx-button')=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
 const link=(label,href,cls='plx-button')=>{const a=el('a',label,cls);a.href=href;return a};
 const key=({company,user,role})=>`abd-plx:${user}:${company}:${role}`;
 function state(){const a=actor();try{return clean(JSON.parse(sessionStorage.getItem(key(a))),a.role,now())}catch{return clean(null,a.role,now())}}
 function save(s){try{sessionStorage.setItem(key(actor()),JSON.stringify(s))}catch{}}
 function switchTo(s,patch){const t=clean({...s,...patch},actor().role,now());save(t);paint();}
 function planningMenu(){const b=button('Menu',openAppMenu,'menu-btn plx-menu-button');b.setAttribute('aria-label','Ouvrir le menu');return b;}
 function hero(a){const tag=a.role==='dirigeant'?'ESPACE SOCIÉTÉ':'ESPACE AGENT';const h=el('header',null,'plx-hero');add(h,planningMenu(),el('div',tag,'plx-kicker'),el('h1',a.role==='dirigeant'?'Planning de l’équipe':'Mon planning'),el('p',a.role==='dirigeant'?'Missions, horaires et équipe affectée.':'Vos vacations et leurs consignes.','plx-sub'));return h}
 function roleMsg(a,s){if(a.role==='dirigeant')return null;if(s.date>now().slice(0,7)+'-31')return el('p','Les affectations des mois à venir ne sont pas accessibles dans l’espace Agent actuel.','plx-note');return null}
 function missionCard(r,a,compact=false){const people=(r.people||[]),piece=el('article',null,'plx-card'+(compact?' plx-card-small':'')),timeLine=el('div',time(r.start,r.end),'plx-clock');
  if(r.start&&r.end&&r.end<r.start)timeLine.append(el('span','Fin le lendemain','plx-next'));
  const open=link('Ouvrir le détail',`#/planning-premium-detail/${encodeURIComponent(r.id)}`,'plx-card-open');open.dataset.mission=r.id;open.onclick=()=>remember(a,r.id);open.setAttribute('aria-label',`${r.siteName||'Mission sans site'}, ${time(r.start,r.end)} : ouvrir le détail`);
  const peek=button('Aperçu',()=>tip(peek,r,a,'keyboard'),'plx-peek');peek.setAttribute('aria-label','Aperçu : '+(r.siteName||'Mission sans site'));add(piece,timeLine,el('h3',r.siteName||'Mission sans site'),add(el('div',null,'plx-card-actions'),open,peek));previewGestures(piece,r,a);piece.onclick=e=>{if(!e.target.closest('a,button'))open.click()};
  if(a.role==='dirigeant'){
   const p=el('ul',null,'plx-people');for(const x of people){const li=el('li');add(li,el('span',x.name||'Agent affecté'));if(x.start||x.end)add(li,el('small',time(x.start||r.start,x.end||r.end)));add(p,li)}
   add(piece,people.length?p:el('span','Sans agent affecté','plx-unassigned'));
  }else if(r.qual)add(piece,el('p',r.qual,'plx-sub'));
  return piece;
 }
 function rangeText(s,range){if(s.mode==='mois')return human(s.date,{month:'long',year:'numeric'});if(s.mode==='semaine')return `Du ${short(range[0])} au ${short(range[1])}`;return dayLong(s.date);}
 function chips(rows,a){const bar=el('div',null,'plx-stats');const addChip=(value,label,cls)=>add(bar,add(el('div',null,'plx-stat'+(cls?' '+cls:'')),el('strong',String(value)),el('span',label)));addChip(rows.length,a.role==='dirigeant'?'missions affichées':'vacations affichées');
  if(a.role==='dirigeant'){addChip(new Set(rows.flatMap(r=>r.people||[]).map(x=>x.id)).size,'agents affectés');addChip(rows.filter(r=>!r.people?.length).length,'sans affectation','plx-attention');}
  else addChip(new Set(rows.map(r=>r.site).filter(Boolean)).size,'sites');return bar;
 }
 function filterBox(s,rows){const filter=el('div',null,'plx-filters');const opts=(label,k,map)=>{const lab=el('label',label),box=el('select');box.setAttribute('aria-label',label);const all=el('option',k==='agent'?'Tous':'Tous les sites');all.value='';box.append(all);if(s[k]&&!map.has(s[k]))map.set(s[k],k==='agent'?'Agent filtré (hors période)':'Site filtré (hors période)');for(const [v,n] of [...map].sort((x,y)=>x[1].localeCompare(y[1],'fr'))){if(!v)continue;const o=el('option',n);o.value=v;box.append(o)}box.value=s[k];box.onchange=()=>switchTo(s,{[k]:box.value,focus:false});return add(lab,box);};
  const sites=new Map(rows.filter(r=>r.site).map(r=>[r.site,r.siteName||'Site sans nom']));const team=new Map(rows.flatMap(r=>r.people||[]).filter(p=>p.id).map(p=>[p.id,p.name||'Agent affecté']));
  return add(filter,opts('Site','site',sites),opts('Agent','agent',team),(s.site||s.agent)?button('Effacer les filtres',()=>switchTo(s,{site:'',agent:'',focus:false})):el('span'));
 }
 function monthSites(rows){
  const sites=new Map();for(const r of rows)if(r.site&&r.siteName&&!sites.has(r.site))sites.set(r.site,{name:r.siteName,color:r.siteColor||''});
  return new Map([...sites].sort((x,y)=>x[1].name.localeCompare(y[1].name,'fr')||String(x[0]).localeCompare(String(y[0]))).map(([id,x],i)=>[id,{...x,mark:String(i+1)}]));
 }
 function siteMark(site){const mark=el('span',site.mark,'plx-site-mark');mark.setAttribute('aria-hidden','true');if(site.color)mark.style.setProperty('--plx-site-color',site.color);return mark;}
 function monthLegend(sites){
  const out=el('section',null,'plx-site-legend');const title=el('h2','Légende des sites');title.id='plx-month-site-legend';out.setAttribute('aria-labelledby',title.id);add(out,title,el('p','Les chiffres dans la grille repèrent les sites de vos vacations affichées.'));
  const list=el('ul',null,'plx-site-legend-list');for(const x of sites.values()){const row=el('li');add(row,siteMark(x),el('span',x.mark+' · '+x.name+(x.color?'':' (sans couleur définie)')));list.append(row);}return add(out,list);
 }
 function calendar(s,range,grouped,a,sites){const grid=el('div',null,'plx-period-grid '+(s.mode==='semaine'?'plx-week':'plx-month'));grid.setAttribute('aria-label',s.mode==='semaine'?'Jours de la semaine':'Calendrier du mois');
  if(s.mode==='mois'){for(const v of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])add(grid,el('span',v,'plx-weekday'));for(let j=0;j<(dataDay(range[0]).getUTCDay()+6)%7;j++)add(grid,el('span',null,'plx-spacer'));}
  for(let d=dataDay(range[0]);dayStr(d)<=range[1];d=plus(d,1)){const day=dayStr(d),rs=grouped.get(day)||[],yes=s.date===day&&s.focus;
   const b=button('',()=>switchTo(s,{date:day,focus:!yes}),'plx-day');b.setAttribute('aria-pressed',String(yes));const daySites=sites?[...new Set(rs.map(r=>r.site))].map(id=>sites.get(id)).filter(Boolean).sort((x,y)=>Number(x.mark)-Number(y.mark)):[];b.setAttribute('aria-label',`${dayLong(day)} : ${rs.length} ${rs.length>1?'missions':'mission'}${daySites.length?' · '+daySites.map(x=>x.name).join(', '):''}`);if(day===now())b.classList.add('plx-today');
   if(s.mode==='semaine')add(b,el('small',weekShort(day),'plx-weekday'));add(b,el('strong',String(d.getUTCDate())));if(rs.length)add(b,el('small',String(rs.length),'plx-count'));if(daySites.length){const marks=el('span',null,'plx-site-marks');for(const x of daySites)add(marks,siteMark(x));add(b,marks);}const cell=add(el('div',null,'plx-cal-cell'),b);if(s.mode==='mois'&&rs.length){const minis=el('div',null,'plx-mini-stack');for(const v of rs.slice(0,2)){const mini=link(v.siteName||'Mission sans site',`#/planning-premium-detail/${encodeURIComponent(v.id)}`,'plx-mini');mini.onclick=()=>remember(a,v.id);previewGestures(mini,v,a);add(mini,el('small',time(v.start,v.end)));add(minis,mini)}if(rs.length>2)add(minis,el('span',`+ ${rs.length-2} autre${rs.length>3?'s':''}`,'plx-note'));add(cell,minis)}add(grid,cell);
  }return grid;
 }
 function scopeKey(){const a=actor();return [a.user,a.company,a.role,adapter.version?.()];}
 const same=k=>k.every((v,i)=>v===scopeKey()[i]);
 async function paint(){clearTip();const n=++serial,a=actor(),snap=scopeKey(),s=state(),range=bounds(s);const shell=el('section',null,'plx');if(!['agent','dirigeant'].includes(a.role)||!a.company)return root().replaceChildren(el('p','Planning indisponible.'));
  const nav=el('div',null,'plx-modes');nav.setAttribute('aria-label','Période du planning');for(const p of codes){const b=button(periodNames[p],()=>switchTo(s,{mode:p,focus:false}),'plx-mode');b.setAttribute('aria-pressed',String(s.mode===p));add(nav,b)}
  const dateBar=el('div',null,'plx-datebar'),dd=el('input');dd.type='date';dd.value=s.date;dd.setAttribute('aria-label','Choisir une date');dd.onchange=()=>{if(dd.value)switchTo(s,{date:dd.value,focus:false})};const picker=add(el('label',null,'plx-picker'),el('span',s.date.split('-').reverse().join('/')+' · Date'),dd);const step=i=>switchTo(s,{date:dayStr(s.mode==='mois'?months(dataDay(s.date),i):plus(dataDay(s.date),i*(s.mode==='semaine'?7:1))),focus:false});
  add(dateBar,button('‹',()=>step(-1),'plx-arrow'),add(el('div'),el('h2',rangeText(s,range)),picker),button('›',()=>step(1),'plx-arrow'));dateBar.firstChild.setAttribute('aria-label','Période précédente');dateBar.lastChild.setAttribute('aria-label','Période suivante');
  const toToday=button('Aujourd’hui',()=>switchTo(s,{date:now(),focus:false}),'plx-button plx-reset');const controls=add(el('div',null,'plx-controls'),nav,dateBar,toToday);const hold=el('p','Chargement du planning…','plx-note');hold.setAttribute('role','status');add(shell,hero(a),controls,el('p','Mode Mission · détail au toucher, aperçu par appui long ou au survol.','plx-gesture-note'),hold);root().replaceChildren(shell);
  try{const items=await adapter.list(a,range);if(n!==serial||!same(snap))return;const rows=scoped(items,a,range);hold.remove();const m=roleMsg(a,s);if(m)add(shell,m);if(a.role==='dirigeant')add(shell,filterBox(s,rows));
   const shown=rows.filter(r=>(!s.site||r.site===s.site)&&(!s.agent||r.people?.some(x=>x.id===s.agent)));add(shell,chips(shown,a));const grouped=new Map();for(const r of shown){if(!grouped.has(r.date))grouped.set(r.date,[]);grouped.get(r.date).push(r)}
   const sites=s.mode==='mois'&&a.role==='agent'?monthSites(shown):null;
   if(s.mode!=='jour'){add(shell,calendar(s,range,grouped,a,sites));if(s.focus)add(shell,button('Voir toute la période',()=>switchTo(s,{focus:false}),'plx-button plx-reset'));}
   const displayed=(s.focus||s.mode==='jour')?[[s.date,grouped.get(s.date)||[]]]:[...grouped];const list=el('div',null,'plx-list');if(!displayed.length)add(list,el('p','Aucune mission à afficher pour ces filtres et cette période.','plx-note'));
   for(const [d,rs] of displayed){const block=el('section',null,'plx-date-cluster');add(block,el('h2',dayLong(d)));if(!rs.length)add(block,el('p','Aucune mission à cette date.','plx-note'));else{const stack=el('div',null,'plx-cards');for(const r of rs)add(stack,missionCard(r,a));add(block,stack)}add(list,block)}add(shell,list);if(sites?.size)add(shell,monthLegend(sites));if(adapter.footer){const f=adapter.footer(a);if(f)add(shell,f)}
   try{const r=JSON.parse(sessionStorage.getItem(key(a)+':retour'));if(r){sessionStorage.removeItem(key(a)+':retour');const target=[...shell.querySelectorAll('[data-mission]')].find(x=>x.dataset.mission===r.id);requestAnimationFrame(()=>{if(n===serial&&same(snap)){target?.focus({preventScroll:true});window.scrollTo(0,r.y)}});}}catch{}
  }catch{if(n===serial&&same(snap))hold.textContent='Le planning n’a pas pu être chargé. Réessayez.';}
 }
 async function detail(id){const n=++serial,a=actor(),snap=scopeKey(),s=state(),shell=el('section',null,'plx');const back=link('‹ Retour au planning','#/planning','plx-button plx-back');add(shell,add(el('div',null,'plx-detail-nav'),back,planningMenu()),el('h1','Détail de la vacation'));root().replaceChildren(shell);
  try{const range=bounds(s);const result=scoped(await adapter.list(a,range),a,range).find(r=>r.id===id);if(n!==serial||!same(snap))return;if(!result){add(shell,el('p','Mission introuvable ou hors de cette période.','plx-note'));return;}
   add(shell,el('p',dayLong(result.date),'plx-detail-date'),missionCard(result,a));const hidden=shell.querySelector('.plx-card-actions');hidden?.remove();if(a.role==='dirigeant')add(shell,link('Ouvrir la fiche de mission','#/mission/'+encodeURIComponent(id),'plx-button'));
   else if(await adapter.fieldEnabled?.(a)){if(n!==serial||!same(snap))return;add(shell,link('Lire l’ordre de mission et pointer','#/terrain/'+encodeURIComponent(id),'plx-button'));}
   else{add(shell,el('p','Les fonctions de pointage et ordre de mission restent dans leur espace actuel.','plx-note'));}
  }catch{if(n===serial&&same(snap))add(shell,el('p','Impossible de charger cette mission.','plx-note'));}
 }
 return {paint,detail};
}

async function listManagement(sb,a,[start,end]){
 const all=[];const size=200,dir=a.role==='dirigeant';
 if(!a.company||(!dir&&!a.agentId))return all;
 for(let offset=0;offset<10000;offset+=size){
  const q=dir?sb.from('missions').select('id,societe_id,date,site_id,heure_debut,heure_fin,qualification,sites(nom,societe_id),mission_agents(id,agent_id,heure_debut,heure_fin,agents(id,nom,prenom,societe_id,type,societe_nom))').eq('societe_id',a.company).gte('date',start).lte('date',end).order('date').order('id'):
  sb.from('mission_agents').select('id,agent_id,heure_debut,heure_fin,missions!inner(id,societe_id,date,site_id,heure_debut,heure_fin,qualification,sites(nom,societe_id,couleur))').eq('agent_id',a.agentId).eq('missions.societe_id',a.company).gte('missions.date',start).lte('missions.date',end).order('id');
  const r=await q.range(offset,offset+size-1);if(r.error||!Array.isArray(r.data))throw Error('Planning indisponible.');
  for(const x of r.data){const m=dir?x:x.missions;if(!m||m.societe_id!==a.company||(!dir&&x.agent_id!==a.agentId))continue;
   const persons=dir?(m.mission_agents||[]).filter(v=>v.agents?.societe_id===a.company&&v.agents?.id===v.agent_id).map(v=>({id:v.agent_id,name:v.agents.type==='sous_traitant'&&v.agents.societe_nom?v.agents.societe_nom:[v.agents.prenom,v.agents.nom].filter(Boolean).join(' '),start:v.heure_debut,end:v.heure_fin})):[{id:a.agentId}];
   all.push({id:m.id,company:m.societe_id,date:m.date,site:m.site_id,siteName:m.sites?.societe_id===a.company?m.sites.nom:null,siteColor:!dir&&m.sites?.societe_id===a.company&&/^#[0-9a-f]{6}$/i.test(m.sites.couleur||'')?m.sites.couleur:'',qual:m.qualification,start:dir?m.heure_debut:x.heure_debut||m.heure_debut,end:dir?m.heure_fin:x.heure_fin||m.heure_fin,people:persons});
  }
  if(r.data.length<size)return all;
 }
 throw Error('Trop de lignes sur cette période.');
}

;(() => {
 const defaultRoute=routes['#/planning'];
 if(typeof defaultRoute!=='function')return;
 const flag=window.ABD_PLANNING_PREMIUM_CANDIDATE;
 if(!flag?.enabled)return;
 const allowed=async a=>{if(!a.company)return false;const {data,error}=await sb.rpc('abd_terrain_actif',{p_societe:a.company});if(error)throw Error('Impossible de vérifier l’accès au Planning.');return data===true;};
 const actor=()=>({user:S.user?.id,company:S.societe?.id,role:S.role,agentId:S.agent?.id});
 const planner=createPlanner(()=>$app,{actor,version:()=>`${contextVersion}:${location.hash}`,today:()=>siteDay(),list:(a,d)=>listManagement(sb,a,d),fieldEnabled:a=>flag.terrain?allowed(a):false,footer:a=>{
  const foot=document.createElement('footer');foot.className='plx-controls';const options=[['Affichage classique','#/planning-classique']];if(a.role==='dirigeant')options.push(['Vue par site','#/planning-sites-consultation'],['Nouvelle mission','#/mission/new'],['Pointage et ordres de mission','#/terrain-sites'],['Invitations Agent','#/terrain-invitations'],['Signalements','#/terrain-exceptions']);for(const [title,href] of options){const x=document.createElement('a');x.href=href;x.textContent=title;x.className='plx-button';foot.append(x)}
  const nav=document.createElement('div');nav.innerHTML=bottombar('#/planning');foot.append(nav);return foot;
 }});
 route('#/planning',async x=>{const a=actor(),start=contextVersion,h=location.hash;if(!['agent','dirigeant'].includes(a.role))return defaultRoute(x);const yes=await allowed(a);if(start!==contextVersion||h!==location.hash)return;if(!yes)return defaultRoute(x);return planner.paint()});
 route('#/planning-classique',async x=>defaultRoute(x));
 route('#/planning-premium-detail',async x=>planner.detail(x));
})();

})();
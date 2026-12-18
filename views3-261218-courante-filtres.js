/* ABD 360 - fiche agent, main courante, pointage */

route('#/agent-new', async () => {
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Nouvel agent','')+
  '<div class="lbl">Nom</div><input id="an-nom" class="input" placeholder="Nom">'+
  '<div class="lbl">Prénom</div><input id="an-prenom" class="input" placeholder="Prénom">'+
  '<div class="lbl">Téléphone</div><input id="an-tel" class="input" type="tel" placeholder="06 …">'+
  '<div class="lbl">N° carte professionnelle (CNAPS)</div><input id="an-carte" class="input" placeholder="CAR-…-AAAA-MM-JJ-…">'+
  '<p class="small mut" style="margin:4px 18px">La date d\'expiration lue dans le n° est une date <b>calculée</b> : elle devient bloquante seulement après vérification sur le scan.</p>'+
  '<button class="btn" id="an-save">Créer la fiche</button>'+bottombar('#/agents');
  document.getElementById('an-save').onclick = async () => {
    const nom=document.getElementById('an-nom').value.trim(), prenom=document.getElementById('an-prenom').value.trim();
    if(!nom){ toast('Nom requis'); return; }
    const carte=document.getElementById('an-carte').value.trim();
    let exp=null;
    const m=carte.match(/(20\d\d)-(\d\d)-(\d\d)/);
    if(m) exp=m[0];
    const { error } = await sb.from('agents').insert({ societe_id: S.societe.id, nom, prenom,
      telephone: document.getElementById('an-tel').value.trim(),
      carte_pro_numero: carte||null, carte_pro_expiration: exp, carte_pro_statut: exp?'calculee':'a_confirmer' });
    if(error){ toast('Erreur : '+error.message); return; }
    await logJournal('agent_cree', { nom, prenom });
    toast('Fiche créée'); location.hash='#/agents';
  };
});

route('#/agent', async (id) => {
  id=(id||'').split('?')[0];
  const { data: a } = await sb.from('agents').select('*').eq('id', id).maybeSingle();
  if(!a){ toast('Agent introuvable'); location.hash='#/agents'; return; }
  const { data: docs } = await sb.from('documents').select('*').eq('agent_id', id).order('created_at', {ascending:false});
  const { data: contrats } = await sb.from('contrats').select('*').eq('agent_id', id).order('created_at', {ascending:false});
  const { data: pt } = await sb.from('pointages').select('*').eq('agent_id', id).order('ts', {ascending:false}).limit(10);
  const bl = bloque(a);
  const isDir = S.role==='dirigeant'||S.role==='superadmin';
  let html = '<div class="band">ABD 360 Management</div>'+
    '<div class="hdr"><div style="width:38px;height:38px;border-radius:14px;background:radial-gradient(circle at 30% 30%,#f7e7b8,#d8b46a 55%,#9c7c36);display:flex;align-items:center;justify-content:center;font-weight:800;color:#0a1a33;font-size:13px">'+initAgent(a)+'</div>'+
    '<div><h1>'+esc(dispAgent(a))+badgeST(a)+'</h1><p>'+esc(isST(a)?(a.nom+' · sous-traitance'):(a.type_contrat||'Agent de sécurité'))+(a.date_debut_contrat?' · depuis '+fmtD(a.date_debut_contrat):'')+'</p></div></div>';
  if(isDir){
    const now = new Date();
    const m0 = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    const m1 = iso(new Date(now.getFullYear(), now.getMonth()+1, 0));
    const { data: mas } = await sb.from('mission_agents').select('heure_debut, heure_fin, missions!inner(date, societe_id)').eq('agent_id', id).eq('missions.societe_id', S.societe.id).gte('missions.date', m0).lte('missions.date', m1);
    const stt = statsMois(mas||[]);
    const moisNom = now.toLocaleDateString('fr-FR',{month:'long', year:'numeric'});
    const stat = (v,l)=>'<div style="flex:1;min-width:64px;text-align:center"><p style="font-size:20px;font-weight:700;color:#f3dca0;margin:0">'+v+'</p><p class="small mut" style="margin:2px 0 0">'+l+'</p></div>';
    html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Activité prévue · '+moisNom+'</p>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap">'+stat(stt.h,'heures prévues')+stat(stt.j,'jours')+stat(stt.hn,'dont nuit (h)')+stat(stt.hd,'dimanche (h)')+'</div>'+
      '<p class="small mut" style="margin-top:8px">Heures prévues, calculées depuis le planning (missions affectées) : ce ne sont pas des heures effectuées. Nuit : 21 h – 6 h.</p>'+
      '<button class="btn" style="margin-top:10px" onclick="location.hash=\'#/planning-pdf/'+a.id+'\'">Planning du mois à imprimer (PDF)</button></div>';
  }
  if(bl.length) html += '<div class="blockcard"><p style="font-size:13px;font-weight:700;color:#ff9d8a">⛔ Planification bloquée</p><p class="small" style="color:#e8b7ac;margin-top:2px">'+esc(bl.join(' · '))+'</p></div>';
  html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Documents &amp; habilitations</p><table class="t">'+
    '<tr><td>Carte professionnelle</td><td class="mut small">'+esc(a.carte_pro_numero||'—')+'</td><td style="text-align:right">'+badgeDoc(a.carte_pro_expiration, a.carte_pro_statut)+'</td></tr>'+
    '<tr><td>SST</td><td class="mut small">recyclage</td><td style="text-align:right">'+badgeDoc(a.sst_expiration, a.sst_statut)+'</td></tr>'+
    (docs||[]).map(d=>'<tr><td>'+esc(d.type)+'</td><td class="mut small">'+esc(d.nom||'')+'</td><td style="text-align:right">'+badgeDoc(d.expiration,'verifiee')+'</td></tr>').join('')+
    '</table>'+
    (isDir?'<p class="small mut" style="margin-top:8px">Expiration lue dans le n° CNAPS, puis vérifiée sur le scan · alertes J-60 / J-30</p>':'')+
    (isDir?'<button class="btn2" style="margin:10px 0 0" onclick="docMarkVerified(\''+a.id+'\')">J\'ai vérifié les scans (dates confirmées)</button>':'')+
    '</div>';
  if(isST(a)) html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Documents de la société</p><p class="small mut">Contrats, devis, factures, Kbis, assurances : ajout et suppression libres dans le coffre.</p><button class="btn2" style="margin-top:8px" onclick="location.hash=\'#/coffre/SousTraitants/'+a.id+'\'">Ouvrir le dossier '+esc(a.societe_nom||'')+'</button></div>';
  if(isDir && !isST(a)) html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Accès à l\'application</p>'+
    (a.membre_id ? '<p class="small">Un compte est lié à cette fiche. L\'agent se connecte avec son email.</p>' :
    '<p class="small mut">L\'agent reçoit un email pour choisir son mot de passe. Il voit alors son planning, ses documents et dépose ses pièces.</p>'+
    '<div class="lbl">Email de l\'agent</div><input id="ag-mail" class="input" type="email" maxlength="254" autocomplete="off">'+
    '<div class="lbl">Téléphone</div><input id="ag-tel" class="input" type="tel" maxlength="20" autocomplete="off">'+
    '<button class="btn" id="ag-access" style="margin-top:10px">Créer l\'accès et envoyer le lien</button>')+'</div>';
  html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Contrats &amp; plannings</p>'+
    ((contrats||[]).map(c=>'<p style="font-size:12px;padding:3px 0">'+esc(c.type||'Contrat')+' · '+esc(c.statut)+'</p>').join('')||'<p class="small mut">Aucun contrat rangé</p>')+
    '<p class="small mut" style="margin-top:6px">Chaque document généré ou importé se range ici automatiquement.</p></div>';
  html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Derniers pointages</p>'+
    ((pt||[]).map(p=>'<p style="font-size:12px;padding:3px 0">'+(p.type==='prise'?'▶ Prise':'■ Fin')+' · '+fmtDT(p.ts)+(p.lat?' · GPS ✓':'')+'</p>').join('')||'<p class="small mut">Aucun pointage</p>')+'</div>';
  html += bottombar('#/agents');
  $app.innerHTML = html;
  const accBtn = document.getElementById('ag-access');
  if(accBtn) accBtn.onclick = async () => {
    const mail = document.getElementById('ag-mail').value.trim().toLowerCase();
    const tel = document.getElementById('ag-tel').value.trim();
    if(!mail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)){ toast('Adresse email valide requise'); return; }
    accBtn.disabled = true;
    try{
      const pw = crypto.randomUUID()+'Aa1!';
      const sb2 = window.supabase.createClient(SBU, SBK, { auth:{ persistSession:false } });
      const { data:su, error:se } = await sb2.auth.signUp({ email:mail, password:pw });
      if(se || !su.user){ toast(se && se.message ? se.message : 'Création du compte impossible'); accBtn.disabled=false; return; }
      const { error:me } = await sb.from('membres').insert({ societe_id:S.societe.id, user_id:su.user.id, role:'agent', nom:a.nom, prenom:a.prenom, telephone:tel||a.telephone||null });
      if(me){ toast('Compte créé mais liaison impossible : '+me.message); accBtn.disabled=false; return; }
      const { data:mb } = await sb.from('membres').select('id').eq('user_id', su.user.id).maybeSingle();
      if(mb) await sb.from('agents').update({ membre_id: mb.id }).eq('id', a.id);
      await sb2.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname });
      await logJournal('acces_agent_cree', { agent_id:a.id, email:mail });
      toast('Accès créé : email envoyé à '+mail); render();
    }catch(e){ toast('Erreur : '+(e.message||e)); accBtn.disabled=false; }
  };
});
window.docMarkVerified = async (id) => {
  if(!confirm('Confirmer que les dates d\'expiration ont été vérifiées sur les scans ?')) return;
  await sb.from('agents').update({ carte_pro_statut:'verifiee', sst_statut:'verifiee' }).eq('id', id);
  await logJournal('documents_verifies', { agent_id: id });
  toast('Dates confirmées'); render();
};

/* --- Position ponctuelle vérifiée à chaque action, sans mise en cache --- */
const GPS_PLANNING_SCOPE='7c96cf1c10d807bdaccd80482759b3a1f881a3b2d2d9457873a9bc50e40117b8';
async function hasGpsPlanning(company) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(company));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')===GPS_PLANNING_SCOPE;
}
const GPS_NOTICE=' La position GPS dépend du planning et de la disponibilité du GPS.';
async function gpsNotice(){
  if(!S.societe?.id) return '';
  try { return await hasGpsPlanning(S.societe.id) ? GPS_NOTICE : ''; }
  catch { return GPS_NOTICE; }
}
async function gpsAtAction(){
  if(!S.user || !S.societe?.id || !navigator.geolocation) return null;
  const company=S.societe.id, agent=S.agent?.id, user=S.user.id;
  const unchanged=()=>S.user?.id===user && S.societe?.id===company && S.agent?.id===agent;
  const started=performance.now();
  try {
    const legacy=!(await hasGpsPlanning(company));
    if(!unchanged()) return null;
    let remaining=0;
    if(!legacy){
      if(!agent) return null;
      const { data, error }=await sb.rpc('abd_gps_at_action',{p_societe:company}).abortSignal(AbortSignal.timeout(3500));
      if(error || !unchanged() || data?.mode!=='planning') return null;
      remaining=Number(data.remaining_ms);
    }
    // Compter aussi le temps de la requête et garder une marge de passage à l'acte.
    const left=()=>legacy ? 6000 : remaining-(performance.now()-started)-250;
    if(!legacy && (!Number.isFinite(remaining) || left()<1)) return null;
    const pos=await new Promise(resolve=>navigator.geolocation.getCurrentPosition(
      p=>resolve(p.coords), ()=>resolve(null), {timeout:Math.min(6000,Math.floor(left()))}));
    return unchanged() && left()>0 ? pos : null;
  } catch { return null; }
}

/* --- main courante --- */
const MC_TYPES = [
  ['ronde','✔ Ronde effectuée'],['porte','🚪 Porte ouverte'],['alarme','🔔 Alarme'],
  ['personne','👤 Personne sur site'],['technique','🔧 Incident technique'],['autre','✍ Autre (texte libre)']
];
const mcEtat=key=>({key,day:'',site:'',type:'',page:0,at:null});
let mcArchives=mcEtat(''),mcGeneration=0;
const MC_FILTRES=Object.freeze([['ronde','Ronde effectuée'],['porte','Porte ouverte'],['alarme','Alarme'],['personne','Personne sur site'],['technique','Incident technique'],['autre','Autre'],['automatique','Pointage automatique']]);
function mcBorneParis(day,delta){
  const values=day.split('-').map(Number), wanted=Date.UTC(values[0],values[1]-1,values[2]+delta);
  const f=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  let guess=wanted;
  for(let i=0;i<3;i++){const t=Object.fromEntries(f.formatToParts(new Date(guess)).map(p=>[p.type,Number(p.value)]));const local=Date.UTC(t.year,t.month-1,t.day,t.hour,t.minute,t.second);if(local===wanted)return new Date(guess).toISOString();guess+=wanted-local;}
  throw Error('Date non prise en charge.');
}
route('#/courante', async () => {
  const mcScope=contextVersion, generation=++mcGeneration;
  const restActif=()=>generation===mcGeneration&&mcScope===contextVersion&&location.hash==='#/courante';
  if(window.ABD_TERRAIN_CANDIDATE?.enabled && S.role==='agent'&&S.societe?.id){const test=await sb.rpc('abd_courante_agent_ouvert',{p_societe:S.societe.id});if(!restActif())return;if(test.error||test.data!==true){$app.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Main courante','')+'<p class="card">'+(test.error?'Main courante indisponible. Réessayez.':'La Main courante est accessible pendant une vacation planifiée.')+'</p>'+bottombar('#/courante');return;}}
  const gpsCaption=await gpsNotice();
  const cap=S.role==='dirigeant'&&window.ABD_TERRAIN_CANDIDATE?.enabled&&S.societe?.id?await sb.rpc('abd_terrain_actif',{p_societe:S.societe.id}):null;if(!restActif())return;
  const dir=cap?.data===true&&!cap.error;const archiveKey=S.user?.id+':'+S.societe?.id;
  if(mcArchives.key!==archiveKey)mcArchives=mcEtat(archiveKey);
  const sel=dir?{...mcArchives}:mcEtat('');const pgSize=60;
  const siteRows=dir?await sb.from('sites').select('id,nom').eq('societe_id',S.societe.id).order('nom'):{data:[]};
  if(!restActif())return;
  if(sel.site&&!siteRows.error&&!(siteRows.data||[]).some(row=>row.id===sel.site)){mcArchives.site=sel.site='';mcArchives.page=sel.page=0;mcArchives.at=sel.at=null;}

  let q=sb.from('main_courante').select('id,societe_id,agent_id,site_id,ts,type,commentaire,lat,signataire,abd_pointage_id,abd_pointage_tz,agents(prenom, nom),sites(nom)').order('ts',{ascending:false}).order('id',{ascending:false}).range(sel.page*pgSize,sel.page*pgSize+pgSize);
  if(sel.at)q=q.lte('ts',sel.at);if(sel.day)q=q.gte('ts',mcBorneParis(sel.day,0)).lt('ts',mcBorneParis(sel.day,1));
  if(sel.site)q=q.eq('site_id',sel.site);
  if(sel.type==='automatique')q=q.not('abd_pointage_id','is',null);else if(sel.type)q=q.eq('type',sel.type);

  if(S.societe) q = q.eq('societe_id', S.societe.id);
  const { data: evts,error: mcError } = await q;
  if(!restActif())return;
  if(dir&&sel.page===0&&!mcArchives.at&&evts?.length)mcArchives.at=evts[0].ts;
  const plus=!!(evts?.length>pgSize);
  const rows = (evts||[]).slice(0,pgSize).map(e => {
    const d = new Date(e.ts);
    const auto=!!e.abd_pointage_id;
    let dateFmt={};if(auto&&e.abd_pointage_tz){try{new Intl.DateTimeFormat('fr-FR',{timeZone:e.abd_pointage_tz});dateFmt={timeZone:e.abd_pointage_tz};}catch{}}
    const lbl = (MC_TYPES.find(t=>t[0]===e.type)||['','information'])[1];
    return '<div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid #1d3460"><span style="color:#f3dca0;font-weight:700;font-size:14px;min-width:44px">'+
      d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',...dateFmt})+'</span><div><span class="badge b-info">'+esc(auto?'Pointage automatique':e.type)+'</span>'+
      '<p class="big" style="margin-top:4px;font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(e.commentaire||lbl)+'</p>'+
      '<p class="small mut" style="margin-top:2px">'+esc((e.agents&&[e.agents.prenom,e.agents.nom].filter(Boolean).join(' ')) || e.signataire || '')+(!auto&&e.lat?' · GPS ✓':'')+' · '+d.toLocaleDateString('fr-FR',dateFmt)+(e.sites?.nom?' · '+esc(e.sites.nom):'')+'</p></div></div>';
  }).join('');
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Main courante','registre horodaté, non modifiable')+(dir?'<section id="mc-archives" class="card" aria-label="Archives du registre"></section>':'')+
    '<div class="card" style="padding:12px">'+(mcError?'<p class="mut small" role="status">Main courante indisponible. Réessayez.</p>':(rows||'<p class="mut small">Aucun événement</p>'))+'</div>'+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Nouvel événement · un doigt suffit</p>'+
    '<div class="grid2" style="margin:0">'+MC_TYPES.map(t=>'<span class="evbtn" onclick="mcAdd(\''+t[0]+'\')">'+t[1]+'</span>').join('')+'</div>'+
    '<p class="small mut" style="margin-top:10px">'+(gpsCaption ? 'Heure, date et nom du signataire enregistrés automatiquement.'+gpsCaption : 'Heure, date, lieu (GPS) et nom du signataire enregistrés automatiquement.')+' Non modifiable après validation.</p></div>'+
    bottombar('#/courante');
  if(dir){
   const panel=document.getElementById('mc-archives');
   const add=(root,tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;root.append(n);return n};
   const heading=add(panel,'h2','Rechercher dans la main courante');heading.className='mc-filter-title';
   const form=add(panel,'form');form.className='mc-filter-form';
   const field=(labelText,tag,id)=>{const label=add(form,'label',labelText);const n=add(label,tag);n.id=id;n.className='input';return n;};
   const date=field('Date (heure de Paris)','input','mc-filtre-date');date.type='text';date.inputMode='numeric';date.placeholder='JJ/MM/AAAA';date.maxLength=10;date.autocomplete='off';date.value=sel.day?sel.day.split('-').reverse().join('/'):'',date.setAttribute('aria-describedby','mc-erreur-date');
   const site=field('Site','select','mc-filtre-site'),type=field('Type d’événement','select','mc-filtre-type');
   const option=(n,value,label)=>{const opt=add(n,'option',label);opt.value=value;};
   option(site,'','Tous les sites');for(const x of siteRows.data||[])option(site,x.id,x.nom);site.value=sel.site;
   if(siteRows.error){site.disabled=true;add(form,'p','Liste des sites indisponible. Les autres filtres restent utilisables.');}
   option(type,'','Tous les types');for(const [v,t] of MC_FILTRES)option(type,v,t);type.value=sel.type;
   const controls=add(form,'div');controls.className='mc-filter-actions';
   const button=(root,text,fn,enabled=true)=>{const b=add(root,'button',text);b.type='button';b.className='btn2';b.disabled=!enabled;b.onclick=fn;return b;};
   const submit=button(controls,'Rechercher',null);submit.type='submit';submit.className='btn';
   const dateErr=add(form,'p');dateErr.id='mc-erreur-date';dateErr.setAttribute('role','alert');dateErr.hidden=true;
   date.addEventListener('input',()=>{const d=date.value.replace(/\D/g,'').slice(0,8);date.value=[d.slice(0,2),d.slice(2,4),d.slice(4)].filter(Boolean).join('/');dateErr.hidden=true;date.removeAttribute('aria-invalid');});
   form.onsubmit=e=>{
    e.preventDefault();const value=date.value.trim(),p=/^(\d{2})\/(\d{2})\/(20\d{2})$/.exec(value);const isoDay=p?[p[3],p[2],p[1]].join('-'):'';
    if(value&&(!p||!Number.isFinite(Date.parse(isoDay))||new Date(isoDay+'T00:00:00Z').toISOString().slice(0,10)!==isoDay)){
     dateErr.textContent='Saisissez une date valide au format JJ/MM/AAAA.';dateErr.hidden=false;date.setAttribute('aria-invalid','true');date.focus();return;
    }
    mcArchives={...mcEtat(archiveKey),day:isoDay,site:site.disabled?sel.site:site.value,type:type.value};render();
   };
   button(controls,'Effacer les filtres',()=>{mcArchives=mcEtat(archiveKey);render()});
   const pages=add(panel,'div');pages.className='mc-filter-actions';
   button(pages,'Plus récentes',()=>{mcArchives.page--;render()},sel.page>0&&!mcError);
   button(pages,'Plus anciennes',()=>{mcArchives.page++;render()},plus&&!mcError);
   const filters=[sel.day&&'date',sel.site&&'site',sel.type&&'type'].filter(Boolean);
   const status=add(panel,'p',`${filters.length?'Filtres : '+filters.join(', ')+' · ':''}Page ${1+sel.page}`);status.setAttribute('role','status');status.className='small mut';
  }
});
window.mcAdd = async (type) => {
  let commentaire = null;
  if(type==='autre'){ commentaire = prompt('Décrivez l\'événement :'); if(!commentaire) return; }
  const version=contextVersion;
  const pos = await gpsAtAction();
  if(version!==contextVersion) return;
  const { error } = await sb.from('main_courante').insert({
    societe_id: S.societe ? S.societe.id : null, agent_id: S.agent ? S.agent.id : null,
    type, commentaire, lat: pos?pos.latitude:null, lon: pos?pos.longitude:null,
    signataire: S.membre ? (S.membre.prenom||'')+' '+(S.membre.nom||'') : null });
  if(error){ toast('Erreur : '+error.message); return; }
  toast('Événement enregistré à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
  render();
};

/* --- pointage --- */
route('#/pointage', async (missionId) => {
  const gpsCaption=await gpsNotice();
  if(!S.agent){ toast('Aucune fiche agent liée à ce compte'); location.hash='#/'; return; }
  let once=sb.from('pointages').select('*').eq('agent_id', S.agent.id).order('ts',{ascending:false}).limit(1);if(missionId)once=once.eq('mission_id',missionId);const { data: last } = await once;
  const enService = last && last[0] && last[0].type==='prise';
  let qm=sb.from('missions').select('*, sites(nom), mission_agents!inner(agent_id)').eq('societe_id', S.societe.id).eq('mission_agents.agent_id', S.agent.id).limit(1);qm=missionId?qm.eq('id',missionId):qm.eq('date',today());const {data:m}=await qm.maybeSingle();if(missionId&&(!m||(!enService&&m.date!==today()))){$app.innerHTML=hdr('Pointage','Cette vacation n’est pas à pointer maintenant.')+bottombar('#/planning');return;}
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+
    hdr('Bonjour '+(S.agent.prenom||''), m?.sites ? m.sites.nom+' · '+fmtH(m.heure_debut)+' → '+fmtH(m.heure_fin) : 'Pas de vacation prévue aujourd’hui')+
    '<div class="card" style="text-align:center;padding:22px">'+
    '<div id="pt-btn" style="width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 30% 30%,'+(enService?'#c46a5a,#7a3030':'#2e8f6a,#1f6b4c')+');margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#eafff5;cursor:pointer">'+(enService?'Fin du<br>service':'Prendre<br>le service')+'</div>'+
    '<p class="small mut" style="margin-top:14px">'+(gpsCaption ? 'Un appui enregistre l’heure.'+gpsCaption : 'Un appui = heure + position GPS enregistrées')+'</p></div>'+
    (last&&last[0]?'<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Dernier pointage</p><p class="big">'+(last[0].type==='prise'?'Prise':'Fin')+' de service · '+fmtDT(last[0].ts)+'</p><p class="small mut" style="margin-top:4px">'+(last[0].lat!=null&&last[0].lon!=null?'Position GPS enregistrée':'sans position')+'</p></div>':'')+
    bottombar('#/');
  document.getElementById('pt-btn').onclick = async () => {
    const version=contextVersion;
    const pos = await gpsAtAction();
    if(version!==contextVersion) return;
    const { error } = await sb.from('pointages').insert({
      societe_id: S.societe.id, agent_id: S.agent.id, mission_id: m?m.id:null,
      type: enService?'fin':'prise', lat: pos?pos.latitude:null, lon: pos?pos.longitude:null });
    if(error){ toast('Erreur : '+error.message); return; }
    await logJournal(enService?'fin_service':'prise_service', { agent_id: S.agent.id });
    toast((enService?'Fin':'Prise')+' de service enregistrée · '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
    render();
  };
});

/* Agent : présentation seulement. Même requête, mêmes bornes, aucune écriture. */
function renderAgentSchedule(rows,error){
  if(error)return '<p class="card mut" role="status">Le planning n’a pas pu être chargé. Revenez sur cet écran pour réessayer.</p>';
  if(!rows.length)return '<p class="card mut" role="status">Aucune mission planifiée.</p>';
  return '<ul class="plan-agent-list" aria-label="Services planifiés">'+rows.map(({missions:m,heure_debut,heure_fin})=>{
    const start=heure_debut||m.heure_debut,end=heure_fin||m.heure_fin;
    return '<li class="plan-agent-card"><b>'+esc(fmtD(m.date))+'</b><span class="plan-agent-time">'+(start&&end?esc(fmtH(start))+' <span aria-hidden="true">→</span><span class="plan-agent-sr"> à </span> '+esc(fmtH(end)):'Horaire non renseigné')+'</span><span class="plan-agent-site">'+esc(m.sites?.nom||'Site non renseigné')+'</span></li>';
  }).join('')+'</ul>';
}
async function agentPlanning(){
  const agentId=S.agent?.id, activeHash=location.hash;
  if(!agentId){$app.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Mon planning','Vos services')+'<p class="card mut" role="status">Aucune fiche agent liée.</p>'+bottombar('#/planning');return;}
  const now=new Date(), debutD=new Date(now.getFullYear()-1,now.getMonth(),1), finD=new Date(now.getFullYear(),now.getMonth()+1,0);
  const {data:mas,error}=await sb.from('mission_agents').select('heure_debut, heure_fin, missions(date, heure_debut, heure_fin, sites(nom))').eq('agent_id',agentId)
    .gte('missions.date',iso(debutD)).lte('missions.date',iso(finD));
  if(S.agent?.id!==agentId||location.hash!==activeHash)return;
  const rows=(mas||[]).filter(x=>x.missions).sort((a,b)=>(a.missions.date+(a.heure_debut||a.missions.heure_debut||'')).localeCompare(b.missions.date+(b.heure_debut||b.missions.heure_debut||'')));
  $app.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Mon planning','Mois en cours et mois précédents')+renderAgentSchedule(rows,error)+
    '<button class="btn" onclick="location.hash=\'#/pointage\'">Pointer mon service</button>'+bottombar('#/planning');
}

/* --- planning mensuel PDF par agent (montrable aux clients) --- */
route('#/planning-pdf', async (id) => {
  if(S.role!=='dirigeant' && S.role!=='superadmin'){ location.hash='#/'; return; }
  id=(id||'').split('?')[0];
  const { data: a } = await sb.from('agents').select('*').eq('id', id).maybeSingle();
  if(!a){ toast('Agent introuvable'); location.hash='#/agents'; return; }
  const off = window._pdfOff || 0;
  const now = new Date();
  let ref = new Date(now.getFullYear(), now.getMonth()+off, 1);
  const mp = (location.hash.split('?')[1] && new URLSearchParams(location.hash.split('?')[1]).get('m')) || '';
  if(/^\d{4}-(0[1-9]|1[0-2])$/.test(mp)) ref = new Date(+mp.slice(0,4), +mp.slice(5,7)-1, 1);
  const m0 = iso(ref), m1 = iso(new Date(ref.getFullYear(), ref.getMonth()+1, 0));
  const { data: rows } = await sb.from('mission_agents')
    .select('heure_debut, heure_fin, missions!inner(date, heure_debut, heure_fin, societe_id, sites(nom))')
    .eq('agent_id', id).eq('missions.societe_id', S.societe.id)
    .gte('missions.date', m0).lte('missions.date', m1);
  const list = (rows||[]).map(r => ({ date:r.missions.date, site:r.missions.sites?r.missions.sites.nom:'—',
    hd:r.heure_debut||r.missions.heure_debut, hf:r.heure_fin||r.missions.heure_fin }))
    .sort((x,y)=> x.date<y.date ? -1 : 1);
  const stt = statsMois(rows);
  let logoUrl = S.logoUrl;
  if(!logoUrl && S.societe.logo_path){ try{ const {data:b} = await sb.storage.from('coffre').download(S.societe.logo_path); if(b) logoUrl = URL.createObjectURL(b); }catch(e){} }
  const moisNom = ref.toLocaleDateString('fr-FR',{month:'long', year:'numeric'});
  const soc = S.societe;
  const duree = (hd,hf) => {
    if(!hd||!hf) return '—';
    const p1=hd.split(':'), p2=hf.split(':');
    let s1=(+p1[0])+(+p1[1])/60, e1=(+p2[0])+(+p2[1])/60; if(e1<=s1) e1+=24;
    const d=Math.round((e1-s1)*10)/10;
    return String(d).replace('.',',')+' h';
  };
  const trs = list.length ? list.map(r => {
    const jour = new Date(r.date+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long', day:'2-digit', month:'2-digit'});
    return '<tr><td style="text-transform:capitalize">'+jour+'</td><td>'+esc(r.site)+'</td><td style="text-align:center">'+fmtH(r.hd)+' → '+fmtH(r.hf)+'</td><td style="text-align:right">'+duree(r.hd,r.hf)+'</td></tr>';
  }).join('') : '<tr><td colspan="4" style="text-align:center;color:#777;padding:14px">Aucune mission planifiée sur ce mois.</td></tr>';
  const coord = [soc.adresse, soc.telephone, soc.email].filter(Boolean).map(esc).join(' · ');
  // Mentions de l'organisation courante, jamais celles d'une autre société.
  const footerItems=[soc.adresse||'',soc.telephone?'Tél. '+soc.telephone:'',soc.siret?'SIRET '+soc.siret:'',soc.cnaps_autorisation?'Autorisation CNAPS '+soc.cnaps_autorisation:''].filter(Boolean);
  const legalText="Art. L. 612-14 du code de la sécurité intérieure : L’autorisation d’exercice ne confère aucune prérogative de puissance publique à l’entreprise ou aux personnes qui en bénéficient.";
  const tight=list.length>=35;
  const legalFooter=footerItems.length?'<footer class="planning-legal" style="margin-top:3mm;padding-top:2mm;border-top:1px solid #aab8c6;color:#344a61;text-align:center;font-size:9.5px;line-height:1.2;overflow-wrap:anywhere;break-inside:avoid"><strong>'+esc(soc.nom)+'</strong> · '+footerItems.map(v=>'<span style="display:inline-block;max-width:100%">'+esc(v)+'</span>').join(' · ')+(soc.cnaps_autorisation?'<div style="margin-top:1mm">'+esc(legalText)+'</div>':'')+'</footer>':'';
  const today = new Date().toLocaleDateString('fr-FR',{day:'2-digit', month:'long', year:'numeric'});
  $app.innerHTML =
  '<style>.pdf-a4{background:#fff;color:#1a1a1a;border-radius:10px;max-width:190mm;margin:0 auto;padding:14mm 13mm;font-size:13px;line-height:1.45}'+
  '.pdf-a4 table{width:100%;border-collapse:collapse;margin-top:6mm}.pdf-a4 th{background:#1F4E79;color:#fff;text-align:left;padding:7px 10px;font-size:12px}'+
  '.pdf-a4 td{padding:6px 10px;border-bottom:1px solid #e3e3e3;font-size:12.5px}.pdf-a4 tr:nth-child(even) td{background:#f6f8fb}'+
  '@page{size:A4;margin:10mm}@media print{body{background:#fff !important}#app{max-width:none !important;margin:0 !important;padding:0 !important}.noprint,.bottombar{display:none !important}'+
  '.pdf-a4{border-radius:0;max-width:none;margin:0;padding:4mm 8mm;font-size:10.5px;line-height:1.22}'+
  '.pdf-a4 p{margin-top:1.5mm !important;margin-bottom:1.5mm !important}'+
  '.pdf-a4 table{margin-top:2.5mm !important}.pdf-a4 th{padding:4px 8px !important;font-size:10px !important}'+
  '.pdf-a4 td{padding:'+ (tight?'1.15px':'2.5px') +' 8px !important;font-size:10.5px !important}.pdf-a4 tr{break-inside:avoid}'+
  '.pdf-a4 img{width:15mm !important;height:15mm !important}'+
  '.pdf-a4>div{gap:8px !important;padding-bottom:6px !important;border-bottom-width:2px !important}'+
  '.pdf-totaux{margin-top:2.5mm !important;gap:3mm !important}.pdf-totaux p{font-size:13px !important}.pdf-totaux>div{padding:3px 10px !important;min-width:20mm !important}.planning-legal{margin-top:1.5mm!important;padding-top:1mm!important}.planning-established{margin-top:2mm!important;padding-top:2px!important}}</style>'+
  '<div class="band noprint">ABD 360 Management</div>'+
  '<div class="noprint" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">'+
    '<button class="btn2" style="width:auto" onclick="pdfMois(-1)">‹ Mois précédent</button>'+
    '<button class="btn2" style="width:auto" onclick="pdfMois(1)">Mois suivant ›</button>'+
    '<button class="btn" style="width:auto" onclick="window.print()">Imprimer / enregistrer en PDF</button>'+
    '<button class="btn2" style="width:auto" onclick="location.hash=\'#/agent/'+a.id+'\'">Retour fiche</button></div>'+
  (list.length>40 ? '<div class="noprint card" style="border-left:4px solid #d8b46a"><p class="small" style="margin:0">⚠️ '+list.length+' lignes ce mois-ci : l\'export peut dépasser une page A4. Aucune ligne n\'est masquée.</p></div>' : '')+
  '<div class="pdf-a4">'+
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:3px solid #1F4E79;padding-bottom:10px">'+
      (logoUrl?'<img src="'+logoUrl+'" alt="" style="width:24mm;height:24mm;object-fit:contain">':'')+
      '<div style="text-align:right"><p style="font-size:17px;font-weight:800;color:#1F4E79;margin:0">'+esc(soc.nom)+'</p>'+
      (coord?'<p style="font-size:11px;color:#555;margin:3px 0 0">'+coord+'</p>':'')+
      (soc.siret?'<p style="font-size:11px;color:#555;margin:2px 0 0">SIRET '+esc(soc.siret)+(soc.cnaps_autorisation?' · Autorisation CNAPS '+esc(soc.cnaps_autorisation):'')+'</p>':'')+
      '</div></div>'+
    '<p style="text-align:center;font-size:16px;font-weight:800;letter-spacing:1px;color:#1F4E79;margin:9mm 0 1mm">PLANNING MENSUEL</p>'+
    '<p style="text-align:center;font-size:13px;margin:0 0 4mm"><b>'+esc(dispAgent(a))+'</b> · <span style="text-transform:capitalize">'+moisNom+'</span></p>'+
    '<table><thead><tr><th style="width:32%">Date</th><th>Site</th><th style="text-align:center;width:20%">Horaires</th><th style="text-align:right;width:12%">Durée</th></tr></thead><tbody>'+trs+'</tbody></table>'+
    '<div class="pdf-totaux" style="display:flex;gap:6mm;justify-content:center;margin-top:7mm">'+
      [['Heures prévues',stt.h],['Jours planifiés',stt.j],['Dont nuit (h)',stt.hn],['Dont dimanche (h)',stt.hd]].map(x=>
      '<div style="text-align:center;border:1.5px solid #1F4E79;border-radius:8px;padding:8px 14px;min-width:26mm"><p style="font-size:17px;font-weight:800;color:#1F4E79;margin:0">'+String(x[1]).replace('.',',')+'</p><p style="font-size:10.5px;color:#555;margin:2px 0 0">'+x[0]+'</p></div>').join('')+
    '</div>'+
    '<p class="planning-established" style="font-size:10.5px;color:#777;margin-top:8mm;border-top:1px solid #ddd;padding-top:4px">Document établi le '+today+' · '+esc(soc.nom)+' · Planning indicatif, horaires susceptibles d\'adaptation.</p>'+
    legalFooter+
  '</div>'+bottombar('#/agent/'+id);
});
window.pdfMois = d => { const [path,query]=location.hash.split('?'); const m=new URLSearchParams(query).get('m'); if(/^\d{4}-(0[1-9]|1[0-2])$/.test(m||'')){ const ref=new Date(+m.slice(0,4),+m.slice(5,7)-1+d,1); location.hash=path+'?m='+iso(ref).slice(0,7); } else { window._pdfOff=(window._pdfOff||0)+d; render(); } };

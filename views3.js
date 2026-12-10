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
    html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Activité · '+moisNom+'</p>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap">'+stat(stt.h,'heures')+stat(stt.j,'jours')+stat(stt.hn,'dont nuit (h)')+stat(stt.hd,'dimanche (h)')+'</div>'+
      '<p class="small mut" style="margin-top:8px">Calculé depuis le planning (missions affectées). Nuit : 21 h – 6 h.</p></div>';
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

/* --- main courante --- */
const MC_TYPES = [
  ['ronde','✔ Ronde effectuée'],['porte','🚪 Porte ouverte'],['alarme','🔔 Alarme'],
  ['personne','👤 Personne sur site'],['technique','🔧 Incident technique'],['autre','✍ Autre (texte libre)']
];
route('#/courante', async () => {
  let q = sb.from('main_courante').select('*, agents(prenom, nom), sites(nom)').order('ts', {ascending:false}).limit(60);
  if(S.societe) q = q.eq('societe_id', S.societe.id);
  const { data: evts } = await q;
  const rows = (evts||[]).map(e => {
    const d = new Date(e.ts);
    const lbl = (MC_TYPES.find(t=>t[0]===e.type)||['','information'])[1];
    return '<div style="display:flex;gap:10px;padding:8px 0;border-top:1px solid #1d3460"><span style="color:#f3dca0;font-weight:700;font-size:14px;min-width:44px">'+
      d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'</span><div><span class="badge b-info">'+esc(e.type)+'</span>'+
      '<p class="big" style="margin-top:4px;font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(e.commentaire||lbl)+'</p>'+
      '<p class="small mut" style="margin-top:2px">'+esc(e.agents? e.agents.prenom+' '+e.agents.nom : (e.signataire||''))+(e.lat?' · GPS ✓':'')+' · '+d.toLocaleDateString('fr-FR')+'</p></div></div>';
  }).join('');
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Main courante','registre horodaté, non modifiable')+
    '<div class="card" style="padding:12px">'+(rows||'<p class="mut small">Aucun événement</p>')+'</div>'+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Nouvel événement · un doigt suffit</p>'+
    '<div class="grid2" style="margin:0">'+MC_TYPES.map(t=>'<span class="evbtn" onclick="mcAdd(\''+t[0]+'\')">'+t[1]+'</span>').join('')+'</div>'+
    '<p class="small mut" style="margin-top:10px">Heure, date, lieu (GPS) et nom du signataire enregistrés automatiquement. Non modifiable après validation.</p></div>'+
    bottombar('#/courante');
});
window.mcAdd = async (type) => {
  let commentaire = null;
  if(type==='autre'){ commentaire = prompt('Décrivez l\'événement :'); if(!commentaire) return; }
  const pos = await new Promise(r => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p=>r(p.coords), ()=>r(null), {timeout:6000}) : r(null));
  const { error } = await sb.from('main_courante').insert({
    societe_id: S.societe ? S.societe.id : null, agent_id: S.agent ? S.agent.id : null,
    type, commentaire, lat: pos?pos.latitude:null, lon: pos?pos.longitude:null,
    signataire: S.membre ? (S.membre.prenom||'')+' '+(S.membre.nom||'') : null });
  if(error){ toast('Erreur : '+error.message); return; }
  toast('Événement enregistré à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
  render();
};

/* --- pointage --- */
route('#/pointage', async () => {
  if(!S.agent){ toast('Aucune fiche agent liée à ce compte'); location.hash='#/'; return; }
  const { data: last } = await sb.from('pointages').select('*').eq('agent_id', S.agent.id).order('ts',{ascending:false}).limit(1);
  const enService = last && last[0] && last[0].type==='prise';
  const { data: m } = await sb.from('missions').select('*, sites(nom), mission_agents!inner(agent_id)')
    .eq('societe_id', S.societe.id).eq('date', today()).eq('mission_agents.agent_id', S.agent.id).limit(1).maybeSingle();
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+
    '<div class="hdr"><div style="width:38px;height:38px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#f7e7b8,#d8b46a 55%,#9c7c36);display:flex;align-items:center;justify-content:center;font-weight:800;color:#0a1a33;font-size:13px">'+initials(S.agent.prenom,S.agent.nom)+'</div>'+
    '<div><h1>Bonjour '+esc(S.agent.prenom||'')+'</h1><p class="big">'+(m&&m.sites?esc(m.sites.nom)+' · '+fmtH(m.heure_debut)+' → '+fmtH(m.heure_fin):'pas de vacation prévue aujourd\'hui')+'</p></div></div>'+
    '<div class="card" style="text-align:center;padding:22px">'+
    '<div id="pt-btn" style="width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 30% 30%,'+(enService?'#c46a5a,#7a3030':'#2e8f6a,#1f6b4c')+');margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#eafff5;cursor:pointer">'+(enService?'Fin du<br>service':'Prendre<br>le service')+'</div>'+
    '<p class="small mut" style="margin-top:14px">Un appui = heure + position GPS enregistrées</p></div>'+
    (last&&last[0]?'<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Dernier pointage</p><p class="big">'+(last[0].type==='prise'?'Prise':'Fin')+' de service · '+fmtDT(last[0].ts)+'</p><p class="small mut" style="margin-top:4px">'+(last[0].lat?'Position GPS confirmée':'sans position')+'</p></div>':'')+
    bottombar('#/');
  document.getElementById('pt-btn').onclick = async () => {
    const pos = await new Promise(r => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p=>r(p.coords), ()=>r(null), {timeout:6000}) : r(null));
    const { error } = await sb.from('pointages').insert({
      societe_id: S.societe.id, agent_id: S.agent.id, mission_id: m?m.id:null,
      type: enService?'fin':'prise', lat: pos?pos.latitude:null, lon: pos?pos.longitude:null });
    if(error){ toast('Erreur : '+error.message); return; }
    await logJournal(enService?'fin_service':'prise_service', { agent_id: S.agent.id });
    toast((enService?'Fin':'Prise')+' de service enregistrée · '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));
    render();
  };
});

/* planning vu par un agent : ses missions uniquement */
async function agentPlanning(){
  const now = new Date();
  const debutD = new Date(now.getFullYear()-1, now.getMonth(), 1);
  const finD = new Date(now.getFullYear(), now.getMonth()+1, 0);
  const { data: mas } = await sb.from('mission_agents').select('heure_debut, heure_fin, missions(date, heure_debut, heure_fin, sites(nom))').eq('agent_id', S.agent.id)
    .gte('missions.date', iso(debutD)).lte('missions.date', iso(finD));
  const rows = (mas||[]).filter(x=>x.missions)
    .sort((a,b)=> (a.missions.date+(a.heure_debut||a.missions.heure_debut||'')) < (b.missions.date+(b.heure_debut||b.missions.heure_debut||'')) ? -1 : 1)
    .map(ma => {
    const m=ma.missions;
    return '<tr><td style="font-weight:600">'+fmtD(m.date)+'</td><td class="mut small">'+fmtH(ma.heure_debut||m.heure_debut)+' → '+fmtH(ma.heure_fin||m.heure_fin)+'</td><td class="small">'+esc(m.sites?m.sites.nom:'')+'</td></tr>';
  }).join('');
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Mon planning','mois en cours et mois précédents')+
    '<div class="card" style="padding:10px 12px"><table class="t">'+(rows||'<tr><td class="mut">Aucune mission planifiée</td></tr>')+'</table></div>'+
    '<button class="btn" onclick="location.hash=\'#/pointage\'">Pointer mon service</button>'+
    bottombar('#/planning');
}

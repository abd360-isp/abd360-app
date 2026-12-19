/* ABD 360 - planning (semaine/mois), missions multi-agents, agents */

let pl = { mode:'semaine', ref:new Date(), mission:null };
function monday(d){ const x=new Date(d); const day=(x.getDay()+6)%7; x.setDate(x.getDate()-day); return x; }
function iso(d){ return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); }
function siteColor(c){return /^#[0-9a-f]{6}$/i.test(c||'') ? c : '';}
function colorDot(c){const color=siteColor(c); return color ? '<span class="sitecolor" style="background:'+color+'" aria-hidden="true"></span>' : '';}
const JOURS=['L','M','M','J','V','S','D'];
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

async function fetchPlanning(debut, fin){
  const { data: missions } = await sb.from('missions').select('*, sites(nom,couleur), mission_agents(id, heure_debut, heure_fin, agents(id, prenom, nom, type, societe_nom, carte_pro_expiration, carte_pro_statut, sst_expiration, sst_statut))')
    .eq('societe_id', S.societe.id).gte('date', debut).lte('date', fin).order('date');
  return missions || [];
}

route('#/planning', async () => {
  if(S.role==='agent'){ return agentPlanning(); }
  const ref = pl.ref;
  const moisLbl = MOIS[ref.getMonth()]+' '+ref.getFullYear();
  let html = '<div class="band">ABD 360 Management</div>'+hdr('Planning · '+moisLbl.charAt(0).toUpperCase()+moisLbl.slice(1), '');
  html += '<div class="seg"><span class="'+(pl.mode==='semaine'?'on':'')+'" onclick="plSetMode(\'semaine\')">Semaine</span><span class="'+(pl.mode==='mois'?'on':'')+'" onclick="plSetMode(\'mois\')">Mois</span><span class="'+(pl.mode==='agents'?'on':'')+'" onclick="plSetMode(\'agents\')">Agents</span>';
  html += '<span style="margin-left:auto;font-size:14px;color:#8ea0bd;align-self:center"><span onclick="plMove(-1)" style="cursor:pointer;padding:6px 10px">‹</span><span onclick="plMove(1)" style="cursor:pointer;padding:6px 10px">›</span></span></div>';
  if(pl.mode==='semaine') html += await weekView(ref); else if(pl.mode==='mois') html += await monthView(ref); else html += await agentsView(ref);
  html += '<button class="btn2" onclick="location.hash=\'#/mission/new\'">+ Nouvelle mission</button>';
  if(S.role==='dirigeant'){ html += '<a class="btn2" style="text-decoration:none" href="#/param-sites">Couleurs des sites</a>'; html += '<a class="btn2" style="text-decoration:none" href="#/coffre/Sekur/Plannings">Archives des plannings Sekur</a>'; }
  html += bottombar('#/planning');
  $app.innerHTML = html;
});
window.plSetMode = m => { pl.mode=m; render(); };
window.plMove = d => { const r=new Date(pl.ref); if(pl.mode==='semaine') r.setDate(r.getDate()+7*d); else { r.setDate(1); r.setMonth(r.getMonth()+d); } pl.ref=r; render(); };

/* --- vue Agents du planning : agents ayant au moins une mission sur le mois affiche --- */
async function agentsView(ref){
  const y=ref.getFullYear(), mo=ref.getMonth();
  const missions = await fetchPlanning(iso(new Date(y,mo,1)), iso(new Date(y,mo+1,0)));
  const byAgent = {};
  missions.forEach(m => (m.mission_agents||[]).forEach(ma => {
    const a = ma.agents; if(!a||!a.id) return;
    byAgent[a.id] = byAgent[a.id] || { a, n:0 };
    byAgent[a.id].n++;
  }));
  const list = Object.values(byAgent).sort((x,y)=> (x.a.nom||'').localeCompare(y.a.nom||''));
  if(!list.length) return '<div class="card"><p class="small mut" style="margin:0">Aucun agent planifié sur ce mois.</p></div>';
  return '<div class="card" style="padding:6px 0">' + list.map(x =>
    '<div style="display:flex;align-items:center;gap:10px;padding:9px 14px;border-bottom:1px solid #16294d">'+
    '<span class="chip">'+initAgent(x.a)+'</span>'+
    '<div style="flex:1;min-width:0"><p style="margin:0;font-weight:600;font-size:14px">'+esc(dispAgent(x.a))+'</p>'+
    '<p class="small mut" style="margin:2px 0 0">'+x.n+' mission'+(x.n>1?'s':'')+' ce mois</p></div>'+
    '<a class="btn2" style="text-decoration:none;white-space:nowrap;width:auto;margin:0;flex:none" href="#/planning-pdf/'+x.a.id+'?m='+iso(new Date(y,mo,1)).slice(0,7)+'">Planning PDF</a></div>'
  ).join('') + '</div>';
}

async function weekView(ref){
  const lundi = monday(ref);
  const days = [...Array(7)].map((_,i)=>{ const d=new Date(lundi); d.setDate(d.getDate()+i); return d; });
  const missions = await fetchPlanning(iso(days[0]), iso(days[6]));
  const { data: sites } = await sb.from('sites').select('*').eq('societe_id', S.societe.id).order('nom');
  let t = '<div class="card" style="padding:10px 12px;overflow-x:auto"><table style="font-size:11px;border-collapse:collapse;min-width:100%">';
  t += '<tr style="color:#8ea0bd"><td style="padding:5px 2px;width:30%">Site</td>' + days.map((d,i)=>'<td style="text-align:center;cursor:pointer" onclick="location.hash=\'#/jour/'+iso(d)+'\'">'+JOURS[i]+d.getDate()+'</td>').join('') + '</tr>';
  (sites||[]).filter(site => missions.some(m => m.site_id===site.id)).forEach(site => {
    t += '<tr><td style="padding:5px 2px;font-weight:600;font-size:11px">'+colorDot(site.couleur)+esc(site.nom)+'</td>';
    days.forEach(d => {
      const ms = missions.filter(m => m.site_id===site.id && m.date===iso(d));
      if(!ms.length){ t += '<td></td>'; return; }
      const m = ms[0];
      const ags = m.mission_agents || [];
      if(!ags.length){ t += '<td><span class="chip free" onclick="location.hash=\'#/mission/'+m.id+'\'">libre</span></td>'; return; }
      const first = ags[0].agents || {};
      let cell = '<span style="position:relative;display:inline-block;width:34px;height:24px" onclick="location.hash=\'#/mission/'+m.id+'\'">';
      cell += '<span style="position:absolute;left:0" class="chip">'+initAgent(first)+'</span>';
      if(ags.length>1) cell += '<span style="position:absolute;left:10px" class="chip more">+'+(ags.length-1)+'</span>';
      cell += '</span>';
      t += '<td>'+cell+'</td>';
    });
    t += '</tr>';
  });
  t += '</table><p class="small mut" style="margin-top:10px">■ vert : agent(s) planifié(s) &nbsp; ■ rouge : mission sans agent &nbsp;·&nbsp; +N : plusieurs agents</p></div>';
  return t;
}

async function monthView(ref){
  const y=ref.getFullYear(), mo=ref.getMonth();
  const first=new Date(y,mo,1), last=new Date(y,mo+1,0);
  const missions = await fetchPlanning(iso(first), iso(last));
  const byDate = {};
  missions.forEach(m => { const full=(m.mission_agents||[]).length>0; (byDate[m.date]=byDate[m.date]||[]).push({full, color:siteColor(m.sites?.couleur)}); });
  let t='<div class="card" style="padding:10px 12px"><table style="width:100%;font-size:10px;border-collapse:collapse;text-align:center"><tr style="color:#8ea0bd">'+JOURS.map(j=>'<td>'+j+'</td>').join('')+'</tr><tr>';
  let offset=(first.getDay()+6)%7;
  for(let i=0;i<offset;i++) t+='<td></td>';
  for(let d=1; d<=last.getDate(); d++){
    const ds=iso(new Date(y,mo,d));
    const info=byDate[ds];
    let bg='#0d2142', fg='#8ea0bd', extra='';
    if(info){ bg = info.every(x=>x.full) ? '#1f6b4c' : '#7a3030'; fg='#eef2f8'; }
    if(ds===today()) extra=';outline:2px solid #d8b46a';
    const colors=[...new Set((info||[]).map(x=>x.color).filter(Boolean))].slice(0,3);
    t += '<td style="padding:3px 1px"><span class="calday" style="background:'+bg+';color:'+fg+extra+';cursor:pointer" onclick="location.hash=\'#/jour/'+ds+'\'">'+d+'</span>'+(colors.length?'<span class="month-dots">'+colors.map(colorDot).join('')+'</span>':'')+'</td>';
    if((offset+d)%7===0) t+='</tr><tr>';
  }
  t+='</tr></table><p class="small mut" style="margin-top:10px">■ vert : jours planifiés &nbsp; ■ rouge : mission sans agent &nbsp; ■ gris : aucune mission</p></div>';
  return t;
}

route('#/jour', async (date) => {
  if(S.role==='agent'){ location.hash='#/planning'; return; }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')){ location.hash='#/planning'; return; }
  const missions = (await fetchPlanning(date, date))
    .sort((a,b)=> (a.heure_debut||'') < (b.heure_debut||'') ? -1 : 1);
  let rows = missions.map(m => {
    const ags=(m.mission_agents||[]);
    const agentsLbl = ags.length
      ? ags.map(ma=>esc(dispAgent(ma.agents||{}))+badgeST(ma.agents)).join(' · ')
      : '<span class="badge b-alert">sans agent</span>';
    return '<div class="card" style="padding:10px 12px;cursor:pointer" onclick="location.hash=\'#/mission/'+m.id+'\'">'+
      '<p style="font-weight:700;margin-bottom:4px">'+colorDot(m.sites&&m.sites.couleur)+esc(m.sites?m.sites.nom:'Mission')+' <span class="mut small">· '+fmtH(m.heure_debut)+' → '+fmtH(m.heure_fin)+'</span></p>'+
      '<p class="small">'+agentsLbl+'</p></div>';
  }).join('');
  if(!rows) rows='<div class="card"><p class="mut">Aucune mission ce jour.</p></div>';
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+
    hdr(fmtD(date), missions.length ? missions.length+' mission(s)' : 'aucune mission')+
    rows+
    '<button class="btn2" onclick="location.hash=\'#/mission/new\'">+ Nouvelle mission</button>'+
    bottombar('#/planning');
});

route('#/mission', async (id) => {
  if(id==='new') return missionForm(null);
  const { data: m } = await sb.from('missions').select('*, sites(nom), mission_agents(id, agent_id, heure_debut, heure_fin, agents(*))').eq('id', id).maybeSingle();
  if(!m){ toast('Mission introuvable'); location.hash='#/planning'; return; }
  let rows = (m.mission_agents||[]).map(ma => {
    const a=ma.agents; const bl=bloque(a);
    return '<tr><td>'+esc(dispAgent(a))+badgeST(a)+'</td><td class="mut small">'+fmtH(ma.heure_debut||m.heure_debut)+'–'+fmtH(ma.heure_fin||m.heure_fin)+'</td><td style="text-align:right">'+
      (bl.length? '<span class="badge b-alert">bloqué</span>' : '<span class="badge b-ok">planifié</span>')+'</td></tr>';
  }).join('');
  if(!rows) rows='<tr><td colspan="3" class="mut">Aucun agent affecté</td></tr>';
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+
    hdr(esc(m.sites?m.sites.nom:'Mission'), fmtD(m.date)+' · '+fmtH(m.heure_debut)+' → '+fmtH(m.heure_fin))+
    '<div class="card" style="padding:10px 12px"><table class="t">'+rows+'</table></div>'+
    '<button class="btn2" onclick="location.hash=\'#/mission-edit/'+m.id+'\'">+ Affecter des agents</button>'+
    '<button class="btn2" id="mission-delete" style="border-color:#8a3838;color:#ff9d8a">Supprimer la mission</button>'+
    bottombar('#/planning');
  document.getElementById('mission-delete').onclick=()=>missionDelete(m.id,(m.mission_agents||[]).map(a=>a.agent_id));
});
async function missionModeAtomique(){
 const {data,error}=await sb.rpc('abd_planning_atomique_actif',{p_societe:S.societe.id});
 if(error||typeof data!=='boolean')throw Error('Planning indisponible. Actualisez avant de réessayer.');
 return data;
}
window.missionDelete = async (id,attendu) => {
  if(!confirm('Supprimer cette mission ?')) return;
  if(!confirm('Confirmer la suppression définitive ?')) return;
  try {
    if(await missionModeAtomique()){
      const {error}=await sb.rpc('abd_planning_ecrire',{p_societe:S.societe.id,p_action:'supprimer',p_mission:id,p_attendu:attendu});
      if(error)throw Error(error.message);
    }else{
      const {error}=await sb.from('missions').delete().eq('id', id);
      if(error)throw Error(error.message);
      await logJournal('mission_supprimee', { mission_id: id });
    }
  }catch(error){toast(error.message);return;}
  toast('Mission supprimée'); location.hash='#/planning';
};

async function missionForm(missionId){
  const { data: sites } = await sb.from('sites').select('*').eq('societe_id', S.societe.id).order('nom');
  const { data: agents } = await sb.from('agents').select('*').eq('societe_id', S.societe.id).order('nom');
  let m = null;
  if(missionId){
    const r = await sb.from('missions').select('*, mission_agents(*)').eq('id', missionId).maybeSingle(); m = r.data;
  }
  const sel = new Set((m && m.mission_agents ? m.mission_agents : []).map(x=>x.agent_id));
  const agentRows = (agents||[]).map(a => {
    const bl = bloque(a);
    return '<label class="chk"><input type="checkbox" class="ms-ag" value="'+a.id+'"'+(sel.has(a.id)?' checked':'')+(bl.length?' disabled':'')+'>'+
      esc(dispAgent(a))+badgeST(a)+(bl.length?' <span class="badge b-alert">'+esc(bl[0])+'</span>':'')+'</label>';
  }).join('');
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+
    hdr(missionId?'Affecter des agents':'Nouvelle mission', m? fmtD(m.date):'')+
    (missionId? '' :
    '<div class="lbl">Site</div><select id="mf-site" class="input">'+(sites||[]).map(s=>'<option value="'+s.id+'">'+esc(s.nom)+'</option>').join('')+'</select>'+
    '<div class="lbl">Date</div><input id="mf-date" class="input" type="date" value="'+today()+'">'+
    '<div style="display:flex"><div style="flex:1"><div class="lbl">Début</div><input id="mf-hd" class="input" type="time" value="06:00"></div><div style="flex:1"><div class="lbl">Fin</div><input id="mf-hf" class="input" type="time" value="18:00"></div></div>')+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Agents (plusieurs possibles)</p>'+agentRows+
    '<p class="small mut" style="margin-top:8px">Un agent avec un document expiré et vérifié ne peut pas être planifié.</p></div>'+
    '<button class="btn" id="mf-save">'+(missionId?'Enregistrer les affectations':'Créer la mission')+'</button>'+
    bottombar('#/planning');
  const enregistrer=document.getElementById('mf-save');
  enregistrer.onclick = async () => {
    if(enregistrer.disabled)return;
    const ids = [...document.querySelectorAll('.ms-ag:checked')].map(c=>c.value);
    enregistrer.disabled=true;
    try {
     const atome=await missionModeAtomique();
     if(atome){
      const champs=missionId?{p_action:'affecter',p_mission:missionId,p_attendu:[...sel]}:{p_action:'creer',p_site:document.getElementById('mf-site').value,p_date:document.getElementById('mf-date').value,p_debut:document.getElementById('mf-hd').value,p_fin:document.getElementById('mf-hf').value};
      if(!missionId&&(!champs.p_site||!champs.p_date||!champs.p_debut||!champs.p_fin))throw Error('Site, date et horaires requis.');
      const {data,error}=await sb.rpc('abd_planning_ecrire',{p_societe:S.societe.id,...champs,p_agents:ids});
      if(error||!data)throw Error(error?.message||'Mission non enregistrée.');
      toast(missionId?'Affectations enregistrées':'Mission créée');location.hash='#/mission/'+data;return;
     }
    if(missionId){
      await sb.from('mission_agents').delete().eq('mission_id', missionId);
      if(ids.length) await sb.from('mission_agents').insert(ids.map(a=>({ mission_id: missionId, agent_id: a })));
      await logJournal('mission_affectation', { mission_id: missionId, agents: ids });
      toast('Affectations enregistrées'); location.hash='#/mission/'+missionId; return;
    }
    const date=document.getElementById('mf-date').value;
    if(!date){ toast('Date requise'); return; }
    const { data: nm, error } = await sb.from('missions').insert({
      societe_id: S.societe.id, site_id: document.getElementById('mf-site').value,
      date, heure_debut: document.getElementById('mf-hd').value, heure_fin: document.getElementById('mf-hf').value
    }).select().single();
    if(error){ toast('Erreur : '+error.message); return; }
    if(ids.length) await sb.from('mission_agents').insert(ids.map(a=>({ mission_id: nm.id, agent_id: a })));
    await logJournal('mission_creee', { mission_id: nm.id, agents: ids });
    toast('Mission créée'); location.hash='#/planning';
    }catch(error){toast(error.message||'Mission non enregistrée.');}finally{enregistrer.disabled=false;}
  };
}
route('#/mission-edit', id => missionForm(id));


/* --- agents --- */
route('#/agents', async () => {
  if(S.role==='agent' && S.agent){ location.hash='#/agent/'+S.agent.id; return; }
  const filtre = window._agFiltre || 'tous';
  const { data: agents } = await sb.from('agents').select('*').eq('societe_id', S.societe.id).order('nom');
  let planned = null, periode = '';
  if(filtre!=='tous'){
    const now = new Date();
    let d0, d1;
    if(filtre==='semaine'){
      const dow = (now.getDay()+6)%7;
      d0 = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate()-dow));
      d1 = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate()-dow+6));
      periode = 'semaine en cours';
    } else {
      d0 = iso(new Date(now.getFullYear(), now.getMonth(), 1));
      d1 = iso(new Date(now.getFullYear(), now.getMonth()+1, 0));
      periode = now.toLocaleDateString('fr-FR',{month:'long', year:'numeric'});
    }
    const { data: ms } = await sb.from('missions').select('mission_agents(agent_id)').eq('societe_id', S.societe.id).gte('date', d0).lte('date', d1);
    planned = new Set();
    (ms||[]).forEach(m => (m.mission_agents||[]).forEach(ma => planned.add(ma.agent_id)));
  }
  const list = (agents||[]).filter(a => !planned || planned.has(a.id));
  const rows = list.map(a => {
    const bl = bloque(a);
    return '<tr class="rowlink" onclick="location.hash=\'#/agent/'+a.id+'\'"><td style="font-weight:600">'+esc(dispAgent(a))+badgeST(a)+'</td><td>'+badgeDoc(a.carte_pro_expiration, a.carte_pro_statut)+'</td><td style="text-align:right">'+(bl.length?'<span class="badge b-alert">bloqué</span>':'')+'</td></tr>';
  }).join('');
  const fbtn = (k,l)=>'<button class="'+(filtre===k?'btn':'btn2')+'" style="padding:8px 12px;font-size:12px;width:auto" onclick="agFiltre(\''+k+'\')">'+l+'</button>';
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Agents', list.length+' agent'+(list.length>1?'s':'')+(periode?' · '+periode:''))+
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px">'+fbtn('tous','Tous')+fbtn('semaine','Planifiés · semaine')+fbtn('mois','Planifiés · mois')+'</div>'+
    '<div class="card" style="padding:10px 12px"><table class="t">'+(rows||'<tr><td class="mut">Aucun agent planifié sur cette période</td></tr>')+'</table></div>'+
    '<button class="btn2" onclick="location.hash=\'#/agent-new\'">+ Ajouter un agent</button>'+
    bottombar('#/agents');
});
window.agFiltre = k => { window._agFiltre = k; render(); };

route('#/param-sites', async () => {
  if(S.role!=='dirigeant') return;
  const {data,error}=await sb.from('sites').select('id,nom,couleur').eq('societe_id',S.societe.id).order('nom');
  $app.innerHTML=hdr('Couleurs des sites','Repérez chaque site dans le planning')+(error?'<p class="card">Impossible de charger les sites.</p>':!(data||[]).length?'<p class="card">Aucun site pour le moment.</p>':(data||[]).map((site,i)=>'<div class="card site-picker"><label for="site-color-'+i+'">'+colorDot(site.couleur)+esc(site.nom)+'</label><input type="color" id="site-color-'+i+'" value="'+(siteColor(site.couleur)||'#5FAAFF')+'"><button class="btn2" data-save-site="'+i+'">Enregistrer</button></div>').join(''))+bottombar('#/planning');
  document.querySelectorAll('[data-save-site]').forEach(button=>button.onclick=async ()=>{
    const i=Number(button.dataset.saveSite), site=data[i], couleur=document.getElementById('site-color-'+i).value;
    if(button.disabled||!siteColor(couleur)) return;
    button.disabled=true;
    const {data:saved,error}=await sb.from('sites').update({couleur}).eq('id',site.id).eq('societe_id',S.societe.id).select('id').maybeSingle();
    if(error||!saved){button.disabled=false;toast('Couleur non enregistrée.');return;}
    toast('Couleur enregistrée');render();
  });
});

/* ABD 360 - coffre, alertes, formation, administration */

/* --- coffre documentaire (arborescence comme le Drive) --- */
route('#/coffre', async (sub) => {
  const parts = sub ? sub.split('/').map(decodeURIComponent) : [];
  const prefix = S.societe.id + '/' + (parts.length ? parts.join('/')+'/' : '');
  const { data: objs } = await sb.storage.from('coffre').list(prefix, { limit: 200 });
  const folders = (objs||[]).filter(o => o.id === null);
  const files = (objs||[]).filter(o => o.id !== null);
  const crumbs = ['<span style="cursor:pointer;color:#f3dca0" onclick="location.hash=\'#/coffre\'">Coffre</span>'];
  parts.forEach((p,i)=>crumbs.push('<span style="cursor:pointer;color:#f3dca0" onclick="location.hash=\'#/coffre/'+parts.slice(0,i+1).map(encodeURIComponent).join('/')+'\'">'+esc(p)+'</span>'));
  let html = '<div class="band">ABD 360 Management</div>'+hdr('Coffre','documents privés, rangés comme votre Drive')+
    '<p class="small mut" style="margin:0 18px 8px">'+crumbs.join(' / ')+'</p>';
  html += folders.map(f=>'<div class="fold" onclick="location.hash=\'#/coffre/'+(parts.concat([f.name])).map(encodeURIComponent).join('/')+'\'">📁 '+esc(f.name)+'</div>').join('');
  for(const f of files){
    const full = prefix + f.name;
    const { data: url } = await sb.storage.from('coffre').createSignedUrl(full, 300);
    html += '<div class="fold" onclick="window.open(\''+(url?url.signedUrl:'')+'\',\'_blank\')">📄 '+esc(f.name)+' <span class="small mut">'+(f.metadata&&f.metadata.size?Math.round(f.metadata.size/1024)+' Ko':'')+'</span></div>';
  }
  if(!folders.length && !files.length) html += '<p class="mut small" style="margin:10px 18px">Dossier vide</p>';
  html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Ajouter un document ici</p>'+
    '<input type="file" id="cf-file" class="input" style="padding:10px">'+
    '<button class="btn" id="cf-up" style="margin:8px 0 0;width:100%">Envoyer dans le coffre</button></div>';
  html += bottombar('#/');
  $app.innerHTML = html;
  document.getElementById('cf-up').onclick = async () => {
    const f = document.getElementById('cf-file').files[0];
    if(!f){ toast('Choisissez un fichier'); return; }
    const { error } = await sb.storage.from('coffre').upload(prefix + f.name, f);
    if(error){ toast('Erreur : '+error.message); return; }
    await logJournal('document_coffre', { path: prefix + f.name });
    toast('Document rangé'); render();
  };
});

/* --- alertes --- */
route('#/alertes', async () => {
  const { data: ags } = await sb.from('agents').select('*').eq('societe_id', S.societe.id).order('nom');
  const rows = [];
  (ags||[]).forEach(a => {
    [['Carte pro', a.carte_pro_expiration, a.carte_pro_statut],['SST', a.sst_expiration, a.sst_statut]].forEach(([label,d,st]) => {
      const j = jrest(d);
      if(j!==null && j<=60) rows.push({ j, txt: label+' · '+a.prenom+' '+a.nom, d, st });
    });
  });
  rows.sort((x,y)=>x.j-y.j);
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Alertes','expirations à 60 jours')+
    '<div class="card" style="padding:10px 12px"><table class="t">'+
    (rows.map(r=>'<tr><td>'+esc(r.txt)+'</td><td class="small mut">'+fmtD(r.d)+(r.st!=='verifiee'?' · à vérifier':'')+'</td><td style="text-align:right">'+(r.j<0?'<span class="badge b-alert">expirée</span>':'<span class="badge b-warn">J-'+r.j+'</span>')+'</td></tr>').join('')||'<tr><td class="mut">Aucune alerte</td></tr>')+
    '</table></div>'+bottombar('#/');
});

/* --- formation dirigeant (rappel D2SP, 6 h) --- */
route('#/formation', async () => {
  const { data: mods } = await sb.from('formation_modules').select('*').order('ordre');
  const { data: prog } = await sb.from('formation_progression').select('*').eq('membre_id', S.membre.id);
  const pm = {}; (prog||[]).forEach(p=>pm[p.module_id]=p);
  const doneMin = (mods||[]).filter(m=>pm[m.id]&&pm[m.id].statut==='valide').reduce((s,m)=>s+m.duree_minutes,0);
  const pct = Math.min(100, Math.round(doneMin/360*100));
  const rows = (mods||[]).map(m => {
    const p = pm[m.id];
    const b = !p ? '<span class="badge b-info">à faire</span>' : p.statut==='valide' ? '<span class="badge b-ok">QCM '+p.qcm_score+'/'+p.qcm_total+'</span>' : '<span class="badge b-warn">en cours</span>';
    return '<tr class="rowlink" onclick="location.hash=\'#/module/'+m.id+'\'"><td>'+m.ordre+'. '+esc(m.titre)+'</td><td class="mut small">'+Math.round(m.duree_minutes)+' min</td><td style="text-align:right">'+b+'</td></tr>';
  }).join('');
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Formation dirigeant','Rappel D2SP · obligatoire · minimum 6 h')+
    '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px"><p class="small mut" style="text-transform:uppercase;letter-spacing:.8px">Progression</p><p style="font-size:13px;color:#f3dca0;font-weight:700">'+Math.floor(doneMin/60)+' h '+String(doneMin%60).padStart(2,'0')+' / 6 h</p></div>'+
    '<div class="bar"><div style="width:'+pct+'%"></div></div></div>'+
    '<div class="card" style="padding:10px 12px"><table class="t">'+(rows||'<tr><td class="mut">Modules en préparation</td></tr>')+'</table></div>'+
    (pct>=100?'<div class="card" style="text-align:center"><p style="color:#5fd39a;font-weight:700">✓ 6 heures validées</p><p class="small mut" style="margin-top:4px">Attestation horodatée rangée dans le coffre</p></div>':'')+
    bottombar('#/');
});

route('#/module', async (id) => {
  const { data: m } = await sb.from('formation_modules').select('*').eq('id', id).maybeSingle();
  if(!m){ toast('Module introuvable'); location.hash='#/formation'; return; }
  await sb.from('formation_progression').upsert({ societe_id: S.societe.id, membre_id: S.membre.id, module_id: m.id, statut:'en_cours' }, { onConflict:'membre_id,module_id' });
  let html = '<div class="band">ABD 360 Management</div>'+hdr(m.ordre+'. '+m.titre, Math.round(m.duree_minutes)+' min')+
    '<div class="card" style="font-size:14px;line-height:1.7">'+(m.contenu||'<p>Contenu en préparation.</p>')+'</div>';
  const qcm = m.qcm || [];
  if(qcm.length){
    html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">QCM · '+qcm.length+' questions</p>';
    qcm.forEach((q,qi) => {
      html += '<p style="font-size:13px;font-weight:600;margin:10px 0 4px">'+(qi+1)+'. '+esc(q.q)+'</p>'+
        q.opts.map((o,oi)=>'<button class="qopt" data-q="'+qi+'" data-o="'+oi+'">'+esc(o)+'</button>').join('');
    });
    html += '<button class="btn" id="qcm-ok" style="width:100%;margin:12px 0 0">Valider mes réponses</button></div>';
  }
  html += bottombar('#/');
  $app.innerHTML = html;
  document.querySelectorAll('.qopt').forEach(b => b.onclick = () => {
    document.querySelectorAll('.qopt[data-q="'+b.dataset.q+'"]').forEach(x=>x.classList.remove('sel'));
    b.classList.add('sel');
  });
  const okBtn = document.getElementById('qcm-ok');
  if(okBtn) okBtn.onclick = async () => {
    let score=0;
    qcm.forEach((q,qi) => {
      const sel = document.querySelector('.qopt[data-q="'+qi+'"].sel');
      const oi = sel ? +sel.dataset.o : -1;
      document.querySelectorAll('.qopt[data-q="'+qi+'"]').forEach(x => {
        x.classList.remove('sel');
        x.classList.add(+x.dataset.o===q.a?'ok':(+x.dataset.o===oi?'ko':''));
      });
      if(oi===q.a) score++;
    });
    const passed = score >= Math.ceil(qcm.length*0.7);
    await sb.from('formation_progression').upsert({ societe_id: S.societe.id, membre_id: S.membre.id, module_id: m.id,
      statut: passed?'valide':'en_cours', qcm_score: score, qcm_total: qcm.length, complete_at: passed?new Date().toISOString():null }, { onConflict:'membre_id,module_id' });
    await logJournal(passed?'formation_module_valide':'formation_qcm', { module: m.titre, score });
    setTimeout(()=>{ toast(passed? 'Module validé · '+score+'/'+qcm.length : 'Score '+score+'/'+qcm.length+' · 70 % requis, réessayez'); }, 600);
  };
});

/* --- administration (superadmin) --- */
route('#/admin', async () => {
  if(S.role!=='superadmin'){ toast('Réservé à ABD360 admin'); location.hash='#/'; return; }
  const { data: socs } = await sb.from('societes').select('*').order('nom');
  const { data: membres } = await sb.from('membres').select('*, societes(nom)').order('created_at',{ascending:false}).limit(50);
  const { data: journal } = await sb.from('journal').select('*').order('ts',{ascending:false}).limit(40);
  $app.innerHTML = '<div class="band">ABD 360 Management · console admin</div>'+hdr('Administration','sociétés et accès')+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Sociétés</p>'+
    (socs||[]).map(s=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0"><p style="font-size:13px;font-weight:600">'+esc(s.nom)+'</p><span class="badge b-ok">active</span></div>').join('')+
    '<button class="btn2" style="margin:10px 0 2px" onclick="socNew()">+ Ouvrir l\'accès à une autre société</button></div>'+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Utilisateurs</p><table class="t">'+
    (membres||[]).map(m=>'<tr><td>'+esc(m.nom||'')+' '+esc(m.prenom||'')+'</td><td class="small mut">'+esc(m.role)+' · '+esc(m.societes?m.societes.nom:'—')+'</td><td style="text-align:right">'+(m.blocked?'<span class="badge b-alert">bloqué</span>':'<span class="badge b-ok">actif</span>')+'</td></tr>').join('')+
    '</table></div>'+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Journal (horodaté)</p>'+
    (journal||[]).map(j=>'<p class="small" style="padding:3px 0;color:#b9c6dd">'+fmtDT(j.ts)+' · '+esc(j.action)+'</p>').join('')+'</div>'+
    bottombar('#/');
});
window.socNew = async () => {
  const nom = prompt('Nom de la nouvelle société :'); if(!nom) return;
  const siret = prompt('SIRET (optionnel) :') || null;
  await sb.from('societes').insert({ nom, siret });
  await logJournal('societe_creee', { nom });
  toast('Société créée · invitez son dirigeant par email'); render();
};

/* --- demarrage --- */
(async () => {
  sb.auth.onAuthStateChange(async (ev) => {
    if(ev==='PASSWORD_RECOVERY'){ recoveryView(); }
  });
  if(location.hash.includes('type=recovery') || location.hash.includes('type=invite')){ return; /* onAuthStateChange gere */ }
  spinner();
  const ok = await loadContext();
  if(!ok){ location.hash='#/login'; }
  render();
})();

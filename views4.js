/* ABD 360 - coffre, alertes, formation, administration */

/* --- coffre documentaire (arborescence comme le Drive) --- */
route('#/coffre', async (sub) => {
  const personal=S.role==='agent';
  if(personal&&!S.agent){$app.innerHTML=hdr('Mes documents','Votre dirigeant doit d’abord rattacher votre fiche agent.')+bottombar('#/coffre');return;}
  const parts = sub ? sub.split('/').map(decodeURIComponent) : [];
  if(parts.some(p=>!p||p==='.'||p==='..'||p.includes('/')||p.includes('\\'))){location.hash='#/coffre';return;}
  const scope=personal ? S.societe.id+'/MesDocuments/'+S.agent.id+'/' : S.societe.id+'/';
  /* racine virtuelle dirigeant : 3 entrées seulement (validé le 10/12 à 16h30). Affichage seul : objets et droits inchangés. */
  if(!personal && parts.length===0){
    $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Coffre','documents privés de votre société')+
      '<a class="fold coffre-link" href="#/coffre/Agents">📁 Agents</a>'+
      '<a class="fold coffre-link" href="#/coffre/Documents société">📁 Documents société</a>'+
      '<a class="fold coffre-link" href="#/coffre/SousTraitants">📁 Sous-traitants</a>'+
      bottombar('#/coffre');
    return;
  }
  /* mapping virtuel -> préfixe physique (aucun déplacement réel) */
  let virt = null;
  if(!personal && parts[0]==='Documents société'){
    if(parts.length===1) virt = { prefix: scope+'Societe/', inject:true };
    else if(parts[1]==='Archives Sekur') virt = { prefix: scope+'Sekur/'+(parts.length>2 ? parts.slice(2).join('/')+'/' : '') };
    else if(parts[1]==='À classer') virt = { aclasser:true };
    else virt = { prefix: scope+'Societe/'+parts.slice(1).join('/')+'/' };
  }
  const prefix = virt && virt.prefix ? virt.prefix : (scope + (parts.length ? parts.join('/')+'/' : ''));
  /* page « À classer » (dirigeant seul) : pièces d'archive sans rattachement validé. Objets et droits inchangés. */
  if(virt && virt.aclasser){
    const arch = ['CONTROLES CARTE PRO 07-2025','CONTROLES CNAPS','SST'];
    const all = [];
    for(const d of arch){
      const r = await sb.storage.from('coffre').list(scope+d+'/', { limit: 300 });
      (r.data||[]).filter(o=>o.id!==null).forEach(o => all.push({ dir:d, name:o.name, size:o.metadata&&o.metadata.size }));
    }
    const { data: idxRows } = await sb.from('coffre_index').select('chemin, agent_id, statut').eq('societe_id', S.societe.id);
    const byPath = {}; (idxRows||[]).forEach(r => byPath[r.chemin] = r);
    const pend = all.filter(f => { const r = byPath[scope+f.dir+'/'+f.name]; return !r || r.statut!=='valide'; });
    const { data: ags2 } = await sb.from('agents').select('id, nom, prenom').eq('societe_id', S.societe.id);
    const toks = n => (n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const propOf = f => {
      const r = byPath[scope+f.dir+'/'+f.name];
      if(r && r.statut==='rejete') return null;
      const tk = new Set(toks(f.name));
      const cand = (ags2||[]).filter(a => toks(a.nom).every(t=>tk.has(t)) && a.prenom && toks(a.prenom).every(t=>tk.has(t)));
      return cand.length===1 ? cand[0] : null;
    };
    const dispN = n => n.replace(/^[0-9a-f-]{36}-/, '');
    let h = '<div class="band">ABD 360 Management</div>'+hdr('À classer','pièces sans rattachement validé · visible par vous seul')+
      '<p class="small mut" style="margin:0 18px 8px"><a style="color:#f3dca0" href="#/coffre">Coffre</a> / <a style="color:#f3dca0" href="#/coffre/Documents société">Documents société</a> / À classer</p>'+
      '<p class="small mut" style="margin:0 18px 10px">Les fichiers restent à leur emplacement d’origine. Un nom dans un titre est un indice, pas une garantie d’identité : validez chaque rattachement vous-même.</p>';
    const props = pend.map((f,i)=>({f,i,ag:propOf(f)})).filter(x=>x.ag);
    if(props.length){
      h += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Rattachements proposés ('+props.length+') · à valider un par un</p>'+
        props.map(x=>'<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px"><p class="small" style="flex:1;margin:0">'+esc(dispN(x.f.name))+'<br><span class="mut">→ '+esc(x.ag.prenom+' '+x.ag.nom)+'</span></p>'+
        '<button class="btn" style="padding:6px 10px;font-size:12px;width:auto" data-rv-ok="'+x.i+'" data-rv-ag="'+x.ag.id+'">Valider</button>'+
        '<button class="btn2" style="padding:6px 10px;font-size:12px;width:auto" data-rv-no="'+x.i+'">Écarter</button></div>').join('')+'</div>';
    }
    h += pend.map((f,i)=>'<span class="fold-wrap"><button class="fold coffre-link" type="button" data-ac-file="'+i+'">📄 '+esc(dispN(f.name))+' <span class="small mut">'+esc(f.dir)+(f.size?' · '+Math.round(f.size/1024)+' Ko':'')+'</span></button></span>').join('');
    if(!pend.length) h += '<p class="mut small" style="margin:10px 18px">Rien à classer</p>';
    h += bottombar('#/coffre');
    $app.innerHTML = h;
    document.querySelectorAll('[data-ac-file]').forEach(b => b.onclick = async () => {
      const f = pend[Number(b.dataset.acFile)]; if(!f||b.disabled) return;
      b.disabled = true;
      const { data, error } = await sb.storage.from('coffre').download(scope+f.dir+'/'+f.name);
      b.disabled = false;
      if(error||!data){ toast('Accès au document impossible.'); return; }
      const a = document.createElement('a'); a.download = f.name; a.href = URL.createObjectURL(data); a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    });
    const decide = async (i, agId, statut) => {
      const f = pend[i]; if(!f) return;
      const row = { societe_id:S.societe.id, chemin:scope+f.dir+'/'+f.name, agent_id:agId, statut, source:'validation-dirigeant', maj_par:S.user.id, maj_le:new Date().toISOString() };
      const { error } = await sb.from('coffre_index').upsert(row, { onConflict:'societe_id,chemin' });
      if(error){ toast('Enregistrement impossible.'); return; }
      toast(statut==='valide' ? 'Rattaché au dossier agent' : 'Proposition écartée'); render();
    };
    document.querySelectorAll('[data-rv-ok]').forEach(b => b.onclick = () => decide(Number(b.dataset.rvOk), b.dataset.rvAg, 'valide'));
    document.querySelectorAll('[data-rv-no]').forEach(b => b.onclick = () => decide(Number(b.dataset.rvNo), null, 'rejete'));
    return;
  }
  const { data: objs } = virt && virt.aclasser ? { data: [] } : await sb.storage.from('coffre').list(prefix, { limit: 200 });
  const folders = (objs||[]).filter(o => o.id === null);
  const files = (objs||[]).filter(o => o.id !== null);
  /* pièces rattachées validées par le dirigeant : entrées virtuelles dans le dossier agent (fichier à son emplacement d'origine) */
  if(!personal && parts.length===2 && parts[0]==='Agents'){
    const nA = x => (x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
    const { data: agsV } = await sb.from('agents').select('id, nom, prenom').eq('societe_id', S.societe.id);
    const fk = nA(parts[1]);
    const cv = (agsV||[]).filter(a => nA(a.nom)+nA(a.prenom)===fk || nA(a.prenom)+nA(a.nom)===fk);
    if(cv.length===1){
      const { data: vr } = await sb.from('coffre_index').select('chemin, maj_le').eq('societe_id', S.societe.id).eq('agent_id', cv[0].id).eq('statut', 'valide');
      (vr||[]).forEach(r => files.push({ id:'virt-'+r.chemin, name:'📎 '+r.chemin.split('/').pop(), _virt:r.chemin, created_at:r.maj_le, metadata:{size:0} }));
    }
  }
  const coffreRoute = p => '#/coffre'+(p.length ? '/'+p.map(encodeURIComponent).join('/') : '');
  const crumbs = ['<a style="color:#f3dca0" href="#/coffre">'+(personal?'Mes documents':'Coffre')+'</a>'];
  parts.forEach((p,i)=>crumbs.push('<a style="color:#f3dca0" href="'+esc(coffreRoute(parts.slice(0,i+1)))+'">'+esc(p)+'</a>'));
  let html = '<div class="band">ABD 360 Management</div>'+(personal?hdr('Mes documents','Pièces qui vous concernent et dépôts à votre dirigeant'):hdr('Coffre','documents privés de votre société'))+
    '<p class="small mut" style="margin:0 18px 8px">'+crumbs.join(' / ')+'</p>';
  html += folders.map(f=>'<a class="fold coffre-link" href="'+esc(coffreRoute(parts.concat([f.name])))+'">📁 '+esc(f.name)+'</a>').join('');
  if(virt && virt.inject){
    let nAC = 0;
    for(const d of ['CONTROLES CARTE PRO 07-2025','CONTROLES CNAPS','SST']){
      const r = await sb.storage.from('coffre').list(scope+d+'/', { limit: 300 });
      nAC += (r.data||[]).filter(o=>o.id!==null).length;
    }
    const { data: vals } = await sb.from('coffre_index').select('id').eq('societe_id', S.societe.id).eq('statut', 'valide');
    nAC -= (vals||[]).length;
    html += '<a class="fold coffre-link" href="#/coffre/Documents société/Archives Sekur">📁 Archives Sekur <span class="small mut">plannings 2024 – 2026</span></a>'+
            '<a class="fold coffre-link" href="#/coffre/Documents société/À classer">🗂 À classer ('+nAC+') <span class="small mut">visible par vous seul</span></a>';
  }
  const canDel = f => f._virt ? false : (personal ? parts[0]==='Depots' : true);
  const dispName = n => n.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/, '');

  /* dossier d'un agent : section plannings & heures (depuis la base, pas de fichiers) */
  if(!personal && parts.length===2 && parts[0]==='Agents'){
    const normS = x => (x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]/g,'');
    const { data: ags } = await sb.from('agents').select('id, nom, prenom').eq('societe_id', S.societe.id);
    const fKey = normS(parts[1]);
    const cand = (ags||[]).filter(a => normS(a.nom)+normS(a.prenom)===fKey || normS(a.prenom)+normS(a.nom)===fKey);
    if(cand.length===1){
      const ag = cand[0];
      const now = new Date();
      const m0 = iso(new Date(now.getFullYear(), now.getMonth(), 1));
      const m1 = iso(new Date(now.getFullYear(), now.getMonth()+1, 0));
      const { data: mas } = await sb.from('mission_agents').select('heure_debut, heure_fin, missions!inner(date, societe_id)').eq('agent_id', ag.id).eq('missions.societe_id', S.societe.id).gte('missions.date', m0).lte('missions.date', m1);
      const stt = statsMois(mas||[]);
      const moisNom = now.toLocaleDateString('fr-FR',{month:'long', year:'numeric'});
      const stat = (v,l)=>'<div style="flex:1;min-width:56px;text-align:center"><p style="font-size:18px;font-weight:700;color:#f3dca0;margin:0">'+v+'</p><p class="small mut" style="margin:2px 0 0">'+l+'</p></div>';
      html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Plannings &amp; heures prévues · '+moisNom+'</p>'+
        '<div style="display:flex;gap:8px;flex-wrap:wrap">'+stat(stt.h,'heures prévues')+stat(stt.j,'jours')+stat(stt.hn,'nuit (h)')+stat(stt.hd,'dimanche (h)')+'</div>'+
        '<button class="btn2" style="margin-top:10px" onclick="location.hash=\'#/planning-pdf/'+ag.id+'\'">Planning mensuel imprimable (PDF)</button>'+
        '<p class="small mut" style="margin-top:6px">Heures prévues, calculées depuis les missions au planning : ce ne sont pas des heures effectuées. Aucun fichier à gérer.</p></div>';
    }
  }

  /* vue par catégorie et par période DU DOCUMENT (lue dans le nom du fichier, jamais la date de dépôt).
     Tous les mois de l'année s'affichent, même vides, pour repérer les mois manquants.
     Les documents sans période identifiable sont isolés dans « Période inconnue », rien n'est inventé.
     Regroupement d'affichage uniquement : fichiers, droits et emplacements inchangés. */
  const MOISN = {janvier:1,fevrier:2,mars:3,avril:4,mai:5,juin:6,juillet:7,aout:8,septembre:9,octobre:10,novembre:11,decembre:12};
  const normT = s => (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const parsePer = name => {
    const n = normT(name).replace(/_/g,' ');
    let m = n.match(/(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\s*(20\d{2})/);
    if(m) return { y:+m[2], mo:MOISN[m[1]] };
    m = n.match(/\b(20\d{2})[-/.](\d{1,2})[-/.]\d{1,2}\b/);
    if(m) return { y:+m[1], mo:+m[2] };
    m = n.match(/\b\d{1,2}[-/.](\d{1,2})[-/.](20\d{2})\b/);
    if(m) return { y:+m[2], mo:+m[1] };
    m = n.match(/\b(20\d{2})\b/);
    if(m) return { y:+m[1], mo:null };
    return null;
  };
  const parseCat = name => {
    const n = normT(name);
    if(/bulletin|salaire|paie/.test(n)) return 'Bulletins de salaire';
    if(/dpae/.test(n)) return 'DPAE';
    if(/contrat/.test(n)) return 'Contrats';
    if(/attestation/.test(n)) return 'Attestations';
    if(/cnaps|carte pro/.test(n)) return 'Cartes professionnelles';
    if(/identite|passeport|titre de sejour|vitale|permis/.test(n)) return "Pièces d'identité";
    if(/diplome|certificat|formation|sst|ssiap|recyclage|habilitation/.test(n)) return 'Formations & diplômes';
    if(/quittance|loyer|facture|justificatif/.test(n)) return 'Justificatifs';
    return 'Autres documents';
  };
  const infos = files.map(f => ({ f, cat:parseCat(dispName(f.name)), per:parsePer(dispName(f.name)) }));
  const vue = (window._coffreVue && window._coffreVue.key===parts.join('/')) ? window._coffreVue : null;
  const selCat = vue ? vue.cat : null;
  const selMo = vue ? vue.mo : null;
  const years = [...new Set(infos.filter(x=>x.per).map(x=>x.per.y))].sort((a,b)=>b-a);
  const effY = (vue && vue.y) ? vue.y : (years.includes(new Date().getFullYear()) ? new Date().getFullYear() : (years[0]||null));
  const inCat = x => !selCat || x.cat===selCat;
  const match = x => {
    if(!inCat(x)) return false;
    if(!selMo) return true;
    if(selMo==='inconnue') return !x.per;
    if(selMo==='sans-mois') return !!(x.per && x.per.y===effY && !x.per.mo);
    return !!(x.per && x.per.y===effY && x.per.mo===selMo);
  };
  const shown0 = infos.filter(match).map(x=>x.f);
  /* règle 10/12 16h31 : les contrôles carte pro / CNAPS rattachés apparaissent dans une rubrique dédiée du dossier agent */
  const vC = shown0.filter(f=>f._virt && /cnaps|carte pro/i.test(f.name));
  const vO = shown0.filter(f=>f._virt && !/cnaps|carte pro/i.test(f.name));
  const shown = shown0.filter(f=>!f._virt).concat(vC, vO);
  if(files.length){
    const chip = (on, attrs, lbl) => '<button type="button" class="'+(on?'btn':'btn2')+'" style="padding:6px 10px;font-size:12px;width:auto" '+attrs+'>'+lbl+'</button>';
    const cats = [...new Set(infos.map(x=>x.cat))].sort();
    html += '<p class="small mut" style="margin:2px 0 6px">Classement d’affichage d’après la période indiquée dans le nom du document (jamais la date de dépôt). Sans période identifiable : « Période inconnue ».</p>'+
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px">'+
      chip(!selCat,'data-cvcat=""','Toutes')+
      cats.map(c=>chip(selCat===c,'data-cvcat="'+esc(c)+'"',esc(c)+' ('+infos.filter(x=>x.cat===c).length+')')).join('')+'</div>';
    if(years.length){
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px">'+years.map(y=>chip(effY===y,'data-cvy="'+y+'"',y)).join('')+'</div>';
      const LBL=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
      const cntM = mo => infos.filter(x=>inCat(x)&&x.per&&x.per.y===effY&&x.per.mo===mo).length;
      html += '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 8px">'+
        LBL.map((l,i)=>{const n=cntM(i+1);return '<button type="button" class="'+(selMo===i+1?'btn':'btn2')+'" style="padding:6px 4px;font-size:12px;width:auto;'+(n?'':'opacity:.45')+'" '+(n?('data-cvmo="'+(i+1)+'"'):'disabled')+'>'+l+' '+n+'</button>';}).join('')+'</div>';
      const nSM = infos.filter(x=>inCat(x)&&x.per&&x.per.y===effY&&!x.per.mo).length;
      const nINC = infos.filter(x=>inCat(x)&&!x.per).length;
      html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px">'+
        chip(!selMo,'data-cvmo=""','Tout')+
        (nSM?chip(selMo==='sans-mois','data-cvmo="sans-mois"','Mois à préciser ('+nSM+')'):'')+
        (nINC?chip(selMo==='inconnue','data-cvmo="inconnue"','Période inconnue ('+nINC+')'):'')+'</div>';
    } else {
      html += '<p class="small mut" style="margin:0 0 10px">Aucune période identifiable dans les noms de documents : tout est classé en « Période inconnue ».</p>';
    }
  }
  const rowF = f => { const i = shown.indexOf(f); return '<span class="fold-wrap"><button class="fold coffre-link" type="button" data-coffre-file="'+i+'">📄 '+esc(dispName(f.name))+' <span class="small mut">'+(f.metadata&&f.metadata.size?Math.round(f.metadata.size/1024)+' Ko':'')+'</span></button>'+(canDel(f)?'<button class="coffre-del" type="button" title="Supprimer" data-coffre-del="'+i+'" aria-label="Supprimer '+esc(f.name)+'">✕</button>':'')+'</span>'; };
  html += shown.filter(f=>!f._virt).map(rowF).join('');
  if(vC.length) html += '<p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin:12px 0 4px">Contrôles CNAPS · carte professionnelle</p>'+vC.map(rowF).join('');
  if(vO.length) html += '<p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin:12px 0 4px">Autres pièces rattachées</p>'+vO.map(rowF).join('');
  if(!folders.length && !shown.length) html += '<p class="mut small" style="margin:10px 18px">Dossier vide</p>';
  html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Ajouter un document ici</p>'+
    '<input type="file" id="cf-file" class="input" '+(personal?'accept="application/pdf,image/png,image/jpeg,image/webp"':'')+' style="padding:10px">'+
    '<button class="btn" id="cf-up" style="margin:8px 0 0;width:100%">Envoyer dans le coffre</button></div>';
  html += bottombar('#/coffre');
  $app.innerHTML = html;
  document.querySelectorAll('[data-cvcat]').forEach(b => b.onclick = () => { window._coffreVue = { key:parts.join('/'), cat:b.dataset.cvcat||null, y:null, mo:null }; render(); });
  document.querySelectorAll('[data-cvy]').forEach(b => b.onclick = () => { window._coffreVue = { key:parts.join('/'), cat:selCat, y:Number(b.dataset.cvy), mo:null }; render(); });
  document.querySelectorAll('[data-cvmo]').forEach(b => b.onclick = () => { const v=b.dataset.cvmo; window._coffreVue = { key:parts.join('/'), cat:selCat, y:effY, mo:(v==='' ? null : (v==='sans-mois'||v==='inconnue') ? v : Number(v)) }; render(); });
  document.querySelectorAll('[data-coffre-file]').forEach(button => button.onclick = async () => {
    const f=shown[Number(button.dataset.coffreFile)];
    if(!f||button.disabled) return;
    button.disabled=true;
    const {data,error}=await sb.storage.from('coffre').download(f._virt || prefix+f.name);
    button.disabled=false;
    if(error||!data){toast('Accès au document impossible.');return;}
    const a=document.createElement('a');a.download=f.name;a.href=URL.createObjectURL(data);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  });
  document.querySelectorAll('[data-coffre-del]').forEach(btn => btn.onclick = async () => {
    const f=shown[Number(btn.dataset.coffreDel)];
    if(!f||btn.disabled) return;
    if(!confirm('Supprimer définitivement « '+f.name+' » ?')) return;
    btn.disabled=true;
    const {error}=await sb.storage.from('coffre').remove([prefix+f.name]);
    if(error){toast('Suppression impossible.');btn.disabled=false;return;}
    await logJournal('document_supprime', { path:prefix+f.name });
    toast('Document supprimé'); render();
  });
  document.getElementById('cf-up').onclick = async () => {
    const f = document.getElementById('cf-file').files[0];
    if(!f){ toast('Choisissez un fichier'); return; }
    if(personal && (f.size>20*1024*1024 || !['application/pdf','image/png','image/jpeg','image/webp'].includes(f.type))){toast('Fichier PDF ou image, jusqu’à 20 Mo.');return;}
    const key=personal ? scope+'Depots/'+crypto.randomUUID()+'-'+f.name.replace(/[^A-Za-z0-9_.-]/g,'_').slice(-100) : prefix+f.name;
    const {error}=await sb.storage.from('coffre').upload(key,f);
    if(error){toast('Le document n’a pas été déposé.');return;}
    await logJournal('document_coffre', { path:key });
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
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Formation dirigeant','Parcours ABD 360 · contenu en cours de validation')+
    '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px"><p class="small mut" style="text-transform:uppercase;letter-spacing:.8px">Progression</p><p style="font-size:13px;color:#f3dca0;font-weight:700">'+Math.floor(doneMin/60)+' h '+String(doneMin%60).padStart(2,'0')+' / 6 h</p></div>'+
    '<div class="bar"><div style="width:'+pct+'%"></div></div></div>'+
    '<div class="card" style="padding:10px 12px"><table class="t">'+(rows||'<tr><td class="mut">Modules en préparation</td></tr>')+'</table></div>'+
    (pct>=100?'<div class="card" style="text-align:center"><p style="color:#5fd39a;font-weight:700">✓ 6 heures validées</p><p class="small mut" style="margin-top:4px">Attestation non disponible dans cette version</p></div>':'')+
    bottombar('#/formation');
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
  const tab = window._admTab || 'vue';
  const [ stR, socsR, memR, jourR, secR ] = await Promise.all([
    sb.rpc('admin_stats'),
    sb.from('societes').select('*').order('nom'),
    sb.from('membres').select('*, societes(nom)').order('created_at',{ascending:false}).limit(50),
    sb.from('journal').select('*').order('ts',{ascending:false}).limit(60),
    sb.from('securite_log').select('*').order('ts',{ascending:false}).limit(150)
  ]);
  const st = stR.data || {};
  const socs = socsR.data || [], membres = memR.data || [], journal = jourR.data || [], sec = secR.data || [];
  const failCount = {};
  sec.forEach(r => { if(!r.ok){ const k=(r.email||'?')+'|'+(r.ip||'-'); failCount[k]=(failCount[k]||0)+1; }});
  const botUa = ua => /bot|crawl|spider|curl|python|wget|scrapy|headless|httpclient/i.test(ua||'');
  const device = ua => {
    ua = ua||'';
    if(!ua) return 'inconnu';
    const mob = /Mobile|Android|iPhone|iPad/i.test(ua);
    const br = /Edg\//.test(ua)?'Edge':/Firefox\//.test(ua)?'Firefox':/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'navigateur';
    return br + (mob?' · mobile':' · ordinateur');
  };
  const tabs = [['vue','Vue d\'ensemble'],['socs','Sociétés'],['users','Utilisateurs'],['journal','Journal'],['sec','Sécurité']];
  const tabBar = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 12px">'+
    tabs.map(t=>'<button class="'+(tab===t[0]?'btn':'btn2')+'" style="padding:8px 12px;font-size:12px;width:auto" onclick="admGo(\''+t[0]+'\')">'+t[1]+'</button>').join('')+'</div>';
  let body = '';
  if(tab==='vue'){
    const card = (v,l)=>'<div class="card" style="flex:1 1 30%;min-width:100px;text-align:center;margin:0"><p style="font-size:24px;font-weight:700;color:#f3dca0;margin:0">'+(v==null?'—':v)+'</p><p class="small mut" style="margin:4px 0 0">'+l+'</p></div>';
    body = '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
      card(st.societes,'Sociétés')+card(st.membres_actifs,'Utilisateurs actifs')+card(st.agents,'Agents')+
      card(st.sites,'Sites')+card(st.missions,'Missions')+card(st.pointages,'Pointages')+
      card(st.connexions_7j,'Connexions · 7 j')+card(st.connexions_30j,'Connexions · 30 j')+card(st.echecs_7j,'Échecs connexion · 7 j')+
      '</div>'+
      '<p class="small mut" style="margin-top:10px">Actions enregistrées au journal sur 30 jours : '+(st.actions_30j==null?'—':st.actions_30j)+'</p>';
  } else if(tab==='socs'){
    body = '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Sociétés</p>'+
      socs.map(s=>'<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0"><p style="font-size:13px;font-weight:600">'+esc(s.nom)+'</p><span class="badge b-ok">active</span></div>').join('')+
      '<button class="btn2" style="margin:10px 0 2px" onclick="socNew()">+ Ouvrir l\'accès à une autre société</button></div>';
  } else if(tab==='users'){
    body = '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Utilisateurs</p><table class="t">'+
      membres.map(m=>'<tr><td>'+esc(m.nom||'')+' '+esc(m.prenom||'')+'</td><td class="small mut">'+esc(m.role)+' · '+esc(m.societes?m.societes.nom:'—')+'</td><td style="text-align:right">'+(m.blocked?'<span class="badge b-alert">bloqué</span>':'<span class="badge b-ok">actif</span>')+'</td></tr>').join('')+
      '</table></div>';
  } else if(tab==='journal'){
    body = '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Journal (horodaté)</p>'+
      journal.map(j=>'<p class="small" style="padding:3px 0;color:#b9c6dd">'+fmtDT(j.ts)+' · '+esc(j.action)+'</p>').join('')+'</div>';
  } else if(tab==='sec'){
    const rows = sec.map(r => {
      const k=(r.email||'?')+'|'+(r.ip||'-');
      const suspect = !r.ok && (failCount[k]>=3 || botUa(r.ua));
      const badge = r.ok ? '<span class="badge b-ok">réussie</span>' : suspect ? '<span class="badge b-alert">suspecte</span>' : '<span class="badge b-warn">échouée</span>';
      return '<tr><td class="small">'+fmtDT(r.ts)+'</td><td class="small">'+esc(r.email||'—')+'</td><td>'+badge+'</td><td class="small mut">'+esc(r.ip||'—')+'</td><td class="small mut">'+esc(device(r.ua))+'</td></tr>';
    }).join('');
    body = '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Journal d\'audit des connexions</p>'+
      '<p class="small mut" style="margin-bottom:8px">Connexions réussies et échouées, adresse email utilisée, IP et appareil. Est marquée « suspecte » toute adresse ou IP cumulant 3 échecs ou plus, ou utilisant un outil automatisé (robot).</p>'+
      (sec.length? '<table class="t">'+rows+'</table>' : '<p class="small mut">Aucune connexion enregistrée pour le moment.</p>')+'</div>';
  }
  $app.innerHTML = '<div class="band">ABD 360 Management · console admin</div>'+hdr('Administration','sociétés, accès et sécurité')+tabBar+body+bottombar('#/');
});
window.admGo = t => { window._admTab = t; render(); };
window.socNew = async () => {
  const nom = prompt('Nom de la nouvelle société :'); if(!nom) return;
  const siret = prompt('SIRET (optionnel) :') || null;
  const {error}=await sb.from('societes').insert({ nom, siret });
  if(error){ toast('La société n’a pas été créée.'); return; }
  await logJournal('societe_creee', { nom });
  toast('Société créée. Aucun accès envoyé.'); render();
};

/* --- demarrage --- */
(async () => {
  const isInvite = new URLSearchParams(location.hash.slice(1)).get('type') === 'invite';
  sb.auth.onAuthStateChange((ev, session) => {
    if(ev==='PASSWORD_RECOVERY' || (isInvite && session && (ev==='SIGNED_IN'||ev==='INITIAL_SESSION'))) recoveryView();
  });
  if(location.hash.includes('type=recovery') || isInvite){ return; }
  spinner();
  const ok = await loadContext();
  if(!ok){ location.hash='#/login'; }
  render();
})();
window.coffreVueReset = () => { window._coffreVue = null; render(); };

/* --- test PTI (travailleur isole) : MODE TEST, destinataire reel = numero du dirigeant uniquement --- */
route('#/pti-test', async () => {
  if(S.role!=='dirigeant' && S.role!=='superadmin'){ location.hash='#/'; return; }
  const TEST_NUM = '06 50 38 49 40';
  const { data: al } = await sb.from('pti_alertes').select('*').eq('societe_id', S.societe.id).order('cree_le', {ascending:false}).limit(5);
  const badge = s => (s==='remis'||s==='pris_en_charge')?'b-ok':'b-warn';
  const lbl = s => ({'prepare':'préparé, pas encore transmis','envoye':'SMS transmis au fournisseur','remis':'SMS remis sur le téléphone','pris_en_charge':'Prise en charge accusée','simule':'envoi simulé (fournisseur non connecté)'}[s]||s);
  let html = '<div class="band">ABD 360 Management</div>'+hdr('Test PTI','alerte travailleur isolé · MODE TEST')+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Circuit validé (10/12 16h34)</p>'+
    '<p class="small" style="margin:0">SOS de l’agent → <strong>deux SMS en même temps</strong> : au référent du site et au dirigeant, en même temps, sans attendre de réponse. Aucun troisième envoi.</p></div>'+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Trois états distincts</p>'+
    '<p class="small" style="margin:0">1 ✉️ <strong>Envoi</strong> : notre serveur transmet au fournisseur SMS.<br>2 📨 <strong>Remise</strong> : le SMS arrive réellement sur le téléphone.<br>3 ✅ <strong>Prise en charge</strong> : le receveur accuse via le lien du SMS.<br><span class="mut">Un envoi simulé n’est ni une remise ni une prise en charge.</span></p></div>'+
    '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Destinataires du test</p>'+
    '<p class="small" style="margin:0">Référent site <em>et</em> dirigeant pointent tous deux vers <strong>06 •• •• •• 40</strong> (numéro masqué) en mode test. Aucun référent réel, aucune donnée d’agent, aucune position GPS.</p>'+
    '<p class="small mut" style="margin:8px 0 0">Message : « TEST ABD360 PTI · Ceci est un essai : confirmez la réception via ce lien [lien] ou répondez sur WhatsApp. Merci. »</p>'+
    '<button class="btn" id="pti-go" style="margin-top:10px">Lancer le test SOS</button></div>'+
    (al||[]).map(a=>'<div class="card"><p class="small" style="margin:0">'+new Date(a.cree_le).toLocaleString('fr-FR')+' <span class="badge '+badge(a.statut)+'">'+lbl(a.statut)+'</span>'+(a.test?' <span class="badge b-warn">TEST</span>':'')+'</p>'+
      '<p class="small mut" style="margin:4px 0 0">envoyé : '+(a.envoye_le?new Date(a.envoye_le).toLocaleTimeString('fr-FR'):'—')+' · remis : '+(a.remis_le?new Date(a.remis_le).toLocaleTimeString('fr-FR'):'—')+' · pris en charge : '+(a.pris_en_charge_le?new Date(a.pris_en_charge_le).toLocaleTimeString('fr-FR'):'—')+'</p></div>').join('')+
    bottombar('#/');
  $app.innerHTML = html;
  document.getElementById('pti-go').onclick = async (ev) => {
    ev.target.disabled = true;
    const msg = 'TEST ABD360 PTI · Ceci est un essai : confirmez la réception via ce lien';
    const { data: row, error } = await sb.from('pti_alertes').insert({ societe_id:S.societe.id, test:true, statut:'prepare', dest:TEST_NUM, message:msg }).select().single();
    if(error){ toast('Préparation impossible.'); ev.target.disabled=false; return; }
    try{
      const r = await sb.functions.invoke('pti-sos', { body: { alerte_id: row.id } });
      if(r.error) await sb.from('pti_alertes').update({statut:'simule'}).eq('id',row.id);
    }catch(e){ await sb.from('pti_alertes').update({statut:'simule'}).eq('id',row.id); }
    render();
  };
});

/* --- accusé de prise en charge PTI (lien SMS, sans session) --- */
route('#/pti-ack', async (tok) => {
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('Essai PTI · accusé de réception','alerte travailleur isolé · MODE TEST')+
    '<div class="card"><p class="small" style="margin:0">Si vous avez reçu le SMS de test, confirmez sa réception. <span class="mut">Le simple chargement de cette page n’enregistre rien.</span></p>'+
    '<button class="btn" id="ack-go" style="margin-top:10px">✅ Je confirme avoir reçu ce SMS de test</button>'+
    '<p class="small" id="ack-res" style="margin:10px 0 0"></p></div>';
  document.getElementById('ack-go').onclick = async (ev) => {
    ev.target.disabled = true; let msg;
    try{
      const r = await sb.functions.invoke('pti-ack', { body: { token: tok } });
      msg = r.error ? 'Lien invalide ou expiré.' : ((r.data && r.data.deja) ? 'Réception déjà confirmée ('+r.data.deja+').' : 'Réception confirmée. Merci !');
    }catch(e){ msg = 'Service d’accusé non connecté pour le moment.'; }
    document.getElementById('ack-res').textContent = msg;
  };
});
    msg = r.error ? 'Lien invalide ou expiré.' : ((r.data && r.data.deja) ? 'Prise en charge déjà enregistrée ('+r.data.deja+').' : 'Prise en charge enregistrée. Merci.');
  }catch(e){ msg = 'Service d’accusé indisponible pour le moment.'; }
  $app.innerHTML = '<div class="band">ABD 360 Management</div>'+hdr('PTI · accusé','alerte travailleur isolé')+'<div class="card"><p style="margin:0">'+esc(msg)+'</p></div>';
});

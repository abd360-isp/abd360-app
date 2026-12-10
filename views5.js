/* --- contrats --- */
route('#/contrats', async () => {
  if(S.role==='agent'){ $app.innerHTML=hdr('Mes contrats','Contrats déposés par votre dirigeant')+'<a class="btn2" href="#/coffre/Contrats">Voir mes contrats</a>'+bottombar('#/contrats'); return; }
  const { data: cts, error } = await sb.from('contrats').select('*, agents(prenom, nom)').order('created_at', { ascending: false }).limit(100);
  const liste = error ? [] : (cts || []);
  const badge = s => s === 'signe' ? '<span class="badge b-ok">signé</span>'
    : s === 'valide' ? '<span class="badge b-info">validé</span>'
    : '<span class="badge b-warn">brouillon</span>';
  let html = '<div class="band">ABD 360 Management</div>' + hdr('Contrats', 'modèles, suivi et signatures');
  if(error) html += '<p class="mut small" style="margin:10px 18px">Impossible de charger les contrats.</p>';
  else if(!liste.length) html += '<p class="mut small" style="margin:10px 18px">Aucun contrat pour le moment.</p>';
  html += liste.map(c =>
    '<div class="card" style="padding:12px 14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
    '<div><b>' + esc(c.agents ? c.agents.prenom + ' ' + c.agents.nom : (c.type || 'Contrat')) + '</b>' +
    '<p class="small mut">' + esc(c.type || '') + (c.agents ? ' · ' + esc(c.type || '') : '') + '</p></div>' + badge(c.statut) + '</div></div>').join('');
  html += '<button class="btn" onclick="location.hash=\'#/contrat-new\'">Nouveau contrat</button>';
  html += bottombar('#/contrats');
  $app.innerHTML = html;
});

const lienVeilleSur = value => { try { const u=new URL(value); return u.protocol==='https:' ? u.href : ''; } catch { return ''; } };

/* --- veille (videos, appels d'offres, sous-traitance, reglementaire) --- */
let VEILLE_EDIT = null;
const VEILLE_CATS = [
  ['videos', 'Vidéos'],
  ['ao', "Appels d'offres"],
  ['soustraitance', 'Sous-traitance'],
  ['reglementaire', 'Réglementaire'],
];
route('#/veille', async (cat) => {
  const c = VEILLE_CATS.some(x => x[0] === cat) ? cat : 'videos';
  const { data: posts, error } = await sb.from('veille_posts').select('*').eq('categorie', c).order('created_at', { ascending: false }).limit(50);
  const liste = error ? [] : (posts || []);
  const admin = S.role === 'superadmin';
  const edit=admin && liste.find(post=>post.id===VEILLE_EDIT);
  let html = '<div class="band">ABD 360 Management</div>' + hdr('Veille', 'vidéos, appels d\'offres, sous-traitance, réglementation');
  html += '<div class="vseg">' + VEILLE_CATS.map(([k, l]) =>
    '<span class="' + (k === c ? 'on' : '') + '" onclick="location.hash=\'#/veille/' + k + '\'">' + l + '</span>').join('') + '</div>';
  if(c === 'ao' && !admin){
    html += '<div class="card"><p style="font-size:13px;font-weight:600;margin-bottom:4px">Un appel d\'offres à nous confier ?</p>' +
      '<p class="small mut" style="margin-bottom:6px">Décrivez votre besoin, ABD 360 vous répond.</p>' +
      '<input class="input" id="ao-nom" maxlength="160" aria-label="Votre nom et société" placeholder="Votre nom et société" style="margin:6px 0">' +
      '<input class="input" id="ao-mail" type="email" maxlength="254" aria-label="Votre email" placeholder="Votre email" style="margin:6px 0">' +
      '<textarea class="input" id="ao-msg" rows="3" maxlength="5000" aria-label="Votre appel d’offres" placeholder="Votre appel d\'offres en quelques lignes" style="margin:6px 0"></textarea>' +
      '<button class="btn" id="ao-send" style="margin:8px 0 0;width:100%">Solliciter ABD 360</button></div>';
  }
  html += liste.map(p =>
    '<div class="card" style="padding:12px 14px"><b style="font-size:14px">' + esc(p.titre) + '</b>' +
    (p.corps ? '<p style="font-size:13px;margin-top:4px;color:#c6d2e6">' + esc(p.corps) + '</p>' : '') +
    (lienVeilleSur(p.lien) ? '<p style="margin-top:6px"><a href="' + esc(lienVeilleSur(p.lien)) + '" target="_blank" rel="noopener noreferrer" style="color:#7cc4ff;font-size:12px">Ouvrir le lien</a></p>' : '') +
    '<p class="small mut" style="margin-top:6px">' + fmtDT(p.created_at) + '</p>'+ (admin ? '<button type="button" class="btn2" style="margin:8px 0 0" data-vp-edit="'+esc(p.id)+'">Modifier</button>' : '')+'</div>').join('');
  if(error) html += '<p class="mut small" style="margin:10px 18px">La veille ne peut pas être chargée pour le moment.</p>';
  else if(!liste.length && c !== 'ao') html += '<p class="mut small" style="margin:10px 18px">Rien de publié ici pour le moment.</p>';
  if(admin){
    if(c === 'ao'){
      const {data: demandes, error: inboxError}=await sb.from('veille_contacts').select('nom,email,message,created_at').order('created_at',{ascending:false}).limit(100);
      html += '<div class="card"><h2>Demandes reçues</h2>'+(inboxError ? '<p>Demandes indisponibles.</p>' : !(demandes||[]).length ? '<p class="mut small">Aucune demande.</p>' : demandes.map(d=>'<div class="ao-inbox"><strong>'+esc(d.nom)+'</strong><p class="small mut">'+esc(d.email)+' · '+fmtDT(d.created_at)+'</p><p>'+esc(d.message)+'</p></div>').join(''))+'</div>';
    }
    html += '<div class="card"><p class="small mut" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">Publier (' + esc(VEILLE_CATS.find(x => x[0] === c)[1]) + ')</p>' +
      '<input class="input" id="vp-titre" maxlength="160" placeholder="Titre" style="margin:6px 0" value="' + esc(edit?.titre||'') + '">' +
      '<textarea class="input" id="vp-corps" maxlength="10000" rows="3" placeholder="Contenu" style="margin:6px 0">' + esc(edit?.corps||'') + '</textarea>' +
      '<input class="input" id="vp-lien" maxlength="2048" placeholder="Lien (vidéo, article, AO…)" style="margin:6px 0" value="' + esc(edit?.lien||'') + '">' +
      '<button class="btn" id="vp-send" style="margin:8px 0 0;width:100%">'+(edit?'Enregistrer les modifications':'Publier')+'</button>'+(edit?'<button class="btn2" id="vp-cancel">Annuler</button>':'')+'</div>';
  }
  html += bottombar('#/veille');
  $app.innerHTML = html;
  const aoBtn = document.getElementById('ao-send');
  if(aoBtn) aoBtn.onclick = async () => {
    const nom = document.getElementById('ao-nom').value.trim(), mail = document.getElementById('ao-mail').value.trim(), msg = document.getElementById('ao-msg').value.trim();
    if(!nom || !mail || !msg || !document.getElementById('ao-mail').checkValidity()){ toast('Renseignez votre nom, une adresse email valide et votre demande.'); return; }
    if(aoBtn.disabled) return;
    aoBtn.disabled=true;
    const { error: e2 } = await sb.from('veille_contacts').insert({ nom, email: mail, message: msg, categorie: 'ao' });
    if(e2){ aoBtn.disabled=false; toast('Demande non enregistrée. Réessayez.'); return; }
    toast('Demande envoyée à ABD 360'); render();
  };
  document.querySelectorAll('[data-vp-edit]').forEach(button=>button.onclick=()=>{VEILLE_EDIT=button.dataset.vpEdit; render().then(()=>document.getElementById('vp-titre')?.focus());});
  const cancel=document.getElementById('vp-cancel');
  if(cancel) cancel.onclick=()=>{VEILLE_EDIT=null;render();};
  const vpBtn = document.getElementById('vp-send');
  if(vpBtn) vpBtn.onclick = async () => {
    const titre = document.getElementById('vp-titre').value.trim();
    if(!titre){ toast('Titre requis'); return; }
    const lien=document.getElementById('vp-lien').value.trim();
    if(lien && !lienVeilleSur(lien)){ toast('Utilisez un lien HTTPS valide'); return; }
    if(vpBtn.disabled) return;
    vpBtn.disabled=true;
    const payload={categorie:c,titre,corps:document.getElementById('vp-corps').value.trim(),lien:lienVeilleSur(lien)||null};
    const table=sb.from('veille_posts');
    const {error:e3}=await (edit ? table.update(payload).eq('id',edit.id) : table.insert(payload));
    if(e3){vpBtn.disabled=false;toast('Publication non enregistrée.');return;}
    VEILLE_EDIT=null;
    await logJournal(edit?'veille_modification':'veille_publication',{categorie:c,titre});
    toast(edit?'Modifications enregistrées':'Publié');render();
  };
});

/* --- nouveau contrat (generateur : etape suivante, stub temporaire) --- */
route('#/contrat-new', async () => {
  let html = '<div class="band">ABD 360 Management</div>' + hdr('Nouveau contrat', 'génération depuis vos modèles') +
    '<div class="card"><p style="font-size:14px">Le générateur de contrats est en cours d\'installation.</p>' +
    '<p class="small mut" style="margin-top:4px">Il utilisera votre modèle verrouillé, avec remplissage des variables et signature électronique.</p></div>' +
    '<button class="btn2" onclick="location.hash=\'#/contrats\'">Retour aux contrats</button>' + bottombar('#/contrats');
  $app.innerHTML = html;
});

/* --- profil de la société --- */
route('#/societe', async () => {
  if(S.role!=='dirigeant' || !S.societe){location.hash='#/';return;}
  const soc=S.societe;
  $app.innerHTML=hdr('Profil société',soc.nom)+`<form class="card" id="soc-edit">
    <label class="lbl" for="soc-nom">Raison sociale</label><input class="input" id="soc-nom" value="${esc(soc.nom)}" maxlength="180" required>
    <label class="lbl" for="soc-siret">SIRET</label><input class="input" id="soc-siret" value="${esc(soc.siret||'')}" pattern="[0-9]{14}" inputmode="numeric" maxlength="14">
    <label class="lbl" for="soc-cnaps">Autorisation d’exercice (CNAPS)</label><input class="input" id="soc-cnaps" value="${esc(soc.cnaps_autorisation||'')}" maxlength="80">
    <label class="lbl" for="soc-adr">Adresse du siège</label><input class="input" id="soc-adr" value="${esc(soc.adresse||'')}" maxlength="240">
    <label class="lbl" for="soc-tel">Téléphone</label><input class="input" id="soc-tel" value="${esc(soc.telephone||'')}" maxlength="30" inputmode="tel">
    <label class="lbl" for="soc-dir">Nom du dirigeant</label><input class="input" id="soc-dir" value="${esc(soc.dirigeant_nom||'')}" maxlength="120">
    <label class="lbl" for="soc-mail">Email de la société</label><input class="input" id="soc-mail" type="email" value="${esc(soc.email||'')}" maxlength="160">
    <label class="lbl" for="soc-act">Activités exercées</label><input class="input" id="soc-act" value="${esc(soc.activites||'')}" maxlength="300">
    <label class="lbl" for="soc-logo">Logo de la société</label><input class="input" id="soc-logo" type="file" accept="image/png,image/jpeg,image/webp">
    <p class="small mut" style="margin:8px 14px">PNG, JPEG ou WebP, jusqu’à 4 Mo.</p>
    <button class="btn" id="soc-save" type="submit">Enregistrer le profil</button></form>`+bottombar('#/');
  document.getElementById('soc-edit').onsubmit=async event=>{
    event.preventDefault();
    const b=document.getElementById('soc-save');if(b.disabled)return;b.disabled=true;
    const value=id=>document.getElementById(id).value.trim();
    const patch={nom:value('soc-nom'),siret:value('soc-siret')||null,cnaps_autorisation:value('soc-cnaps')||null,adresse:value('soc-adr')||null,telephone:value('soc-tel')||null,dirigeant_nom:value('soc-dir')||null,email:value('soc-mail')||null,activites:value('soc-act')||null};
    if(!patch.nom){b.disabled=false;toast('Renseignez la raison sociale.');return;}
    const file=document.getElementById('soc-logo').files[0];
    if(file){
      try{
        if(file.size>4*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error();
        const bitmap=await createImageBitmap(file);
        const scale=Math.min(1,384/Math.max(bitmap.width,bitmap.height));
        const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
        const png=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
        if(!png)throw new Error();
        const key=soc.id+'/Societe/Logo/'+crypto.randomUUID()+'.png';
        const {error}=await sb.storage.from('coffre').upload(key,png,{contentType:'image/png'});
        if(error)throw new Error();patch.logo_path=key;
      }catch{b.disabled=false;toast('Logo non enregistré. Vérifiez le format et la taille.');return;}
    }
    const {data,error}=await sb.from('societes').update(patch).eq('id',soc.id).select('id').maybeSingle();
    if(error||!data){b.disabled=false;toast('Le profil n’a pas été enregistré.');return;}
    await loadContext();toast('Profil enregistré');render();
  };
});

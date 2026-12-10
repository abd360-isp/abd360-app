/* ABD 360 - connexion, recuperation de mot de passe, accueil */

route('#/login', async () => {
  $app.innerHTML = `
  <div class="band">ABD 360 Management</div>
  <div style="text-align:center;margin-top:48px">
    <img src="icon.png" style="width:104px;height:104px;border-radius:26px;box-shadow:0 8px 24px rgba(0,0,0,.55),0 0 0 1px rgba(216,180,106,.35)">
    <h1 style="color:#f3dca0;font-size:24px;margin-top:14px;letter-spacing:1px">ABD 360 MANAGEMENT</h1>
    <p style="color:#93a5c4;font-size:12.5px;margin-top:5px">Le pilotage des agences de sécurité privée</p>
  </div>
  <div style="margin-top:36px">
    <div class="lbl">Email</div>
    <input id="lg-email" class="input" type="email" autocomplete="username" placeholder="votre@email.fr">
    <div class="lbl">Mot de passe</div>
    <input id="lg-pass" class="input" type="password" autocomplete="current-password" placeholder="••••••••••">
    <button class="btn" id="lg-btn">Connexion</button>
    <p style="text-align:center;color:#8ea0bd;font-size:12px;margin-top:14px">Accès dirigeant, société ou agent<br>Compte créé par votre dirigeant</p>
    <p style="text-align:center;margin-top:10px"><a href="#/reset" style="color:#f3dca0;font-size:12px">Première connexion ou mot de passe oublié ?</a></p>
  </div>`;
  document.getElementById('lg-btn').onclick = async () => {
    const email = document.getElementById('lg-email').value.trim();
    const password = document.getElementById('lg-pass').value;
    if(!email || !password){ toast('Email et mot de passe requis'); return; }
    spinner('Connexion…');
    const { error } = await sb.auth.signInWithPassword({ email, password });
    secLog(email, !error);
    if(error){ location.hash='#/login'; render().then(()=>toast('Identifiants incorrects')); return; }
    await logJournal('connexion', {});
    await loadContext();
    if(sessionStorage.getItem('abd-sos-entry')==='1' && S.role==='dirigeant'){ sessionStorage.removeItem('abd-sos-entry'); location.hash='#/sos-essai'; render(); return; }
    location.hash='#/'; render();
  };
});

route('#/reset', async () => {
  $app.innerHTML = `
  <div class="band">ABD 360 Management</div>
  ${hdr('Créer mon mot de passe','Lien sécurisé envoyé par email')}
  <div class="card">
    <p style="font-size:13px;line-height:1.6">Saisissez votre adresse email professionnelle. Vous recevrez un <b>lien sécurisé</b> pour créer votre mot de passe. Aucun mot de passe n'est jamais envoyé par message.</p>
    <div class="lbl">Email</div>
    <input id="rs-email" class="input" type="email" placeholder="votre@email.fr">
    <button class="btn" id="rs-btn">Recevoir le lien sécurisé</button>
    <p style="text-align:center;margin:6px 0 4px"><a href="#/login" style="color:#8ea0bd;font-size:12px">Retour à la connexion</a></p>
  </div>`;
  document.getElementById('rs-btn').onclick = async () => {
    const email = document.getElementById('rs-email').value.trim();
    if(!email){ toast('Email requis'); return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if(error){ toast('Erreur : '+error.message); return; }
    $app.innerHTML = `<div class="band">ABD 360 Management</div>${hdr('Lien envoyé','')}
      <div class="card"><p style="font-size:14px;line-height:1.7">Si un compte existe pour <b>${esc(email)}</b>, un lien sécurisé vient d'être envoyé. Ouvrez-le pour créer votre mot de passe.</p></div>`;
  };
});

/* arrivee depuis le lien mail : definition du mot de passe */
async function recoveryView(){
  $app.innerHTML = `
  <div class="band">ABD 360 Management</div>
  ${hdr('Créer mon mot de passe','Lien sécurisé vérifié')}
  <div class="card">
    <div class="lbl">Nouveau mot de passe</div>
    <input id="np1" class="input" type="password" autocomplete="new-password" placeholder="12 caractères minimum conseillés">
    <div class="lbl">Confirmation</div>
    <input id="np2" class="input" type="password" autocomplete="new-password" placeholder="retapez le mot de passe">
    <button class="btn" id="np-btn">Enregistrer mon mot de passe</button>
  </div>`;
  document.getElementById('np-btn').onclick = async () => {
    const p1=document.getElementById('np1').value, p2=document.getElementById('np2').value;
    if(p1.length < 8){ toast('8 caractères minimum'); return; }
    if(p1!==p2){ toast('Les deux mots de passe diffèrent'); return; }
    const { error } = await sb.auth.updateUser({ password: p1 });
    if(error){ toast('Erreur : '+error.message); return; }
    toast('Mot de passe enregistré');
    await loadContext(); location.hash='#/'; render();
  };
}

route('#/', async () => {
  const prenom = (S.membre && (S.membre.prenom || S.membre.nom)) || '';
  const dateStr = new Date().toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
  if(S.role==='superadmin'){
    $app.innerHTML='<div class="band">ABD 360 Management · console admin</div>'+hdr('Administration ABD 360','Sociétés, accès et publications')+'<div class="grid2"><a class="tile home-link" href="#/admin"><img src="ic-equip.png" alt=""><p class="t1">Sociétés et accès</p></a><a class="tile home-link" href="#/veille"><img src="ic-veille.png" alt=""><p class="t1">Gérer la veille</p></a></div><button class="btn2" onclick="logout()">Se déconnecter</button>'+bottombar('#/');
    return;
  }
  let alertes = [], nbAgents = 0, vacEnCours = 0;
  if(S.societe){
    const { data: ags } = await sb.from('agents').select('*').eq('societe_id', S.societe.id);
    nbAgents = (ags||[]).length;
    (ags||[]).forEach(a => {
      [['carte_pro','Carte pro', a.carte_pro_expiration],['sst','SST', a.sst_expiration]].forEach(([k,label,d]) => {
        const j = jrest(d);
        if(j!==null && j<=30) alertes.push({txt: label+' '+a.prenom+' '+a.nom+(j<0?' expirée':' (J-'+j+')'), ko: j<0});
      });
    });
    const { data: pt } = await sb.from('pointages').select('id').eq('societe_id', S.societe.id).gte('ts', today()+'T00:00:00').eq('type','prise');
    vacEnCours = (pt||[]).length;
  }
  const alertBand = alertes.length
    ? '<div class="card" style="padding:10px 12px"><span class="badge '+(alertes.some(a=>a.ko)?'b-alert':'b-warn')+'">'+alertes.length+' alerte'+(alertes.length>1?'s':'')+' document</span><p style="font-size:11px;color:#f3dca0;margin-top:6px">'+alertes.slice(0,4).map(a=>esc(a.txt)).join(' · ')+'</p></div>'
    : '';
  const isDir = S.role==='dirigeant'||S.role==='superadmin';
  $app.innerHTML = `
  <div class="band">ABD 360 Management</div>
  ${hdr('Bonjour '+prenom, (S.societe?S.societe.nom:'ABD 360')+' · '+dateStr)}
  ${alertBand}
  <div class="grid2">
    <div class="tile" onclick="location.hash='#/planning'"><img src="ic-rdv.png"><p class="t1">Planning</p><p class="t2">${alertes.length? alertes.length+' alerte(s)':'semaine et mois'}</p></div>
    <div class="tile" onclick="location.hash='#/courante'"><img src="ic-main.png"><p class="t1">Main courante</p><p class="t2">${vacEnCours? vacEnCours+' vacation(s) aujourd\'hui':'registre horodaté'}</p></div>
    ${isDir?'<a class="tile home-link" href="#/agents"><img src="ic-agents.png" alt=""><p class="t1">Agents</p><p class="t2">'+(nbAgents? nbAgents+' agents':'Fiches et documents')+'</p></a>':''}
    ${isDir?'<div class="tile" onclick="location.hash=\'#/coffre\'"><img src="ic-docs.png"><p class="t1">Coffre</p><p class="t2">documents rangés</p></div>':''}
    ${S.role==='dirigeant'?'<a class="tile home-link" href="#/societe"><img src="ic-equip.png" alt=""><p class="t1">Profil société</p><p class="t2">Coordonnées et logo</p></a>':''}
    ${isDir?'<div class="tile" onclick="location.hash=\'#/alertes\'"><img src="ic-sec.png"><p class="t1">Alertes</p><p class="t2">expirations · planning</p></div>':''}
    ${isDir?'<div class="tile" onclick="location.hash=\'#/formation\'"><img src="ic-equip.png"><p class="t1">Formation</p><p class="t2">parcours dirigeant</p></div>':''}
    ${S.role==='agent'?'<div class="tile" onclick="location.hash=\'#/pointage\'"><img src="ic-rdv.png"><p class="t1">Pointage</p><p class="t2">prise et fin de service</p></div>':''}
    ${S.role==='superadmin'?'<div class="tile" onclick="location.hash=\'#/admin\'"><img src="ic-equip.png"><p class="t1">Administration</p><p class="t2">sociétés · accès</p></div>':''}
  </div>
  <p style="text-align:center;margin-top:10px"><a href="javascript:logout()" style="color:#8ea0bd;font-size:11px">Se déconnecter</a></p>
  ${bottombar('#/')}`;
});

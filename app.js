/* ABD 360 Management - noyau : config, session, routeur, utilitaires */
const SBU = 'https://vmcxasmlrihrvmxzybsc.supabase.co';
const SBK = 'sb_publishable_0rx5XPoT-hHlIrSdnNeZRw_V2rhkOs-';
const sb = supabase.createClient(SBU, SBK);

const S = { user:null, membre:null, agent:null, societe:null, role:null };
const $app = document.getElementById('app');
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtD = d => d ? new Date(d+'T00:00:00').toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'}) : '—';
const fmtDT = t => new Date(t).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const fmtH = t => t ? t.slice(0,5) : '';
const today = () => new Date().toISOString().slice(0,10);
const initials = (p,n) => ((p||' ')[0]+(n||' ')[0]).toUpperCase();
const isST = a => a && a.type==='sous_traitant';
const dispAgent = a => isST(a) ? (a.societe_nom || a.nom || '') : ((((a&&a.prenom)||'')+' '+((a&&a.nom)||'')).trim());
const initAgent = a => isST(a) ? initials('', (a.societe_nom || a.nom || 'ST')) : initials(a&&a.prenom, a&&a.nom);
const badgeST = a => isST(a) ? ' <span class="badge b-info">Sous-traitant</span>' : '';
const jrest = d => d ? Math.ceil((new Date(d)-new Date())/864e5) : null;

function toast(msg, ms=2600){
  const t=document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t); setTimeout(()=>t.remove(), ms);
}
function spinner(txt){ $app.innerHTML='<div class="band">ABD 360 Management</div>'+(S.role==='agent'?hdr('Chargement','',{showMenu:false}):'')+'<div class="spinner">'+esc(txt||'Chargement…')+'</div>'; }

let contextVersion = 0;
function clearCompanyLogo(){
  if(S.logoUrl) URL.revokeObjectURL(S.logoUrl);
  S.logoUrl = null;
  document.querySelectorAll('.soc-logo').forEach(img=>{ img.hidden=true; img.removeAttribute('src'); });
}
function loadCompanyLogo(soc, version){
  const path = soc?.logo_path;
  if(!path || !path.startsWith(soc.id+'/Societe/Logo/')) return;
  sb.storage.from('coffre').download(path).then(({data:logo})=>{
    if(!logo || version!==contextVersion || !S.user || S.societe?.id!==soc.id || S.societe?.logo_path!==path) return;
    S.logoUrl=URL.createObjectURL(logo);
    document.querySelectorAll('.soc-logo').forEach(img=>{ img.src=S.logoUrl; img.hidden=false; });
  }).catch(()=>{});
}

async function loadContext(){
  const version = ++contextVersion;
  clearCompanyLogo();
  const { data:{ user } } = await sb.auth.getUser();
  if(version!==contextVersion) return false;
  S.user = user;
  S.membre = S.agent = S.societe = S.role = null;
  if(!user) return false;
  const { data: membre } = await sb.from('membres').select('*').eq('user_id', user.id).limit(1).maybeSingle();
  if(version!==contextVersion) return false;
  if(!membre || membre.blocked){ await sb.auth.signOut(); S.user = null; return false; }
  S.membre = membre; S.role = membre.role;
  if(membre && membre.societe_id){
    const { data: soc } = await sb.from('societes').select('*').eq('id', membre.societe_id).maybeSingle();
    if(version!==contextVersion) return false;
    S.societe = soc;
    loadCompanyLogo(soc, version);
    const { data: ag } = await sb.from('agents').select('*').eq('membre_id', membre.id).maybeSingle();
    if(version!==contextVersion) return false;
    S.agent = ag;
  }
  if(S.role === 'superadmin'){
    const { data: socs } = await sb.from('societes').select('*').order('nom');
    S.societes = socs || [];
  }
  return true;
}

const navItems = [
  ['#/','icon.png','Accueil'], ['#/planning','ic-rdv.png','Planning'],
  ['#/courante','ic-main.png','Courante'], ['#/agents','ic-agents.png','Agents'],
  ['#/contrats','ic-contrats.png','Contrats'], ['#/coffre','ic-docs.png','Coffre'],
  ['#/formation','ic-formation.png','Formation'], ['#/veille','ic-veille.png','Veille'],
];
function apNav(){
  if(S.role==='agent') return navItems.filter(([h])=>!['#/agents','#/formation'].includes(h));
  if(S.role==='superadmin') return [navItems[0],['#/admin','ic-equip.png','Administration'],['#/pti-test','ic-sec.png','Test PTI'],navItems[7]];
  return navItems.concat([['#/pti-test','ic-sec.png','Test PTI']]);
}
function bottombar(on){
  const shortcuts=S.role==='agent'?['#/','#/planning','#/courante','#/coffre']:S.role==='superadmin'?['#/','#/admin','#/veille']:['#/','#/planning','#/courante','#/agents'];
  return '<nav class="bottombar" aria-label="Raccourcis">'+apNav().filter(([h])=>shortcuts.includes(h)).map(([h,i,l])=>
    '<a href="'+h+'" class="bb'+(on===h?' on':'')+'"'+(on===h?' aria-current="page"':'')+'><img class="icimg" alt="" src="'+i+'">'+l+'</a>').join('')+'</nav>';
}
function brandLogos(){
  const path = S.societe?.logo_path;
  const scoped = S.user && path && path.startsWith(S.societe.id+'/Societe/Logo/');
  return '<span class="brand-logos"><img src="icon.png" alt="ABD 360" class="app-logo">'+
    (scoped?'<img class="soc-logo" alt="'+esc(S.societe.nom)+'"'+(S.logoUrl?' src="'+esc(S.logoUrl)+'"':' hidden')+'>':'')+'</span>';
}
function hdr(titre, sous, {showMenu=true}={}){
  const menu=S.user&&showMenu?'<button type="button" class="menu-btn" aria-label="Ouvrir le menu" onclick="openAppMenu()"><span aria-hidden="true">☰</span> Menu</button>':'';
  return '<div class="hdr'+(S.user&&S.societe&&(S.role==='agent'||S.role==='dirigeant')?' hdr-societe':'')+'">'+brandLogos()+'<div class="hdr-text"><h1>'+esc(titre)+'</h1><p>'+esc(sous||'')+'</p></div>'+menu+'</div>';
}
function openAppMenu(){
  if(!S.user || document.getElementById('app-menu')) return;
  const dialog=document.createElement('dialog');dialog.id='app-menu';dialog.className='app-menu';
  dialog.setAttribute('aria-labelledby','app-menu-title');
  dialog.innerHTML='<div class="app-menu-heading">'+(S.societe&&(S.role==='agent'||S.role==='dirigeant')?brandLogos():'')+'<h2 id="app-menu-title">ABD 360 Management</h2><button type="button" aria-label="Fermer le menu" data-close-menu autofocus>×</button></div><nav class="app-menu-grid" aria-label="Toutes les rubriques">'+apNav().map(([h,i,l])=>'<a class="tile home-link" href="'+h+'"><img src="'+i+'" alt=""><span>'+l+'</span></a>').join('')+'</nav>';
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove());
  dialog.querySelector('[data-close-menu]').onclick=()=>dialog.close();
  dialog.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>dialog.close()));
  dialog.showModal();
}
function badgeDoc(dateExp, statut){
  if(!dateExp) return '<span class="badge b-info">non renseigné</span>';
  const j = jrest(dateExp);
  const srcc = statut==='verifiee' ? '' : (statut==='calculee' ? ' · à vérifier' : ' · à confirmer');
  if(j < 0) return '<span class="badge b-alert">expirée '+fmtD(dateExp)+srcc+'</span>';
  if(j <= 30) return '<span class="badge b-warn">J-'+j+srcc+'</span>';
  if(j <= 180) return '<span class="badge b-warn">'+fmtD(dateExp)+srcc+'</span>';
  return '<span class="badge b-ok">valide'+srcc+'</span>';
}
function bloque(agent){
  const todayS = today();
  const carteKo = agent.carte_pro_expiration && agent.carte_pro_expiration < todayS && agent.carte_pro_statut==='verifiee';
  const sstKo = agent.sst_expiration && agent.sst_expiration < todayS && agent.sst_statut==='verifiee';
  const raisons = [];
  if(carteKo) raisons.push('carte professionnelle expirée (vérifiée sur scan)');
  if(sstKo) raisons.push('SST expiré (vérifié sur scan)');
  return raisons;
}

/* --- journal (horodaté, non modifiable) --- */
async function logJournal(action, details){
  try{ await sb.from('journal').insert({ societe_id: S.societe ? S.societe.id : null, user_id: S.user ? S.user.id : null, action, details: details||{} }); }catch(e){}
}

/* --- activite d'un agent sur un mois (depuis le planning) --- */
function statsMois(rows){
  let h=0, hn=0, hd=0; const days=new Set();
  (rows||[]).forEach(r => {
    const m = r.missions || {};
    const d = m.date;
    if(!d || !r.heure_debut || !r.heure_fin) return;
    const p1 = r.heure_debut.split(':'), p2 = r.heure_fin.split(':');
    let s = (+p1[0]) + (+p1[1])/60, e = (+p2[0]) + (+p2[1])/60;
    if(e<=s) e += 24;
    h += e-s;
    const n1 = Math.max(s,21), n2 = Math.min(e,30);
    if(n2>n1) hn += n2-n1;
    days.add(d);
    if(new Date(d+'T12:00:00').getDay()===0) hd += e-s;
  });
  return { h: Math.round(h*10)/10, hn: Math.round(hn*10)/10, hd: Math.round(hd*10)/10, j: days.size };
}

/* --- journal de securite des connexions (reussies + echouees) --- */
async function secLog(email, ok){
  try{
    let ip = null;
    try{ const r = await fetch('https://api.ipify.org?format=json'); ip = (await r.json()).ip || null; }catch(e){}
    await sb.rpc('sec_log', { p_email: email||'', p_ok: !!ok, p_ua: navigator.userAgent, p_ip: ip });
  }catch(e){}
}

/* --- routeur --- */
const routes = {};
function route(hash, fn){ routes[hash]=fn; }
async function render(){
  const h = location.hash || '#/';
  if(!S.user && h!=='#/login' && !h.startsWith('#/reset')){ if(h==='#/sos-essai') sessionStorage.setItem('abd-sos-entry','1'); location.hash='#/login'; return; }
  const [path, ...args] = h.slice(2).split('/');
  const arg = args.length ? args.join('/') : undefined;
  if(S.role==='agent' && ['admin','agents','agent-new','agent','module','formation','mission-edit','contrat-new','param-sites'].includes(path)){ location.hash='#/'; return; }
  if(S.role==='superadmin' && !S.societe && !['','admin','veille','login','reset'].includes(path)){ location.hash='#/'; return; }
  const fn = routes['#/'+path] || routes['#/'];
  spinner();
  try{ await fn(arg); }catch(e){ console.error(e); $app.innerHTML = '<div class="band">ABD 360 Management</div>'+(S.role==='agent'?hdr('ABD 360',''):'')+'<div class="spinner">Une erreur est survenue.<br><span class="small">'+esc(e.message||e)+'</span></div>'; }
}
window.addEventListener('hashchange', render);

async function logout(){ ++contextVersion; clearCompanyLogo(); S.user=S.membre=S.agent=S.societe=S.role=null; document.getElementById('app-menu')?.close(); await sb.auth.signOut(); location.hash='#/login'; }

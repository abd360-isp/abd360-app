/* ABD 360 Management - noyau : config, session, routeur, utilitaires */
const SBU = 'https://vmcxasmlrihrvmxzybsc.supabase.co';
const SBK = 'sb_publishable_0rx5XPoT-hHlIrSdnNeZRw_V2rhkOs-';
const sb = supabase.createClient(SBU, SBK);

const MANAGEMENT_ROLES = new Set(['dirigeant','agent']);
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
  if(!membre || membre.blocked || !MANAGEMENT_ROLES.has(membre.role)){ await sb.auth.signOut({scope:'local'}); S.user = null; return false; }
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
  return navItems.concat([['#/pti-test','ic-sec.png','Test PTI']]);
}
function bottombar(on){
  const shortcuts=S.role==='agent'?['#/','#/planning','#/courante','#/coffre']:['#/','#/planning','#/courante','#/agents'];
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
// Les autorisations restent dans les modules qui alimentent les icônes conditionnelles.
function appMenuTile(h,i,l){
 const a=document.createElement('a');a.href=h;a.className='tile home-link';
 const img=document.createElement('img');img.src=i;img.alt='';
 const label=document.createElement('span');label.textContent=l;a.append(img,label);
 if((location.hash||'#/')===h)a.setAttribute('aria-current','page');
 return a;
}
function openAppMenu(){
 if(!S.user || document.getElementById('app-menu')) return;
 const origin=document.activeElement;
 const dialog=document.createElement('dialog');dialog.id='app-menu';dialog.className='app-menu app-menu-mobile app-menu-premium';
 dialog.setAttribute('aria-labelledby','app-menu-title');
 const role=S.role==='agent'?'Espace agent':'Espace société';
 const company=S.societe?.nom;
 dialog.innerHTML=`<header class="app-menu-heading premium-top"><div class="premium-top-shell"><div class="premium-logos">${brandLogos()}</div><div class="premium-identity"><strong>ABD 360</strong><span>${esc(role)}</span></div><button type="button" class="premium-close" aria-label="Fermer le menu" data-close-menu autofocus><svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Fermer</span></button></div></header>
 <main class="premium-menu-content"><section class="premium-intro"><p class="premium-eyebrow"><span aria-hidden="true"></span> ESPACE DE TRAVAIL</p><h2 id="app-menu-title">Menu général</h2>${company?`<p class="premium-company">${esc(company)}</p>`:''}</section>
 <section class="premium-directory"><h3 class="premium-label" id="premium-main-title">Accès principaux</h3><nav class="app-menu-grid app-menu-main" aria-labelledby="premium-main-title"></nav>
 <details class="app-menu-more"><summary><span class="premium-more-mark" aria-hidden="true">＋</span><span class="premium-more-label"><strong>Autres rubriques</strong><small>Tous les accès de votre espace</small></span><span class="premium-caret" aria-hidden="true"></span></summary><nav class="app-menu-grid app-menu-secondary" aria-label="Autres rubriques"></nav></details></section></main>`;
 const a=dialog.querySelector('.app-menu-main'),z=dialog.querySelector('.app-menu-secondary');
 const main=S.role==='agent'?['#/','#/planning','#/courante','#/pointage','#/coffre']:['#/','#/planning','#/courante','#/agents','#/coffre','#/societe'];
 const entries=apNav().concat(S.role==='agent'?[['#/pointage','ic-rdv.png','Pointage']]:[['#/societe','ic-equip.png','Profil société'],['#/alertes','ic-sec.png','Alertes'],['#/planning-sites-consultation','ic-rdv.png','Vue Sites (lecture)'],['#/param-sites','ic-equip.png','Couleurs des sites']]);
 for(const h of main){const [,img,label]=entries.find(x=>x[0]===h);a.append(appMenuTile(h,img,h==='#/courante'?'Main courante':label));}
 for(const [h,img,label] of entries){if(!main.includes(h))z.append(appMenuTile(h,img,label));}
 const more=z.parentElement;
 const title=dialog.querySelector('#app-menu-title');
 const summary=more.querySelector('summary');
 const syncSection=()=>{
  const secondary=more.open;
  dialog.dataset.menuSection=secondary?'secondary':'main';
  title.textContent=secondary?'Autres rubriques':'Menu général';
  summary.querySelector('strong').textContent=secondary?'Retour aux accès principaux':'Autres rubriques';
  summary.querySelector('small').textContent=secondary?'Revenir au menu général':'Tous les accès de votre espace';
  summary.querySelector('.premium-more-mark').textContent=secondary?'←':'＋';
  if(dialog.open)dialog.scrollTop=0;
 };
 more.addEventListener('toggle',syncSection);
 if(z.querySelector('[aria-current=page]'))more.open=true;
 syncSection();
 document.body.append(dialog);
 const menuSignal=new AbortController();
 dialog.addEventListener('close',()=>{menuSignal.abort();dialog.remove();if(origin?.isConnected)origin.focus({preventScroll:true});});
 dialog.querySelector('[data-close-menu]').onclick=()=>dialog.close();
 dialog.addEventListener('click',ev=>{if(ev.target.closest('a[href^="#/"]'))dialog.close();});
 dialog.showModal();
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()},{once:true,signal:menuSignal.signal});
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
    await sb.rpc('sec_log', { p_email: email||'', p_ok: !!ok, p_ua: navigator.userAgent, p_ip: null });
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
  const fn = routes['#/'+path] || routes['#/'];
  spinner();
  try{ await fn(arg); }catch(e){ console.error(e); $app.innerHTML = '<div class="band">ABD 360 Management</div>'+(S.role==='agent'?hdr('ABD 360',''):'')+'<div class="spinner">Une erreur est survenue.<br><span class="small">'+esc(e.message||e)+'</span></div>'; }
}
window.addEventListener('hashchange', render);

async function logout(){ ++contextVersion; clearCompanyLogo(); S.user=S.membre=S.agent=S.societe=S.role=null; document.getElementById('app-menu')?.close(); await sb.auth.signOut(); location.hash='#/login'; }

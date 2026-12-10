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
const jrest = d => d ? Math.ceil((new Date(d)-new Date())/864e5) : null;

function toast(msg, ms=2600){
  const t=document.createElement('div'); t.className='toast'; t.textContent=msg;
  document.body.appendChild(t); setTimeout(()=>t.remove(), ms);
}
function spinner(txt){ $app.innerHTML='<div class="band">ABD 360 Management</div><div class="spinner">'+esc(txt||'Chargement…')+'</div>'; }

async function loadContext(){
  const { data:{ user } } = await sb.auth.getUser();
  S.user = user;
  if(!user) return false;
  const { data: membre } = await sb.from('membres').select('*').eq('user_id', user.id).limit(1).maybeSingle();
  S.membre = membre; S.role = membre ? membre.role : null;
  if(membre && membre.societe_id){
    const { data: soc } = await sb.from('societes').select('*').eq('id', membre.societe_id).maybeSingle();
    S.societe = soc;
    const { data: ag } = await sb.from('agents').select('*').eq('membre_id', membre.id).maybeSingle();
    S.agent = ag;
  }
  if(S.role === 'superadmin'){
    const { data: socs } = await sb.from('societes').select('*').order('nom');
    S.societes = socs || [];
  }
  return true;
}

function bottombar(on){
  const items = [
    ['#/','icon.png','Accueil'],
    ['#/planning','ic-rdv.png','Planning'],
    ['#/courante','ic-main.png','Courante'],
    ['#/agents','ic-agents.png','Agents'],
  ];
  return '<div class="bottombar">' + items.map(([h,i,l]) =>
    '<div class="bb'+(on===h?' on':'')+'" onclick="location.hash=\''+h+'\'"><img class="icimg" src="'+i+'">'+l+'</div>').join('') + '</div>';
}
function hdr(titre, sous){
  return '<div class="hdr"><img src="icon.png" style="width:38px;height:38px;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.4)"><div><h1>'+esc(titre)+'</h1><p>'+esc(sous||'')+'</p></div></div>';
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

/* --- routeur --- */
const routes = {};
function route(hash, fn){ routes[hash]=fn; }
async function render(){
  const h = location.hash || '#/';
  if(!S.user && h!=='#/login' && !h.startsWith('#/reset')){ location.hash='#/login'; return; }
  const [path, arg] = h.slice(2).split('/');
  const fn = routes['#/'+path] || routes['#/'];
  spinner();
  try{ await fn(arg); }catch(e){ console.error(e); $app.innerHTML = '<div class="band">ABD 360 Management</div><div class="spinner">Une erreur est survenue.<br><span class="small">'+esc(e.message||e)+'</span></div>'; }
}
window.addEventListener('hashchange', render);

async function logout(){ await sb.auth.signOut(); S.user=null; location.hash='#/login'; }

/* Accueil Société · mise en page ; les autorisations restent dans les parcours existants. */
(()=>{'use strict';
const former=routes['#/'];
const icons={"logo":"<path d=\"m12 2 8 5v7c0 4.5-5.2 7.8-8 9-2.8-1.2-8-4.5-8-9V7z\"/><path d=\"m8.4 12.2 3.6-3.6 3.6 3.6-3.6 3.6z\"/>","plan":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M16 3v4M8 3v4M3 10h18m-14 4h2m3 0h2m3 0h1M7 17h2m3 0h2\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"8.8\"/><path d=\"M12 7v5l3 2\"/>","book":"<path d=\"M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zm0 0v13m3-10h2m-2 4h2M6 10h2m-2 4h2\"/>","safe":"<rect x=\"3\" y=\"4.5\" width=\"18\" height=\"15\" rx=\"2\"/><circle cx=\"12\" cy=\"12\" r=\"3.5\"/><path d=\"M12 8.5v2m0 3v2M8.5 12h2m3 0h2M6 21v-1m12 1v-1\"/>","invoice":"<path d=\"M6 3h9l4 4v14H6zM14 3v5h5m-9 4h5m-5 4h5\"/>","contract":"<path d=\"M13 20H6V4h9l3 3v5M9 9h5m-5 4h3m1.5 4.5 5.6-5.6 2 2-5.6 5.6-2.9.9z\"/>","training":"<path d=\"m2 9 10-5 10 5-10 5zM6 11v5c2.5 3 9.5 3 12 0v-5m3 0v5\"/>","watch":"<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"m12 12 6-6m-6 1v1m-5 4h1m4 4v1m4-5h1\"/><circle cx=\"12\" cy=\"12\" r=\"1.5\"/>","client":"<path d=\"M8 21H4V6l8-3 8 3v15h-4M9 21v-7h6v7M8 9h1m3 0h1m3 0h1\"/>","menu":"<path d=\"M4 6h16M4 12h16M4 18h16\"/>"};
const svg=(key,cl='')=>`<svg class="${cl}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
const tile=(icon,title,sub,href,opt='')=>{
const markup=`<div class="sq">${svg(icon)}</div><div class="txt"><h3>${title}</h3><p>${sub}</p></div><span class="chev" aria-hidden="true">${href?'›':'·'}</span>`;
return href?`<a class="tile home-link abd-acc-main ${opt}" href="${href}">${markup}</a>`:`<div class="tile abd-acc-main abd-acc-off ${opt}" aria-disabled="true">${markup}</div>`;
};
const isHome=()=>['','#/'].includes(location.hash);
const signature=()=>S.user?.id&&S.societe?.id&&S.role==='dirigeant'?[contextVersion,S.user.id,S.societe.id].join(':'):null;
const timeline=()=>{const dt=new Date(), entries=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(dt).map(x=>[x.type,x.value]));return {day:`${entries.year}-${entries.month}-${entries.day}`,time:`${entries.hour}:${entries.minute}:00`};};
route('#/', async()=>{
 const id=signature();if(!id)return former();
 if(!location.hash)history.replaceState(history.state,'',location.pathname+location.search+'#/');
 const company=S.societe.id;
 const shell=document.createElement('main');shell.className='abd-acc-shell';shell.id='abd-acc-shell';
 shell.innerHTML=`<header class="top"><div class="brandmark">${svg('logo')}</div><div class="brand"><b>ABD 360</b><span>ESPACE SOCIÉTÉ</span></div><div class="acc-head-spacer"></div><button class="menu" type="button" aria-label="Ouvrir le menu">${svg('menu')}<span>Menu</span></button></header>
 <section class="hero" aria-labelledby="abd-acc-title"><div class="orb" aria-hidden="true"><svg viewBox="0 0 244 170" fill="none"><circle cx="173" cy="86" r="80"/><circle cx="173" cy="86" r="60"/><circle cx="173" cy="86" r="40"/><path d="M80 86h164M173 6v160M117 31l112 111M117 142 229 31"/><path stroke-width="2" d="m173 56 22 12v16c0 12-7 22-22 30-15-8-22-18-22-30V68z"/><circle cx="132" cy="86" r="3.5" fill="#e8c785"/><circle cx="221" cy="46" r="3" fill="#e8c785"/></svg></div>
 <div class="eyebrow"><span></span>${esc(S.societe.nom||'Votre société')}</div><h1 id="abd-acc-title">Tableau de bord</h1><p>Retrouvez les opérations, les documents et le suivi client de votre société.</p>
 <div class="keyline"><a href="#/planning"><b data-count="planned">…</b><span>missions prévues aujourd’hui</span></a><a href="#/courante"><b data-count="checkin">…</b><span>prises de service pointées aujourd’hui</span></a><div><b>Fermé</b><span>Accès Client</span></div></div></section>
 <div class="between"><h2 id="abd-acc-rubriques">Vos espaces</h2><span>9 RUBRIQUES</span></div>`;
 const grid=document.createElement('nav');grid.className='grid2 abd-acc-grid';grid.setAttribute('aria-labelledby','abd-acc-rubriques');
 grid.innerHTML=tile('plan','Planning','Affectations et vacations','#/planning')+tile('clock','Pointage','Registre des prises et fins de service','#/courante','abd-acc-pointage')+tile('book','Main courante','Événements et rondes','#/courante')+tile('safe','Coffre','Documents à accès privé','#/coffre')+tile('invoice','Devis / Factures','Accès selon vos droits',null,'abd-acc-billing')+tile('contract','Contrats','Documents et relecture','#/contrats')+tile('training','Formation','Modules et suivi','#/formation')+tile('watch','Veille','Règles et mises à jour','#/veille')+tile('client','Espace Client','Ouverture non activée',null,'client');
 const tail=document.createElement('div');tail.className='abd-acc-tail';
 tail.innerHTML=`<a href="#/planning" class="next"><div class="sq">${svg('plan')}</div><div><span>PROCHAINE MISSION PRÉVUE</span><b data-next>Planning des missions</b></div><time data-next-time hidden></time></a>
 <div class="abd-acc-alert" hidden></div><details class="abd-acc-more"><summary>Autres accès</summary><div class="abd-acc-secondary"><a href="#/agents">Équipe</a><a href="#/societe">Profil Société</a><a href="#/alertes">Alertes</a><div data-extra-links></div></div></details>
 <div class="abd-acc-logout"><button type="button">Se déconnecter</button></div>`;
 // Keep this direct .grid2 child for the existing authorization-scoped entry points.
 $app.replaceChildren(shell,grid,tail);$app.classList.add('abd-acc-active');
 shell.querySelector('.menu').onclick=openAppMenu;tail.querySelector('.abd-acc-logout button').onclick=logout;
 const companyLogo=()=>{const p=S.societe?.logo_path;if(!p||!p.startsWith(company+'/Societe/Logo/'))return;const i=document.createElement('img');i.className='soc-logo abd-acc-company-logo';i.alt='Logo Société';i.hidden=!S.logoUrl;if(S.logoUrl)i.src=S.logoUrl;shell.querySelector('.top').insertBefore(i,shell.querySelector('.menu'));};companyLogo();
 const alive=()=>grid.isConnected&&isHome()&&signature()===id;
 const dynamic=()=>{if(!alive())return;
   const more=tail.querySelector('[data-extra-links]');
   for(const a of grid.querySelectorAll('[data-terrain-tile],[data-prepaie],[data-cdd-mode-a]')){const label=a.querySelector('.t1')?.textContent||a.textContent;const routeLabels={'#/terrain-sites':'Sites et ordres de mission','#/prepaie':'Prépaie','#/contrats-cdd':'CDD Mode A'};a.className='abd-acc-extra-link';a.textContent=routeLabels[a.getAttribute('href')]||label;more.append(a);}
   const bill=grid.querySelector('[data-doc-tile]');
   if(bill&&!bill.classList.contains('abd-acc-bill-live')){bill.classList.add('abd-acc-bill-live');bill.innerHTML=`<div class="sq">${svg('invoice')}</div><div class="txt"><h3>Devis / Factures</h3><p>Devis, factures et historique</p></div><span class="chev" aria-hidden="true">›</span>`;}
 };
 const watcher=new MutationObserver(dynamic);watcher.observe(grid,{childList:true});dynamic();
 window.addEventListener('hashchange',()=>watcher.disconnect(),{once:true});
 const {day,time}=timeline();
 const run=(action,update)=>Promise.resolve().then(action).then(v=>{if(alive()&&!v?.error)update(v);}).catch(()=>{});
 run(()=>sb.from('missions').select('id',{head:true,count:'exact'}).eq('societe_id',company).eq('date',day),v=>{if(Number.isInteger(v?.count)){const n=shell.querySelector('[data-count="planned"]');n.textContent=v.count;n.nextElementSibling.textContent=v.count===1?'mission prévue aujourd’hui':'missions prévues aujourd’hui';}});
 run(()=>sb.from('pointages').select('id',{head:true,count:'exact'}).eq('societe_id',company).eq('type','prise').gte('ts',day+'T00:00:00'+parisOffset(day)).lt('ts',nextDate(day)+'T00:00:00'+parisOffset(nextDate(day))),v=>{if(Number.isInteger(v?.count)){const n=shell.querySelector('[data-count="checkin"]');n.textContent=v.count;n.nextElementSibling.textContent=v.count===1?'prise de service pointée aujourd’hui':'prises de service pointées aujourd’hui';}});
 run(()=>sb.rpc('abd_terrain_actif',{p_societe:company}),v=>{if(v.data!==true)return;const a=grid.querySelector('.abd-acc-pointage');a.href='#/terrain-exceptions';a.querySelector('p').textContent='Signalements à contrôler';});
 const q=()=>sb.from('missions').select('id,date,heure_debut,sites(nom)').eq('societe_id',company).order('date').order('heure_debut').order('id').limit(1);
 run(async()=>{const now=await q().eq('date',day).gte('heure_debut',time);return now.error||now.data?.length?now:q().gt('date',day);},v=>{
   const item=v.data?.[0], label=tail.querySelector('[data-next]');if(!item){label.textContent='Aucune mission à venir';return;}
   label.textContent=item.sites?.nom||'Mission prévue';const stamp=tail.querySelector('[data-next-time]');stamp.textContent=(item.date===day?'Aujourd’hui':String(item.date).split('-').reverse().join('/'))+' · '+fmtH(item.heure_debut);stamp.hidden=false;
 });
 run(()=>sb.from('agents').select('prenom,nom,carte_pro_expiration,sst_expiration').eq('societe_id',company).or(`carte_pro_expiration.lte.${plusDays(day,30)},sst_expiration.lte.${plusDays(day,30)}`).limit(100),v=>{
  const alerts=[];for(const a of v.data||[])for(const [name,date] of [['Carte pro',a.carte_pro_expiration],['SST',a.sst_expiration]]){if(!date)continue;const j=jrest(date);if(j!==null&&j<=30)alerts.push(name+' '+[a.prenom,a.nom].filter(Boolean).join(' ')+(j<0?' · expirée':' · J-'+j));}
  if(!alerts.length)return;const h=tail.querySelector('.abd-acc-alert');h.hidden=false;const a=document.createElement('a');a.href='#/alertes';a.textContent='Alertes documentaires : '+alerts.slice(0,3).join(' / ');h.append(a);
 });
});
function plusDays(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function nextDate(day){return plusDays(day,1);}
function parisOffset(day){const d=new Date(day+'T00:00:00Z');const z=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',timeZoneName:'longOffset'}).formatToParts(d).find(x=>x.type==='timeZoneName')?.value;return z?.replace('GMT','')||'+00:00';}
const sweep=new MutationObserver(()=>{if(!$app.querySelector(':scope > .abd-acc-shell'))$app.classList.remove('abd-acc-active');});sweep.observe($app,{childList:true});
})();

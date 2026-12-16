/* Vue Sites séparée, lecture seule. Ne modifie ni formulaires ni RPC ni droits. */
(()=>{
 const hash='#/planning-sites-consultation', old=routes['#/planning'];
 if(typeof old!=='function')return;
 const scoped=()=>S.role==='dirigeant'&&!!S.user?.id&&!!S.societe?.id;
 const node=(t,cl,txt)=>{const n=document.createElement(t);if(cl)n.className=cl;if(txt!=null)n.textContent=txt;return n;};
 const iso=(y,m,d)=>[y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
 const snap=()=>[contextVersion,S.user?.id,S.societe?.id];
 const same=(p,h)=>scoped()&&location.hash===h&&p.every((v,i)=>v===snap()[i]);
 const button=(label,fn)=>{const b=node('button','ro-button',label);b.type='button';b.onclick=fn;return b;};
 let month=0, generation=0;
 function installLink(){
  if(!scoped()||location.hash!=='#/planning'||$app.querySelector('[data-ro-sites]'))return;
  const nav=$app.querySelector('nav.bottombar');if(!nav)return;
  const link=node('a','btn2 ro-link','Vue Sites · consultation');link.href=hash;link.dataset.roSites='';nav.before(link);
 }
 route('#/planning',async(...args)=>{const p=snap();await old(...args);if(same(p,'#/planning'))installLink();});

 route(hash,async()=>{
  if(!scoped()){$app.replaceChildren(node('p','ro-warn','Cette vue est réservée au dirigeant de la société.'));return;}
  const p=snap(), g=++generation,active=()=>same(p,hash)&&g===generation;
  const now=new Date(), calendar=new Date(now.getFullYear(),now.getMonth()+month,1), y=calendar.getFullYear(), m=calendar.getMonth()+1, max=new Date(y,m,0).getDate();
  const wrapping=node('section','ro-sites');
  wrapping.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Vue Sites · consultation',calendar.toLocaleDateString('fr-FR',{month:'long',year:'numeric'}));
  wrapping.append(node('p','ro-guide','Lecture seule. Les compteurs indiquent les affectations enregistrées, pas l’effectif requis. Pour modifier une mission, utilisez le planning habituel.'));
  const back=node('a','ro-button','Ouvrir le planning habituel');back.href='#/planning';
  const nav=node('nav','ro-nav');nav.setAttribute('aria-label','Mois du planning');nav.append(button('Mois précédent',()=>{month--;render();}),button('Mois suivant',()=>{month++;render();}));
  const status=node('p','ro-guide','Chargement des missions…');status.setAttribute('role','status');wrapping.append(nav,back,status);$app.replaceChildren(wrapping);
  try{
   const sites=await sb.from('sites').select('id,societe_id,nom').eq('societe_id',p[2]).order('nom');
   if(!active())return;
   if(sites.error||!Array.isArray(sites.data))throw Error('Liste des sites indisponible');
   const found=new Map(),first=iso(y,m,1),last=iso(y,m,max),step=200;
   for(let start=0;;start+=step){
    if(start>=10000)throw Error('Trop de missions pour la lecture mensuelle');
    const q=await sb.from('missions').select('id,societe_id,site_id,date,heure_debut,heure_fin,qualification,sites(nom),mission_agents(id,heure_debut,heure_fin,agents(prenom,nom))').eq('societe_id',p[2]).gte('date',first).lte('date',last).order('date').order('id').range(start,start+step-1);
    if(!active())return;
    if(q.error||!Array.isArray(q.data))throw Error('Liste des missions indisponible');
    for(const r of q.data)if(r.societe_id===p[2]&&r.date>=first&&r.date<=last)found.set(r.id,r);
    if(q.data.length<step)break;
   }
   const list=[...found.values()],grouped=new Map();
   for(const site of sites.data)if(site.societe_id===p[2]&&site.id)grouped.set(site.id,{nom:site.nom||'Site sans nom',days:new Map()});
   if(!list.length)status.textContent='Aucune mission enregistrée pour ce mois.';
   else status.textContent='Balayez la grille pour voir le mois entier.';
   if(!list.length&&!grouped.size)return;
   for(const mission of list){const key=mission.site_id||null;const row=grouped.get(key)||{nom:key?(mission.sites?.nom||'Site sans nom'):'Missions sans site',days:new Map()};
    const day=row.days.get(mission.date)||[];day.push(mission);row.days.set(mission.date,day);grouped.set(key,row);}
   const scroll=node('div','ro-grid');scroll.setAttribute('tabindex','0');scroll.setAttribute('aria-label','Planning mensuel par site');
   const table=node('table','ro-table'), thead=node('thead'), tbody=node('tbody'), headers=node('tr');
   const th=node('th','ro-fixed','Site');th.scope='col';headers.append(th);
   for(let d=1;d<=max;d++){const day=node('th','ro-day',d);day.scope='col';day.append(node('small','',new Date(y,m-1,d).toLocaleDateString('fr-FR',{weekday:'short'})));headers.append(day);}
   thead.append(headers);table.append(thead,tbody);const detail=node('section','ro-detail');detail.hidden=true;detail.setAttribute('aria-live','polite');
   const mark=new Set();
   function show(row,date,missions,clicked){for(const b of mark)b.setAttribute('aria-pressed',String(b===clicked));detail.hidden=false;detail.replaceChildren(node('h2','',`${row.nom} · ${date.split('-').reverse().join('/')}`));
    for(const mission of missions){const part=node('div','ro-mission');part.append(node('h3','',mission.qualification||'Mission'),node('p','',horaire(mission)));
     for(const a of mission.mission_agents||[]){const nom=[a.agents?.prenom,a.agents?.nom].filter(Boolean).join(' ')||'Agent affecté';part.append(node('p','',`${nom} · ${horaire(mission,a)}`));}
     if(!mission.mission_agents?.length)part.append(node('p','','Aucun agent affecté'));detail.append(part);}
   }
   const horaire=(x,a={})=>{const from=a.heure_debut||x.heure_debut,to=a.heure_fin||x.heure_fin;return from&&to?`${from.slice(0,5)}–${to.slice(0,5)}`:'Horaires non renseignés';};
   for(const row of [...grouped.values()].sort((a,b)=>a.nom.localeCompare(b.nom,'fr'))){const tr=node('tr'), name=node('th','ro-fixed',row.nom);name.scope='row';tr.append(name);
    for(let d=1;d<=max;d++){const date=iso(y,m,d),missions=row.days.get(date),cell=node('td');if(missions){const total=missions.reduce((n,v)=>n+(v.mission_agents?.length||0),0);
     const b=button(total?`${total} aff.`:'Sans agent',()=>show(row,date,missions,b));b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',`${row.nom} ${date} : ${missions.length} mission${missions.length===1?'':'s'}, ${total} affectation${total===1?'':'s'}`);b.classList.add(total?'ro-has':'ro-empty');mark.add(b);cell.append(b);}tr.append(cell);}
    tbody.append(tr);
   }
   scroll.append(table);wrapping.append(scroll,detail);
  }catch{if(active())status.textContent='Consultation indisponible. Le planning habituel reste accessible.';}
 });
 // The established shell can finish its first render while this optional route is loading.
 // Repair only this exact route when it shows a different screen; no navigation or auth change.
 let bootRepair=0;
 const observe=()=>{installLink();if(location.hash!==hash||!S.user||bootRepair>=4||$app.querySelector('.ro-sites,.ro-warn,.spinner'))return;
  bootRepair++;Promise.resolve().then(()=>{if(location.hash===hash&&S.user&&!$app.querySelector('.ro-sites,.ro-warn,.spinner'))render();});};
 const instance=new MutationObserver(observe);instance.observe($app,{childList:true});observe();
})();

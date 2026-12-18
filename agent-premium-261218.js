/* Accueil Agent : navigation et extrait du planning déjà accessible à l’agent. */
(()=>{'use strict';
const former=routes['#/'];
const tiles=[['planning','Calendrier de mes vacations','Consulter les horaires et les consignes','ic-rdv.png','Planning'],['pointage','Prise et fin de service','Ouvrir le pointage de ma vacation','ic-equip.png','Pointage'],['courante','Registre de terrain','Consulter ou écrire une entrée autorisée','ic-main.png','Main courante'],['coffre','Mes documents','Consulter ou déposer une pièce','ic-docs.png','Coffre'],['contrats','Mes contrats','Consulter les documents mis à disposition','ic-contrats.png','Contrats'],['veille','Veille','Consulter les dernières consignes','ic-veille.png','Veille']];
const active=()=>S.role==='agent'&&S.user?.id&&S.agent?.id&&S.societe?.id?[contextVersion,S.user.id,S.agent.id,S.societe.id].join('|'):null;
const isHome=()=>['','#/'].includes(location.hash);
const stamp=()=>{const entries=Object.fromEntries(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {day:`${entries.year}-${entries.month}-${entries.day}`,time:`${entries.hour}:${entries.minute}`};};
route('#/',async()=>{
 const key=active();if(!key)return former();
 const agent=S.agent.id, company=S.societe.id;
 const shell=document.createElement('main');shell.className='abd-agent-home';
 const name=[S.agent.prenom].filter(Boolean).join(' ');
 shell.innerHTML=`<header class="abd-agent-top">${brandLogos()}<div><strong>ABD 360</strong><span>ESPACE AGENT</span></div><button type="button" aria-label="Ouvrir le menu">Menu</button></header>
 <section class="abd-agent-hero"><span class="abd-agent-kicker">MON ESPACE TERRAIN</span><h1>${name?'Bonjour '+esc(name):'Mon espace agent'}</h1><p>${esc(S.societe.nom||'Votre société')} · Planning, pointage et documents.</p></section>
 <section class="abd-agent-next" aria-labelledby="abd-agent-next-title"><h2 id="abd-agent-next-title">Prochaine vacation prévue</h2><p class="abd-agent-next-time" hidden></p><p class="abd-agent-next-name" role="status">Lecture du planning…</p><a href="#/planning">Voir mon planning</a></section>
 <section aria-labelledby="abd-agent-links-title" class="abd-agent-links"><h2 id="abd-agent-links-title">Mes accès</h2><nav>${tiles.map(([route,header,sub,icon,kicker])=>`<a href="#/${route}"><img src="${icon}" alt=""><span><small>${kicker}</small><strong>${header}</strong><span>${sub}</span></span><span aria-hidden="true">›</span></a>`).join('')}</nav></section>
 <footer><button type="button">Se déconnecter</button></footer>`;
 $app.replaceChildren(shell);shell.querySelector('header button').onclick=openAppMenu;shell.querySelector('footer button').onclick=logout;
 const {day,time}=stamp();const before=active();const note=shell.querySelector('.abd-agent-next-name');
 const horizon=new Date(day+'T12:00:00Z');horizon.setUTCDate(horizon.getUTCDate()+45);
 Promise.resolve(sb.from('mission_agents').select('id,agent_id,heure_debut,heure_fin,missions!inner(date,societe_id,heure_debut,heure_fin,sites(nom,societe_id))').eq('agent_id',agent).eq('missions.societe_id',company).gte('missions.date',day).lte('missions.date',horizon.toISOString().slice(0,10)).order('id')).then(({data,error})=>{
   if(before!==active()||!shell.isConnected||!isHome())return;
   if(error||!Array.isArray(data)){note.textContent='Planning indisponible pour le moment.';return;}
   const next=data.filter(r=>r.agent_id===agent&&r.missions?.societe_id===company).map(r=>({day:r.missions?.date, start:r.heure_debut||r.missions?.heure_debut,end:r.heure_fin||r.missions?.heure_fin,site:r.missions?.sites?.societe_id===company?r.missions.sites.nom:null})).filter(v=>v.day&&v.start&&(v.day>day||v.start.slice(0,5)>=time)).sort((a,b)=>(a.day+a.start).localeCompare(b.day+b.start))[0];
   if(!next){note.textContent='Aucune vacation à venir dans les 45 prochains jours.';return;}
   note.textContent=next.site||'Vacation planifiée';
   const t=shell.querySelector('.abd-agent-next-time');t.textContent=(next.day===day?'Aujourd’hui':next.day.split('-').reverse().join('/'))+' · '+fmtH(next.start)+(next.end?' à '+fmtH(next.end):'');t.hidden=false;
 }).catch(()=>{if(before===active()&&shell.isConnected&&isHome())note.textContent='Planning indisponible pour le moment.';});
});
})();

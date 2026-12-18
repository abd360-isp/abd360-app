/* Présentation seulement : pas d'appels API, pas de duplication des écrans. */
(()=>{'use strict';
const operation=new Map([['planning','planning'],['planning-premium-detail','planning'],['mission','planning'],['mission-edit','planning'],['jour','planning'],['planning-classique','planning'],['planning-sites-consultation','planning'],['courante','courante'],['pointage','pointage'],['terrain','pointage'],['terrain-exceptions','pointage'],['alertes','alertes']]);
const update=()=>{
  const route=(location.hash||'#/').slice(2).split('/')[0], part=operation.get(route);
  if(!part||!S.user||!['dirigeant','agent'].includes(S.role)){delete $app.dataset.abdOp;return;}
  $app.dataset.abdOp=part;
  if(part==='courante'){const nav=$app.querySelector(':scope > .bottombar'), action=nav?.previousElementSibling;
   if(action?.querySelector(':scope > .grid2 .evbtn')&&!action.dataset.abdOpNew){const panel=$app.querySelector(':scope > #mc-archives');const hdr=$app.querySelector(':scope > .hdr');action.dataset.abdOpNew='1';for(const control of action.querySelectorAll('.evbtn'))control.textContent=control.textContent.replace(/^[^\p{L}]+/u,'');(panel||hdr)?.before(action);if(!panel&&hdr)hdr.after(action);}
  }
};
window.addEventListener('hashchange',update);new MutationObserver(update).observe($app,{childList:true});update();
})();

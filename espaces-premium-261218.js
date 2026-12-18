/* Présentation des espaces existants, sans effet sur les autorisations et sans réseau. */
(()=>{'use strict';
const docs=new Set(['coffre','contrats','contrat-new','contrats-cdd','devis-factures','prepaie','formation','module','veille','agents','agent','agent-new','societe','param-sites','terrain-sites','terrain-invitations']);
const badge='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 8 5v7c0 4.5-5.2 7.8-8 9-2.8-1.2-8-4.5-8-9V7z"/><path d="m8.4 12.2 3.6-3.6 3.6 3.6-3.6 3.6z"/></svg>';
const loginLabels=Object.freeze({'lg-email':'Adresse e-mail','lg-pass':'Mot de passe','rs-email':'Adresse e-mail professionnelle','np1':'Nouveau mot de passe','np2':'Confirmer le mot de passe'});
const copy=Object.freeze({'lg-email':['Connexion','Espace Société et Agent'],'rs-email':['Mot de passe oublié ?','Recevez un lien sécurisé pour choisir votre mot de passe.'],'np1':['Choisir mon mot de passe','Lien sécurisé vérifié.']});
function assignLabels(){
 for(const [id,title] of Object.entries(loginLabels)){
  const input=$app.querySelector('#'+id),prev=input?.previousElementSibling;if(!prev?.classList.contains('lbl')||prev.tagName==='LABEL')continue;
  const label=document.createElement('label');label.htmlFor=id;label.className='lbl';label.textContent=title;prev.replaceWith(label);
 }
}
function gate(){
 const entry=$app.querySelector('#lg-email,#rs-email,#np1');if(!entry){delete $app.dataset.abdGate;return;}
 $app.dataset.abdGate=entry.id;
 const panel=entry.parentElement;panel.classList.add('abd-gate-panel');
 if(!panel.querySelector(':scope > .abd-gate-heading')){
  const desc=copy[entry.id],h=document.createElement('header');h.className='abd-gate-heading';h.innerHTML=`<span class="abd-gate-shield">${badge}</span><span class="abd-gate-kicker">ABD 360</span><h1>${desc[0]}</h1><p>${desc[1]}</p>`;
  const main=$app.querySelector(':scope > .hdr')||($app.querySelector('#lg-email')?panel.previousElementSibling:null);if(main&&main!==panel)main.hidden=true;
  panel.prepend(h);
 }
 assignLabels();
}
const folders=Object.freeze({'#/coffre/Agents':['Agents','Pièces et dossiers individuels'],'#/coffre/Documents société':['Documents Société','Pièces et dossiers de l’entreprise'],'#/coffre/SousTraitants':['Sous-traitants','Documents de vos partenaires']});
function vaultCards(){
  if(location.hash!=='#/coffre'||S.role!=='dirigeant')return;
  for(const a of $app.querySelectorAll(':scope > .coffre-link')){
    if(a.classList.contains('abd-desk-folder'))continue;
    const data=folders[a.getAttribute('href')];if(!data)continue;
    a.classList.add('abd-desk-folder');a.innerHTML=`<span class="abd-folder-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h7l2 3h9v11H3z"/><path d="M3 10h18"/></svg></span><span><strong>${data[0]}</strong><small>${data[1]}</small></span><span class="abd-folder-arrow" aria-hidden="true">›</span>`;
  }
}
function paint(){
 const p=(location.hash||'#/').slice(2).split('/')[0];
 if(!S.user||!['agent','dirigeant'].includes(S.role)||!docs.has(p))delete $app.dataset.abdDesk;
 else $app.dataset.abdDesk=p==='prepaie'?'prepaie':p==='devis-factures'?'facturation':p==='coffre'?'coffre':'dossiers';
 if(p==='coffre')vaultCards();
 gate();
}
new MutationObserver(paint).observe($app,{childList:true,subtree:true});window.addEventListener('hashchange',paint);paint();
})();

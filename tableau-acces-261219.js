(()=>{'use strict';

const target='#/acces-societe', stateLabels={actif:'Actif',en_attente:'En attente',suspendu:'Suspendu',indisponible:'Indisponible'};
const node=(tag,txt,classe)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(classe)el.className=classe;return el;};
const ctx=()=>S.user&&S.societe&&S.role==='dirigeant'?{id:S.societe.id,uid:S.user.id,version:contextVersion}:null;
const alive=x=>{const now=ctx();return !!now&&now.id===x.id&&now.uid===x.uid&&now.version===x.version;};
const old=routes['#/'];
route('#/',async ()=>{
 await old();const x=ctx(), shelf=document.querySelector('#abd-acc-shell .keyline');if(!x||!shelf||!shelf.isConnected)return;
 const pilot=await sb.rpc('abd_societe_acces_actif',{p_societe:x.id});if(pilot.data!==true||!alive(x)||!shelf.isConnected)return;
 const section=node('a',undefined,'abd-tile-acces');section.href=target;section.dataset.compteur='agents';const b=node('b','…'),label=node('span','Accès agents');section.append(b,label);shelf.append(section);shelf.classList.add('abd-avec-acces');
 const current=shelf.querySelector(':scope > div > b');if(!current)return;const client=current.parentElement, link=node('a',undefined,'abd-tile-acces');link.href=target;link.dataset.compteur='clients';const cn=node('b','…'),cs=node('span','Accès client');link.append(cn,cs);client.replaceWith(link);
 const {data,error}=await sb.rpc('abd_societe_acces_tableau',{p_societe:x.id});if(!alive(x)||!shelf.isConnected)return;
 if(error||!data){b.textContent=cn.textContent='Indisponible';return;}
 b.textContent=String(data.agents_actifs);cn.textContent=data.client_ouvert?String(data.clients_actifs):'Fermé';
 b.setAttribute('aria-label',data.agents_actifs+' agents actifs');cn.setAttribute('aria-label',data.client_ouvert?data.clients_actifs+' clients actifs':'Portail Client fermé');
 const oldClient=$app.querySelector('.abd-acc-grid .tile.client');if(oldClient){const manage=node('a',undefined,'tile home-link abd-acc-main client');manage.href=target;for(const el of oldClient.children)manage.append(el.cloneNode(true));manage.removeAttribute('aria-disabled');const t=manage.querySelector('p');if(t)t.textContent=data.client_ouvert?'Gérer les droits du portail':'Portail fermé · Gérer les accès';const k=manage.querySelector('.chev');if(k)k.textContent='›';oldClient.replaceWith(manage);}
});
route(target,async()=>{
 const x=ctx();if(!x){$app.innerHTML='<div class="band">ABD 360 Management</div><section class="card"><p>Accès réservé au dirigeant de la société.</p><a href="#/">Retour à l’accueil</a></section>';return;}
 $app.innerHTML='<div class="band">ABD 360 Management</div>'+hdr('Accès de votre équipe','Accès Société · Agents et Clients')+'<main class="abd-acces-detail"></main>'+bottombar('');
 const root=$app.querySelector('.abd-acces-detail'),status=node('p','Chargement…','abd-acces-status');status.setAttribute('role','status');root.append(status);
 const valid=()=>alive(x)&&root.isConnected&&location.hash===target;
 const render=(data,message)=>{
   if(!valid())return;root.replaceChildren();const count=node('div',undefined,'abd-acces-counts');
   for(const [label,value,suffix] of [['Accès agents',data.agents_actifs,'Actifs'],['Accès client',data.clients_actifs,data.client_ouvert?'Portail ouvert':'Portail fermé']]){const child=node('div',undefined,'card');child.append(node('b',label),node('strong',String(value)),node('small',suffix));count.append(child);}
   root.append(count);
   for(const [title,key,list] of [['Agents','agent',data.agents],['Clients','client',data.clients]]){
    const card=node('section',undefined,'card abd-acces-list');card.append(node('h2',title));if(!list.length)card.append(node('p','Aucun accès enregistré.'));
    for(const a of list){const row=node('div',undefined,'abd-acces-record'),info=node('div');info.append(node('strong',a.nom),node('small',stateLabels[a.etat]+(a.site?' · '+a.site:''),a.etat==='actif'?'abd-acces-vert':''));row.append(info);
      if(a.modifiable&&(a.etat==='actif'||a.etat==='suspendu')){const pause=a.etat==='actif',button=node('button',pause?'Suspendre':'Réactiver',pause?'btn2':'btn');button.type='button';button.dataset.cible=a.id;button.setAttribute('aria-label',(pause?'Suspendre ':'Réactiver ')+a.nom);row.append(button);
       button.onclick=async()=>{if(!valid())return;for(const b of root.querySelectorAll('button'))b.disabled=true;status.textContent='Enregistrement…';try{const {data,error}=await sb.rpc('abd_societe_acces_regler',{p_societe:x.id,p_categorie:key,p_cible:a.id,p_suspendre:pause});if(!valid())return;if(error||!data)throw Error('refus');render(data,pause?'Accès suspendu.':'Accès réactivé.');[...root.querySelectorAll('[data-cible]')].find(b=>b.dataset.cible===a.id)?.focus();}catch{if(valid()){status.textContent='Accès inchangé. Revenez à ce tableau pour vérifier son état.';for(const b of root.querySelectorAll('button'))b.disabled=false;}}};
      }
      card.append(row);
    }root.append(card);
   }
   root.append(node('p','Un blocage Admin ou un accès expiré ne peut pas être levé ici.','abd-acces-hint'),status);status.textContent=message||'';
 };
 const {data,error}=await sb.rpc('abd_societe_acces_tableau',{p_societe:x.id});if(!valid())return;if(error||!data){status.textContent='Le tableau est indisponible pour cette session.';return;}render(data);
});
const oldMenu=openAppMenu;
openAppMenu=function(){oldMenu();const x=ctx();if(!x)return;const dialog=document.querySelector('#app-menu'),nav=dialog?.querySelector('.app-menu-main');if(!nav)return;
 Promise.resolve(sb.rpc('abd_societe_acces_actif',{p_societe:x.id})).then(({data,error})=>{if(error||data!==true||!nav.isConnected||!alive(x)||nav.querySelector('a[href="'+target+'"]'))return;nav.append(appMenuTile(target,'ic-sec.png','Gérer les accès'));}).catch(()=>{});
};
})();

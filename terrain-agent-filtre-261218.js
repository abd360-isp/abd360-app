(() => {
 const normal=s=>String(s??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').trim().toLowerCase();
 const add=()=>{
  if(S.role!=='dirigeant'||!S.societe?.id||!/^#\/mission-edit(?:\/|$)/.test(location.hash))return;
  const rows=[...$app.querySelectorAll('.ms-ag')].map(c=>({c,lab:c.closest('label')})).filter(x=>x.lab);
  if(!rows.length)return;const card=rows[0].lab.closest('.card');if(!card||card.querySelector('.abd-agent-filtre'))return;
  const label=document.createElement('label');label.className='abd-agent-filtre';label.textContent='Filtrer les agents de votre société';const box=document.createElement('input');box.type='search';box.className='input';box.placeholder='Prénom, nom ou début du nom';box.maxLength=70;const info=document.createElement('p');info.className='small mut';info.setAttribute('role','status');label.append(box,info);rows[0].lab.before(label);
  const appliquer=()=>{const q=normal(box.value);let visible=0,selected=0;
   for(const x of rows){const nom=normal([...x.lab.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join(' '));const hit=!q||nom.startsWith(q)||nom.split(/\s+/).some(w=>w.startsWith(q));x.lab.hidden=!hit;x.lab.style.display=hit?'':'none';if(hit)visible++;if(x.c.checked)selected++;}
   info.textContent=`${visible} agent${visible===1?'':'s'} affiché${visible===1?'':'s'} · ${selected} sélectionné${selected===1?'':'s'}`;
  };box.addEventListener('input',appliquer);card.addEventListener('change',e=>{if(e.target.matches('.ms-ag'))appliquer();});appliquer();
 };
 new MutationObserver(add).observe($app,{childList:true,subtree:true});add();
})();

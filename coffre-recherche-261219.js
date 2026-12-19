(() => {
 const coffre=routes['#/coffre'];let dernier=null;
 route('#/coffre',async sub=>{
  const tentative=location.hash,id=S.societe?.id,context=contextVersion;await coffre(sub);
  if(context!==contextVersion||tentative!==location.hash||!id||S.role!=='dirigeant'||$app.querySelector('.abd-pin'))return;
  let parts;try{parts=(sub||'').split('/').map(decodeURIComponent);}catch{return;}
  if(parts[0]!=='Documents société'||['Archives Sekur','À classer'].includes(parts[1]))return;
  const box=document.createElement('section');box.className='card abd-recherche-coffre';box.innerHTML='<h2>Rechercher dans Documents Société</h2><form><label>Nom d’un dossier ou d’un document<input class="input" aria-label="Nom d’un dossier ou d’un document" type="search" maxlength="100" placeholder="Ex. DPAE Exemple" required minlength="2"></label><button class="btn" type="submit">Rechercher</button></form><p role="status" class="small mut"></p><ul></ul>';
  const url=p=>'#/coffre/'+['Documents société',...p].map(encodeURIComponent).join('/');
  const valid=p=>Array.isArray(p)&&p.length>0&&p.length<50&&p.every(x=>typeof x==='string'&&x&&x!=='.'&&x!=='..'&&!/[\\/]/.test(x))&&!['Archives Sekur','À classer','Logo'].includes(p[0]);
  const results=box.querySelector('ul'),input=box.querySelector('input'),status=box.querySelector('[role=status]');let revision=0;
  // Invited directors use the same authorized Storage listing as the Coffre itself.
  const normal=x=>String(x).normalize('NFKD').replace(/\p{Diacritic}/gu,'').replace(/œ/gi,'oe').replace(/æ/gi,'ae').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  async function rechercheStockage(mots,encore){
   const tokens=normal(mots).split(' ').filter(Boolean);if(!tokens.length||tokens.length>8)throw Error('recherche');
   const racine=id+'/Societe', dossiers=[[]], trouves=new Map();let appels=0,partiel=false;
   for(let i=0;i<dossiers.length;i++){
    const parent=dossiers[i];
    for(let page=0;page<3;page++){
     if(!encore())throw Error('annulé');if(appels>=24){partiel=true;break;}
     appels++;const {data,error}=await sb.storage.from('coffre').list([racine,...parent].join('/'),{limit:50,offset:page*50,sortBy:{column:'name',order:'asc'}});
     if(error||!Array.isArray(data)||!encore())throw Error('recherche');
     for(const x of data){
      const path=[...parent,x.name];if(!valid(path)||['.emptyFolderPlaceholder','.keep'].includes(x.name))continue;
      const dossier=x.id===null&&x.metadata===null,nom=dossier?x.name:x.name.replace(/^[0-9a-fA-F-]{36}-/,'');
      if(dossier&&dossiers.length<180)dossiers.push(path);else if(dossier)partiel=true;
      if(tokens.every(t=>normal([...parent,nom].join(' ')).includes(t)))trouves.set(path.join('/'),{type:dossier?'dossier':'document',chemin:path,nom});
     }
     if(data.length<50)break;
     if(page===2)partiel=true;
    }
    if(appels>=24&&i+1<dossiers.length){partiel=true;break;}
   }
   const {data:mode,error}=await sb.rpc('abd_coffre_recherche_mode',{p_societe:id});if(error||mode!=='stockage'||!encore())throw Error('recherche');
   const score=x=>normal(x.nom)===normal(mots)?0:normal(x.nom).startsWith(normal(mots))?1:2;
   const xs=[...trouves.values()].sort((a,b)=>score(a)-score(b)||(a.type!==b.type?(a.type==='dossier'?-1:1):a.nom.localeCompare(b.nom,'fr')));
   return {resultats:xs.slice(0,50),plus:xs.length>50,partiel};
  }
  input.addEventListener('input',()=>{revision++;results.replaceChildren();status.textContent='';});
  box.querySelector('form').onsubmit=async e=>{
   e.preventDefault();const rev=++revision;results.replaceChildren();status.textContent='Recherche…';
   try{
    const encore=()=>box.isConnected&&rev===revision&&context===contextVersion&&tentative===location.hash;
    const texte=input.value.trim(), {data: initial,error}=await sb.rpc('abd_coffre_recherche_documents',{p_societe:id,p_texte:texte});
    if(!encore())return;if(error)throw Error('recherche');
    const data=initial?.mode==='stockage'?await rechercheStockage(texte,encore):initial;if(!encore())return;
    const list=(data?.resultats||[]).filter(x=>valid(x.chemin)&&['dossier','document'].includes(x.type));
    for(const r of list){const li=document.createElement('li'),a=document.createElement('a'),p=document.createElement('small');a.textContent=r.nom;a.className='coffre-link';const dest=r.type==='dossier'?r.chemin:r.chemin.slice(0,-1);a.href=url(dest);p.textContent=(r.type==='dossier'?'Dossier':'Pièce · ouvrir le dossier')+(r.chemin.length>1?' · '+r.chemin.slice(0,-1).join(' / '):'');
     a.onclick=()=>{if(r.type==='document'){dernier={id,dest:url(dest),nom:r.nom};if(a.hash===location.hash){setTimeout(surligne,0);}}};li.append(a,p);results.append(li);}
    status.textContent=data?.partiel?(list.length?`${list.length} résultat${list.length===1?'':'s'} dans les dossiers parcourus. Recherche partielle.`:'Recherche partielle : aucun résultat dans les dossiers parcourus. Le classeur n’a pas été exploré en entier.'):data?.plus?'50 résultats affichés. Précisez le nom pour en voir moins.':list.length?`${list.length} résultat${list.length===1?'':'s'}`:'Aucun dossier ou document correspondant.';
   }catch{if(box.isConnected&&rev===revision)status.textContent='Recherche indisponible. Vérifiez que le Coffre est ouvert.';}
  };
  function surligne(){if(dernier?.id!==id||dernier?.dest!==location.hash)return;for(const e of $app.querySelectorAll('button.coffre-link')){if(e.innerText.includes(dernier.nom)&&!box.contains(e)){e.classList.add('abd-coffre-trouve');e.focus();break;}}dernier=null;}
  const band=$app.querySelector('.hdr');if(!band)return;band.after(box);surligne();
 });
})();

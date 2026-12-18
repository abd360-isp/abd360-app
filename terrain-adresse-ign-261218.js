/* Address suggestion and deliberate entrance selection, without device location. */
(()=>{
 const previous=routes['#/terrain-sites'];
 const candidateApi='https://data.geopf.fr/geocodage/search',tileApi='https://data.geopf.fr/wmts';
 const sizes=z=>256*2**z;
 const xy=(lat,lon,z)=>{const s=sizes(z), φ=Math.max(-85,Math.min(85,lat))*Math.PI/180;return {x:(lon+180)*s/360,y:(1-Math.asinh(Math.tan(φ))/Math.PI)*s/2};};
 const coordinate=(x,y,z)=>{const s=sizes(z);return {lat:Math.atan(Math.sinh(Math.PI*(1-2*y/s)))*180/Math.PI,lon:x*360/s-180};};
 function candidats(json){return (Array.isArray(json?.features)?json.features:[]).flatMap(f=>{
  const p=f?.properties||{},c=f?.geometry?.coordinates;if(!['housenumber','street'].includes(p.type)||f?.geometry?.type!=='Point'||!Array.isArray(c)||c.length!==2||c.some(x=>typeof x!=='number'||!Number.isFinite(x))||Math.abs(c[1])>85||Math.abs(c[0])>180||typeof p.label!=='string'||p.label.length>160)return [];
  if(!/^\d{5}$/.test(p.postcode)||typeof p.city!=='string'||typeof p.name!=='string')return [];
  return [{address:p.name,city:p.city,zip:p.postcode,label:p.label,lat:c[1],lon:c[0],type:p.type}];
 }).slice(0,6);}
 route('#/terrain-sites',async arg=>{
  const hash=location.hash,cv=contextVersion;await previous(arg);if(cv!==contextVersion||location.hash!==hash||S.role!=='dirigeant')return;
  const addr=$app.querySelector('input[name=p_adresse]');if(!addr)return;
  const f=addr.form,ville=f.elements.p_ville,cp=f.elements.p_code_postal,lat=f.elements.p_lat,lon=f.elements.p_lon,verified=f.querySelector('.abd-entree-confirm input');
  if(!verified)return;
  const gen=()=>cv===contextVersion&&hash===location.hash&&addr.isConnected;
  const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const form=el('section');form.className='card abd-adresse-assistee';
  const info=el('p','Recherche d’adresses publiques IGN. Seuls l’adresse, le code postal et la ville saisis sont utilisés.');info.className='small mut';
  const msg=el('p');msg.setAttribute('role','status');const matches=el('ul');matches.setAttribute('aria-label','Adresses proposées');
  const mapRoot=el('div');form.append(info,msg,matches,mapRoot);addr.closest('label').after(form);let sequence=0,abort,timer;
  const clean=()=>{sequence++;clearTimeout(timer);abort?.abort();matches.replaceChildren();mapRoot.replaceChildren();msg.textContent='';};
  function showMap(c){
   mapRoot.replaceChildren();let picked=null,z=19,base={lat:c.lat,lon:c.lon};
   const instruction=el('p',c.type==='street'?'Cette proposition désigne la rue, pas un numéro. Repérez l’entrée sur la carte.':'Le point bleu indique l’adresse, pas l’entrée. Touchez exactement l’entrée de prise de service.');
   const viewport=el('div');viewport.className='abd-carte-entree';viewport.setAttribute('aria-description','Flèches pour déplacer la carte ; Entrée pour proposer son centre. Une confirmation séparée reste nécessaire.');viewport.setAttribute('role','group');viewport.setAttribute('aria-label','Carte aérienne IGN pour choisir l’entrée');viewport.tabIndex=0;
   const tools=el('div');tools.className='abd-carte-commandes';
   const zoomOut=el('button','−');zoomOut.type='button';zoomOut.setAttribute('aria-label','Réduire le zoom');const zoomIn=el('button','+');zoomIn.type='button';zoomIn.setAttribute('aria-label','Agrandir le zoom');tools.append(zoomOut,zoomIn);
   const attr=el('p','Carte : © IGN / Géoplateforme');attr.className='small mut';
   const accept=el('button','Confirmer ce point d’arrivée');accept.type='button';accept.className='btn2';accept.disabled=true;
   const st=el('p');st.setAttribute('role','status');st.className='small mut';mapRoot.append(instruction,viewport,tools,attr,accept,st);
   let offset={x:0,y:0};
   function render(){
    if(!gen()||!viewport.isConnected)return;
    viewport.replaceChildren();const ctr=xy(base.lat,base.lon,z),r=viewport.getBoundingClientRect(),left=ctr.x-r.width/2,top=ctr.y-r.height/2;offset={x:left,y:top};let rendered=0,failed=0,expected=0;
    accept.disabled=true;viewport.dataset.ready='non';
    const max=2**z;
    function done(error){if(error)failed++;else rendered++;if(rendered>0&&rendered===expected&&failed===0){viewport.dataset.ready='oui';accept.disabled=!picked;}if(failed>0){viewport.dataset.ready='non';accept.disabled=true;st.textContent='Une partie de la carte est indisponible. Réessayez ou collez l’épingle confirmée.';}}
    for(let x=Math.floor(left/256);x<=Math.floor((left+r.width)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+r.height)/256);y++){
     if(y<0||y>=max)continue;expected++;const i=el('img');i.alt='';i.draggable=false;i.referrerPolicy='no-referrer';i.style.left=x*256-left+'px';i.style.top=y*256-top+'px';
     const u=new URL(tileApi);u.search=new URLSearchParams({SERVICE:'WMTS',REQUEST:'GetTile',VERSION:'1.0.0',LAYER:'ORTHOIMAGERY.ORTHOPHOTOS',STYLE:'normal',FORMAT:'image/jpeg',TILEMATRIXSET:'PM',TILEMATRIX:z,TILEROW:y,TILECOL:(x%max+max)%max});
     i.onload=()=>{if(i.parentNode===viewport)done(false);};i.onerror=()=>{if(i.parentNode===viewport)done(true);};viewport.append(i);i.src=u.href;
    }
    function pin(loc,cls,title){const p=xy(loc.lat,loc.lon,z),m=el('span');m.className=cls;m.title=title;m.style.left=p.x-left+'px';m.style.top=p.y-top+'px';viewport.append(m);}
    pin(c,'abd-carte-pin adresse','Adresse proposée');if(picked)pin(picked,'abd-carte-pin arrivee','Entrée choisie');
   }
   viewport.onclick=e=>{if(viewport.dataset.ready!=='oui')return;const r=viewport.getBoundingClientRect();picked=coordinate(offset.x+e.clientX-r.left,offset.y+e.clientY-r.top,z);st.textContent='Point choisi. Confirmez seulement s’il s’agit de l’entrée réelle.';render();};
   viewport.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&viewport.dataset.ready==='oui'){e.preventDefault();picked={...base};st.textContent='Centre sélectionné. Confirmez seulement s’il correspond à l’entrée réelle.';render();return;}const moves={ArrowLeft:[-45,0],ArrowRight:[45,0],ArrowUp:[0,-45],ArrowDown:[0,45]};if(!moves[e.key])return;e.preventDefault();const v=xy(base.lat,base.lon,z),[x,y]=moves[e.key];base=coordinate(v.x+x,v.y+y,z);render();};
   zoomOut.onclick=()=>{z=Math.max(17,z-1);render();};zoomIn.onclick=()=>{z=Math.min(19,z+1);render();};
   accept.onclick=()=>{if(!picked||viewport.dataset.ready!=='oui'||!gen())return;lat.value=picked.lat.toFixed(7);lon.value=picked.lon.toFixed(7);verified.checked=true;verified.setCustomValidity('');st.textContent='Entrée confirmée dans le formulaire. Le site n’a pas été enregistré.';};
   render();
  }
  function choisir(c){
   clean();addr.value=c.address;cp.value=c.zip;ville.value=c.city;lat.value='';lon.value='';verified.checked=false;
   msg.textContent='Adresse renseignée. Confirmez l’entrée distinctement sur la carte.';showMap(c);
  }
  function proposer(){clean();const address=addr.value.trim(),city=ville.value.trim(),code=cp.value.trim();
   if(address.length<5||address.length>100||city.length>45||!/[0-9]/.test(address)||/[<>@/\u0000-\u001f]/.test(address+city))return;
   const n=sequence;
   timer=setTimeout(async()=>{if(!gen()||n!==sequence)return;abort=new AbortController();const url=new URL(candidateApi);url.search=new URLSearchParams({q:[address,city,(/^\d{5}$/.test(code)?code:'')].filter(Boolean).join(' '),index:'address',limit:6,autocomplete:1});if(/^\d{5}$/.test(code))url.searchParams.set('postcode',code);
    try{msg.textContent='Recherche d’adresses…';const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal});if(!r.ok)throw Error('adresse');const cs=candidats(await r.json());if(n!==sequence||!gen())return;msg.textContent=cs.length?'Choisissez l’adresse complète proposée.':'Pas d’adresse exacte trouvée. Vous pouvez toujours renseigner l’entrée avec une épingle vérifiée.';for(const c of cs){const li=el('li'),b=el('button',c.label);b.type='button';b.className='btn2';b.onclick=()=>choisir(c);li.append(b);matches.append(li);}}
    catch(e){if(n===sequence&&gen()&&e.name!=='AbortError')msg.textContent='La recherche d’adresses est indisponible. Saisissez l’adresse et collez une épingle vérifiée.';}
   },430);
  }
  for(const x of [addr,ville,cp])x.addEventListener('input',proposer);
 });
})();

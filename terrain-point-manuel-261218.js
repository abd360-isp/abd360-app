/* Aide de saisie du point d'entrée. Ne demande ni GPS ni accès extérieur. */
(() => {
 function lirePoint(raw){
  const text=String(raw??'').trim();let p;
  if(/;|\n/.test(text)){p=text.split(/[;\n]/).map(x=>x.trim());}
  else if(text.includes(',')){p=text.split(',').map(x=>x.trim());}
  else{p=text.split(/\s+/);}
  if(p.length!==2||p.some(x=>!/^[-+]?\d{1,3}(?:[.,]\d{1,12})?$/.test(x)))return null;
  const [lat,lon]=p.map(x=>Number(x.replace(',','.')));return lat>=-90&&lat<=90&&lon>=-180&&lon<=180?{lat,lon}:null;
 }
 const formBefore=routes['#/terrain-sites'];if(typeof formBefore!=='function')return;
 route('#/terrain-sites',async arg=>{
  const hash=location.hash,v=contextVersion;await formBefore(arg);
  if(v!==contextVersion||location.hash!==hash||S.role!=='dirigeant')return;
  const lat=$app.querySelector('form [name=p_lat]'),lon=$app.querySelector('form [name=p_lon]');if(!lat||!lon)return;
  const form=lat.form,radius=form.elements.p_rayon,zone=form.elements.p_tz;
  lat.min='-90';lat.max='90';lon.min='-180';lon.max='180';
  const small=document.createElement('p');small.className='small mut';small.textContent='Choisissez une zone mesurée autour de l’entrée de service, pas autour de toute l’adresse.';radius.closest('label').after(small);
  const note=document.createElement('p');note.className='small mut';note.textContent='Pour un site en France métropolitaine : Europe/Paris.';zone.closest('label').after(note);const paris=document.createElement('button');paris.type='button';paris.className='btn2';paris.textContent='Utiliser Europe/Paris';paris.onclick=()=>{zone.value='Europe/Paris';zone.focus();};note.after(paris);
  const box=document.createElement('section');box.className='card abd-entree-aide';box.innerHTML='<h2>Point de prise de service</h2><p>L’adresse identifie le site. Repérez l’entrée que vos agents utiliseront vraiment sur votre carte, puis copiez les deux coordonnées du point. Ne prenez pas l’épingle du bâtiment par défaut.</p><label>Coordonnées du point choisi<input type="text" class="input" maxlength="75" autocomplete="off" placeholder="Latitude, longitude"></label><button type="button" class="btn2">Reporter les coordonnées</button><p class="small mut" role="status"></p>';
  const rep=box.querySelector('input'),btn=box.querySelector('button'),msg=box.querySelector('[role=status]');lat.closest('label').before(box);
  const confirm=document.createElement('label');confirm.className='abd-entree-confirm';const check=document.createElement('input');check.type='checkbox';check.required=true;check.checked=!!(lat.value&&lon.value);confirm.append(check,document.createTextNode(' Je confirme que ce point correspond à l’entrée de prise de service.'));lon.closest('label').after(confirm);
  const invalider=()=>{check.checked=false;check.setCustomValidity('');};for(const el of [lat,lon,form.elements.p_adresse,form.elements.p_code_postal,form.elements.p_ville])el.addEventListener('input',invalider);
  check.addEventListener('change',()=>check.setCustomValidity(''));
  btn.onclick=()=>{const p=lirePoint(rep.value);if(!p){rep.setAttribute('aria-invalid','true');msg.textContent='Collez deux coordonnées décimales. Si les décimales utilisent une virgule, séparez la latitude et la longitude par un point-virgule.';rep.focus();return;}
   rep.removeAttribute('aria-invalid');lat.value=String(p.lat);lon.value=String(p.lon);invalider();msg.textContent='Coordonnées reportées. Confirmez l’entrée exacte avant d’enregistrer.';check.focus();};
  const initial=form.onsubmit;
  form.onsubmit=async e=>{if(!check.checked){e.preventDefault();check.setCustomValidity('Confirmez l’entrée de prise de service.');check.reportValidity();return;}
   if(!lirePoint(`${lat.value};${lon.value}`)){e.preventDefault();msg.textContent='Les coordonnées saisies ne sont pas valides.';rep.focus();return;}return initial?.call(form,e);};
 });
})();

const root=document.querySelector('#agent-connexion');
const config=window.ABD_AGENT_CONNEXION_CFG;
const cap=new URLSearchParams(location.hash.slice(1)).get('invitation');history.replaceState(null,'',location.pathname);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
root.replaceChildren(el('h1','Première connexion Agent'));
const msg=el('p');msg.setAttribute('role','status');root.append(msg);
const bad=()=>{msg.textContent='Ce lien ne peut pas être ouvert. Si vous avez déjà choisi votre mot de passe, connectez-vous normalement. Sinon, demandez au dirigeant de vérifier votre invitation.'};
if(!config?.enabled||!/^[0-9a-f]{64}$/.test(cap||''))bad();else {
 const start=el('button','Ouvrir mon invitation');start.className='btn';root.append(start);start.onclick=async ()=>{
  start.disabled=true;try{
   // Do not consume an invitation by page load or by an email scanner following the link.
   const sdk=await config.loadSDK();const client=sdk.createClient(config.url,config.anon,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
   const r=await fetch(config.endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',apikey:config.anon},body:JSON.stringify({op:'activer',token:cap})});const d=await r.json();if(!r.ok||d.etat!=='otp')throw Error();
   if((await client.auth.verifyOtp({type:'invite',token_hash:d.tokenHash})).error)throw Error();
   const f=el('form'),l=el('label','Votre nouveau mot de passe');const pass=el('input');pass.type='password';pass.autocomplete='new-password';pass.required=true;pass.minLength=12;pass.maxLength=128;pass.className='input';l.append(pass);const submit=el('button','Enregistrer mon mot de passe');submit.className='btn';f.append(l,submit);root.append(f);start.remove();
   f.onsubmit=async e=>{e.preventDefault();submit.disabled=true;const p=pass.value;try{const u=await client.auth.updateUser({password:p});if(u.error)throw Error('Mot de passe non enregistré. Vérifiez les conditions affichées.');await client.auth.signOut({scope:'local'});const primary=sdk.createClient(config.url,config.anon);const log=await primary.auth.signInWithPassword({email:d.email,password:p});if(log.error)throw Error('Mot de passe enregistré. Ouvrez ABD360 et connectez-vous normalement.');await primary.rpc('abd_terrain_agent_premiere');location.replace('/index.html#/planning');}catch(err){pass.value='';msg.textContent=err.message;submit.disabled=false}};
  }catch{bad();start.remove()}
 };
}

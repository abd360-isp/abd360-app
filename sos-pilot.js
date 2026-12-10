/* SOS: private, single-device pilot; disabled unless server authorizes this exact account. */
async function sosPilotCall(action,args={}){
  const {data,error}=await sb.functions.invoke('sos-pilot',{body:{action,...args}});
  if(error)throw new Error('Essai indisponible, non autorisé ou expiré.');
  return data;
}
function sosPublicKey(raw){return Uint8Array.from(atob(raw.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(raw.length/4)*4,'=')),c=>c.charCodeAt(0));}
route('#/sos-essai',async ()=>{
  if(S.role!=='dirigeant'){location.hash='#/';return;}
  const user=S.user?.id;
  let report;
  try{report=await sosPilotCall('status');}catch{location.hash='#/';return;}
  if(location.hash!=='#/sos-essai'||S.user?.id!==user)return;
  const d=report.device;
  const fp=d?.fingerprint;
  const expired=d&&new Date(d.expires_at)<=new Date();
  const frame=body=>'<div class="band">ABD 360 Management</div>'+hdr('SOS','Essai sur votre téléphone')+body+bottombar('#/');
  const notify='<p class="small mut" style="margin-top:8px">Aucun agent, référent, SMS ou GPS pour cet essai.</p>';
  let body='';
  if(!d||expired&&!d.submitted_at){
    body='<div class="card"><h2>Activer sur ce téléphone</h2><p style="margin-top:8px">Sur le Honor choisi, autorisez les notifications quand Chrome vous le demande. Cela ne lance pas l’essai.</p><button class="btn" id="sp-on">Activer sur ce téléphone</button>'+notify+'</div>';
  } else if(!d.confirmed_at){
    body='<div class="card"><h2>Confirmer ce téléphone</h2><p style="margin-top:8px">Vérifiez que vous êtes sur le Honor à utiliser. Cette confirmation ne déclenche aucun envoi.</p><button class="btn" id="sp-confirm">Confirmer ce téléphone pour l’essai</button>'+notify+'</div>';
  } else if(!d.submitted_at){
    body='<div class="card"><span class="badge b-ok">1 seul téléphone inscrit</span><h2 style="margin-top:8px">Destinataire de l’essai</h2><p>Votre Honor uniquement, une fois vérifié.</p>'+notify+'</div><div class="card"><h2>SOS ABD360 · TEST</h2><p>Ouvrir ABD360 pour voir cet essai.</p><p class="small mut" style="margin-top:8px">Aucun nom, site ou détail sur l’écran verrouillé.</p><button class="btn" id="sp-send"'+(report.readyToSend?'':' disabled')+'>Envoyer l’essai SOS</button><p class="small mut">L’envoi nécessite la validation du téléphone cible.</p></div>';
  } else {
    body='<div class="card"><span class="badge b-info">TEST · données fictives</span><h2 style="margin-top:8px">Essai SOS</h2><p>Agent Démo · Site Démo</p><p class="small mut" style="margin-top:8px">'+(d.acknowledged_at?'Réception confirmée.':d.accepted_at?'Accepté par le service d’envoi. L’affichage sur le téléphone n’est pas encore confirmé.':'Réception non vérifiée. Aucun renvoi automatique.')+'</p>'+(d.acknowledged_at||!d.accepted_at?'':'<button class="btn2" id="sp-ack">Confirmer la réception de l’essai</button>')+'</div>';
  }
  $app.innerHTML=frame(body);
  const bind=(id,fn)=>{const btn=document.getElementById(id);if(btn)btn.onclick=async()=>{btn.disabled=true;try{await fn();render();}catch(err){toast(err.message||'Essai indisponible.');btn.disabled=false;}};};
  bind('sp-on',async()=>{
    if(!window.isSecureContext||!('Notification' in window)||!('PushManager' in window)||!navigator.serviceWorker||!report.publicKey)throw Error('Utilisez Chrome Android avec les notifications autorisées.');
    const allow=await Notification.requestPermission();
    if(allow!=='granted')throw Error('Notifications non autorisées. Vérifiez les réglages du site dans Chrome.');
    const reg=await navigator.serviceWorker.register('/sos-pilote/sw.js',{scope:'/sos-pilote/'});
    if(!reg.active){
      const worker=reg.installing||reg.waiting;
      if(worker)await new Promise(resolve=>{const t=setTimeout(resolve,7000);worker.addEventListener('statechange',()=>{if(worker.state==='activated'||worker.state==='redundant'){clearTimeout(t);resolve();}});});
    }
    if(!reg.active)throw Error('Fermez puis rouvrez ABD360 avant de réessayer.');
    const key=sosPublicKey(report.publicKey);
    let sub=await reg.pushManager.getSubscription();
    if(sub){const current=new Uint8Array(sub.options.applicationServerKey||new ArrayBuffer(0));if(current.length!==key.length||current.some((v,i)=>v!==key[i]))throw Error('Un autre abonnement existe sur cet appareil. Rien n’a été remplacé.');}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    const {endpoint,keys}=sub.toJSON();await sosPilotCall('enroll',{subscription:{endpoint,keys}});
  });
  bind('sp-confirm',()=>sosPilotCall('confirm',{fingerprint:fp}));
  bind('sp-send',()=>sosPilotCall('send-test',{fingerprint:fp,confirmSend:true}));
  bind('sp-ack',()=>sosPilotCall('ack',{fingerprint:fp}));
});

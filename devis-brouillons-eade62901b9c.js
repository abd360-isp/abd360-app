/* Écran brouillons Devis : aucune donnée, droit ou identifiant de société dans cet asset. */
(()=>{
 'use strict';
 route('#/devis-brouillons',async()=>{
 if(S.role!=='dirigeant'||S.membre?.blocked){$app.innerHTML='<p class=notice role=alert>Ces brouillons ne peuvent pas être affichés.</p>';return;}
 $app.innerHTML=`<style>
 .db-card{max-width:520px;margin:12px auto;background:#0f2142;border:1px solid #22406f;border-radius:16px;padding:18px 16px;color:#eef2f8}
 .db-card h1{font-size:22px;margin:0 0 8px;color:#f3dca0}.db-card h2{font-size:17px;margin:18px 0 8px;color:#f3dca0}
 .db-note{background:#0b1d3b;border-left:3px solid #d8b46a;border-radius:8px;padding:10px 12px;font-size:13px;margin:0 0 14px}
 .db-card label{display:block;font-size:13px;color:#c9d6ec;margin:12px 0 4px}
 .db-card input{display:block;width:100%;box-sizing:border-box;background:#0a1c3a;border:1px solid #22406f;border-radius:12px;padding:12px 14px;color:#eef2f8;font-size:15px}
 .db-card input:focus{border-color:#d8b46a;outline:none}
 .db-go{display:block;width:100%;margin-top:16px;padding:13px;border:0;border-radius:12px;background:linear-gradient(180deg,#e8c97e,#d8b46a);color:#14213a;font-weight:700;font-size:15px;cursor:pointer}
 .db-msg{min-height:20px;font-size:13px;margin:10px 0 0;color:#f3dca0}
 .db-list{list-style:none;margin:0;padding:0}.db-list li{background:#0b1d3b;border:1px solid #22406f;border-radius:10px;padding:10px 12px;margin-top:8px;font-size:14px}
 .db-list strong{color:#f3dca0}.db-empty{color:#8ea0bd;font-size:13px}
 </style>
 <main class=db-card aria-label="Brouillons Devis"><h1>Brouillons Devis</h1>
 <p class=db-note>Brouillons internes BR- : aucune émission, aucun envoi, aucune numérotation commerciale.</p>
 <form id=bf><label for=bc>Nom du client (facultatif)</label><input id=bc name=client maxlength=200 autocomplete=off>
 <label for=bv>Nombre de vacations</label><input id=bv inputmode=numeric autocomplete=off>
 <label for=bt>Tarif horaire en euros</label><input id=bt inputmode=decimal autocomplete=off>
 <button class=db-go type=submit>Enregistrer le brouillon</button></form>
 <p id=bmsg class=db-msg role=status></p><h2>Brouillons enregistrés</h2><ul id=bl class=db-list></ul></main>`;
 const list=async()=>{const{data,error}=await sb.rpc('devis_brouillons_lister');const ul=document.getElementById('bl');
  if(error||!Array.isArray(data)){ul.innerHTML='<li class=db-empty>Relecture impossible pour le moment.</li>';return;}
  ul.innerHTML=data.length?data.map(d=>`<li><strong>${d.numero}</strong> · ${d.client_nom??'Sans nom'} · ${new Date(d.created_at).toLocaleDateString('fr-FR')}</li>`).join(''):'<li class=db-empty>Aucun brouillon enregistré.</li>';};
 document.getElementById('bf').onsubmit=async e=>{e.preventDefault();const msg=document.getElementById('bmsg');
  const vac=document.getElementById('bv').value.trim(),taux=document.getElementById('bt').value.trim().replace(',','.');
  if(!/^\d{1,4}$/.test(vac)||!(+taux>0&&+taux<10000)){msg.textContent='Renseignez des vacations et un tarif valides.';return;}
  const{data,error}=await sb.rpc('devis_brouillon_enregistrer',{p_client_nom:document.getElementById('bc').value,p_payload:{vacations:+vac,taux_horaire:+taux,total_ht:+(vac*taux).toFixed(2)}});
  if(error||!data?.length){msg.textContent='Enregistrement impossible pour le moment.';return;}
  msg.textContent='Brouillon '+data[0].numero+' enregistré. Aucune émission.';await list();};
 await list();});
})();

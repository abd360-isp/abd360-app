// pti-sos : envoi SMS PTI en MODE TEST.
// Destinataire force au numero de test tant que PTI_MODE=test. Aucun GPS, aucune donnee d'agent reelle.
// Secrets requis (jamais dans le code) : OVH_APP_KEY, OVH_APP_SECRET, OVH_CONSUMER_KEY, OVH_SMS_SERVICE
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const TEST_DEST = '+33650384940';

async function sha1(s: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  try {
    if (Deno.env.get('PTI_MODE') !== 'test') return new Response(JSON.stringify({ error: 'mode test uniquement' }), { status: 403 });
    const { alerte_id } = await req.json();
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: al } = await admin.from('pti_alertes').select('*').eq('id', alerte_id).single();
    if (!al || !al.test) return new Response(JSON.stringify({ error: 'alerte test introuvable' }), { status: 404 });

    const ackUrl = 'https://abd360.fr/#/pti-ack/' + (al.token || al.id);
    const body = JSON.stringify({
      sender: 'ABD360',
      message: al.message + ' Accuse: ' + ackUrl,
      receivers: [TEST_DEST],
      noStopClause: true,
      priority: 'high',
      validityPeriod: 2880,
    });

    const url = 'https://eu.api.ovh.com/1.0/sms/' + Deno.env.get('OVH_SMS_SERVICE') + '/jobs';
    const ts = Math.floor(Date.now() / 1000) + Number(await (await fetch('https://eu.api.ovh.com/1.0/auth/time')).text()) - Math.floor(Date.now() / 1000);
    const sig = '$1$' + await sha1([
      Deno.env.get('OVH_APP_SECRET'), Deno.env.get('OVH_CONSUMER_KEY'), 'POST', url, body, ts,
    ].join('+'));
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Ovh-Application': Deno.env.get('OVH_APP_KEY')!,
        'X-Ovh-Consumer': Deno.env.get('OVH_CONSUMER_KEY')!,
        'X-Ovh-Signature': sig,
        'X-Ovh-Timestamp': String(ts),
      },
      body,
    });
    const out = await r.json();
    if (!r.ok) return new Response(JSON.stringify({ error: 'ovh', detail: out }), { status: 502 });
    await admin.from('pti_alertes').update({ statut: 'envoye', envoye_le: new Date().toISOString(), provider_ref: JSON.stringify(out.ids || out) }).eq('id', al.id);
    return new Response(JSON.stringify({ ok: true, ids: out.ids }));
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});

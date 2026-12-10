// pti-ack : accuse de prise en charge depuis le lien SMS (sans session). L'id uuid sert de jeton.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const { alerte_id } = await req.json();
    if (!alerte_id || typeof alerte_id !== 'string' || alerte_id.length > 40) {
      return new Response(JSON.stringify({ error: 'invalide' }), { status: 400 });
    }
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: al } = await admin.from('pti_alertes').select('id, pris_en_charge_le').eq('id', alerte_id).single();
    if (!al) return new Response(JSON.stringify({ error: 'introuvable' }), { status: 404 });
    if (al.pris_en_charge_le) return new Response(JSON.stringify({ ok: true, deja: al.pris_en_charge_le }));
    const now = new Date().toISOString();
    await admin.from('pti_alertes').update({ statut: 'pris_en_charge', pris_en_charge_le: now }).eq('id', al.id);
    return new Response(JSON.stringify({ ok: true, at: now }));
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
